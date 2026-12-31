'use client'

import Link from '@/components/turn-link'
import { setBrief, useBrief } from '@/lib/brief'
import { buildPackages, everyPlan, SETUP_PRICE } from '@/lib/services'
import { useT } from '../lang-provider'

/** What it costs, on three boards like the one outside the empty shop. Press one for what it buys; the lists share one space, so nothing below moves. */
export function Boards() {
  const t = useT()
  const brief = useBrief()
  return (
    <section className="bo pg">
      <h2 className="big">{t('£{n} to move in. Then one bill a month.', { n: SETUP_PRICE })}</h2>
      <div className="bo-row">
        {buildPackages.map((p) => (
          <button key={p.slug} type="button" className="bo-board" aria-pressed={brief.plan === p.slug} onClick={() => setBrief({ plan: brief.plan === p.slug ? '' : p.slug })}>
            <span className="bo-face">
              <b>{p.name}</b>
              <strong>
                {p.setup === null && <small>{t('from')} </small>}£{p.monthly}
                <small> {t('a month')}</small>
              </strong>
            </span>
            <span className="bo-foot">{p.setup === null ? t('Setup quoted first') : t('£{n} to set up', { n: p.setup })}</span>
          </button>
        ))}
      </div>
      <div className="bo-in" aria-live="polite">
        <Buys on={!brief.plan} title={t('Every plan has')} items={everyPlan} />
        {buildPackages.map((p) => (
          <Buys key={p.slug} on={brief.plan === p.slug} title={p.name} items={p.highlights} />
        ))}
      </div>
      <p className="more">
        {t('Setup is paid before I start and the monthly plan comes out on the 1st. Your domain and content are always yours, and the website is yours after 12 months.')}{' '}
        <Link href="/services" className="go">
          {t('Compare the plans')}
        </Link>
      </p>
    </section>
  )
}

function Buys({ on, title, items }: { on: boolean; title: string; items: string[] }) {
  const t = useT()
  return (
    <div data-on={on ? '' : undefined} inert={!on}>
      <h3>{title}</h3>
      <ul>
        {items.map((x) => (
          <li key={x}>{t(x)}</li>
        ))}
      </ul>
    </div>
  )
}
