'use client'

import { useHomeMotionPreferences } from '@/components/home/home-motion'

import { AnimatePresence, motion } from 'motion/react'
import { usePathname } from 'next/navigation'
import { useEffect,useState,type PropsWithChildren } from 'react'
import { MotionSeedContext,entrancePose,nextMotionSeed,motionPattern } from './entrance-patterns'
import { easeInOutQuart, easeOutExpo, motionDurations } from './easings'
import { useStoryFlowRoot } from '@/lib/story-flow-store'

// Retain the last choice across client remounts. Server rendering always starts at zero.
let lastClientSeed=0

export function PageTransition({ children }: PropsWithChildren) {
  const routePath = usePathname()
  // In the full-scroll story the URL follows the chapter; keep the story mounted as one page.
  const pathname = useStoryFlowRoot() ?? routePath
  const { prefersReducedMotion: reducedMotion } = useHomeMotionPreferences()

  const [seed,setSeed]=useState(0)
  useEffect(()=>{
    const frame=requestAnimationFrame(()=>{
      lastClientSeed=nextMotionSeed(lastClientSeed)
      setSeed(lastClientSeed)
    })
    return()=>cancelAnimationFrame(frame)
  },[pathname])
  const pose=entrancePose(seed)
  const x=pose.x*.25,y=pose.y*.25

  return (
    <div style={{overflowX:'clip'}}><MotionSeedContext.Provider value={seed}><AnimatePresence initial={false} mode="wait">
      <motion.div data-motion-pattern={motionPattern(seed)} data-motion-path={pathname} data-motion-seed={seed}
        key={pathname}
        initial={reducedMotion ? false : { opacity: 0, x, y }}
        animate={{
          opacity: 1,
          y: 0,
          x: 0,
          transition: {
            duration: reducedMotion ? motionDurations.instant : motionDurations.standard,
            ease: easeOutExpo,
          },
        }}
        exit={
          reducedMotion
            ? { opacity: 1, x: 0, y: 0 }
            : {
                opacity: 0,
                x: 0,
                y: 0,
                transition: {
                  duration: motionDurations.exit,
                  ease: easeInOutQuart,
                },
              }
        }
        style={{ willChange: reducedMotion ? 'auto' : 'transform, opacity' }}
      >
        {children}
      </motion.div>
    </AnimatePresence></MotionSeedContext.Provider></div>
  )
}
