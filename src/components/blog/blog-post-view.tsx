'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useMemo, useRef, useSyncExternalStore } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { useLocale } from '@/lib/i18n'
import { pickLocalized } from '@/lib/i18n'
import { parseInline, parsePost } from './parse-post'
import { PostBody } from './post-body'
import { PostContents } from './post-contents'
import { PostInline } from './post-inline'
import type { BlogPost } from './types'
import './blog-post.css'

interface Props {
  post: BlogPost
  prevPost: BlogPost | null
  nextPost: BlogPost | null
}

const EASE_OUT_EXPO = [0.16, 1, 0.3, 1] as const
const HERO_TRANSITION = {
  duration: 0.52,
  ease: EASE_OUT_EXPO,
}

function formatDate(dateStr: string, locale: string): string {
  // The date has no time, so it is read and shown in UTC. Otherwise it can move by a day.
  return new Date(dateStr).toLocaleDateString(locale === 'vi' ? 'vi-VN' : 'en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  })
}

export function BlogPostView({ post, prevPost, nextPost }: Props) {
  const { locale, t } = useLocale()
  const shouldReduceMotion = useReducedMotion()
  const hasHydrated = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  )
  const proseRef = useRef<HTMLDivElement>(null)

  const title = pickLocalized(post as unknown as Record<string, unknown>, 'title', locale)
  const content = pickLocalized(post as unknown as Record<string, unknown>, 'content', locale)
  const imageAlt = pickLocalized(post as unknown as Record<string, unknown>, 'imageAlt', locale) || title

  const blocks = useMemo(() => parsePost(content, post.references?.length), [content, post.references])
  const reader = (locale === 'vi' && post.reader_vi) || post.reader_en
  const takeaways = (locale === 'vi' && post.key_takeaways_vi?.length ? post.key_takeaways_vi : post.key_takeaways_en) ?? []

  useEffect(() => {
    if (shouldReduceMotion) return

    const prose = proseRef.current
    if (!prose) return

    const nodes = Array.from(
      prose.querySelectorAll<HTMLElement>('[data-prose-reveal]')
    )
    if (nodes.length === 0) return

    const revealed = new WeakSet<HTMLElement>()
    const viewportCutoff = window.innerHeight * 0.92

    const animateNode = (node: HTMLElement, delay: number) => {
      if (revealed.has(node)) return
      revealed.add(node)

      const animation = node.animate(
        [
          { opacity: 0, transform: 'translateY(16px)' },
          { opacity: 1, transform: 'translateY(0px)' },
        ],
        {
          duration: 520,
          delay,
          easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
          fill: 'forwards',
        }
      )

      animation.addEventListener(
        'finish',
        () => {
          node.style.opacity = ''
          node.style.transform = ''
        },
        { once: true }
      )
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const visibleEntries = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => {
            const aIndex = Number((a.target as HTMLElement).dataset.revealIndex ?? 0)
            const bIndex = Number((b.target as HTMLElement).dataset.revealIndex ?? 0)
            return aIndex - bIndex
          })

        // A jump from the contents list, or a fast scroll, passes blocks without showing them.
        // Everything above the first visible block is shown at once, so nothing stays hidden behind the reader.
        const firstVisible = nodes.indexOf(visibleEntries[0]?.target as HTMLElement)
        for (const node of nodes.slice(0, Math.max(0, firstVisible))) {
          if (revealed.has(node)) continue
          revealed.add(node)
          observer.unobserve(node)
          node.style.opacity = ''
          node.style.transform = ''
        }

        visibleEntries.forEach((entry, batchIndex) => {
          const node = entry.target as HTMLElement
          observer.unobserve(node)
          animateNode(node, batchIndex * 60)
        })
      },
      {
        rootMargin: '0px 0px -12% 0px',
        // Low enough for a block that is much taller than the screen.
        threshold: 0.05,
      }
    )

    for (const node of nodes) {
      const rect = node.getBoundingClientRect()
      if (rect.top > viewportCutoff) {
        node.style.opacity = '0'
        node.style.transform = 'translateY(16px)'
        observer.observe(node)
      } else {
        revealed.add(node)
      }
    }

    return () => {
      observer.disconnect()
      for (const node of nodes) {
        node.style.opacity = ''
        node.style.transform = ''
      }
    }
  }, [blocks, shouldReduceMotion])

  return (
    <main className="min-h-screen bg-[rgb(var(--background))]">
      <div className="mx-auto max-w-[1440px] px-5 py-8 sm:px-8 sm:py-12 md:py-16 lg:px-12">
        {/* Article column — narrow for readability */}
        <div className="mx-auto max-w-3xl">
          {/* Breadcrumbs */}
          <motion.nav
            className="mb-8 flex flex-wrap items-center gap-2 font-mono text-xs text-[rgb(var(--text-muted))]"
            initial={shouldReduceMotion ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={HERO_TRANSITION}
          >
            <Link
              href="/blog"
              className="tap-zone-y inline-flex items-center gap-1 text-[rgb(var(--accent))] transition-colors duration-200 hover:text-[rgb(var(--accent-hover))]"
            >
              <motion.span
                className="inline-flex items-center gap-1"
                whileHover={shouldReduceMotion ? undefined : { y: -4 }}
                whileTap={shouldReduceMotion ? undefined : { scale: 0.96 }}
                transition={{
                  type: 'spring',
                  stiffness: 140,
                  damping: 22,
                }}
              >
                <span>←</span>
                <span>{t('blog.cdBack')}</span>
              </motion.span>
            </Link>
            <span aria-hidden>·</span>
            <span>{formatDate(post.date, locale)}</span>
            {post.readingMinutes ? (
              <>
                <span aria-hidden>·</span>
                <span>{post.readingMinutes} {t('blog.minRead')}</span>
              </>
            ) : null}
          </motion.nav>

          <article>
            <motion.div
              className="mb-3 flex flex-wrap items-center gap-3 font-mono text-xs text-[rgb(var(--text-muted))]"
              initial={shouldReduceMotion ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                ...HERO_TRANSITION,
                delay: shouldReduceMotion ? 0 : 0.06,
              }}
            >
              {post.tags?.length ? (
                <span className="flex flex-wrap gap-2">
                  {post.tags.map((tag) => (
                    <motion.span
                      key={tag}
                      className="inline-flex text-[rgb(var(--accent))]"
                      whileHover={shouldReduceMotion ? undefined : { y: -4 }}
                      whileTap={shouldReduceMotion ? undefined : { scale: 0.96 }}
                      transition={{
                        type: 'spring',
                        stiffness: 140,
                        damping: 22,
                      }}
                    >
                      #{tag}
                    </motion.span>
                  ))}
                </span>
              ) : null}
            </motion.div>

            <motion.h1
              className={`${reader ? 'mb-4' : 'mb-6'} text-3xl font-bold leading-tight text-[rgb(var(--text-primary))] sm:text-4xl`}
              style={{ textShadow: '2px 2px 0 rgb(var(--accent) / 0.12)' }}
              initial={shouldReduceMotion ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                ...HERO_TRANSITION,
                delay: shouldReduceMotion ? 0 : 0.12,
              }}
            >
              {title}
            </motion.h1>

            {reader ? (
              <motion.p
                className="mb-8 max-w-[62ch] text-base leading-relaxed text-[rgb(var(--text-secondary))] sm:text-lg"
                initial={shouldReduceMotion ? false : { opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  ...HERO_TRANSITION,
                  delay: shouldReduceMotion ? 0 : 0.15,
                }}
              >
                <PostInline content={parseInline(reader)} />
              </motion.p>
            ) : null}

            {post.image && (
              <motion.div
                className="relative mb-10 aspect-[16/9] overflow-hidden rounded-2xl border border-[rgb(var(--border))]"
                style={{
                  boxShadow: '0 0 80px -20px rgb(var(--accent) / 0.25)',
                }}
                initial={shouldReduceMotion ? false : { opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  ...HERO_TRANSITION,
                  delay: shouldReduceMotion ? 0 : 0.18,
                }}
              >
                <Image
                  src={post.image}
                  alt={imageAlt}
                  fill
                  className="object-cover"
                  sizes="(max-width: 768px) 100vw, 768px"
                  priority
                />
                {hasHydrated && !shouldReduceMotion ? (
                  <motion.div
                    className="pointer-events-none absolute inset-0"
                    initial={{ opacity: 1 }}
                    animate={{ opacity: 0 }}
                    transition={{
                      duration: 0.7,
                      ease: EASE_OUT_EXPO,
                    }}
                  >
                    <Image
                      src={post.image}
                      alt=""
                      fill
                      aria-hidden="true"
                      className="scale-[1.02] object-cover blur-[8px]"
                      sizes="(max-width: 768px) 100vw, 768px"
                    />
                  </motion.div>
                ) : null}
              </motion.div>
            )}

            {/* Key Takeaways callout — appears above the body when present */}
            {takeaways.length > 0 && (
              <motion.aside
                className="mb-8 rounded-2xl border border-[rgb(var(--accent)/0.35)] bg-[rgb(var(--surface-card)/0.6)] p-5 sm:p-6 backdrop-blur-md"
                style={{
                  boxShadow: 'inset 0 1px 0 rgb(255 255 255 / 0.04), 0 0 60px -24px rgb(var(--accent) / 0.4)',
                }}
                initial={shouldReduceMotion ? false : { opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  ...HERO_TRANSITION,
                  delay: shouldReduceMotion ? 0 : 0.22,
                }}
              >
                <p className="mb-3 font-mono text-xs uppercase tracking-[0.2em] text-[rgb(var(--accent))]">
                  {t('blog.takeaways')}
                </p>
                <ul className="space-y-3 text-[0.9375rem] leading-relaxed text-[rgb(var(--text-secondary))] sm:text-base">
                  {takeaways.map((item, i) => (
                    <li key={i} className="measure flex gap-3">
                      <span aria-hidden className="mt-2 inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-[rgb(var(--accent))]" />
                      <span><PostInline content={parseInline(item)} /></span>
                    </li>
                  ))}
                </ul>
              </motion.aside>
            )}

            <PostContents blocks={blocks} label={t('blog.contents')} />

            <div ref={proseRef} className="post-body">
              <PostBody post={post} blocks={blocks} locale={locale} t={t} />
            </div>
          </article>

          {/* Divider + next/prev navigation */}
          <div className="mt-16 border-t border-[rgb(var(--border))] pt-8">
            <div className="flex items-center justify-between gap-4 font-mono text-sm">
              {prevPost ? (
                <Link
                  href={`/blog/${prevPost.slug}`}
                  className="group flex max-w-[45%] flex-col gap-1 text-[rgb(var(--text-muted))] transition-colors duration-200 hover:text-[rgb(var(--accent))]"
                >
                  <motion.div
                    className="flex flex-col gap-1"
                    whileHover={shouldReduceMotion ? undefined : { y: -4 }}
                    whileTap={shouldReduceMotion ? undefined : { scale: 0.96 }}
                    transition={{
                      type: 'spring',
                      stiffness: 140,
                      damping: 22,
                    }}
                  >
                    <span className="text-xs uppercase tracking-wider">{t('blog.prev')}</span>
                    <span className="line-clamp-2 text-xs leading-snug text-[rgb(var(--text-secondary))] group-hover:text-[rgb(var(--accent))]">
                      {pickLocalized(prevPost as unknown as Record<string, unknown>, 'title', locale)}
                    </span>
                  </motion.div>
                </Link>
              ) : (
                <div />
              )}

              {nextPost ? (
                <Link
                  href={`/blog/${nextPost.slug}`}
                  className="group flex max-w-[45%] flex-col items-end gap-1 text-right text-[rgb(var(--text-muted))] transition-colors duration-200 hover:text-[rgb(var(--accent))]"
                >
                  <motion.div
                    className="flex flex-col gap-1"
                    whileHover={shouldReduceMotion ? undefined : { y: -4 }}
                    whileTap={shouldReduceMotion ? undefined : { scale: 0.96 }}
                    transition={{
                      type: 'spring',
                      stiffness: 140,
                      damping: 22,
                    }}
                  >
                    <span className="text-xs uppercase tracking-wider">{t('blog.next')}</span>
                    <span className="line-clamp-2 text-xs leading-snug text-[rgb(var(--text-secondary))] group-hover:text-[rgb(var(--accent))]">
                      {pickLocalized(nextPost as unknown as Record<string, unknown>, 'title', locale)}
                    </span>
                  </motion.div>
                </Link>
              ) : (
                <div />
              )}
            </div>
          </div>

          {/* Back link */}
          <div className="mt-8 font-mono text-xs text-[rgb(var(--text-muted))]">
            <Link
              href="/blog"
              className="tap-zone-y transition-colors hover:text-[rgb(var(--accent))]"
            >
              <motion.span
                className="inline-flex"
                whileHover={shouldReduceMotion ? undefined : { y: -4 }}
                whileTap={shouldReduceMotion ? undefined : { scale: 0.96 }}
                transition={{
                  type: 'spring',
                  stiffness: 140,
                  damping: 22,
                }}
              >
                {t('blog.backAll')}
              </motion.span>
            </Link>
          </div>
        </div>
      </div>
    </main>
  )
}
