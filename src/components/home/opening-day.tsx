'use client'

import type { Lang } from '@/lib/i18n'
import { addDays } from '@/lib/start/options'
import { useLang, useT } from '../lang-provider'

/**
 * When it could be ready, on a sign like the one in a shop door. Uses the same
 * numbers as the request form: up to a day to answer, about three to build.
 */
const LOCALE: Record<Lang, string> = { en: 'en-GB', es: 'es-ES', pl: 'pl-PL', fr: 'fr-FR' }

export function OpeningDay({ today }: { today: string }) {
  const t = useT()
  const lang = useLang()
  const say = (n: number, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(LOCALE[lang], { ...o, timeZone: 'UTC' }).format(new Date(`${addDays(today, n)}T12:00:00Z`))
  return (
    <section className="od pg">
      <div className="od-sign" role="img" aria-label={t('Ready around {day}', { day: say(4, { weekday: 'long', day: 'numeric', month: 'long' }) })}>
        <svg viewBox="0 0 200 60" aria-hidden="true">
          <path d="M20 58 100 6l80 52" />
          <circle cx="100" cy="6" r="5" />
        </svg>
        <div>
          <span>{t('Ready around')}</span>
          <strong>{say(4, { weekday: 'long' })}</strong>
          <span>{say(4, { day: 'numeric', month: 'long' })}</span>
        </div>
      </div>
      <div>
        <h2 className="big">{t('Message me today and it could be ready to see by {day}.', { day: say(4, { weekday: 'long' }) })}</h2>
        <p className="more">{t('You’d hear back by {reply}. Building takes about three days once I have your setup payment, your words and your photos. That’s an estimate, not a promise. Bigger jobs take longer, and I’d tell you before I start.', { reply: say(1, { weekday: 'long' }) })}</p>
      </div>
    </section>
  )
}
