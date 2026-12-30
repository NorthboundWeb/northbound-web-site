import type { Metadata } from 'next'
import { PageShell } from '@/components/page-shell'
import { Checker } from '@/components/tools/checker'
import { PlanFinder } from '@/components/tools/plan-finder'
import { buildPackages } from '@/lib/services'
import '@/components/tools/tools.css'

export const metadata: Metadata = {
  title: 'Tools',
  description: 'Check your website, find the plan that fits, and see how many jobs would pay for it.',
}

export default function ToolsPage() {
  return (
    <PageShell>
      <section className="page-head wrap">
        <h1 className="section-h big">
          Check your website.
          <span>See what to fix.</span>
        </h1>
      </section>
      <Checker />
      <PlanFinder plans={buildPackages.map(({ slug, name, monthly, setup, bestFor }) => ({ slug, name, monthly, setup, bestFor }))} />
    </PageShell>
  )
}
