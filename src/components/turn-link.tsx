'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useRef } from 'react'
import type { ComponentProps } from 'react'
import { turnTo } from '@/lib/turn'

type Prefetch = NonNullable<Parameters<ReturnType<typeof useRouter>['prefetch']>[1]>

/**
 * A normal Next link that changes page with the ridge (or, on a demo card,
 * by growing the card). New tabs, reduced motion and same-page links behave
 * as ever. `back` is for links that go up a level.
 */
export default function TurnLink({ back, onNavigate, onPointerEnter, onTouchStart, ...rest }: ComponentProps<typeof Link> & { back?: boolean }) {
  const router = useRouter()
  const ref = useRef<HTMLAnchorElement>(null)
  const href = typeof rest.href === 'string' ? rest.href : ''
  // Fetch the whole page as soon as someone looks likely to go there, so the ridges never have to wait.
  const warm = () => {
    if (href.startsWith('/')) router.prefetch(href, { kind: 'full' } as unknown as Prefetch)
  }
  return (
    <Link
      ref={ref}
      {...rest}
      onPointerEnter={(e) => {
        warm()
        onPointerEnter?.(e)
      }}
      onTouchStart={(e) => {
        warm()
        onTouchStart?.(e)
      }}
      onNavigate={(e) => {
        let stopped = false
        onNavigate?.({
          preventDefault: () => {
            stopped = true
            e.preventDefault()
          },
        })
        if (!stopped && href && turnTo(href, { from: ref.current, back })) e.preventDefault()
      }}
    />
  )
}
