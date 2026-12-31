'use client'

import { setBrief, useBrief } from '@/lib/brief'
import { look } from '@/lib/day'
import { useDay, type Day } from '@/lib/clock'
import { TRADES } from '@/lib/models'
import { PAINTS } from '@/lib/street'
import { useT } from '../lang-provider'
import { Tick } from '../mark'
import { litBy } from '../street/shop'
import { YourShop } from '../street/your-shop'

/** The empty shop, close up. Type a name and it is painted on the sign, the lights come on, and it all goes into the message. */
export function Yours({ first }: { first: Day }) {
  const t = useT()
  const b = useBrief()
  const l = look(useDay(first))
  const paint = b.paint || PAINTS[0].id
  return (
    <section className="yo" id="yours">
      <div className="pg yo-in">
        <h2 className="big">{t('The empty one’s yours.')}</h2>
        <div className="yo-form">
          <label>
            <span>{t('What’s your business called?')}</span>
            <input type="text" value={b.name} maxLength={28} autoComplete="organization" enterKeyHint="done" placeholder={t('Your name here')} onChange={(e) => setBrief({ name: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
          </label>
          <label>
            <span>{t('What do you do?')}</span>
            <span className="yo-pick">
              <select value={b.trade} onChange={(e) => setBrief({ trade: e.target.value })}>
                <option value="">{t('Choose one')}</option>
                {TRADES.map((x) => (
                  <option key={x.slug} value={x.slug}>
                    {t(`I’m ${x.am}`)}
                  </option>
                ))}
                <option value="own">{t('Something else')}</option>
              </select>
              <svg viewBox="0 0 14 10" aria-hidden="true">
                <path d="m1 2 6 6 6-6" />
              </svg>
            </span>
          </label>
          {b.trade === 'own' && (
            <label>
              <span>{t('In your words')}</span>
              <input type="text" value={b.own} maxLength={120} placeholder={t('I run a café')} onChange={(e) => setBrief({ own: e.target.value })} />
            </label>
          )}
          <div className="yo-paint" role="group" aria-label={t('Paint colour')}>
            {PAINTS.map((p) => (
              <button key={p.id} type="button" aria-pressed={paint === p.id} aria-label={t(p.name)} style={{ '--c': p.c, '--mark': p.ink } as React.CSSProperties} onClick={() => setBrief({ paint: p.id })}>
                <Tick on={paint === p.id} />
              </button>
            ))}
          </div>
        </div>
        <div className="yo-shop" style={litBy(l.under, l.over, l.by)}>
          <div>
            <YourShop lights={[l.under, l.over]} sizes="(min-width: 900px) 52vw, 100vw" />
          </div>
        </div>
      </div>
    </section>
  )
}
