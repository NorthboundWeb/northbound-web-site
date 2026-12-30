'use client'

import { useEffect, useState } from 'react'
import Link from '@/components/turn-link'

/** The way to ask for one like it. It keeps off the first screen until someone has had a look: scrolled a little, or been here a few seconds. */
export function Pitch({ slug }: { slug: string }) {
  const [on, setOn] = useState(false)
  useEffect(() => {
    if (on) return
    const show = () => setOn(true)
    const look = () => {
      if (window.scrollY > 160) show()
    }
    const timer = setTimeout(show, 6000)
    window.addEventListener('scroll', look, { passive: true })
    return () => {
      clearTimeout(timer)
      window.removeEventListener('scroll', look)
    }
  }, [on])
  return (
    <aside className="demo-pitch" data-on={on ? '' : undefined} aria-label="About this model website">
      <Link href={`/start?like=${slug}`}>I want one like this</Link>
    </aside>
  )
}
