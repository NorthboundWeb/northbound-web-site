'use client'

import { useEffect, useRef, useState, useTransition } from 'react'
import { saveClientAction, scanWebsite } from '@/app/team/actions'
import type { Finding, ScanResult } from '@/lib/team/analyse'
import type { ScanSummary } from '@/lib/team/types'
import { useTeam } from '../ui'

/** How many findings show before "Show more", and how many are kept with a client. */
const TOP = 3
const KEPT = 5
const STEPS = [
  [0, 'Opening the site…'],
  [3, 'Checking how it works on a phone…'],
  [8, 'Running Google’s speed test. This can take up to 30 seconds…'],
  [28, 'Nearly there…'],
] as const

const tone = (s: number) => (s >= 80 ? 'good' : s >= 60 ? 'ok' : s >= 40 ? 'weak' : 'poor')

function toSummary(r: ScanResult): ScanSummary {
  return {
    url: r.url,
    host: r.host,
    score: r.score,
    grade: r.grade,
    unsure: r.unsure,
    verdict: r.verdict,
    keep: r.keep.slice(0, KEPT).map((k) => k.title),
    change: r.change.slice(0, KEPT).map((k) => k.title),
    scannedAt: r.scannedAt,
  }
}

/** A sensible business name from the page title, or failing that from the address. */
function guessName(r: ScanResult) {
  const parts = r.title
    .split(/\s+[|–—·:•-]\s+/)
    .map((p) => p.trim())
    .filter((p) => p.length >= 3 && p.length <= 40 && !/^(home|homepage|welcome|index)$/i.test(p))
  if (parts.length) return parts.reduce((a, b) => (b.length < a.length ? b : a))
  const base = r.host.split('.')[0].replace(/[-_]+/g, ' ')
  return base.replace(/\b\w/g, (c) => c.toUpperCase())
}

/** A findings list that shows the top three, with the rest one tap away. */
function Findings({ items, ordered, empty }: { items: Finding[]; ordered?: boolean; empty: string }) {
  const [all, setAll] = useState(false)
  if (!items.length) return <p className="tc-none">{empty}</p>
  const shown = all ? items : items.slice(0, TOP)
  const List = ordered ? 'ol' : 'ul'
  return (
    <>
      <List>
        {shown.map((k) => (
          <li key={k.id}>
            <b>{k.title}</b>
            <span>{k.detail}</span>
          </li>
        ))}
      </List>
      {items.length > TOP && (
        <button type="button" className="tc-more" aria-expanded={all} onClick={() => setAll((v) => !v)}>
          {all ? 'Show fewer' : `Show ${items.length - TOP} more`}
        </button>
      )}
    </>
  )
}

/** The score bar. Mounts empty and fills on the next frame, so it animates each time a result shows. */
function Meter({ score }: { score: number }) {
  const [fill, setFill] = useState(0)
  useEffect(() => {
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setFill(score)))
    return () => cancelAnimationFrame(id)
  }, [score])
  return (
    <span className={`tc-meter ${tone(score)}`}>
      <i style={{ width: `${fill}%` }} />
    </span>
  )
}

/**
 * Paste a website, get a score out of 100, what we'd keep and what we'd change.
 * The result can be saved straight onto a client.
 */
