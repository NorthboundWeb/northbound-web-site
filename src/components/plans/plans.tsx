import Link from '@/components/turn-link'
import { whatsappHref } from '@/lib/contact'
import { buildPackages } from '@/lib/services'
import { PlansStage } from './plans-stage'
import './plans.css'

/**
 * The plan comparison: a sun stands on the horizon over the chosen plan and its
 * reflection runs down that column as the lines of the table. This file is the
 * markup; the movement is in plans-stage.tsx. Prices come from
 * src/lib/services.ts, so change them there.
 */
const [pro, ult, custom] = buildPackages
const PLANS = [pro, ult, custom]

type Val = string | true | null

/* feature, Pro, Ultimate, Custom, what it means */
const ROWS: [string, Val, Val, Val, string][] = [
  ['Setup', `£${pro.setup}`, `£${ult.setup}`, 'Quoted', 'A one-off payment, made before I start, to get your website designed, built and online.'],
  ['Pages', '5', '8', 'Agreed', 'How many pages your website is built with. Each one is designed for phones and computers.'],
  ['Priority', 'Standard', 'High', 'High', 'High priority requests go to the front of the queue.'],
  ['Small edits a month', '2', '6', 'Agreed', 'Quick changes such as text, photos, prices or opening hours.'],
  ['New page', null, 'Every 3 months', 'Agreed', 'An extra page added to your website, such as a gallery, a new service or an offer.'],
  ['Google profile updates', null, 'Monthly', 'Monthly', 'I keep your Google business listing fresh with new posts and details.'],
  ['Visitor report', null, 'Monthly', 'Monthly', 'A simple summary of how many people visited and what they looked at.'],
  ['Work system', null, null, true, 'A private tool built for your business, such as job tracking, stock or staff logs.'],
]

const EVERY: [string, Val, string][] = [
  ['Hosting and backups', true, 'I keep your website online and save copies, so it can be restored if something goes wrong.'],
  ['Security', '24/7', 'Automatic protection runs day and night to help keep your website safe.'],
  ['Site health check', 'Monthly', 'Every month I check speed, links and forms, then fix any problems I find.'],
  ['Reply time', 'ASAP', 'Send me a message and I will get back to you as soon as I can.'],
  ['Booking and ordering', true, 'Your customers can book or order straight from your website.'],
]

/* The reflection under the horizon: distance down, width as a share of a column, and a small stray glint (offset, width). */
const SEA: [number, number, [number, number] | null][] = [
  [5, 0.74, null],
  [11, 0.55, [0.36, 0.07]],
  [17, 0.66, null],
  [24, 0.42, [-0.31, 0.1]],
  [32, 0.54, null],
  [41, 0.34, [0.27, 0.06]],
]
/* then one glint on every line of the table, wider the closer it gets */
const WIDTHS = [0.42, 0.52, 0.47, 0.6, 0.54, 0.68, 0.62, 0.78, 0.9]
const INSETS = [[1, 4], [0, 0], [3, 1], [0, 2], [1, 0]]

/* what a year of monthly payments comes to, less the price for paying it in one go */
const saving = (p: (typeof PLANS)[number]) => (p.yearly === null ? 0 : p.monthly * 12 - p.yearly)

/** Two values in one spot; the monthly/annual switch fades between them. */
function Swap({ m, y }: { m: React.ReactNode; y: React.ReactNode }) {
  return (
    <span className="pl-swap">
      <span className="pl-m">{m}</span>
      <span className="pl-y">{y}</span>
    </span>
  )
}

/* the night sky: fixed scatter [left %, top px, size px] */
const STARS = [[45, 207, 1.4], [45, 289, 1], [19, 193, 2], [79, 76, 1.4], [88, 228, 2], [97, 320, 2], [65, 224, 2], [7, 60, 1], [60, 268, 1.4], [52, 229, 1.4], [65, 164, 2], [99, 285, 1.4], [32, 114, 1.4], [4, 208, 1], [39, 318, 1], [22, 310, 1], [40, 70, 1], [77, 126, 1], [31, 54, 1.4], [25, 78, 1], [68, 103, 2], [20, 255, 1], [42, 157, 1.4], [42, 110, 1.4], [86, 323, 2], [31, 298, 1], [3, 153, 2], [86, 101, 1], [90, 187, 2], [8, 114, 2], [29, 199, 1], [73, 196, 1], [59, 309, 1.4], [95, 56, 1], [73, 302, 1], [35, 242, 1], [61, 72, 1], [9, 260, 1]]

