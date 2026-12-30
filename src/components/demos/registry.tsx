'use client'

import dynamic from 'next/dynamic'
import type { ComponentType } from 'react'
import type { DemoSlug } from '@/lib/showcase'

/** The twelve model websites, by slug (see DEMOS.md). Each is fetched on its own, so opening one never loads the other eleven. */
const SITES: Record<DemoSlug, ComponentType> = {
  heating: dynamic(() => import('./heating').then((m) => m.Site)),
  electrician: dynamic(() => import('./electrician').then((m) => m.Site)),
  garage: dynamic(() => import('./garage').then((m) => m.Site)),
  bakery: dynamic(() => import('./bakery').then((m) => m.Site)),
  florist: dynamic(() => import('./florist').then((m) => m.Site)),
  photographer: dynamic(() => import('./photographer').then((m) => m.Site)),
  lashes: dynamic(() => import('./lashes').then((m) => m.Site)),
  barber: dynamic(() => import('./barber').then((m) => m.Site)),
  tattoo: dynamic(() => import('./tattoo').then((m) => m.Site)),
  grooming: dynamic(() => import('./grooming').then((m) => m.Site)),
  windows: dynamic(() => import('./windows').then((m) => m.Site)),
  'personal-trainer': dynamic(() => import('./personal-trainer').then((m) => m.Site)),
}

export function ModelSite({ slug }: { slug: DemoSlug }) {
  const Site = SITES[slug]
  return <Site />
}
