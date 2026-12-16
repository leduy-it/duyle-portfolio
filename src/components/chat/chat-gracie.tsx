'use client'
import './chat-activity.css'

export type ChatGracieMode = 'thinking' | 'writing'

/** Small pixel Gracie for the terminal chat. One 4-frame strip per mode, stepped by CSS only. */
export function ChatGracie({ mode, still = false }: { mode: ChatGracieMode; still?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className="chat-gracie"
      data-mode={mode}
      data-still={still ? 'true' : undefined}
    />
  )
}
