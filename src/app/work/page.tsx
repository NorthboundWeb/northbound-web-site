import type { Metadata } from 'next'
import { Front } from '@/components/machine/tray'
import { PageShell } from '@/components/page-shell'
import Link from '@/components/turn-link'
import { DEMOS_IN_ORDER, DOES } from '@/lib/models'
import { demoBySlug } from '@/lib/showcase'
import '@/components/work/fronts.css'

export const metadata: Metadata = { title: 'Work', description: 'Twelve working model websites for made-up businesses. Open one and use it.' }

export default function WorkPage() {
  return (
    <PageShell reply>
      <section className="pg head">
        <h1 className="say">Twelve you can use.</h1>
        <p className="more">The businesses are made up but the websites work. Book a boiler repair, wipe a window or order a birthday cake. Nothing you type is sent anywhere.</p>
      </section>
      <ul className="wf pg">
        {DEMOS_IN_ORDER.map((slug, i) => (
          <li key={slug}>
            <Link href={`/demos/${slug}`}>
              <Front slug={slug} sizes="(min-width: 1200px) 32vw, (min-width: 700px) 48vw, 96vw" eager={i < 2} />
              <b>{demoBySlug(slug)!.name}</b>
              <span className="wf-does">{DOES[slug]}</span>
            </Link>
          </li>
        ))}
      </ul>
    </PageShell>
  )
}
