import type { Metadata } from 'next'
import { JetBrains_Mono } from 'next/font/google'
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
import { ScrollUnfold } from '@/components/motion/scroll-unfold'
import { PetSaveProvider } from '@/lib/pets/pet-save-provider'
import './globals.css'

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains-mono',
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
      <body className={`${jetbrainsMono.variable} font-mono antialiased`}>
        <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false}>
          <LocaleProvider>
            <PetSaveProvider>
            <LivingBackground />
            <GracieBoot />
            <GracieRouteBar />
            <Header />
            <main className="min-h-screen">
              <PageTransition>{children}</PageTransition>
            </main>
            <VisitorTracker />
            <MysteryBox />
            <SecretHint />
            <GracieCompanion />
            <ScrollUnfold />
          </PetSaveProvider>
          </LocaleProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
