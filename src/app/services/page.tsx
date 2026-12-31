import type { Metadata } from 'next'
import { PageShell } from '@/components/page-shell'
import { Plans } from '@/components/plans/plans'
import { Questions } from '@/components/plans/questions'

export const metadata: Metadata = { title: 'Plans', description: 'Pro, Ultimate and Custom side by side. £79 to set up, then from £39 a month.' }

export default function ServicesPage() {
  return (
    <PageShell reply>
      <section className="pg head pl-head">
        <h1 className="say">Three plans. One price on each.</h1>
        <p className="more">Press a plan to see what you get. Press a feature to see what it means.</p>
      </section>
      <Plans />
      <Questions />
    </PageShell>
  )
}
