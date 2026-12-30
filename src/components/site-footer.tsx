import Link from '@/components/turn-link'
import { messageHref } from '@/lib/contact'
import { getT } from '@/lib/i18n/server'
import { PAGES, SOCIALS } from '@/lib/nav'

export async function SiteFooter({ connected }: { connected: boolean }) {
  const { t } = await getT()
  return (
    <footer className="end">
      <div className="pg">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/mark.png" alt="Northbound Web" width={92} height={40} className="foot-mark" loading="lazy" />
        <div className="end-cols">
          <nav aria-label={t('Footer')}>
            {PAGES.map((p) => (
              <Link key={p.href} href={p.href}>
                {t(p.label)}
              </Link>
            ))}
          </nav>
          <div>
            <a href={messageHref()} target="_blank" rel="noopener noreferrer">
              WhatsApp
            </a>
            {SOCIALS.map((s) => (
              <a key={s.href} href={s.href} rel="noopener noreferrer" target="_blank">
                {s.label}
              </a>
            ))}
            {connected && <Link href="/email">{t('Email me')}</Link>}
            {connected && <Link href="/portal">{t('Client login')}</Link>}
          </div>
        </div>
        <p>
          {t('Northbound Web is Che, building websites for small businesses across the UK. The businesses in the model websites are made up.')}{' '}
          <Link href="/terms">{t('Terms')}</Link> <Link href="/privacy">{t('Privacy')}</Link>
        </p>
      </div>
    </footer>
  )
}