/* two mountain ridges with a valley in the middle for the sun to rise from */
const FAR = 'M0 46 L28 30 L52 44 L84 18 L118 52 L146 44 L176 70 L204 78 L236 66 L262 48 L292 58 L322 22 L352 46 L374 34 L400 50'
const NEAR = 'M0 72 L36 56 L64 70 L98 52 L132 78 L172 90 L214 94 L252 80 L286 84 L318 58 L346 76 L372 62 L400 74'

const vars = (o: Record<string, string | number>) => o as React.CSSProperties

function value(v: Val) {
  if (v === true)
    return (
      <>
        <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3.5 9.5 7.3 13.2 14.5 5" />
        </svg>
        <span className="sr">Included</span>
      </>
    )
  if (v === null)
    return (
      <>
        <span className="pl-no" aria-hidden="true" />
        <span className="sr">Not included</span>
      </>
    )
  return v
}

/** A feature's name (press it) and the explanation whose words fly out of it. */
function Name({ id, name }: { id: string; name: string }) {
  return (
    <button type="button" className="pl-q" aria-expanded="false" aria-controls={id}>
      <span className="pl-tx">{name}</span>
      <span className="pl-ic" aria-hidden="true" />
    </button>
  )
}

function Meaning({ id, text }: { id: string; text: string }) {
  return (
    <div className="pl-p" id={id}>
      <div>
        <p>
          {text.split(' ').map((w, i) => (
            <span key={i}>
              <i>{w}</i>{' '}
            </span>
          ))}
        </p>
      </div>
    </div>
  )
}

