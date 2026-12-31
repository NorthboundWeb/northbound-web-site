import type { Metadata } from 'next'
import { PageShell } from '@/components/page-shell'
import { Terrace } from '@/components/work/terrace'
import { ukNow } from '@/lib/day'

export const metadata: Metadata = { title: 'Work', description: 'Twelve working model websites for made-up businesses. Open one and use it.' }

export default function WorkPage() {
  return (
    <PageShell reply>
      <section className="pg head">
        <h1 className="say">Twelve shops. Twelve websites.</h1>
        <p className="more">The businesses are made up but the websites work, so go in. Book a boiler repair, wipe a window or order a birthday cake. Nothing you type is sent anywhere.</p>
      </section>
      <Terrace first={{ ...ukNow(), live: true }} />
    </PageShell>
  )
}
