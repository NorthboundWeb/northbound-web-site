'use client'

import { useState } from 'react'
import Link from '@/components/turn-link'
import { setBrief, useBrief } from '@/lib/brief'
import type { Lang } from '@/lib/i18n'
import { buildPackages, SETUP_PRICE, type PlanId } from '@/lib/services'
import { useLang, useT } from '../lang-provider'
import './service.css'

/**
 * The service card: a real year from now, with a stamp for everything that gets
 * done in each month on the chosen plan. The numbers are the plan's own
 * (lib/services.ts says the same things in words, so change both together).
 */
const LOCALE: Record<Lang, string> = { en: 'en-GB', es: 'es-ES', pl: 'pl-PL', fr: 'fr-FR' }
type Row = { say: string; per: Record<PlanId, number | 'agreed'>; every?: number }
const ROWS: Row[] = [
  { say: 'Speed, links and forms checked', per: { pro: 1, ultimate: 1, custom: 1 } },
  { say: 'Small edits', per: { pro: 2, ultimate: 6, custom: 'agreed' } },
  { say: 'Google profile updated', per: { pro: 0, ultimate: 1, custom: 1 } },
  { say: 'Visitor report', per: { pro: 0, ultimate: 1, custom: 1 } },
  { say: 'A new page', per: { pro: 0, ultimate: 1, custom: 'agreed' }, every: 3 },
]

export function ServiceCard({ today, plan }: { today: string; plan?: PlanId }) {
  const t = useT()
  const lang = useLang()
  const b = useBrief()
  const [look, setLook] = useState<PlanId>('pro')
  const on = plan ?? (b.plan || look)
  const at = buildPackages.findIndex((p) => p.slug === on)
  const p = buildPackages[at]
  const [y, m] = today.split('-').map(Number)
  const months = Array.from({ length: 12 }, (_, i) => {
    const d = new Date(Date.UTC(y, m - 1 + 1 + i, 1))
    return { short: new Intl.DateTimeFormat(LOCALE[lang], { month: 'narrow', timeZone: 'UTC' }).format(d), long: new Intl.DateTimeFormat(LOCALE[lang], { month: 'long', timeZone: 'UTC' }).format(d) }
  })
  return (
    <div className="sc" style={{ '--at': at } as React.CSSProperties}>
      {!plan && (
        <div className="sc-pick" role="group" aria-label={t('Plan')}>
          <i aria-hidden="true" />
          {buildPackages.map((x) => (
            <button
              key={x.slug}
              type="button"
              aria-pressed={x.slug === on}
              onClick={() => {
                setLook(x.slug)
                setBrief({ plan: x.slug })
              }}
            >
              {x.name}
            </button>
          ))}
        </div>
      )}
      <div className="sc-card">
        <p className="sc-price" aria-live="polite">
          <b>
            {p.setup === null && <small>{t('from')} </small>}£{p.monthly}
          </b>
          <span>
            {t('a month')}
            <small>{p.setup === null ? t('Setup quoted first') : t('after £{n} to build it', { n: p.setup })}</small>
          </span>
        </p>
        <div className="sc-year">
          <div className="sc-row sc-months" aria-hidden="true">
            <span />
            <div>
              {months.map((x, i) => (
                <i key={i}>{x.short}</i>
              ))}
            </div>
          </div>
          <div className="sc-row" data-bar>
            <span>{t('Hosting, backups and security')}</span>
            <div aria-hidden="true">
              <i className="sc-bar" />
            </div>
          </div>
          {ROWS.map((r) => {
            const n = r.per[on]
            return (
              <div key={r.say} className="sc-row" data-off={n === 0 ? '' : undefined}>
                <span>
                  {t(r.say)}
                  <small>{n === 0 ? t('Not on this plan') : n === 'agreed' ? t('As agreed') : r.every ? t('Every {n} months', { n: r.every }) : n === 1 ? t('Monthly') : t('{n} a month', { n })}</small>
                </span>
                <div aria-hidden="true">
                  {months.map((_, i) => {
                    const here = n === 'agreed' ? 1 : r.every && (i + 1) % r.every ? 0 : n
                    return (
                      <i key={i} style={{ '--i': i } as React.CSSProperties}>
                        {Array.from({ length: 6 }, (_, k) => (
                          <u key={k} data-on={k < here ? '' : undefined} data-agreed={n === 'agreed' ? '' : undefined} />
                        ))}
                      </i>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
        <p className="sc-end">{t('{month}: the website is yours, to keep or to take with you.', { month: months[11].long })}</p>
      </div>
    </div>
  )
}

export function Service({ today }: { today: string }) {
  const t = useT()
  return (
    <section className="sv pg">
      <h2 className="big">{t('£{n} to build. Then a service every month.', { n: SETUP_PRICE })}</h2>
      <ServiceCard today={today} />
      <p className="more">
        {t('Setup is paid before I start and the monthly plan comes out on the 1st. Your domain and content are always yours.')}{' '}
        <Link href="/services" className="go">
          {t('Compare the plans')}
        </Link>
      </p>
    </section>
  )
}
