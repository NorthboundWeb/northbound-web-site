'use client'

import Link from '@/components/turn-link'
import { setBrief, useBrief } from '@/lib/brief'
import { buildPackages, everyPlan, SETUP_PRICE } from '@/lib/services'
import { useT } from '../lang-provider'
import { Pick } from '../pick'

/** What it costs, said once in a sentence. Circle a price to see what it buys; the lists share one space, so nothing below moves. */
export function Prices() {
  const t = useT()
  const brief = useBrief()
  const [pro, ult, custom] = buildPackages
  const price = (id: typeof pro.slug, text: string) => (
    <Pick on={brief.plan === id} onPick={() => setBrief({ plan: brief.plan === id ? '' : id })}>
      {text}
    </Pick>
  )
  return (
    <section className="pr pg">
      <h2 className="say say-in">
        {t('It’s £{n} to set up, then', { n: SETUP_PRICE })} <span className="nw">{price('pro', t('£{n} a month on Pro', { n: pro.monthly }))}</span> {t('or')} <span className="nw">{price('ultimate', t('£{n} on Ultimate', { n: ult.monthly }))}.</span> {price('custom', custom.name)}{' '}
        {t('is quoted, from £{n} a month.', { n: custom.monthly })}
      </h2>
      <div className="pr-in" aria-live="polite">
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
