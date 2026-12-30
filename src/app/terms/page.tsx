import type { Metadata } from 'next'
import Link from '@/components/turn-link'
import { PageShell } from '@/components/page-shell'
import { BANK_DETAILS } from '@/lib/contact'
import { LANGS } from '@/lib/i18n'
import { getT } from '@/lib/i18n/server'
import { commercialTerms, managementTerms } from '@/lib/services'

export const metadata: Metadata = { title: 'Terms' }

/** Change this whenever the terms change. */
const UPDATED = '2026-12-29T12:00:00Z'

/*
  Built from the same wording as the services page (src/lib/services.ts), so the
  terms here can never drift from what is shown next to the prices. Edit the
  terms there, not here.
*/
export default async function TermsPage() {
  const { t, lang } = await getT()
  const updated = new Intl.DateTimeFormat(LANGS.find((l) => l.code === lang)?.html, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(UPDATED))
  return (
    <PageShell>
      <section className="pg head">
        <h1 className="say">{t('The terms, in plain English.')}</h1>
        {lang !== 'en' && <p className="more">{t('Translations are provided for convenience. If anything differs, the English version applies.')}</p>}
      </section>
      <section className="pg doc">
        {[...commercialTerms, { title: 'Your plan', points: managementTerms }].map((g) => (
          <div key={g.title}>
            <h2>{t(g.title)}</h2>
            <ul>
              {g.points.map((p) => (
                <li key={p}>{t(p)}</li>
              ))}
            </ul>
          </div>
        ))}
        <div>
          <h2>{t('How to pay')}</h2>
          <ul>
            <li>{t('Payment is by bank transfer. Pay only when an invoice or amount has been agreed with you.')}</li>
            <li>
              {t('Account name')}: {BANK_DETAILS.accountName}
            </li>
            <li>
              {t('Sort code')}: {BANK_DETAILS.sortCode}
            </li>
            <li>
              {t('Account number')}: {BANK_DETAILS.accountNumber}
            </li>
            <li>{t('Please use the name of your business as the payment reference.')}</li>
          </ul>
        </div>
        <p>
          {t('Prices are on the')} <Link href="/services">{t('plans page')}</Link>. {t('How I handle your details is in the')}{lang === 'fr' ? '' : ' '}
          <Link href="/privacy">{t('privacy notice')}</Link>.
        </p>
        <p className="doc-date">{t('Last updated {date}.', { date: updated })}</p>
      </section>
    </PageShell>
  )
}
