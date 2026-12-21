import type { Metadata } from 'next'
import { JetBrains_Mono, VT323 } from 'next/font/google'
import { ThemeProvider } from '@/components/theme-provider'
import { LocaleProvider } from '@/lib/i18n'
import { Header } from '@/components/header'
import { PageTransition } from '@/components/motion'
import { VisitorTracker } from '@/components/visitor-tracker'
import { SecretHint } from '@/components/secret-hint'
import { MysteryBox } from '@/components/mystery-box'
import { GracieCompanion } from '@/components/pets/gracie-companion'
import { GracieBoot, GracieRouteBar } from '@/components/motion/gracie-loader'
import { LivingBackground } from '@/components/motion/living-background'
import { PixelTrail } from '@/components/motion/pixel-trail'
import { ScrollUnfold } from '@/components/motion/scroll-unfold'
import { TerminalIntro, TERMINAL_INTRO_SCRIPT } from '@/components/story/terminal-intro'
import { StoryBridge } from '@/components/story/story-bridge'
import { BackToTop } from '@/components/story/back-to-top'
import { CompanionDodge } from '@/components/motion/companion-dodge'
import { PetSaveProvider } from '@/lib/pets/pet-save-provider'
import './globals.css'
import './pixel-type.css'

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains-mono',
})

// Pixel face for display text and labels only; covers Vietnamese diacritics.
const pixelFont = VT323({
  weight: '400',
  subsets: ['latin', 'vietnamese'],
  variable: '--font-pixel',
  display: 'swap',
})

import { buildMetadataOg } from '@/lib/og-meta'

export const metadata: Metadata = {
  metadataBase: new URL("https://duyle.me"),
  ...buildMetadataOg({
  title: 'Duy Le — AI Engineer | Lê Văn Duy (duyle)',
  description: 'Portfolio of Duy Le (Lê Văn Duy), also known as Michael Le and duyle: AI engineering, document understanding, OCR and LLM agents.',
  route: 'home',
  }),
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: TERMINAL_INTRO_SCRIPT }} />
      </head>
      <body className={`${jetbrainsMono.variable} ${pixelFont.variable} font-mono antialiased`}>
        <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false}>
          <LocaleProvider>
            <PetSaveProvider>
            <LivingBackground />
            <PixelTrail />
            <TerminalIntro />
            <GracieBoot />
            <GracieRouteBar />
            <Header />
            <main id="site-main" className="min-h-screen">
              <PageTransition>{children}</PageTransition>
              <StoryBridge />
            </main>
            <BackToTop />
            <VisitorTracker />
            <MysteryBox />
            <SecretHint />
            <GracieCompanion />
            <ScrollUnfold />
            <CompanionDodge />
          </PetSaveProvider>
          </LocaleProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
