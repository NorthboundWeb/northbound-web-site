import Link from '@/components/turn-link'
import { Fronts } from '@/components/home/fronts'
import { Panel } from '@/components/home/panel'
import { Service } from '@/components/home/service'
import { Steps } from '@/components/home/steps'
import { Story } from '@/components/home/story'
import { PageShell } from '@/components/page-shell'
import { getT } from '@/lib/i18n/server'
import { todayUK } from '@/lib/start/options'
import '@/components/home/home.css'

/** The home page: a website is a machine. Take it apart, try the fronts, press what yours should do, see it serviced. */
export default async function Home() {
  const { t } = await getT()
  const today = todayUK()
  return (
    <PageShell reply>
      <Story />
      <Fronts />
      <Panel />
      <Service today={today} />
      <Steps today={today} />
      <section className="me pg">
        <h2 className="big">{t('Built by Che. Fixed by Che.')}</h2>
        <p className="more">
          {t('Whoever answers your message is whoever builds your website. There’s no sales team and no account manager. If you don’t need me, I’ll say so.')}{' '}
          <Link href="/about" className="go">
            {t('How I work')}
          </Link>
        </p>
      </section>
    </PageShell>
  )
}
