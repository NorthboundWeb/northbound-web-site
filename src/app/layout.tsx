import type { Metadata, Viewport } from 'next'
import { Inter, JetBrains_Mono, Sofia_Sans, Sofia_Sans_Extra_Condensed } from 'next/font/google'
import { Curtain } from '@/components/curtain'
import { LangProvider } from '@/components/lang-provider'
import { LANGS, tr } from '@/lib/i18n'
import { getLang } from '@/lib/i18n/server'
import { Intro } from '@/components/intro'
import { PageTurn } from '@/components/page-turn'
import { Pointer } from '@/components/pointer'
import { SwipeBack } from '@/components/swipe-back'
import { bootScript } from '@/lib/boot-scripts'
import { site } from '@/lib/site'
import './globals.css'

// The site's own lettering: Sofia Sans for reading, and its tall narrow cut at its heaviest for anything said loudly.
const gothic = Sofia_Sans({ subsets: ['latin', 'latin-ext'], variable: '--nb-text', display: 'swap' })
const sign = Sofia_Sans_Extra_Condensed({ subsets: ['latin', 'latin-ext'], weight: '900', variable: '--nb-sign', display: 'swap' })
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

export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', colorScheme: 'light dark', themeColor: '#c9decf' }

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = await getLang()
  const htmlLang = LANGS.find((l) => l.code === lang)?.html ?? 'en-GB'
  return (
    <html lang={htmlLang} data-theme="light" className={`${gothic.variable} ${sign.variable} ${sans.variable} ${mono.variable}`} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: bootScript }} />
        <Intro />
        <Curtain />
        <SwipeBack />
        <Pointer />
        <LangProvider lang={lang}>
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
