'use client'

import { motion } from 'motion/react'
import { HeroSection } from '@/components/home/hero-section'
import { HomeBackgroundWrapper } from '@/components/home/home-background-wrapper'
import { SuggestionPills } from '@/components/home/suggestion-pills'
import { TerminalChat } from '@/components/home/terminal-chat'
import { APPLE_EASE_OUT_EXPO, APPLE_EASE_OUT_QUART, useHomeMotionPreferences } from './home-motion'

export function HomeView() {
  const { prefersReducedMotion } = useHomeMotionPreferences()

  const revealInitial = prefersReducedMotion ? false : { opacity: 0, y: 6 }
  const revealAnimate = { opacity: 1, y: 0 }

  return (
    <div className="relative min-h-[calc(100vh-120px)] overflow-hidden">
      <HomeBackgroundWrapper />
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_0%,rgb(var(--background))_82%)]"
        style={{ zIndex: 5 }}
      />
      <div
        className="relative mx-auto max-w-7xl px-4 pb-24 pt-8 sm:px-6 lg:px-8 lg:pt-14"
        style={{ zIndex: 10 }}
      >
        <div className="flex flex-col items-start gap-6 lg:flex-row lg:gap-8">
          <div className="flex w-full flex-col items-center lg:w-1/3">
            <HeroSection />
          </div>

          <motion.div
            id="terminal-chat"
            className="w-full flex-1 scroll-mt-24"
            initial={revealInitial}
            animate={revealAnimate}
            transition={
              prefersReducedMotion
                ? { duration: 0 }
                : { duration: 0.4, delay: 0.04, ease: APPLE_EASE_OUT_EXPO }
            }
          >
            <TerminalChat />
            <motion.div
              initial={revealInitial}
              animate={revealAnimate}
              transition={
                prefersReducedMotion
                  ? { duration: 0 }
                  : { duration: 0.45, delay: 0.16, ease: APPLE_EASE_OUT_QUART }
              }
              className={[
                '[&_button]:shadow-none',
                '[&_button]:transition-[transform,box-shadow,background-color,border-color,color]',
                '[&_button]:duration-200',
                '[&_button]:ease-[cubic-bezier(0.25,1,0.5,1)]',
                prefersReducedMotion
                  ? ''
                  : '[&_button:hover]:-translate-y-px [&_button:hover]:shadow-[0_10px_24px_rgba(0,0,0,0.16)] [&_button:active]:scale-[0.97]',
              ].join(' ')}
            >
              <SuggestionPills />
            </motion.div>
          </motion.div>
        </div>
        <section data-unfold aria-labelledby="publication-heading" className="mx-auto mt-14 max-w-3xl border-t border-[rgb(var(--border))] pt-7">
          <h2 id="publication-heading" className="text-sm font-semibold text-[rgb(var(--text-primary))]">Publication</h2>
          <p className="mt-3 text-sm leading-relaxed text-[rgb(var(--text-primary))]">Human–AI Collaboration: A Multidisciplinary Meta-Analysis <span className="text-xs text-[rgb(var(--text-secondary))]">(English translation)</span></p>
          <p className="mt-2 text-xs leading-relaxed text-[rgb(var(--text-secondary))]">Original title: <a className="text-[rgb(var(--accent))] hover:underline" href="https://jabes.ueh.edu.vn/Home/SearchArticle?article_Id=6b00591d-9202-4832-8977-507b4968814d" target="_blank" rel="noopener noreferrer">Cộng tác giữa con người và trí tuệ nhân tạo: Phân tích tổng hợp đa ngành</a></p>
          <p className="mt-2 text-xs leading-relaxed text-[rgb(var(--text-secondary))]">Ngô Minh Vũ, Lê Văn Duy, Nguyễn Thế Huy &amp; Vương Thúy Ngọc · Journal of Asian Business and Economic Studies (JABES), UEH · 37(9), September 2026</p>
        </section>
      </div>
    </div>
  )
}
