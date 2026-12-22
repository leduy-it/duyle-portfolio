'use client'

import type { ChatSource } from '@/lib/chat/sources'

import { ChatFollowUps, StopIcon } from '@/components/chat/follow-ups'
import { hasAnswer } from '@/lib/chat/followups'
import { ChatReplyText, ChatReplyCards } from '@/components/chat/rich-message'
import { readChatSession, saveChatSession } from '@/lib/chat/session'
import { CompanionIcon } from './companion-icon'
import Link from 'next/link'
import { chatTrackingPayload, trackingHeaders } from '@/lib/tracking/chat-client'
import { trackAction } from '@/lib/tracking/action-client'
import { usePathname, useRouter } from 'next/navigation'
import { useStoryFlowRoot } from '@/lib/story-flow-store'
import { useEffect, useRef, useState } from 'react'
import { useLocale } from '@/lib/i18n'
import { consumeChatStream } from '@/lib/chat/stream'
import { chatRequestTurns, stageChatHandoff, type ChatTurn } from '@/lib/chat/handoff'
import { useHomeMotionPreferences } from '@/components/home/home-motion'
import { usePetSave } from '@/lib/pets/pet-save-provider'
import { useCompanionPreference } from '@/lib/pets/companion-preference'
import { GracieSprite, type GraciePose } from './gracie-sprite'
import { GracieForms } from './gracie-forms'
import { prepareWay } from '@/lib/chat/ways'
import { gracieRoot } from '@/components/motion/gracie-level'
import './gracie.css'
import { CompanionDiscovery } from './companion-discovery'
import { useCompanionSelection } from '@/lib/pets/companion-selection'
import { chatResponseError, chatErrorMessage } from '@/lib/chat/errors'

