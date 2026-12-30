'use client'

import Link from '@/components/turn-link'
import { useState } from 'react'
import { Ring, Tally } from '@/components/pen'
import { openMessage, setBrief } from '@/lib/brief'
import type { PlanId } from '@/lib/services'

/**
 * Two small tools that share one answer: circle an answer to three questions
 * and it circles a plan, then tallies how many jobs pay for its first year.
 * Prices come in from src/lib/services.ts through the page.
 */
export type PlanFacts = { slug: PlanId; name: string; monthly: number; setup: number | null }

/** Each answer knows the smallest plan that covers it (0 Pro, 1 Ultimate, 2 Custom), how to say why, and how it reads in a message. */
type Answer = { t: string; needs: number; why: string; say: string }

const ASK: { q: string; a: Answer[] }[] = [
  {
    q: 'How many pages do you need?',
    a: [
      { t: 'Up to 5', needs: 0, why: '', say: 'up to 5 pages' },
      { t: '6 to 8', needs: 1, why: 'you need more than 5 pages', say: '6 to 8 pages' },
      { t: 'More', needs: 2, why: 'you need more than 8 pages', say: 'more than 8 pages' },
    ],
  },
  {
    q: 'How often would you change something?',
    a: [
      { t: 'Once or twice a month', needs: 0, why: '', say: 'changes once or twice a month' },
      { t: 'Most weeks', needs: 1, why: 'you would change it most weeks', say: 'changes most weeks' },
      { t: 'Most days', needs: 2, why: 'you would change it most days', say: 'changes most days' },
    ],
  },
  {
    q: 'What should I look after?',
    a: [
      { t: 'The website', needs: 0, why: '', say: 'just the website looked after' },
      { t: 'My Google profile too', needs: 1, why: 'you want your Google profile kept up to date', say: 'my Google profile looked after too' },
      { t: 'A system for my work', needs: 2, why: 'you want a system built for your work', say: 'a system built for my work' },
    ],
  },
]

const gbp = (n: number) => `£${n.toLocaleString('en-GB')}`
/* finer at the bottom, where most jobs are */
const STOPS = [20, 25, 30, 35, 40, 45, 50, 60, 70, 80, 90, 100, 120, 150, 180, 200, 250, 300, 350, 400, 500, 600, 750, 900, 1000, 1250, 1500, 2000, 2500, 3000]

export function PlanFinder({ plans }: { plans: PlanFacts[] }) {
  const [picked, setPicked] = useState([0, 0, 0])
  const [stop, setStop] = useState(STOPS.indexOf(150))

  const answers = ASK.map((x, i) => x.a[picked[i]])
  const level = Math.max(...answers.map((c) => c.needs))
  /** What they have circled goes into the message, along with the plan it leads to. */
  const tell = (all: Answer[]) => setBrief({ plan: plans[Math.max(...all.map((c) => c.needs))].slug, wants: `I need ${all[0].say}, ${all[1].say} and ${all[2].say}.` })
  const pick = (i: number, k: number) => {
    const next = picked.map((v, j) => (j === i ? k : v))
    setPicked(next)
    tell(ASK.map((x, j) => x.a[next[j]]))
  }
  const plan = plans[level]
  const reasons = answers.filter((c) => c.needs === level && c.why).map((c) => c.why)
  const why = level === 0 ? 'It covers all of that, so there is no need to pay for more.' : `Because ${reasons.length > 1 ? `${reasons.slice(0, -1).join(', ')} and ${reasons[reasons.length - 1]}` : reasons[0]}.`

  const year = (p: PlanFacts) => (p.setup ?? 0) + p.monthly * 12
  const job = STOPS[stop]
  const jobs = Math.ceil(year(plan) / job)
  const most = Math.max(...plans.map((p) => Math.ceil(year(p) / STOPS[0])))

  return (
    <div className="tm pg">
      <section className="tm-band" id="plan" aria-labelledby="tm-plan-h">
        <h2 id="tm-plan-h">Circle your answers. I’ll circle a plan.</h2>
        <div className="tm-sheet">
          {ASK.map((x, i) => (
            <fieldset key={x.q}>
              <legend>{x.q}</legend>
              <div>
                {x.a.map((a, k) => (
                  <label key={a.t}>
                    <input type="radio" name={`tm-a${i}`} checked={picked[i] === k} onChange={() => pick(i, k)} />
                    <span>{a.t}</span>
                    <Ring on={picked[i] === k} />
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
        </div>
        <div className="tm-plans" aria-live="polite">
          <p>
            {plans.map((p, i) => (
              <span key={p.slug} className="tm-mark" data-on={i === level ? '' : undefined} aria-hidden={i !== level}>
                {p.name}
                <Ring on={i === level} wait={150} />
              </span>
            ))}
          </p>
          <p className="tm-price">
            {plan.setup === null ? 'From ' : ''}
            {gbp(plan.monthly)} a month{plan.setup === null ? ', setup quoted.' : `, after ${gbp(plan.setup)} to set up.`} <span>{why}</span>
          </p>
          <div className="tm-acts">
            <button
              type="button"
              className="btn solid"
              onClick={() => {
                tell(answers)
                openMessage()
              }}
            >
              Message me about {plan.name}
            </button>
            <Link href="/services" className="go">
              Compare the plans
            </Link>
          </div>
        </div>
      </section>

      <section className="tm-band" aria-labelledby="tm-pay-h">
        <h2 id="tm-pay-h">How many jobs pay for it?</h2>
        <div className="tm-jobs">
          <div>
            <label htmlFor="tm-job">
              If a job is worth about <b>{gbp(job)}</b>
            </label>
            <input id="tm-job" type="range" min={0} max={STOPS.length - 1} step={1} value={stop} aria-valuetext={`${gbp(job)} a job`} style={{ '--at': stop / (STOPS.length - 1) } as React.CSSProperties} onChange={(e) => setStop(Number(e.target.value))} data-noswipe />
          </div>
          <div>
            <p className="tm-count" aria-live="polite">
              {jobs} {jobs === 1 ? 'job covers' : 'jobs cover'} your first year of {plan.name}.
            </p>
            <Tally n={jobs} max={most} />
          </div>
        </div>
        <p className="note">
          {plan.setup === null
            ? `That is 12 months at ${gbp(plan.monthly)}, which is where Custom starts. Setup is quoted, so yours will be higher.`
            : `That is ${gbp(plan.setup)} to set up plus 12 months at ${gbp(plan.monthly)}, which comes to ${gbp(year(plan))}.`}{' '}
          It counts what the customer pays, before your own costs.
        </p>
      </section>
    </div>
  )
}
