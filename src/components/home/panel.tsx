'use client'

import { setBrief, toggleNeed, useBrief } from '@/lib/brief'
import { NEEDS, TRADES } from '@/lib/models'
import { useT } from '../lang-provider'

/** A control panel: press the jobs you want done. They stay down, and they go into the message. */
export function Panel() {
  const t = useT()
  const b = useBrief()
  return (
    <section className="pn pg">
      <h2 className="big">{t('What should yours do?')}</h2>
      <div className="pn-plate">
        <div className="pn-keys" role="group" aria-label={t('What should yours do?')}>
          {NEEDS.map((n) => (
            <button key={n.id} type="button" className="key" aria-pressed={b.needs.includes(n.id)} onClick={() => toggleNeed(n.id)}>
              <span>{t(n.say)}</span>
            </button>
          ))}
        </div>
        <label className="pn-who">
          <span>{t('What do you do?')}</span>
          <select value={b.trade} onChange={(e) => setBrief({ trade: e.target.value })}>
            <option value="">{t('Choose one')}</option>
            {TRADES.map((x) => (
              <option key={x.slug} value={x.slug}>
                {t(`I’m ${x.am}`)}
              </option>
            ))}
            <option value="own">{t('Something else')}</option>
          </select>
          {b.trade === 'own' && <input type="text" value={b.own} maxLength={120} aria-label={t('In your words')} placeholder={t('I run a café')} onChange={(e) => setBrief({ own: e.target.value })} />}
        </label>
      </div>
    </section>
  )
}
