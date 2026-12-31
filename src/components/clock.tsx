'use client'

import { useDay, type Day } from '@/lib/clock'

/** Keeps every page lit for the time of day (lib/clock.ts), including pages with no street on them. */
export function Clock({ first }: { first: Day }) {
  useDay(first)
  return null
}
