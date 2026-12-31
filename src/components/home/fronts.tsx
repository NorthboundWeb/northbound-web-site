import Link from '@/components/turn-link'
import { getT } from '@/lib/i18n/server'
import { DEMOS_IN_ORDER } from '@/lib/models'
import { demoBySlug } from '@/lib/showcase'
import { Front } from '../machine/tray'

/** A row of fronts to swipe along. Each one is a whole website, and it stands up off the glass when it is pressed. */
export async function Fronts() {
  const { t } = await getT()
  return (
    <section className="fr">
      <div className="pg fr-top">
        <h2 className="big">{t('Twelve fronts to try.')}</h2>
        <p className="more">
          {t('The businesses are made up. The websites work.')}{' '}
          <Link href="/work" className="go">
            {t('See them all')}
          </Link>
        </p>
      </div>
      <ul className="fr-row" data-noswipe>
        {DEMOS_IN_ORDER.map((slug, i) => {
          const d = demoBySlug(slug)!
          return (
            <li key={slug}>
              <Link href={`/demos/${slug}`} aria-label={t('{name}: open the website', { name: d.name })}>
                <Front slug={slug} sizes="(min-width: 900px) 36vw, 84vw" eager={i < 1} />
                <b>{d.name}</b>
              </Link>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
