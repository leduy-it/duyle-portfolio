'use client'

import { followUps } from '@/lib/chat/followups'

/** Questions that lead on from the newest answer. */
export function ChatFollowUps({ asked, vi, onAsk }: { asked: string[]; vi: boolean; onAsk: (question: string) => void }) {
  const questions = followUps(asked)
  if (!questions.length) return null
  return (
    <div className="chat-next" role="group" aria-label={vi ? 'Hỏi tiếp' : 'Ask next'}>
      {questions.map(question => (
        <button type="button" key={question} data-track="chat:follow-up" onClick={() => onAsk(question)}>{question}</button>
      ))}
    </div>
  )
}

export const StopIcon = () => <span className="chat-stop" aria-hidden="true" />
