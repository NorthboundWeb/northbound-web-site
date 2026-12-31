import type { Metadata, Viewport } from 'next'
import { Inter, JetBrains_Mono, Special_Gothic, Special_Gothic_Expanded_One } from 'next/font/google'
import { Clock } from '@/components/clock'
import { Curtain } from '@/components/curtain'
import { LangProvider } from '@/components/lang-provider'
import { LANGS, tr } from '@/lib/i18n'
import { getLang } from '@/lib/i18n/server'
import { Intro } from '@/components/intro'
import { PageTurn } from '@/components/page-turn'
import { Pointer } from '@/components/pointer'
import { SwipeBack } from '@/components/swipe-back'
import { bootScript } from '@/lib/boot-scripts'
import { look, nearest, ukNow } from '@/lib/day'
import { site } from '@/lib/site'
import './globals.css'

// The site's own lettering: Special Gothic for reading, and its wide cut for anything that would be painted on a sign.
const gothic = Special_Gothic({ subsets: ['latin', 'latin-ext'], variable: '--nb-gothic', display: 'swap' })
const sign = Special_Gothic_Expanded_One({ subsets: ['latin', 'latin-ext'], weight: '400', variable: '--nb-sign', display: 'swap' })
// Only the client area, the store and a line in the opening still ask for these.
const sans = Inter({ subsets: ['latin'], variable: '--nb-sans', display: 'swap', preload: false })
const mono = JetBrains_Mono({ subsets: ['latin'], weight: ['400', '500'], variable: '--nb-mono', display: 'swap', preload: false })

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: `${site.name} — ${site.tagline}`, template: `%s — ${site.name}` },
  description: site.description,
  openGraph: { type: 'website', locale: 'en_GB', url: site.url, siteName: site.name, title: `${site.name} — ${site.tagline}`, description: site.description },
  twitter: { card: 'summary_large_image', title: `${site.name} — ${site.tagline}`, description: site.description },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, 'max-image-preview': 'large' } },
}

/** The browser's own bars take the colour of the sky. */
export function generateViewport(): Viewport {
  return { width: 'device-width', initialScale: 1, viewportFit: 'cover', colorScheme: 'dark light', themeColor: look(ukNow()).sky[0] }
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = await getLang()
  const htmlLang = LANGS.find((l) => l.code === lang)?.html ?? 'en-GB'
  // Lit for the time it is in the UK right now (lib/day.ts); lib/clock.ts keeps it up to date.
  const now = ukNow()
  const l = look(now)
  const { sky, dark } = l
  const lit = { '--sky-a': sky[0], '--sky-b': sky[1] } as React.CSSProperties
  return (
    <html lang={htmlLang} data-theme={dark ? 'dark' : 'light'} data-light={nearest(l)} style={lit} className={`${gothic.variable} ${sign.variable} ${sans.variable} ${mono.variable}`} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: bootScript }} />
        <Intro />
        <Curtain />
        <SwipeBack />
        <Pointer />
        <LangProvider lang={lang}>
          <Clock first={{ ...now, live: true }} />
          <PageTurn />
          <a className="skip" href="#main">
            {tr(lang, 'Skip to content')}
          </a>
          {children}
        </LangProvider>
      </body>
    </html>
  )
}
