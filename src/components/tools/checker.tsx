'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { goodLine, report, type Check, type CheckReply } from '@/lib/check'
import { whatsappHref } from '@/lib/contact'
import { Range } from './range'

type Found = { host: string; url: string; unsure: boolean; checks: Check[] }
type Stage =
  | { is: 'idle' }
  | { is: 'busy'; host: string }
  | { is: 'done'; found: Found; google: 'waiting' | 'in' | 'none' }
  | { is: 'stop'; title: string; body: string; plan: boolean }

const ask = async (body: object, signal: AbortSignal) => {
  const res = await fetch('/tools/check', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal })
  return res.json()
}

const tidy = (s: string) => s.trim().replace(/^https?:\/\//i, '').replace(/^www\./i, '').replace(/\/.*$/, '')

export function Checker() {
  const [url, setUrl] = useState('')
  const [stage, setStage] = useState<Stage>({ is: 'idle' })
  const [error, setError] = useState('')
  const [picked, setPicked] = useState(0)
  const running = useRef<AbortController | null>(null)
  const box = useRef<HTMLInputElement>(null)

  useEffect(() => () => running.current?.abort(), [])

  const result = useMemo(() => (stage.is === 'done' ? report(stage.found.checks) : null), [stage])
  const heights = useMemo(() => (result ? result.steps.map((s) => s.rate) : [0, 0, 0, 0, 0]), [result])

  async function run(e: React.FormEvent) {
    e.preventDefault()
    const site = url.trim()
    if (!site) {
      setError('Type a website address first.')
      box.current?.focus()
      return
    }
    running.current?.abort()
    const job = new AbortController()
    running.current = job
    setError('')
    setStage({ is: 'busy', host: tidy(site) })
    box.current?.blur()
    try {
      const r: CheckReply = await ask({ do: 'page', url: site }, job.signal)
      if (job.signal.aborted) return
      if (!r.ok) {
        setError(r.message)
        setStage({ is: 'idle' })
        return
      }
      if (r.kind === 'social') {
        setStage({ is: 'stop', title: 'That is a social page, not a website.', body: 'It belongs to someone else, and it rarely shows up when people search Google for what you do. A website of your own fixes both.', plan: true })
        return
      }
      if (r.kind === 'broken') {
        setStage({ is: 'stop', title: `${r.host} answered with an error.`, body: 'Open it on your phone. If it is broken there too, your customers are seeing the same thing, so fix that before anything else.', plan: false })
        return
      }
      setPicked(report(r.checks).weakest)
      setStage({ is: 'done', found: r, google: 'waiting' })
      // Google's phone speed test is slower, so it joins in when it is ready.
      const g: { ok: boolean; checks?: Check[] } = await ask({ do: 'speed', url: r.url }, job.signal).catch(() => ({ ok: false }))
      if (job.signal.aborted) return
      const extra = g.checks ?? []
      setStage((s) =>
        s.is !== 'done' ? s : extra.length ? { ...s, google: 'in', found: { ...s.found, checks: [...s.found.checks.filter((c) => !extra.some((x) => x.id === c.id)), ...extra] } } : { ...s, google: 'none' },
      )
    } catch {
      if (job.signal.aborted) return
      setError('That did not go through. Check your signal and try again.')
      setStage({ is: 'idle' })
    }
  }

  const step = result?.steps[picked]
  const line =
    stage.is === 'busy'
      ? `Opening ${stage.host}.`
      : stage.is === 'done' && result
        ? `${result.verdict}${result.first.length ? ` The weakest part is ${result.steps[result.weakest].weak}.` : ''}`
        : 'I look at the page you type and score five things a customer needs from it. Nothing is saved.'

  const message =
    stage.is === 'done' && result
      ? `Hi Che, I checked ${stage.found.host} on your site and it scored ${result.score} out of 100.${result.first.length ? ` It says to fix:\n${result.first.map((f) => `- ${f.title}`).join('\n')}` : ''}\n\nCan you take a look?`
      : ''

  return (
    <div className="tl-check">
      <div className="wrap">
        <form className="tl-form" onSubmit={run} noValidate>
          <label className="sr" htmlFor="tl-url">
            Your website address
          </label>
          <input
            id="tl-url"
            ref={box}
            type="text"
            inputMode="url"
            autoCapitalize="none"
            autoCorrect="off"
            autoComplete="url"
            spellCheck={false}
            maxLength={300}
            placeholder="yourwebsite.co.uk"
            value={url}
            aria-invalid={!!error}
            aria-describedby={error ? 'tl-err' : undefined}
            onChange={(e) => {
              setUrl(e.target.value)
              setError('')
            }}
          />
          <button type="submit" disabled={stage.is === 'busy'}>
            {stage.is === 'busy' ? 'Checking' : 'Check it'}
          </button>
        </form>
        {error && (
          <p className="tl-err" id="tl-err" role="alert">
            {error}
          </p>
        )}
        {stage.is === 'done' && result && (
          <p className="sr" role="status">
            {stage.found.host} scores {result.score} out of 100.
          </p>
        )}
        <p className="tl-line" aria-live="polite" key={line} data-big={stage.is === 'done' ? '' : undefined}>
          {line}
        </p>
      </div>

      <Range state={stage.is === 'done' ? 'done' : stage.is === 'busy' ? 'busy' : 'idle'} heights={heights} score={result?.score ?? 0} picked={picked} onPick={setPicked} />

      {stage.is === 'stop' && (
        <div className="wrap tl-out">
          <h2>{stage.title}</h2>
          <p className="tl-body">{stage.body}</p>
          {stage.plan && (
            <a className="btn" href="#plan">
              Find your plan
            </a>
          )}
        </div>
      )}

      {stage.is === 'done' && result && step && (
        <div className="wrap tl-out">
          <section key={step.id} className="tl-step" aria-label={step.q}>
            <h2>{step.q}</h2>
            {step.fix.length > 0 ? (
              <ul className="tl-fix">
                {step.fix.map((f) => (
                  <li key={f.id}>
                    <h3>{f.title}</h3>
                    <p>{f.fix}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="tl-body">Nothing to fix here.</p>
            )}
            {step.good.length > 0 && (
              <ul className="tl-good" aria-label="Already good">
                {step.good.map((c) => (
                  <li key={c.id}>
                    <svg width="16" height="16" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M3.5 9.5 7.3 13.2 14.5 5" />
                    </svg>
                    {goodLine(c)}
                  </li>
                ))}
              </ul>
            )}
            {step.id === 'open' && stage.google !== 'in' && (
              <p className="note">{stage.google === 'waiting' ? 'Google is still testing how fast it loads on a phone. This score updates when it answers.' : 'Google’s speed test did not answer, so speed here only means how quickly the page came back.'}</p>
            )}
          </section>
          <aside className="tl-first">
            {result.first.length > 0 && (
              <>
                <h2>Fix these first</h2>
                <ol>
                  {result.first.map((f) => (
                    <li key={f.id}>{f.title}</li>
                  ))}
                </ol>
              </>
            )}
            <a className="btn solid" href={whatsappHref(message)} target="_blank" rel="noopener noreferrer">
              Send me this result
            </a>
            <p className="note">
              It opens WhatsApp with your score typed out.
              {stage.found.unsure ? ' This site hides most of its page from automatic checks, so treat the score as a rough guess.' : ' It only checks the one page, so it is a good start and not the whole story.'}
            </p>
          </aside>
        </div>
      )}
    </div>
  )
}
