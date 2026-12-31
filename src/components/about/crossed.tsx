'use client'

import { OnSight } from '../on-sight'
import { Stroke, Tick } from '@/components/mark'

/** Things to do without, each struck through as it comes into view. */
export function Crossed({ items }: { items: string[] }) {
  return (
    <ul className="ab-no say">
      {items.map((x, i) => (
        <OnSight key={x} as="li" at={1}>
          {(on) => (
            <s data-on={on ? '' : undefined}>
              {x}
              <Stroke on={on} wait={120 + i * 90} />
            </s>
          )}
        </OnSight>
      ))}
    </ul>
  )
}

/** Things to count on, each ticked. */
export function Ticked({ items }: { items: { say: string; why: string }[] }) {
  return (
    <ul className="ab-yes">
      {items.map((x) => (
        <OnSight key={x.say} as="li" at={0.8}>
          {(on) => (
            <>
              <h3>
                <Tick on={on} wait={150} />
                {x.say}
              </h3>
              <p>{x.why}</p>
            </>
          )}
        </OnSight>
      ))}
    </ul>
  )
}
