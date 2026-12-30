import Link from '@/components/turn-link'
import { DOES } from '@/lib/models'
import { demoBySlug, type DemoSlug } from '@/lib/showcase'
import { Still } from '../still'
import './slits.css'

/**
 * The model websites, each seen through a slit. Press one and the slit opens
 * until it is the website (page-turn.tsx). The two numbers are the part of the
 * picture that sits in the middle of the slit, as a percentage of the way down:
 * on a computer, then on a phone.
 */
const ROWS: [DemoSlug, number, number][] = [
  ['heating', 43, 47],
  ['barber', 14, 47],
  ['lashes', 54, 88],
  ['grooming', 45, 36],
  ['garage', 24, 27],
  ['bakery', 38, 23],
  ['windows', 14, 12],
  ['personal-trainer', 80, 90],
  ['florist', 50, 40],
  ['electrician', 47, 44],
  ['tattoo', 17, 56],
  ['photographer', 45, 46],
]

export function Slits() {
  return (
    <ul className="sl pg">
      {ROWS.map(([slug, wide, phone], i) => {
        const d = demoBySlug(slug)!
        return (
          <li key={slug}>
            <Link href={`/demos/${slug}`}>
              <span className="sl-say">
                <b>{d.name}</b>
                <span>{DOES[slug]}</span>
              </span>
              <span className="sl-win" data-window={slug} style={{ '--w': wide, '--p': phone } as React.CSSProperties}>
                <Still name={slug} wideFrom={760} sizes="(min-width: 1000px) 72vw, 100vw" eager={i < 3} />
              </span>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
