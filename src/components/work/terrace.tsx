'use client'

import Link from '@/components/turn-link'
import { useDay, type Day } from '@/lib/clock'
import { look } from '@/lib/day'
import { DOES } from '@/lib/models'
import { demoBySlug } from '@/lib/showcase'
import { STREET } from '@/lib/street'
import { Building, litBy } from '../street/shop'
import { Still } from '../still'
import './terrace.css'

/** Every shop from the street, seen from the pavement outside, with its website in the window and a line about what to try. */
export function Terrace({ first }: { first: Day }) {
  const l = look(useDay(first))
  const lights = [l.under, l.over]
  return (
    <ul className="tr" style={litBy(l.under, l.over, l.by)}>
      {STREET.map((slug, i) => {
        if (slug === 'yours') return null
        const d = demoBySlug(slug)!
        return (
          <li key={slug}>
            <Link href={`/demos/${slug}`}>
              <span className="tr-front">
                <span>
                  <Building slug={slug} lights={lights} sizes="(min-width: 1200px) 34vw, (min-width: 700px) 50vw, 100vw" eager={i < 2} />
                  <span className="bd-win" data-window={slug}>
                    <Still name={slug} kind="wide" sizes="(min-width: 1200px) 24vw, (min-width: 700px) 35vw, 70vw" />
                  </span>
                </span>
              </span>
              <b>{d.name}</b>
              <span className="tr-does">{DOES[slug]}</span>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
