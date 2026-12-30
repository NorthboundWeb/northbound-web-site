'use client'

import { Fragment, useEffect, useRef, useState } from 'react'
import Link from '@/components/turn-link'
import { toggleNeed, useBrief } from '@/lib/brief'
import { NEEDS } from '@/lib/models'
import { demoBySlug } from '@/lib/showcase'
import { useT } from '../lang-provider'
import { Pick } from '../pick'
import { Still } from '../still'

/**
 * What a website can do, as a sentence, with the pages that do it in a row
 * underneath: real parts of the model websites. Circle a job and the row slides
 * to it. Every circle goes into the message.
 */
export function Needs() {
  const t = useT()
  const brief = useBrief()
  const strip = useRef<HTMLDivElement>(null)
  const [edge, setEdge] = useState({ a: true, z: false })

  const slide = (left: number) => strip.current?.scrollTo({ left, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
  const goTo = (i: number) => {
    const el = strip.current
    const first = el?.children[0] as HTMLElement | undefined
    const page = el?.children[i] as HTMLElement | undefined
    if (page && first) slide(page.offsetLeft - first.offsetLeft)
  }
  const step = (d: number) => {
    const el = strip.current
    const [a, b] = [el?.children[0] as HTMLElement, el?.children[1] as HTMLElement]
    if (el && a && b) slide(el.scrollLeft + d * (b.offsetLeft - a.offsetLeft) * Math.max(1, Math.floor((el.clientWidth * 0.7) / b.offsetWidth)))
  }

  useEffect(() => {
    const el = strip.current
    if (!el) return
    const look = () => setEdge({ a: el.scrollLeft < 8, z: el.scrollLeft > el.scrollWidth - el.clientWidth - 8 })
    const first = setTimeout(look, 0)
    el.addEventListener('scroll', look, { passive: true })
    return () => {
      clearTimeout(first)
      el.removeEventListener('scroll', look)
    }
  }, [])

  return (
    <section className="nd">
      <div className="pg nd-top">
        <div>
          <h2 className="say say-in">
            {t('Yours could')}{' '}
            {NEEDS.map((n, i) => (
              <Fragment key={n.id}>
                {i === NEEDS.length - 1 && `${t('and')} `}
                <span className="nw">
                  <Pick
                    on={brief.needs.includes(n.id)}
                    onPick={() => {
                      toggleNeed(n.id)
                      if (!brief.needs.includes(n.id)) goTo(i)
                    }}
                  >
                    {t(n.say)}
                  </Pick>
                  {i < NEEDS.length - 2 && ','}
                  {i === NEEDS.length - 1 && ','}
                </span>{' '}
              </Fragment>
            ))}
            {t('all while you’re working.')}
          </h2>
          <p className="more">{t('Circle the ones you want and they go in your message.')}</p>
        </div>
        <div className="nd-turn">
          {[-1, 1].map((d) => (
            <button key={d} type="button" onClick={() => step(d)} disabled={d < 0 ? edge.a : edge.z} aria-label={d < 0 ? t('Back') : t('More')}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d={d < 0 ? 'M19 12H5M11 5.5 4.5 12l6.5 6.5' : 'M5 12h14M13 5.5l6.5 6.5-6.5 6.5'} />
              </svg>
            </button>
          ))}
        </div>
      </div>
      <div ref={strip} className="nd-strip" role="list">
        {NEEDS.map((n) => {
          const d = demoBySlug(n.on)!
          return (
            <Link key={n.id} href={`/demos/${n.on}#${n.at}`} role="listitem" data-on={brief.needs.includes(n.id) ? '' : undefined}>
              <Still name={n.id} kind="part" sizes="(min-width: 760px) 350px, 76vw" />
              <span>
                <b>{d.name}</b> {t(n.say)}
              </span>
            </Link>
          )
        })}
      </div>
    </section>
  )
}
