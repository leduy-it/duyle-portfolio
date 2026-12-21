'use client'

import { useEffect, useRef } from 'react'

const CELL = 24
const LIFE_MS = 700

/**
 * Pointer trail: the faint pixel grid lights up cell by cell where the mouse passes, then fades.
 * The canvas is above the page's own decorations (vignettes, hero glows) so the trail is not lost
 * under them, but a cell lights only when all four corners sit on empty background: text, cards,
 * images and controls are never drawn over. Fine pointer + hover only, off under reduced motion,
 * and the frame loop stops as soon as nothing is lit.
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
    const onScroll = () => { scrolledAt = performance.now() }

    const size = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1)
      node.width = Math.ceil(window.innerWidth * dpr)
      node.height = Math.ceil(window.innerHeight * dpr)
      cols = Math.ceil(window.innerWidth / CELL) + 1
      plain = new WeakMap()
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
    const light = (x: number, y: number, now: number, boost = 0) => {
      const cx = Math.floor(x / CELL), cy = Math.floor(y / CELL)
      if (cx < 0 || cy < 0) return
      const key = cy * cols + cx
      if (!lit.has(key)) {
        // While the page scrolls, content slides under the pointer: light nothing new, test nothing.
        if (now - scrolledAt < 140) return
        const x0 = cx * CELL + 2, y0 = cy * CELL + 2, x1 = x0 + CELL - 4, y1 = y0 + CELL - 4
        if (![[x0, y0], [x1, y0], [x0, y1], [x1, y1]].every(([px, py]) => isBackground(document.elementFromPoint(px, py)))) return
      }
      lit.set(key, now + boost)
    }
    const draw = (now: number) => {
      frame = 0
      if (queue.length) take(now)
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
      if (lit.size || queue.length) frame = requestAnimationFrame(draw)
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
    }
    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return
      queue.push({ x: event.clientX, y: event.clientY })
      if (!frame) frame = requestAnimationFrame(draw)
    }
    const onLeave = () => { last = null }

    let on = false
    const sync = () => {
      const want = fine.matches && !still.matches
      if (want === on) return
      on = want
      if (on) {
        size()
        window.addEventListener('pointermove', onMove, { passive: true })
        window.addEventListener('scroll', onScroll, { passive: true })
        window.addEventListener('resize', size)
        document.addEventListener('pointerleave', onLeave)
      } else {
        window.removeEventListener('pointermove', onMove)
        window.removeEventListener('scroll', onScroll)
        window.removeEventListener('resize', size)
        document.removeEventListener('pointerleave', onLeave)
        cancelAnimationFrame(frame); frame = 0; lit.clear()
        ctx.clearRect(0, 0, node.width, node.height)
      }
    }
    sync()
    fine.addEventListener('change', sync)
    still.addEventListener('change', sync)
    // Theme switches change the accent.
    const theme = new MutationObserver(() => { color = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || color })
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-theme'] })
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', size)
      document.removeEventListener('pointerleave', onLeave)
      fine.removeEventListener('change', sync); still.removeEventListener('change', sync)
      theme.disconnect(); cancelAnimationFrame(frame)
    }
  }, [])

  return <canvas ref={canvas} className="pixel-trail" aria-hidden="true" />
}
