import Link from '@/components/turn-link'
import { Boards } from '@/components/home/boards'
import { Hours } from '@/components/home/hours'
import { OpeningDay } from '@/components/home/opening-day'
import { Street } from '@/components/home/street'
import { Yours } from '@/components/home/yours'
import { PageShell } from '@/components/page-shell'
import { ukNow } from '@/lib/day'
import { getT } from '@/lib/i18n/server'
import { todayUK } from '@/lib/start/options'
import '@/components/home/home.css'

/** The home page is a street, lit for the time it is right now, with a website in every window and one shop empty. */
export default async function Home() {
  const { t } = await getT()
  const now = { ...ukNow(), live: true }
  return (
    <PageShell reply>
      <Street first={now} />
      <Yours first={now} />
      <Hours min={now.min} />
      <Boards />
      <OpeningDay today={todayUK()} />
      <section className="me pg">
        <h2 className="big">{t('Whoever answers your message is whoever builds your website.')}</h2>
        <p className="more">
          {t('That’s me, Che. No sales team, no account manager and no surprise bills. If you don’t need me, I’ll say so.')}{' '}
          <Link href="/about" className="go">
            {t('How I work')}
          </Link>
        </p>
      </section>
    </PageShell>
  )
}
