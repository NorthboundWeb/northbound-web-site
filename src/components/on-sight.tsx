'use client'

import { useEffect, useRef, useState } from 'react'

/** Tells its contents when they have come into view, once. For marks that should be drawn while someone is looking. */
export function OnSight({ children, className, as: Tag = 'div', at = 0.6 }: { children: (on: boolean) => React.ReactNode; className?: string; as?: 'div' | 'ul' | 'li' | 'p' | 'span'; at?: number }) {
  const ref = useRef<HTMLElement>(null)
  const [on, setOn] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return
        io.disconnect()
        setOn(true)
      },
      { threshold: at, rootMargin: '0px 0px -12% 0px' }
    )
    io.observe(el)
    return () => io.disconnect()
  }, [at])
  return (
    <Tag ref={ref as React.RefObject<never>} className={className}>
      {children(on)}
    </Tag>
  )
}
