'use client'

import type { Lang } from '@/lib/i18n'
import { addDays } from '@/lib/start/options'
import { useLang, useT } from '../lang-provider'
import { Stack } from '../machine/tray'

/** How it goes together, with real dates: up to a day to answer, about three to build (the same numbers as the request form). */
const LOCALE: Record<Lang, string> = { en: 'en-GB', es: 'es-ES', pl: 'pl-PL', fr: 'fr-FR' }

export function Steps({ today }: { today: string }) {
  const t = useT()
  const lang = useLang()
  const day = (n: number) => new Intl.DateTimeFormat(LOCALE[lang], { weekday: 'long', timeZone: 'UTC' }).format(new Date(`${addDays(today, n)}T12:00:00Z`))
  const sizes = '(min-width: 900px) 28vw, 70vw'
  return (
    <section className="sp pg">
      <h2 className="big">{t('Message me today. It could be ready by {day}.', { day: day(4) })}</h2>
      <ol>
        <li>
          <div>
            <Stack parts={['words', 'photos']} gap={5} sizes={sizes} />
          </div>
          <h3>{t('You send the parts')}</h3>
          <p>{t('Your words and photos, over WhatsApp. I reply by {day} with the plan that fits.', { day: day(1) })}</p>
        </li>
        <li>
          <div>
            <Stack parts={['hosting', 'security', 'google', 'booking', 'words', 'photos']} gap={1.9} sizes={sizes} />
          </div>
          <h3>{t('I put it together')}</h3>
          <p>{t('About three days once I have your parts and your setup payment. It’s an estimate, and bigger jobs take longer.')}</p>
        </li>
        <li>
          <div>
            <Stack parts={['hosting', 'security', 'google', 'booking', 'words', 'photos']} front="florist" sizes={sizes} />
          </div>
          <h3>{t('It goes live')}</h3>
          <p>{t('You check it over first. Then it’s online, and the monthly service starts.')}</p>
        </li>
      </ol>
    </section>
  )
}
