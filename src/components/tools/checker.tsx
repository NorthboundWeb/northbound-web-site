'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { STEPS, goodLine, report, type Check, type CheckReply, type Seen, type Step } from '@/lib/check'
import { openMessage, setBrief } from '@/lib/brief'
import { Tick } from '@/components/mark'

type Found = { host: string; url: string; unsure: boolean; checks: Check[]; seen: Seen }
type Google = 'waiting' | 'in' | 'none'
type Stage =
  | { is: 'idle' }
  | { is: 'busy' }
  | { is: 'done'; found: Found; google: Google }
  | { is: 'stop'; title: string; body: string; plan: boolean }

const ask = async (body: object, signal: AbortSignal) => {
  const res = await fetch('/tools/check', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal })
  return res.json()
}

/* ---- what a customer sees, with the marks on ---- */

/** A red line round something that needs fixing. */
const Flag = ({ on, wait }: { on: boolean; wait: number }) => <span className="tm-flag" data-on={on ? '' : undefined} style={{ '--wait': `${wait}ms` } as React.CSSProperties} aria-hidden="true" />

/** Something on the page: boxed in red if it needs fixing, plain if it is fine. */
function Mark({ bad, on, wait = 0, className = '', children }: { bad: boolean; on: boolean; wait?: number; className?: string; children: React.ReactNode }) {
  return (
    <span className={`tm-mark ${className}`}>
      {children}
      {bad && <Flag on={on} wait={300 + wait} />}
    </span>
  )
}

type Look = { host: string; seen: Seen; checks: Check[]; bad: (id: string) => boolean; on: boolean }

function OnGoogle({ host, seen, bad, on }: Look) {
  const [broken, setBroken] = useState(false)
  const name = host.replace(/\.(co\.uk|org\.uk|com|uk|net|org)$/i, '')
  return (
    <div className="tm-two">
      <figure>
        <figcaption>On Google</figcaption>
        <div className="tm-paper tm-google">
          <p className="tm-who">
            <i>{name.charAt(0)}</i>
            <span>{host}</span>
          </p>
          <Mark bad={bad('title')} on={on} className="tm-gtitle">
            {seen.title || 'No title'}
          </Mark>
          <Mark bad={bad('desc')} on={on} wait={350} className="tm-gdesc">
            {seen.desc || 'No summary, so Google picks a bit of your page.'}
          </Mark>
        </div>
      </figure>
      <figure>
        <figcaption>Shared on WhatsApp</figcaption>
        <div className="tm-paper tm-share">
          <Mark bad={bad('og')} on={on} wait={600} className="tm-shot">
            {seen.image && !broken ? (
              // eslint-disable-next-line @next/next/no-img-element -- the visitor's own share image, from their own site
              <img src={seen.image} alt="" referrerPolicy="no-referrer" loading="lazy" onError={() => setBroken(true)} />
            ) : (
              <span>{bad('og') ? 'No picture' : 'The picture would not load here'}</span>
            )}
          </Mark>
          <b>{seen.title || host}</b>
          <small>{host}</small>
        </div>
      </figure>
    </div>
  )
}

function OnPhone({ host, seen, checks, bad, on }: Look) {
  const speed = checks.find((c) => c.id === 'speed')
  const secure = !bad('https')
  return (
    <figure>
      <figcaption>On a phone</figcaption>
      <div className="tm-phone" data-small={bad('mobile') ? '' : undefined}>
        <Mark bad={!secure} on={on} className="tm-bar">
          {secure ? (
            <svg width="13" height="15" viewBox="0 0 13 15" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              <rect x="1.3" y="6.3" width="10.4" height="7.4" rx="1.8" />
              <path d="M3.6 6V4.2a2.9 2.9 0 0 1 5.8 0V6" />
            </svg>
          ) : (
            <em>Not secure</em>
          )}
          <span>{host}</span>
        </Mark>
        <Mark bad={bad('mobile')} on={on} wait={350} className="tm-page">
          <i />
          <i />
          <i />
          <i />
        </Mark>
      </div>
      <p className="tm-speed">
        <Mark bad={bad('speed')} on={on} wait={600}>
          {speed?.data?.score != null ? `${speed.data.score} out of 100` : `${(seen.ms / 1000).toFixed(1)} seconds`}
        </Mark>{' '}
        {speed?.data?.score != null ? 'for speed, from Google' : 'for the page to come back'}
      </p>
    </figure>
  )
}