export function Plans() {
  /* [monthly, annual] for each plan */
  const summaries = PLANS.map((p) => {
    if (p.setup === null) {
      const quoted = `Quoted in writing before anything starts. From £${p.monthly} a month.`
      return [quoted, quoted]
    }
    return [`£${p.setup} to set up, then £${p.monthly} a month.`, `£${p.setup} to set up, then £${p.yearly} a year. You save £${saving(p)}.`]
  })
  const links = PLANS.map((p) => {
    const monthly = whatsappHref(`Hi Che, I’d like to talk about the ${p.name} plan.`)
    return [monthly, p.yearly === null ? monthly : whatsappHref(`Hi Che, I’d like to talk about the ${p.name} plan, paid annually.`)]
  })

  return (
    <PlansStage summaries={summaries} names={PLANS.map((p) => p.name)} links={links}>
      <div className="pl-sky pl-g" data-noswipe aria-hidden="true">
        <div className="pl-stars">
          {STARS.map(([x, y, d], i) => (
            <i key={i} style={vars({ left: `${x}%`, bottom: `${y}px`, width: `${d}px`, height: `${d}px`, '--n': i % 7 })} />
          ))}
        </div>
        <div className="pl-track">
          <div className="pl-t pl-sky-glow">
            <div className="pl-dawn" />
          </div>
          <div className="pl-t pl-sun">
            <div className="pl-disc" />
          </div>
        </div>
        <svg className="pl-ridge" viewBox="0 0 400 100" preserveAspectRatio="none">
          {[FAR, NEAR].map((d, i) => (
            <g key={d} className={i ? 'pl-near' : 'pl-far'}>
              <path className="pl-land" d={`${d} L400 100 L0 100 Z`} />
              <path className="pl-rim" d={d} vectorEffect="non-scaling-stroke" />
            </g>
          ))}
        </svg>
      </div>
      <div className="pl-hz" aria-hidden="true">
        <div className="pl-g">
          <div className="pl-track">
            <div className="pl-t pl-glow">
              <i />
            </div>
          </div>
        </div>
      </div>

      <div className="pl-tb" role="table" aria-label="Compare the Pro, Ultimate and Custom plans" data-s="2">
        <div className="pl-sea pl-g" aria-hidden="true">
          <div className="pl-track">
            <div className="pl-t pl-water">
              <div />
            </div>
            {SEA.map(([y, w, stray], n) => (
              <div key={y} className="pl-t pl-r">
                <b style={vars({ '--y': `${y}px`, '--w': w, '--h': `${(1.6 + n * 0.12).toFixed(2)}px`, '--a': (1 - n * 0.04).toFixed(2) })} />
                {stray && <s style={vars({ '--y': `${y + 1}px`, '--o': stray[0], '--w': stray[1], '--h': '1.5px', '--a': 0.8 })} />}
              </div>
            ))}
          </div>
        </div>
        <div className="pl-hd pl-g" role="row">
          <span className="sr" role="columnheader">Feature</span>
          {PLANS.map((p, i) => (
            <div key={p.slug} className={`pl-c pl-c${i + 1}`} role="columnheader">
              <button type="button" aria-pressed={i === 1}>
                <b>{p.name}</b>
                <strong>{p.yearly === null ? `£${p.monthly}` : <Swap m={`£${p.monthly}`} y={`£${p.yearly}`} />}</strong>
                <small>{p.yearly === null ? 'a month or more' : <Swap m="a month" y="a year" />}</small>
                <em>{p.yearly === null ? null : <Swap m={null} y={`Save £${saving(p)}`} />}</em>
              </button>
            </div>
          ))}
        </div>
        {ROWS.map(([name, a, b, c, info], i) => (
          <div key={name} className="pl-rw pl-g pl-f" role="row" style={vars({ '--i': i + 2 })}>
            <div className="pl-lb" role="rowheader">
              <Name id={`pl-p${i}`} name={name} />
              <Meaning id={`pl-p${i}`} text={info} />
            </div>
            <div className="pl-lt" aria-hidden="true">
              <div className="pl-t pl-r">
                <b style={vars({ '--w': WIDTHS[i], '--h': '2.4px', '--a': (0.95 - i * 0.03).toFixed(2) })} />
              </div>
            </div>
            {[a, b, c].map((v, k) => (
              <div key={k} className={`pl-c pl-c${k + 1}`} role="cell">
                {v === true ? (
                  <span className="pl-sunny">
                    <svg viewBox="0 0 36 36" fill="none" aria-hidden="true">
                      <circle cx="18" cy="18" r="17" />
                      <path pathLength="1" d="M11.5 18.8 16.2 23.4 25 13.4" />
                    </svg>
                    <span className="sr">Included</span>
                  </span>
                ) : (
                  value(v)
                )}
              </div>
            ))}
          </div>
        ))}
        <div className="pl-rw pl-g pl-tot" role="row" style={vars({ '--i': ROWS.length + 2 })}>
          <div className="pl-lb" role="rowheader">
            <div className="pl-bill" role="group" aria-label="How you pay">
              <button type="button" aria-pressed="true">Monthly</button>
              <button type="button" aria-pressed="false">Annual</button>
            </div>
          </div>
          <div className="pl-lt" aria-hidden="true">
            <div className="pl-t pl-r">
              <b style={vars({ '--w': WIDTHS[ROWS.length], '--h': '2.4px', '--a': 0.7 })} />
            </div>
          </div>
          {PLANS.map((p, k) => (
            <div key={p.slug} className={`pl-c pl-c${k + 1}`} role="cell">
              {p.yearly === null ? (
                'Quoted'
              ) : (
                <Swap
                  m={
                    <>
                      £{p.monthly * 12}
                      <small>over 12 months</small>
                    </>
                  }
                  y={
                    <>
                      £{p.yearly}
                      <small>save £{saving(p)}</small>
                    </>
                  }
                />
              )}
            </div>
          ))}
        </div>
      </div>

      <section className="pl-all wrap" aria-labelledby="pl-all-h">
        <h2 id="pl-all-h">In every plan</h2>
        <ul>
          {EVERY.map(([name, v, info], i) => (
            <li key={name} className="pl-f" style={vars({ '--l': `${INSETS[i][0]}%`, '--r': `${INSETS[i][1]}%` })}>
              <Name id={`pl-e${i}`} name={name} />
              <span className="pl-v">{value(v)}</span>
              <Meaning id={`pl-e${i}`} text={info} />
            </li>
          ))}
        </ul>
      </section>

      <div className="wrap pl-cta">
        <p className="pl-sum" aria-live="polite">{summaries[1][0]}</p>
        <div className="pl-acts">
          <Link href="/start">Start a project</Link>
        </div>
        <p className="pl-fine">
          The setup cost is paid before I start. Monthly payments are due on the 1st. Your domain and content are always yours, and the website is yours after 12 months. Leave sooner and you can buy it for £{pro.buyout} on Pro or £{ult.buyout} on Ultimate. <Link href="/terms">Full terms</Link>
        </p>
        <p className="pl-fine">
          Full details of each build: {PLANS.map((p, i) => (
            <span key={p.slug}>
              {i > 0 && ', '}
              <Link href={`/services/${p.slug}`}>{p.name}</Link>
            </span>
          ))}
        </p>
      </div>

      {/* small button that stays with you down the page; press it and it opens */}
      <div className="pl-float">
        <div className="pl-fbody" id="pl-fbody">
          <div>
            <p className="pl-fsum">{summaries[1][0]}</p>
            <a className="pl-go" href={links[1][0]} target="_blank" rel="noopener noreferrer">
              Message me about <span className="pl-who">{ult.name}</span>
            </a>
          </div>
        </div>
        <button type="button" className="pl-fbtn" aria-expanded="false" aria-controls="pl-fbody" aria-label="Message me about this plan">
          <svg className="pl-ichat" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M20 12a8 8 0 0 1-11.6 7.1L4 20l1-4A8 8 0 1 1 20 12z" />
          </svg>
          <svg className="pl-ix" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
      </div>
    </PlansStage>
  )
}
