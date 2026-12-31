'use client'

import { useState } from 'react'
import Link from '@/components/turn-link'
import { toggleNeed, useBrief } from '@/lib/brief'
import { clock } from '@/lib/day'
import { holdStill } from '@/lib/hold-still'
import { NEEDS } from '@/lib/models'
import { useT } from '../lang-provider'
import { Still } from '../still'

/**
 * A day of the visitor's customers: one strip of sky for each hour somebody
 * wants something. One is open at a time, starting with the hour nearest to
 * now, and opening one closes the last. Whatever is pressed stays exactly where
 * it was on the screen. The switch in each puts that job in the message.
 */
const TIME = 460

export function Hours({ min }: { min: number }) {
  const t = useT()
  const brief = useBrief()
  const [open, setOpen] = useState(() => NEEDS.reduce((best, n, i) => (gap(n.time, min) < gap(NEEDS[best].time, min) ? i : best), 0))

  function show(i: number, el: HTMLElement) {
    if (i === open) return
    setOpen(i)
    // Above it something is folding away, and the strip under the thumb should not move.
    holdStill(el, TIME + 80)
  }

  return (
    <section className="hr">
      <div className="pg">
        <h2 className="big">{t('What it does while you’re working.')}</h2>
      </div>
      <ol className="hr-day" style={{ '--time': `${TIME}ms` } as React.CSSProperties}>
        {NEEDS.map((n, i) => {
          const on = brief.needs.includes(n.id)
          return (
            <li key={n.id} data-open={i === open ? '' : undefined} data-late={n.ink === '#ffffff' ? '' : undefined} style={{ '--sky': n.sky, '--on-sky': n.ink } as React.CSSProperties}>
              <button type="button" className="hr-top" aria-expanded={i === open} aria-controls={`hr-${n.id}`} onClick={(e) => show(i, e.currentTarget)}>
                <time>{clock(n.time)}</time>
                <b>{t(n.say)}</b>
                {on && <i aria-label={t('On your list')} role="img" />}
              </button>
              <div className="hr-in" id={`hr-${n.id}`} inert={i !== open}>
                <div>
                  <div className="hr-body">
                    <div className="hr-say">
                      <p>{t(n.what)}</p>
                      <button type="button" className="sw" role="switch" aria-checked={on} onClick={() => toggleNeed(n.id)}>
                        <span className="sw-plate" aria-hidden="true">
                          <span />
                        </span>
                        <Two on={on} a={t('Switch it on for mine')} b={t('It’s on your list')} />
                      </button>
                    </div>
                    <Link className="hr-pic" href={`/demos/${n.on}#${n.at}`} aria-label={t('See it working')}>
                      <Still name={n.id} kind="part" sizes="(min-width: 900px) 300px, 60vw" />
                    </Link>
                  </div>
                </div>
              </div>
            </li>
          )
        })}
      </ol>
    </section>
  )
}

const gap = (a: number, b: number) => Math.min(Math.abs(a - b), 1440 - Math.abs(a - b))

function Two({ on, a, b }: { on: boolean; a: string; b: string }) {
  return (
    <span className="sw-say">
      <span data-on={on ? undefined : ''} aria-hidden={on}>
        {a}
      </span>
      <span data-on={on ? '' : undefined} aria-hidden={!on}>
        {b}
      </span>
    </span>
  )
}
