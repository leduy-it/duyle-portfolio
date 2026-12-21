'use client'

import { useEffect, useRef } from 'react'
import { createCarrotPlay } from './carrot-play'
import { showLevel } from './gracie-level'

const CELL = 24
const LIFE_MS = 700

/**
 * Pointer trail: the faint pixel grid lights up cell by cell where the mouse passes, then fades.
 * The canvas is above the page's own decorations (vignettes, hero glows) so the trail is not lost
 * under them, but a cell lights only when all four corners sit on empty background: text, cards,
 * images and controls are never drawn over. Fine pointer + hover only, off under reduced motion,
 * and the frame loop stops as soon as nothing is lit.
 *
 * The same listener drives the carrot play (carrot-play.ts): a click on empty background bursts
 * carrots for a small Gracie to eat, and every Gracie on the page (the pixel strips and the
 * companion) leans toward the carrot cursor when it comes near and pops hearts when touched.
 * The pet world and the arcade are left alone. No event is ever prevented.
 */
export function PixelTrail() {
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const node = canvas.current
    const ctx = node?.getContext('2d')
    if (!node || !ctx) return
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)')
    const still = window.matchMedia('(prefers-reduced-motion: reduce)')
    const lit = new Map<number, number>() // cell key -> time lit
    let frame = 0
    let last: { x: number; y: number } | null = null
    let color = '102 252 241'
    let dpr = 1
    let cols = 0
    let scrolledAt = -Infinity
    // The page slides under the fixed canvas while it scrolls: forget free cells and end the play,
    // so nothing ends up over content.
    const onScroll = () => {
      scrolledAt = performance.now(); freeCells.clear(); play.clear()
      for (const el of [...curious]) forget(el)
    }

    const size = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1)
      node.width = Math.ceil(window.innerWidth * dpr)
      node.height = Math.ceil(window.innerHeight * dpr)
      cols = Math.ceil(window.innerWidth / CELL) + 1
      plain = new WeakMap()
      freeCells.clear()
      color = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || color
    }
    // Empty background: no text of its own, and no card around it. A painted box (fill, border,
    // image, shadow) narrower than the screen is a card; full-width painted sections are page background.
    let plain = new WeakMap<Element, boolean>()
    const transparent = (color: string) => color === 'transparent' || /,\s*0\)$/.test(color)
    const isBackground = (el: Element | null) => {
      if (!el) return false
      const known = plain.get(el)
      if (known !== undefined) return known
      let ok = /^(HTML|BODY|MAIN|SECTION|DIV|ARTICLE|HEADER|FOOTER|UL|OL|LI)$/.test(el.tagName)
        && ![...el.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && n.textContent?.trim())
        && !el.closest('header.portfolio-header, .story-timeline, .gracie-companion, a, button, label, [role="dialog"], [contenteditable]')
      for (let box: Element | null = el; ok && box && box !== document.body; box = box.parentElement) {
        const style = getComputedStyle(box)
        const painted = !transparent(style.backgroundColor) || style.backgroundImage !== 'none'
          || parseFloat(style.borderTopWidth) > 0 || style.boxShadow !== 'none'
        if (painted && box.getBoundingClientRect().width < window.innerWidth * 0.9) ok = false
      }
      plain.set(el, ok)
      return ok
    }
    // A cell is free when all four corners sit on empty background. Remembered until the page
    // scrolls or resizes, since the play asks about the same cells many times a second.
    const freeCells = new Map<number, boolean>()
    const free = (cx: number, cy: number) => {
      const key = cy * 10000 + cx
      const known = freeCells.get(key)
      if (known !== undefined) return known
      const x0 = cx * CELL + 2, y0 = cy * CELL + 2, x1 = x0 + CELL - 4, y1 = y0 + CELL - 4
      const ok = [[x0, y0], [x1, y0], [x0, y1], [x1, y1]].every(([px, py]) => isBackground(document.elementFromPoint(px, py)))
      freeCells.set(key, ok)
      return ok
    }
    // A level-up makes the companion glow for a moment (gracie-motion.css).
    const play = createCarrotPlay(CELL, free, () => {
      const launcher = document.querySelector<HTMLElement>('.gracie-launcher')
      if (!launcher) return
      launcher.dataset.levelup = ''
      window.setTimeout(() => { delete launcher.dataset.levelup }, 1600)
    })
    let lastFrame = 0
    const light = (x: number, y: number, now: number, boost = 0) => {
      const cx = Math.floor(x / CELL), cy = Math.floor(y / CELL)
      if (cx < 0 || cy < 0) return
      const key = cy * cols + cx
      if (!lit.has(key)) {
        // While the page scrolls, content slides under the pointer: light nothing new, test nothing.
        if (now - scrolledAt < 140) return
        if (!free(cx, cy)) return
      }
      lit.set(key, now + boost)
    }
    const draw = (now: number) => {
      frame = 0
      if (queue.length) take(now)
      const dt = Math.min(0.05, lastFrame ? (now - lastFrame) / 1000 : 0)
      lastFrame = now
      // Gracies are checked at most every 90 ms, always once more after the mouse stops.
      if (gracieDue && last && now - gracieCheckedAt > 90) { gracieDue = false; gracieCheckedAt = now; noticeGracies(last.x, last.y, now) }
      play.step(now, dt)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight)
      for (const [key, at] of lit) {
        const age = (now - at) / LIFE_MS
        if (age >= 1) { lit.delete(key); continue }
        const fade = 1 - Math.max(0, age)
        const cx = key % cols, cy = Math.floor(key / cols)
        ctx.fillStyle = `rgb(${color} / ${(0.16 * fade).toFixed(3)})`
        ctx.fillRect(cx * CELL + 1, cy * CELL + 1, CELL - 1, CELL - 1)
        ctx.strokeStyle = `rgb(${color} / ${(0.34 * fade).toFixed(3)})`
        ctx.strokeRect(cx * CELL + 1.5, cy * CELL + 1.5, CELL - 2, CELL - 2)
      }
      play.draw(ctx, now)
      if (lit.size || queue.length || gracieDue || play.active()) frame = requestAnimationFrame(draw)
      else lastFrame = 0
    }
    // Moves are queued and handled once per frame, so hit-testing never adds layout work mid-scroll.
    const queue: { x: number; y: number }[] = []
    const take = (now: number) => {
      for (const point of queue) {
        if (last) {
          // Fill the cells between samples so a fast flick leaves an unbroken path.
          const dx = point.x - last.x, dy = point.y - last.y
          const steps = Math.min(40, Math.ceil(Math.hypot(dx, dy) / (CELL / 2)))
          for (let i = 1; i < steps; i++) light(last.x + (dx * i) / steps, last.y + (dy * i) / steps, now - (steps - i) * 8)
        }
        light(point.x, point.y, now)
        // Now and then a neighbour glints too, so the trail reads as pixels, not a brush stroke.
        if (Math.random() < 0.18) light(point.x + (Math.random() < 0.5 ? -CELL : CELL), point.y + (Math.random() < 0.5 ? -CELL : CELL), now, -LIFE_MS * 0.45)
        last = point
      }
      queue.length = 0
      if (last) gracieDue = true
    }

    // Every Gracie on the page notices the carrot: she leans toward it when it is near and pops
    // hearts when it touches her. Read at most every 90 ms, and only while the mouse moves.
    let gracieCheckedAt = 0
    let gracieDue = false
    const curious = new Set<HTMLElement>()
    const touched = new WeakMap<HTMLElement, number>()
    const forget = (el: HTMLElement) => {
      delete el.dataset.carrotNear; delete el.dataset.carrotOver
      el.style.removeProperty('--carrot-lean'); curious.delete(el)
    }
    const noticeGracies = (x: number, y: number, now: number) => {
      const seen = new Set<HTMLElement>()
      for (const el of document.querySelectorAll<HTMLElement>('.pixel-gracie, .gracie-launcher')) {
        if (el.closest('.pet-world, .arcade-page')) continue
        const box = el.getBoundingClientRect()
        if (!box.width || box.bottom < 0 || box.top > window.innerHeight) continue
        const mx = box.left + box.width / 2, my = box.top + box.height / 2
        const reach = Math.max(120, box.width * 1.8)
        const dist = Math.hypot(x - mx, y - my)
        if (dist > reach) continue
        seen.add(el); curious.add(el)
        el.dataset.carrotNear = ''
        // Lean up to 9 degrees toward the carrot, more as it comes closer.
        const lean = Math.max(-1, Math.min(1, (x - mx) / reach)) * 9 * (1 - dist / reach / 2)
        el.style.setProperty('--carrot-lean', `${lean.toFixed(1)}deg`)
        const over = x >= box.left - 4 && x <= box.right + 4 && y >= box.top - 4 && y <= box.bottom + 4
        if (over && el.dataset.carrotOver === undefined) {
          el.dataset.carrotOver = ''
          if (now - (touched.get(el) ?? -Infinity) > 1200) { touched.set(el, now); play.pop(mx, box.top + box.height * 0.3, now) }
        } else if (!over) delete el.dataset.carrotOver
      }
      for (const el of [...curious]) if (!seen.has(el)) forget(el)
    }

    const onDown = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' || event.button !== 0) return
      const target = event.target as Element | null
      if (target?.closest('.pet-world, .arcade-page')) return
      const now = performance.now()
      freeCells.clear() // the page may have changed since the last play
      if (target?.closest('.pixel-gracie') && !target.closest('a, button')) play.pop(event.clientX, event.clientY, now)
      else if (free(Math.floor(event.clientX / CELL), Math.floor(event.clientY / CELL))) play.burst(event.clientX, event.clientY, now)
      else return
      if (!frame) frame = requestAnimationFrame(draw)
    }
    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return
      queue.push({ x: event.clientX, y: event.clientY })
      if (!frame) frame = requestAnimationFrame(draw)
    }
    const onLeave = () => { last = null; for (const el of [...curious]) forget(el) }

    let on = false
    const sync = () => {
      const want = fine.matches && !still.matches
      if (want === on) return
      on = want
      if (on) {
        size()
        window.addEventListener('pointermove', onMove, { passive: true })
        window.addEventListener('pointerdown', onDown, { passive: true })
        window.addEventListener('scroll', onScroll, { passive: true })
        window.addEventListener('resize', size)
        document.addEventListener('pointerleave', onLeave)
      } else {
        window.removeEventListener('pointermove', onMove)
        window.removeEventListener('pointerdown', onDown)
        window.removeEventListener('scroll', onScroll)
        window.removeEventListener('resize', size)
        document.removeEventListener('pointerleave', onLeave)
        cancelAnimationFrame(frame); frame = 0; lit.clear(); play.clear()
        for (const el of [...curious]) forget(el)
        ctx.clearRect(0, 0, node.width, node.height)
      }
    }
    showLevel() // her outfit shows for every visitor who has earned one, touch screens included
    sync()
    fine.addEventListener('change', sync)
    still.addEventListener('change', sync)
    // Theme switches change the accent.
    const theme = new MutationObserver(() => { color = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || color })
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-theme'] })
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', size)
      document.removeEventListener('pointerleave', onLeave)
      fine.removeEventListener('change', sync); still.removeEventListener('change', sync)
      theme.disconnect(); cancelAnimationFrame(frame)
    }
  }, [])

  return <canvas ref={canvas} className="pixel-trail" aria-hidden="true" />
}