function Proof({ seen, checks, bad, on }: Look) {
  const year = checks.find((c) => c.id === 'fresh')?.data?.n
  return (
    <ul className="tm-proof">
      <li>
        <Mark bad={bad('photos')} on={on}>
          <b>{seen.photos || 'No'}</b> {seen.photos === 1 ? 'photo' : 'photos'}
        </Mark>
      </li>
      <li>
        <Mark bad={bad('reviews')} on={on} wait={300}>
          <b>{bad('reviews') ? 'No' : 'Has'}</b> reviews
        </Mark>
      </li>
      {year != null && (
        <li>
          <Mark bad={bad('fresh')} on={on} wait={600}>
            <b>{year}</b> at the bottom
          </Mark>
        </li>
      )}
    </ul>
  )
}

function Asking({ bad, on }: Look) {
  return (
    <div className="tm-chat">
      <p>How much do you charge?</p>
      <Mark bad={bad('prices')} on={on} className="tm-reply">
        {bad('prices') ? 'Your page does not say' : 'Your page has prices'}
      </Mark>
      <p>Are you open on Saturday?</p>
      <Mark bad={bad('hours')} on={on} wait={400} className="tm-reply">
        {bad('hours') ? 'Your page does not say' : 'Your page has your hours'}
      </Mark>
    </div>
  )
}

function Ways({ seen, bad, on }: Look) {
  const ways: [string, boolean][] = [
    ['WhatsApp', seen.whatsapp],
    ['Form', seen.form],
    ['Email', seen.email],
  ]
  return (
    <div className="tm-ways">
      <Mark bad={bad('cta')} on={on} className="tm-way tm-main">
        {seen.cta || 'No clear button'}
      </Mark>
      <Mark bad={bad('call')} on={on} wait={300} className={`tm-way${seen.tel ? '' : ' tm-gone'}`}>
        {seen.tel ? 'Tap to call' : seen.number ? 'Number, but no tap to call' : 'No number'}
      </Mark>
      <span className="tm-mark tm-rest">
        {ways.map(([w, has]) => (
          <span key={w} className={`tm-way${has ? '' : ' tm-gone'}`}>
            {w}
          </span>
        ))}
        {bad('contact') && <Flag on={on} wait={600} />}
      </span>
    </div>
  )
}

const LOOKS: Record<string, React.ComponentType<Look>> = { find: OnGoogle, open: OnPhone, trust: Proof, answers: Asking, contact: Ways }