export function GracieCompanion() {
  const companion = useCompanionSelection()
  const routePath = usePathname()
  // Inside the one-page story the URL follows the chapter; for Gracie that is still the same page.
  const pathname = useStoryFlowRoot() ?? routePath
  const router = useRouter()
  const { locale } = useLocale()
  const { visible, setVisible } = useCompanionPreference()
  const { prefersReducedMotion } = useHomeMotionPreferences()
  const { save } = usePetSave()
  const stage = save.pets.find((pet) => pet.species === 'gracie')?.stage ?? 0
  const vi = locale === 'vi'
  const [hasConversation, setHasConversation] = useState(false)
  const [open, setOpen] = useState(false)
  const [turns, setTurns] = useState<ChatTurn[]>([])
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [position, setPosition] = useState<{ x: number; y: number } | null>(null)
  const [dragPose, setDragPose] = useState<GraciePose | null>(null)
  const drag = useRef<{ x: number; y: number; left: number; top: number; moved: boolean } | null>(
    null
  )
  const suppressClick = useRef(false)
  const [pose, setPose] = useState<GraciePose>('idle')
  const root = useRef<HTMLDivElement>(null)
  const launcher = useRef<HTMLButtonElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const logRef = useRef<HTMLDivElement>(null)
  const controller = useRef<AbortController | null>(null)
  const turnsRef = useRef<ChatTurn[]>([])
  const beforeRequest = useRef<ChatTurn[]>([])
  const pendingText = useRef('')
  const requestId = useRef(0)
  const lastClick = useRef(0)
  const previousPath = useRef(pathname)

  function updateTurns(next: ChatTurn[]) {
    turnsRef.current = next
    setTurns(next)
  }

  useEffect(
    () => () => {
      controller.current?.abort()
    },
    []
  )

  useEffect(() => {
    if (!open) return
    inputRef.current?.focus({ preventScroll: true })
    function dismiss(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false)
        launcher.current?.focus()
      }
    }
    function outside(event: PointerEvent) {
      if (root.current && !root.current.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('keydown', dismiss)
    document.addEventListener('pointerdown', outside)
    return () => {
      document.removeEventListener('keydown', dismiss)
      document.removeEventListener('pointerdown', outside)
    }
  }, [open])

  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight
  }, [turns, busy])

  useEffect(() => {
    const clamp = (p: { x: number; y: number }) => ({
      x: Math.max(8, Math.min(innerWidth - 110, p.x)),
      y: Math.max(8, Math.min(innerHeight - 155, p.y)),
    })
    try {
      const raw = JSON.parse(localStorage.getItem('gracie.position.v1') || 'null')
      if (raw && Number.isFinite(raw.x) && Number.isFinite(raw.y)) setPosition(clamp(raw))
    } catch {}
    const resize = () => setPosition((p) => (p ? clamp(p) : p))
    window.addEventListener('resize', resize)
    return () => window.removeEventListener('resize', resize)
  }, [])
  useEffect(() => {
    if (pose === 'idle' || busy) return
    // She nods off sitting up, then flops onto her back and sleeps.
    const [next, wait]: [GraciePose, number] = pose === 'doze' ? ['sleep', 5760] : ['idle', pose === 'sleep' ? 12320 : pose === 'rest' ? 5000 : 2400]
    if (pose === 'doze') new Image().src = `${gracieRoot()}/motion/sleep.webp`
    const timer = setTimeout(() => setPose(next), wait)
    return () => clearTimeout(timer)
  }, [pose, busy])

  useEffect(() => {
    if (open || busy || dragPose || !visible || prefersReducedMotion) return
    const timer = setInterval(() => {
      if (!document.hidden) setPose(Math.random() < .35 ? (companion.pet.id === 'bunny' ? 'doze' : 'sleep') : 'rest')
    }, 38000)
    return () => clearInterval(timer)
  }, [open, busy, dragPose, visible, prefersReducedMotion, companion.pet.id])

  function fullChat() {
    trackAction('chat_open','pet:full-chat')
    const latest = !open && !busy ? readChatSession() : null
    const draft = latest?.draft ?? (busy ? pendingText.current : input)
    const history = latest?.messages ?? (busy ? beforeRequest.current : turnsRef.current)
    requestId.current += 1
    controller.current?.abort()
    setBusy(false)
    setPose('idle')
    updateTurns(history)
    saveChatSession({messages:history,draft})
    stageChatHandoff({ messages: history, draft })
    setInput('')
    setOpen(false)
    if (pathname !== '/') router.push('/#terminal-chat')
    else
      document.getElementById('terminal-chat')?.scrollIntoView({
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
        block: 'center',
      })
  }

  function activate() {
    if (suppressClick.current) {
      suppressClick.current = false
      return
    }
    const now = performance.now()
    if (now - lastClick.current < 300 && lastClick.current > 0) {
      lastClick.current = 0
      fullChat()
      return
    }
    lastClick.current = now
    if (!open && !busy) { const latest = readChatSession(); if (latest) { updateTurns(latest.messages); setInput(latest.draft) } }
    if (!open) trackAction('chat_open','pet:quick-chat')
    setOpen((value) => !value)
    if (!busy) setPose('greeting')
  }

  /** Keep what is already written. If nothing is, hand the question back. */
  function stop() {
    if (!busy) return
    requestId.current += 1
    controller.current?.abort()
    const written = turnsRef.current, last = written.at(-1)
    if (last?.role === 'assistant' && hasAnswer(last.content)) {
      updateTurns([...written.slice(0, -1), { ...last, content: `${last.content.trimEnd()}…` }])
    } else {
      updateTurns(beforeRequest.current)
      setInput(pendingText.current)
    }
    pendingText.current = ''
    setBusy(false)
    setPose('ready')
  }

  async function send(question = input) {
    const text = question.trim()
    if (!text || busy) return
    const id = ++requestId.current
    const previous = turnsRef.current
    beforeRequest.current = previous
    pendingText.current = text
    const history: ChatTurn[] = [...previous, { role: 'user' as const, content: text }].slice(-30)
    updateTurns([...history, { role: 'assistant', content: '' }])
    setInput('')
    setError('')
    setBusy(true)
    setPose('thinking')
    prepareWay()
    controller.current = new AbortController()
    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: trackingHeaders(),
        body: JSON.stringify({ ...chatTrackingPayload(), messages: chatRequestTurns(history), stream: true }),
        signal: controller.current.signal,
      })
      if (!response.ok) throw await chatResponseError(response)
      if (!response.body) throw new Error('unavailable')
      let replySources: ChatSource[] = []
      // Paint at most once per frame: tokens can arrive faster than the screen refreshes.
      let pending: string | null = null
      let frame = 0
      const paint = () => {
        frame = 0
        if (pending === null || requestId.current !== id) return
        const content = pending
        pending = null
        updateTurns([...history, { role: 'assistant', content, sources: replySources }])
      }
      const finalText = await consumeChatStream(response.body, (content) => {
        if (requestId.current !== id) return
        pending = content
        if (!frame) frame = requestAnimationFrame(paint)
      }, sources => { replySources = sources })
      if (frame) cancelAnimationFrame(frame)
      if (requestId.current === id && finalText) updateTurns([...history, { role: 'assistant', content: finalText, sources: replySources }])
      if (requestId.current === id) setPose('ready')
    } catch (error) {
      if (requestId.current !== id) return
      updateTurns(previous)
      setInput(text)
      setError(chatErrorMessage(error, vi))
      setPose('error')
    } finally {
      if (requestId.current === id) {
        setBusy(false)
        pendingText.current = ''
      }
    }
  }

  useEffect(() => {
    setHasConversation(!!readChatSession()?.messages.length)
    if (previousPath.current !== pathname) {
      previousPath.current = pathname
      setOpen(false)
    }
  }, [pathname])
  useEffect(() => {
    if (open && !busy && (turns.length || input.trim())) {
      saveChatSession({messages:turns,draft:input})
      setHasConversation(turns.length > 0)
    }
  }, [turns,input,open,busy])
  function navigate(newTab = false) { saveChatSession({messages:turnsRef.current,draft:input}); if (!newTab) setOpen(false) }

  if (!visible || pathname.startsWith('/admin')) return null

  return (
    <div
      ref={root}
      className="gracie-companion"
      data-open={open}
      style={
        position && !open
          ? { left: position.x, top: position.y, right: 'auto', bottom: 'auto' }
          : undefined
      }
    >
      <CompanionDiscovery enabled={!open && !busy && pathname !== '/pets'} vi={vi} current={companion.pet.id} />
      {!open && pathname !== '/' && hasConversation && <aside className="gracie-return-hint" aria-label={vi ? 'Quay lại trò chuyện' : 'Return to conversation'}><span>{vi ? 'Nhấp đúp pet để quay lại chat' : 'Double-click your pet to return to chat'}</span><button type="button" onClick={fullChat}>{vi ? 'Quay lại chat' : 'Resume chat'} ↗</button></aside>}
      {open && (
        <section
          id="gracie-chat"
          role="dialog"
          aria-label={vi ? 'Chat nhanh với Gracie' : 'Quick chat with Gracie'}
          className="gracie-chat"
        >
          <header className="gracie-chat-header">
            <div>
              <span className="gracie-kicker">
                <i /> {companion.name.toUpperCase()}.OS
              </span>
              <h2>{vi ? `${companion.name}, chuyện lớn.` : `${companion.name}. Big opinions.`}</h2>
            </div>
            {companion.pet.id === 'bunny' && <GracieForms vi={vi} />}
            <button
              type="button"
              onClick={() => {
                setOpen(false)
                launcher.current?.focus()
              }}
              aria-label={vi ? 'Đóng chat' : 'Close chat'}
              data-track="pet:close-chat" className="gracie-close"
            >
              ×
            </button>
          </header>
          <div
            className="gracie-chat-log"
            ref={logRef}
            role="log"
            aria-live="polite"
            aria-relevant="additions text"
          >
            {turns.length === 0 && (
              <div className="gracie-welcome">
                <span className="gracie-wave">✦</span>
                <p>
                  {vi
                    ? `Mình là ${companion.name}, trợ lý kiêm đội hóng chuyện của Duy.`
                    : `I’m ${companion.name}, Michael’s sidekick and unofficial gossip filter.`}
                </p>
                <small>
                  {vi
                    ? 'Hỏi về công việc, phim ảnh, hoặc thử cà khịa một câu.'
                    : 'Ask about his work, his cinema wall, or bring a little banter.'}
                </small>
                <div className="gracie-suggestions">
                  {(vi
                    ? ['Duy làm gì?', 'Có mấy người yêu?']
                    : ['What does Michael build?', 'Any dating lore?']
                  ).map((text) => (
                    <button
                      type="button"
                      key={text}
                      onClick={() => {
                        setInput(text)
                        inputRef.current?.focus()
                      }}
                    >
                      {text} ↗
                    </button>
                  ))}
                </div>
              </div>
            )}
            {turns.map((turn, i) => (
              <div key={i} className={`gracie-message gracie-message-${turn.role}`}>
                {turn.content ? (
                  turn.role === 'user' ? turn.content : <><ChatReplyText sources={turn.sources} text={turn.content.replace(/^\[(?:Michael's agent|Duy's agent|trợ lí của Duy)\]\s*/i, '')} onNavigate={navigate} writing={busy && i === turns.length - 1} still={prefersReducedMotion} /><ChatReplyCards text={turn.content} question={turns.slice(0,i).reverse().find(t => t.role === 'user')?.content} vi={vi} streaming={busy && i === turns.length-1} onNavigate={navigate} /></>
                ) : (
                  <span className="gracie-typing" aria-label={vi ? 'Đang nghĩ' : 'Thinking'}>
                    <i />
                    <i />
                    <i />
                  </span>
                )}
              </div>
            ))}
            {!busy && !error && turns.at(-1)?.role === 'assistant' && (
              <ChatFollowUps asked={turns.filter(turn => turn.role === 'user').map(turn => turn.content)} vi={vi} onAsk={question => void send(question)} />
            )}
          </div>
          {error && (
            <p role="alert" className="gracie-error">
              {error}
            </p>
          )}
          <p className="px-4 text-[10px] leading-relaxed opacity-70" data-chat-storage-notice>{vi ? 'Hội thoại được lưu để Duy xem lại. Đừng gửi thông tin nhạy cảm.' : 'Conversations are saved for Michael to review. Please avoid sensitive information.'}</p>
          <form
            className="gracie-form"
            onSubmit={(event) => {
              event.preventDefault()
              if (busy) stop()
              else void send()
            }}
          >
            <label className="sr-only" htmlFor="gracie-input">
              {vi ? 'Tin nhắn' : 'Message'}
            </label>
            <textarea
              id="gracie-input"
              ref={inputRef}
              rows={2}
              maxLength={2000}
              value={input}
              disabled={busy}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                  event.preventDefault()
                  void send()
                }
              }}
              placeholder={vi ? 'Nói gì vui vui đi…' : 'Say something interesting…'}
            />
            <button
              data-track="pet:send-chat" type="submit"
              disabled={!busy && !input.trim()}
              aria-label={busy ? (vi ? 'Dừng trả lời' : 'Stop reply') : vi ? 'Gửi tin nhắn' : 'Send message'}
            >
              {busy ? <StopIcon /> : '↑'}
            </button>
          </form>
          <footer className="gracie-chat-footer">
            <button type="button" onClick={fullChat}>
              {vi ? 'Mở terminal' : 'Open full chat'} ↗
            </button>
            <Link href="/pets" onClick={() => setOpen(false)}>
              {vi ? 'Ghé trại pet' : 'Visit the hatchery'} <span>✦</span>
            </Link>
          </footer>
        </section>
      )}
      <div className="gracie-launcher-row">
        <button
          type="button"
          data-track="pet:hide" className="gracie-hide tap-zone"
          onClick={() => {
            setOpen(false)
            setVisible(false)
          }}
          aria-label={
            vi
              ? `Ẩn ${companion.name}. Bật lại bằng nút pet trên thanh menu.`
              : `Hide ${companion.name}. Show again with the pet switch in the header.`
          }
          title={vi ? `Ẩn ${companion.name}` : `Hide ${companion.name}`}
        >
          <CompanionIcon hidden />
        </button>
        <span className="gracie-hint" role="tooltip" id="gracie-hint">
          {vi
            ? 'Kéo để di chuyển · chạm chat · nhấp đúp mở terminal'
            : 'Drag to move · tap to chat · double-click for terminal'}
        </span>
        <button
          ref={launcher}
          type="button"
          data-track="pet:launcher" className="gracie-launcher"
          onClick={activate}
          onPointerDown={(event) => {
            if (event.button !== 0) return
            const rect = root.current!.getBoundingClientRect()
            drag.current = {
              x: event.clientX,
              y: event.clientY,
              left: rect.left,
              top: rect.top,
              moved: false,
            }
            event.currentTarget.setPointerCapture(event.pointerId)
          }}
          onPointerMove={(event) => {
            const d = drag.current
            if (!d) return
            const dx = event.clientX - d.x,
              dy = event.clientY - d.y
            if (!d.moved && Math.hypot(dx, dy) < 6) return
            d.moved = true
            suppressClick.current = true
            setOpen(false)
            setDragPose(dx < 0 ? 'left' : 'right')
            setPosition({
              x: Math.max(8, Math.min(innerWidth - 110, d.left + dx)),
              y: Math.max(8, Math.min(innerHeight - 155, d.top + dy)),
            })
          }}
          onPointerUp={() => {
            if (drag.current?.moved && position)
              try {
                localStorage.setItem('gracie.position.v1', JSON.stringify(position))
              } catch {}
            drag.current = null
            setDragPose(null)
          }}
          onPointerCancel={() => {
            drag.current = null
            setDragPose(null)
          }}
          onLostPointerCapture={() => {
            drag.current = null
            setDragPose(null)
          }}
          aria-label={
            vi ? `${companion.name} — mở chat nhanh` : `${companion.name} — open quick chat`
          }
          aria-expanded={open}
          aria-controls="gracie-chat"
          aria-describedby="gracie-hint"
        >
          <GracieSprite
            pet={companion.pet.id}
            file={companion.file}
            stage={stage}
            pose={dragPose || (busy ? (turns.at(-1)?.content ? 'waiting' : 'thinking') : open && pose === 'idle' ? 'waiting' : pose)}
            reducedMotion={prefersReducedMotion}
          />
          <span className="gracie-name">
            <i /> {companion.name}
          </span>
        </button>
      </div>
    </div>
  )
}
