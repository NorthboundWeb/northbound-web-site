'use client'

import type { Lang } from '@/lib/i18n'
import { addDays } from '@/lib/start/options'
import { useLang, useT } from '../lang-provider'
import { OnSight } from '../on-sight'
import { Ring, Stroke } from '../pen'

/**
 * What happens after a message, on the visitor's own calendar. Uses the same
 * numbers as the request form: up to a day to answer, about three to build.
 */
const LOCALE: Record<Lang, string> = { en: 'en-GB', es: 'es-ES', pl: 'pl-PL', fr: 'fr-FR' }

export function Week({ today }: { today: string }) {
  const t = useT()
  const lang = useLang()
  const say = (iso: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(LOCALE[lang], { ...o, timeZone: 'UTC' }).format(new Date(`${iso}T12:00:00Z`))
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i))
  return (
    <section className="wk pg">
      <h2 className="say say-in">{t('Message me today and you’d hear back by {reply}. Your website could be ready to look at around {ready}.', { reply: say(days[1], { weekday: 'long' }), ready: say(days[4], { weekday: 'long', day: 'numeric', month: 'long' }) })}</h2>
      <OnSight className="wk-cal">
        {(on) => (
          <>
            {days.map((d, i) => (
              <div key={d} className="wk-day" data-far={i > 4 ? '' : undefined}>
                <span>{say(d, { weekday: 'short' })}</span>
                <b>
                  {Number(d.slice(8))}
                  {(i === 0 || i === 1 || i === 4) && <Ring on={on} wait={[0, 450, 0, 0, 1500][i]} />}
                  {(i === 2 || i === 3) && <Stroke on={on} under wait={900 + (i - 2) * 240} />}
                </b>
              </div>
            ))}
            <i style={{ gridColumn: '1' }}>{t('Today')}</i>
            <i style={{ gridColumn: '2' }}>{t('I reply')}</i>
            <i style={{ gridColumn: '3 / 5' }}>{t('I build it')}</i>
            <i style={{ gridColumn: '5' }}>{t('You see it')}</i>
          </>
        )}
      </OnSight>
      <p className="more">{t('That’s an estimate, not a promise. The three days start once I have your setup payment, your words and your photos. Bigger jobs take longer, and I’d tell you before I start.')}</p>
    </section>
  )
}