/** One question on the paper. Before a check it is only the question; the answer opens underneath it. */
function Question({ id, q, step, found, google, order }: { id: string; q: string; step?: Step; found?: Found; google?: Google; order: number }) {
  const ref = useRef<HTMLLIElement>(null)
  const [on, setOn] = useState(false)
  const ready = !!step
  useEffect(() => {
    const el = ref.current
    if (!el || !ready) return
    // the marks go on when you get to a question
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setOn(true), { rootMargin: '0px 0px -22% 0px' })
    io.observe(el)
    return () => {
      io.disconnect()
      setOn(false)
    }
  }, [ready, found?.url])
  const View = LOOKS[id]
  const bad = (x: string) => !!step?.fix.some((f) => f.id === x)
  return (
    <li ref={ref} className="tm-q" data-open={ready ? '' : undefined}>
      <div className="tm-ask">
        <h2>{q}</h2>
        {step && (
          <p className="tm-res">
            {step.fix.length ? (
              <span>{step.fix.length} to fix</span>
            ) : (
              <>
                <Tick on={on} wait={200} />
                <span className="sr">All good</span>
              </>
            )}
          </p>
        )}
      </div>
      <div className="tm-open">
        <div>
          {step && found && (
            <div className="tm-ans" style={{ '--o': order } as React.CSSProperties}>
              <div className="tm-look"><View host={found.host} seen={found.seen} checks={found.checks} bad={bad} on={on} /></div>
              <div className="tm-notes">
                {step.fix.length > 0 && (
                  <ul className="tm-fix">
                    {step.fix.map((f) => (
                      <li key={f.id}>
                        <h3>{f.title}</h3>
                        <p>{f.fix}</p>
                      </li>
                    ))}
                  </ul>
                )}
                {step.good.length > 0 && (
                  <ul className="tm-good" aria-label="Already good">
                    {step.good.map((c, i) => (
                      <li key={c.id}>
                        <Tick on={on} wait={500 + i * 120} />
                        {goodLine(c)}
                      </li>
                    ))}
                  </ul>
                )}
                {id === 'open' && google !== 'in' && (
                  <p className="note">{google === 'waiting' ? 'Google is still testing how fast it loads on a phone. This updates when it answers.' : 'Google’s speed test did not answer, so this is only how quickly the page came back.'}</p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </li>
  )
}

/* ---- the page ---- */

const HINT = 'yourwebsite.co.uk'

export function Checker() {
  const [url, setUrl] = useState('')
  const [stage, setStage] = useState<Stage>({ is: 'idle' })
  const [error, setError] = useState('')
  /* how many times it has been looked at */
  const [goes, setGoes] = useState(0)
  const running = useRef<AbortController | null>(null)
  const box = useRef<HTMLInputElement>(null)

  useEffect(() => () => running.current?.abort(), [])

  const result = useMemo(() => (stage.is === 'done' ? report(stage.found.checks) : null), [stage])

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
    setStage({ is: 'busy' })
    setGoes((n) => n + 1)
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

  const found = stage.is === 'done' ? stage.found : undefined
  /** The result as a sentence for the message. */
  const marks = () => {
    if (!found || !result) return ''
    const fix = result.first.map((f) => f.title.replace(/\.$/, ''))
    return `I checked ${found.host} on your site and it got ${result.score} out of 100.${fix.length ? ` It says to fix: ${fix.join('; ')}.` : ''}`
  }

  return (
    <>
      <section className="pg head tm tm-top">
        <h1>Would you walk in?</h1>
        <p className="more">Your website is your shop window. Type its address and I’ll look at it the way a customer does.</p>
        <form onSubmit={run} noValidate>
          <label className="sr" htmlFor="tm-url">
            Your website address
          </label>
          <div className="tm-box" style={{ '--n': Math.max(HINT.length, url.length) } as React.CSSProperties}>
            <input
              id="tm-url"
              ref={box}
              type="text"
              inputMode="url"
              enterKeyHint="go"
              autoCapitalize="none"
              autoCorrect="off"
              autoComplete="url"
              spellCheck={false}
              maxLength={300}
              placeholder={HINT}
              value={url}
              aria-invalid={!!error}
              aria-describedby={error ? 'tm-err' : 'tm-say'}
              onChange={(e) => {
                setUrl(e.target.value)
                setError('')
              }}
            />
          </div>
          <div className="tm-go">
            <button type="submit" className="btn solid" disabled={stage.is === 'busy'}>
              {stage.is === 'busy' ? 'Reading your page' : stage.is === 'done' ? 'Look again' : 'Look at my website'}
            </button>
            {error ? (
              <p className="tm-err" id="tm-err" role="alert">
                {error}
              </p>
            ) : (
              <p id="tm-say">Five questions a customer would ask, answered. Nothing is saved.</p>
            )}
          </div>
        </form>
      </section>

      <div className="tm pg">
      {stage.is === 'stop' && (
        <section className="tm-stop" role="status">
          <h2>{stage.title}</h2>
          <p>{stage.body}</p>
          {stage.plan && (
            <a className="btn" href="#plan">
              Find your plan
            </a>
          )}
        </section>
      )}

      {found && result && (
        <section className="tm-score" key={goes}>
          <p className="tm-num" role="status">
            <span className="tm-mark">
              <b>{result.score}</b>
            </span>
            <span>out of 100</span>
          </p>
          <div>
            <h2>{result.verdict}</h2>
            {result.first.length > 0 && (
              <>
                <p>Fix these first:</p>
                <ol>
                  {result.first.map((f) => (
                    <li key={f.id}>{f.title}</li>
                  ))}
                </ol>
              </>
            )}
            <button
              type="button"
              className="btn solid"
              onClick={() => {
                setBrief({ marks: marks() })
                openMessage()
              }}
            >
              Send me this result
            </button>
            <p className="note">
              It goes in your message, and you can change the words before you send it.
              {found.unsure ? ' This site hides most of its page from automatic checks, so treat the score as a rough guess.' : ' It only covers the one page, so it is a good start and not the whole story.'}
            </p>
          </div>
        </section>
      )}

      {stage.is !== 'stop' && (
        <ol className="tm-qs">
          {STEPS.map((s, i) => (
            <Question key={s.id} id={s.id} q={s.q} step={result?.steps[i]} found={found} google={stage.is === 'done' ? stage.google : undefined} order={i} />
          ))}
        </ol>
      )}
      </div>
    </>
  )
}
