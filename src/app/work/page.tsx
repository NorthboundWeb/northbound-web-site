import type { Metadata } from 'next'
import { PageShell } from '@/components/page-shell'
import { Slits } from '@/components/work/slits'

export const metadata: Metadata = { title: 'Work', description: 'Twelve working model websites for made-up businesses. Open one and use it.' }

export default function WorkPage() {
  return (
    <PageShell reply>
      <section className="pg head">
        <h1 className="say">Twelve websites you can use.</h1>
        <p className="more">The businesses are made up. The websites work, so book a boiler repair, wipe a window or order a birthday cake. Nothing you type is sent anywhere.</p>
      </section>
      <Slits />
    </PageShell>
  )
}
