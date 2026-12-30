import type { Metadata } from 'next'
import { PageShell } from '@/components/page-shell'
import { Checker } from '@/components/tools/checker'
import { PlanFinder } from '@/components/tools/plan-finder'
import { buildPackages } from '@/lib/services'
import '@/components/tools/tools.css'

export const metadata: Metadata = {
  title: 'Tools',
  description: 'Get your website marked, find the plan that fits, and see how many jobs would pay for it.',
}

export default function ToolsPage() {
  return (
    <PageShell reply>
      <Checker />
      <PlanFinder plans={buildPackages.map(({ slug, name, monthly, setup }) => ({ slug, name, monthly, setup }))} />
    </PageShell>
  )
}
