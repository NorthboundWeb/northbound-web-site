import Link from '@/components/turn-link'
import { Needs } from '@/components/home/needs'
import { Opening } from '@/components/home/opening'
import { Prices } from '@/components/home/prices'
import { Week } from '@/components/home/week'
import { PageShell } from '@/components/page-shell'
import { getT } from '@/lib/i18n/server'
import { todayUK } from '@/lib/start/options'
import '@/components/home/home.css'

/**
 * The home page is a short letter from Che in big type. Anything in grey can be
 * circled, and whatever is circled writes the visitor's reply at the bottom.
 */
export default async function Home() {
  const { t } = await getT()
  return (
    <PageShell reply>
      <Opening />
      <Needs />
      <Prices />
      <Week today={todayUK()} />
      <section className="me pg">
        <h2 className="say say-in">{t('It’s only me here. I’m Che, and whoever answers your message is whoever builds your website.')}</h2>
        <p className="more">
          {t('No sales team, no account manager and no surprise bills. If you don’t need me, I’ll say so.')}{' '}
          <Link href="/about" className="go">
            {t('How I work')}
          </Link>
        </p>
      </section>
    </PageShell>
  )
}