export function CheckMode({ runRef }: { runRef: React.RefObject<((url: string, clientId?: string) => void) | null> }) {
  const { clients, setClients, toast, showClient } = useTeam()
  const [url, setUrl] = useState('')
  const [result, setResult] = useState<ScanResult | null>(null)
  const [error, setError] = useState('')
  const [elapsed, setElapsed] = useState(0)
  /** The check on screen that has been saved, and the client it was saved to. */
  const [saved, setSaved] = useState<{ key: string; clientId: string } | null>(null)
  const [pending, start] = useTransition()
  const [saving, startSave] = useTransition()
  const inputRef = useRef<HTMLInputElement>(null)

  /** `saveTo` is a client's id: a check started from their card is saved onto them without another tap. */
  const scan = (address: string, saveTo?: string) => {
    if (!address.trim() || pending) return
    setError('')
    setElapsed(0)
    start(async () => {
      const res = await scanWebsite(address)
      if (!res.ok) {
        setError(res.message)
        return
      }
      setResult(res.result)
      const c = saveTo ? clients.find((x) => x.id === saveTo) : undefined
      if (!c) return
      const r = await saveClientAction({ id: c.id, business: c.business, contact: c.contact, phone: c.phone, town: c.town, website: c.website || res.result.url, notes: c.notes, status: c.status, scan: toSummary(res.result) })
      if (!r.ok) return toast(r.message)
      setClients(r.clients)
      setSaved({ key: res.result.scannedAt, clientId: c.id })
      toast(`Checked, and saved to ${c.business}`)
    })
  }

  // Lets other modes say "check this address now" (a client's Check button).
  useEffect(() => {
    runRef.current = (address: string, clientId?: string) => {
      setUrl(address)
      setResult(null)
      scan(address, clientId)
    }
    return () => {
      runRef.current = null
    }
  })

  useEffect(() => {
    if (!pending) return
    const t0 = Date.now()
    const id = setInterval(() => setElapsed(Math.floor((Date.now() - t0) / 1000)), 500)
    return () => clearInterval(id)
  }, [pending])

  const save = () => {
    if (!result) return
    const summary = toSummary(result)
    startSave(async () => {
      const business = guessName(result)
      const r = await saveClientAction({ business, contact: '', phone: '', town: '', website: result.url, notes: '', status: 'talked', scan: summary })
      if (!r.ok) return toast(r.message)
      setClients(r.clients)
      const made = r.clients.find((c) => c.scan?.scannedAt === summary.scannedAt)
      if (made) setSaved({ key: result.scannedAt, clientId: made.id })
      toast(`Saved ${business} as a new client`)
    })
  }

  const step = [...STEPS].reverse().find(([s]) => elapsed >= s)?.[1] ?? STEPS[0][1]
  const savedTo = result && saved?.key === result.scannedAt ? saved.clientId : null

  return (
    <div>
      <form
        className="tc-form"
        onSubmit={(e) => {
          e.preventDefault()
          setResult(null)
          scan(url)
        }}
      >
        <label className="tk-vh" htmlFor="tc-url">
          Website address
        </label>
        <input
          ref={inputRef}
          id="tc-url"
          type="text"
          inputMode="url"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          placeholder="e.g. rosiescafe.co.uk"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          aria-invalid={!!error}
          aria-describedby={error ? 'tc-err' : undefined}
        />
        <button type="submit" className="btn solid" disabled={pending || !url.trim()}>
          {pending ? 'Checking…' : 'Check'}
        </button>
      </form>

      {pending && (
        <div className="tc-progress" role="status" aria-live="polite">
          <span className="tc-bar">
            <i style={{ width: `${Math.min(95, 8 + elapsed * 3)}%` }} />
          </span>
          <span key={step} className="tc-step">
            {step}
          </span>
        </div>
      )}
      {error && !pending && (
        <p id="tc-err" className="err" role="alert">
          {error}
        </p>
      )}

      {result && !pending && (
        <section className="tc-result" aria-label={`Result for ${result.host}`} key={result.scannedAt + result.host}>
          <div className="tc-scorecard">
            <div className="tc-scoreline">
              <p className="tc-host">{result.host}</p>
              <p className={`tc-grade ${result.unsure ? 'unsure' : tone(result.score)}`}>{result.unsure ? 'Rough guess' : result.grade}</p>
            </div>
            <p className="tc-score">
              {result.score}
              <small>/100</small>
            </p>
            <Meter score={result.score} />
            <p className="tc-verdict">{result.verdict}</p>
            <p className="tc-pitch">
              <b>Say:</b> {result.pitch}
            </p>
            {result.notes.map((n) => (
              <p key={n} className="tc-note">
                {n}
              </p>
            ))}
          </div>

          <div className="tc-actions">
            {savedTo ? (
              <button type="button" className="btn solid tk-pulse" onClick={() => showClient(savedTo)}>
                Saved. Open the client
              </button>
            ) : (
              <button type="button" className="btn solid" disabled={saving} onClick={save}>
                {saving ? 'Saving…' : 'Save as a client'}
              </button>
            )}
            <button
              type="button"
              className="btn"
              onClick={() => {
                setResult(null)
                setUrl('')
                setError('')
                window.scrollTo({ top: 0, behavior: 'smooth' })
                setTimeout(() => inputRef.current?.focus(), 300)
              }}
            >
              Check another
            </button>
          </div>

          <div className="tc-cols">
            <div className="tc-col keep">
              <h2>What we’d keep</h2>
              <Findings items={result.keep} empty="Nothing stands out as worth keeping." />
            </div>
            <div className="tc-col change">
              <h2>What we’d change</h2>
              <Findings items={result.change} ordered empty="Nothing major. Every check passed." />
            </div>
          </div>

        </section>
      )}
    </div>
  )
}
