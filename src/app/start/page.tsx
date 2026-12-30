import type { Metadata } from 'next'
import { StartFlow } from '@/components/start/flow'
import { scriptReady } from '@/lib/portal/script'

export const metadata: Metadata = {
  title: 'Start a project',
  description: 'Tell me what you need built. Plans from £39 a month, after a one-off setup.',
}

export default function StartPage() {
  return <StartFlow connected={scriptReady()} />
}
