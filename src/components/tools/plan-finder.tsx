'use client'

import Link from '@/components/turn-link'
import { useState } from 'react'
import { whatsappHref } from '@/lib/contact'

/**
 * Two small tools that share one answer: a sentence with words you can change,
 * which picks a plan, and then how many jobs pay for that plan's first year.
 * Prices come in from src/lib/services.ts through the page.
 */
export type PlanFacts = { slug: string; name: string; monthly: number; setup: number | null; bestFor: string }

/** Each choice knows the smallest plan that covers it (0 Pro, 1 Ultimate, 2 Custom) and how to say so. */
const PAGES = [
  { t: 'up to 5 pages', needs: 0, why: '' },
  { t: '6 to 8 pages', needs: 1, why: 'you need more than 5 pages' },
  { t: 'more than 8 pages', needs: 2, why: 'you need more than 8 pages' },
]
const EDITS = [
  { t: 'once or twice a month', needs: 0, why: '' },
  { t: 'most weeks', needs: 1, why: 'you would change it most weeks' },
  { t: 'nearly every day', needs: 2, why: 'you would change it nearly every day' },
]
const EXTRA = [
  { t: 'the website', needs: 0, why: '' },
  { t: 'the website and my Google profile', needs: 1, why: 'you want your Google profile kept up to date' },
  { t: 'a system to run my work', needs: 2, why: 'you want a system built for your work' },
]

type Choice = { t: string; needs: number; why: string }

/** A word you can change. The full stop goes inside, so it never drops to a line of its own. */
function Word({ label, list, at, set }: { label: string; list: Choice[]; at: number; set: (n: number) => void }) {
  return (
    <span className="tl-word">
      <span key={at} aria-hidden="true">
        {list[at].t}
      </span>
      <span className="tl-stop">.</span>
      <select aria-label={label} value={at} onChange={(e) => set(Number(e.target.value))}>
        {list.map((c, i) => (
          <option key={c.t} value={i}>
            {c.t}
          </option>
        ))}
      </select>
    </span>
  )
}

const MAX_DOTS = 44
const gbp = (n: number) => `£${n.toLocaleString('en-GB')}`
/* the slider is finer at the bottom, where most jobs are */
const STOPS = [20, 25, 30, 35, 40, 45, 50, 60, 70, 80, 90, 100, 120, 150, 180, 200, 250, 300, 350, 400, 500, 600, 750, 900, 1000, 1250, 1500, 2000, 2500, 3000]

export function PlanFinder({ plans }: { plans: PlanFacts[] }) {
  const [pages, setPages] = useState(0)
  const [edits, setEdits] = useState(0)
  const [extra, setExtra] = useState(0)
  const [stop, setStop] = useState(STOPS.indexOf(150))

  const picks: Choice[] = [PAGES[pages], EDITS[edits], EXTRA[extra]]
  const level = Math.max(...picks.map((c) => c.needs))
  const plan = plans[level]
  const reasons = picks.filter((c) => c.needs === level && c.why).map((c) => c.why)
  const why = level === 0 ? 'It covers all of that, so there is no need to pay for more.' : `Because ${reasons.length > 1 ? `${reasons.slice(0, -1).join(', ')} and ${reasons[reasons.length - 1]}` : reasons[0]}.`

  const job = STOPS[stop]
  const year = (plan.setup ?? 0) + plan.monthly * 12
  const jobs = Math.ceil(year / job)

  return (
    <>
      <section className="tl-band wrap" id="plan" aria-labelledby="tl-plan-h">
        <h2 id="tl-plan-h">Which plan fits?</h2>
        <p className="tl-hint">Press the underlined words to change them.</p>
        <p className="tl-sentence">
          I need <Word label="How many pages" list={PAGES} at={pages} set={setPages} /> I would change something <Word label="How often you would change it" list={EDITS} at={edits} set={setEdits} /> I want you to look after{' '}
          <Word label="What needs looking after" list={EXTRA} at={extra} set={setExtra} />
        </p>
        <div className="tl-answer" aria-live="polite">
          <div key={plan.slug} className="tl-swapin">
            <p className="tl-plan">
              {plan.name}
              <span>
                {plan.setup === null ? 'from ' : ''}
                {gbp(plan.monthly)} a month
              </span>
            </p>
          </div>
          <p className="tl-body">{why}</p>
          <div className="tl-acts">
            <a className="btn solid" href={whatsappHref(`Hi Che, your site says ${plan.name} fits me. I need ${PAGES[pages].t}, I would change something ${EDITS[edits].t}, and I want you to look after ${EXTRA[extra].t}.`)} target="_blank" rel="noopener noreferrer">
              Message me about {plan.name}
            </a>
            <Link href="/services">Compare the plans</Link>
          </div>
        </div>
      </section>

      <section className="tl-band wrap" aria-labelledby="tl-pay-h">
        <h2 id="tl-pay-h">How many jobs pay for it?</h2>
        <div className="tl-jobs">
          <label htmlFor="tl-job">
            A job is worth about <b>{gbp(job)}</b>
          </label>
          <input id="tl-job" type="range" min={0} max={STOPS.length - 1} step={1} value={stop} aria-valuetext={`${gbp(job)} a job`} style={{ '--at': `${(stop / (STOPS.length - 1)) * 100}%` } as React.CSSProperties} onChange={(e) => setStop(Number(e.target.value))} data-noswipe />
        </div>
        <p className="tl-count" aria-live="polite">
          <b>{jobs}</b> {jobs === 1 ? 'job covers' : 'jobs cover'} your first year of {plan.name}.
        </p>
        <div className="tl-year" aria-hidden="true">
          <div>
            {Array.from({ length: MAX_DOTS }, (_, i) => {
              const n = Math.min(jobs, MAX_DOTS)
              const size = Math.min(30, Math.max(6, 200 / n))
              return <i key={i} data-on={i < n ? '' : undefined} style={{ left: `${((Math.min(i, n - 1) + 0.5) / n) * 100}%`, width: size, height: size }} />
            })}
          </div>
          <p>
            <span>Month 1</span>
            <span>Month 12</span>
          </p>
        </div>
        <p className="note">
          {plan.setup === null
            ? `That is 12 months at ${gbp(plan.monthly)}, which is where Custom starts. Setup is quoted, so yours will be higher.`
            : `That is ${gbp(plan.setup)} to set up plus 12 months at ${gbp(plan.monthly)}, which comes to ${gbp(year)}.`}{' '}
          It counts what the customer pays, before your own costs.
        </p>
      </section>
    </>
  )
}
