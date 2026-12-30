'use client'

import { useEffect } from 'react'
import { setBrief } from '@/lib/brief'
import type { PlanId } from '@/lib/services'

/** Reading one plan's page puts that plan in the message, the same as circling it. */
export function AskAbout({ plan }: { plan: PlanId }) {
  useEffect(() => setBrief({ plan }), [plan])
  return null
}
