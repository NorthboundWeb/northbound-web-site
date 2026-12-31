'use client'

import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import Link from '@/components/turn-link'
import { briefNow, whoLine, type Brief } from '@/lib/brief'
import { whatsappHref } from '@/lib/contact'
import { NEEDS } from '@/lib/models'
import { buildPackages } from '@/lib/services'
import { demoBySlug } from '@/lib/showcase'
import { clearDraft, loadDraft, loadPhotos, saveDraft, savePhotos, type Draft } from '@/lib/start/draft'
import {
  BUILD_GROUPS,
  buildValue,
  LAST_BOOKABLE_DAYS,
  MAX_PHOTOS,
  HEADLINE,
  PHOTO_MAX_BYTES,
  PHOTO_MAX_EDGE,
  REPLY_OPTIONS,
  STEPS,
  addDays,
  composeRequest,
  dayDiff,
  dayKind,
  emptyStart,
  fmtDay,
  validateStep,
  type Photo,
  type StartForm,
  type StepId,
} from '@/lib/start/options'
import { goWithCurtain } from '../curtain'
import { LogoLink } from '../logo-link'
import { Stack, TRAYS } from '../machine/tray'
import { Lit, Tick } from '../mark'
import { SWIPE_BACK_EVENT } from '../swipe-back'
import { EmailFallback } from './email-fallback'
import '../site.css'
import './start.css'

/**
 * "Start a project": the request form, one question to a screen. Answers are
 * picked, dates included, and the request writes itself on a job card as
 * they go: beside the question on a computer, as the last screen on a phone.
 * Anything on the job card can be pressed to change it.
 *
 * Each screen is a history entry (?step=photos and so on), so back, the phone's
 * edge swipe and the site's swipe gesture go back one question.
 */

const IDS = STEPS.map((s) => s.id)
const idx = (id: StepId) => IDS.indexOf(id)

/** Phrases that add a line to the details, as they read in the sentence and as they start the line. */
const PROMPTS = [
  { say: 'who your customers are', line: 'My customers' },
  { say: 'which pages you need', line: 'Pages I need' },
  { say: 'what it has to do', line: 'It needs to' },
  { say: 'colours you like', line: 'Colours I like' },
  { say: 'websites you like', line: 'Websites I like' },
]

type Group = (typeof BUILD_GROUPS)[number]
/** What a heading means before they say more: the "not sure" answer in its list, or the heading itself. */
const vague = (g: Group) => buildValue(g, g.items.find((i) => i.startsWith('Not sure')))
const inGroup = (g: Group) => (v: string) => v === g.title || v.startsWith(`${g.title}: `)

/** What they chose around the site, put into the answers it belongs to. */
function fromBrief(b: Brief): Partial<StartForm> {
  const needs = NEEDS.filter((n) => b.needs.includes(n.id))
  const plan = buildPackages.find((p) => p.slug === b.plan)
  const who = whoLine(b)
  const details = [
    needs.length ? `It should ${needs.map((n) => n.ask).join(', ').replace(/, ([^,]*)$/, ' and $1')}.` : '',
    plan ? `I’m looking at the ${plan.name} plan${plan.yearly === null ? '' : b.yearly ? ', paid for the year' : ', paid monthly'}.` : '',
    b.wants,
    b.marks,
  ].filter(Boolean)
  if (!who && !details.length) return {}
  const has = (id: (typeof NEEDS)[number]['id']) => b.needs.includes(id)
  const build = [buildValue(BUILD_GROUPS[0], 'Business or services site')]
  if (has('class')) build.push(buildValue(BUILD_GROUPS[2], 'Classes or timetable'))
  else if (has('bookings')) build.push(buildValue(BUILD_GROUPS[2], 'Appointments'))
  if (has('orders')) build.push(vague(BUILD_GROUPS[3]))
  const trade = who.replace(/^I’m an? /, '').replace(/^What I do: /, '')
  return { build, trade: trade.charAt(0).toUpperCase() + trade.slice(1), details: details.join('\n') }
}

async function compress(file: File): Promise<Photo | null> {
  if (!file.type.startsWith('image/')) return null
  try {
    const bmp = await createImageBitmap(file)
    const scale = Math.min(1, PHOTO_MAX_EDGE / Math.max(bmp.width, bmp.height))
    const w = Math.max(1, Math.round(bmp.width * scale))
    const h = Math.max(1, Math.round(bmp.height * scale))
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    if (!ctx) return null
    ctx.drawImage(bmp, 0, 0, w, h)
    bmp.close()
    let quality = 0.82
    let blob: Blob | null = null
    for (let i = 0; i < 4; i++) {
      blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/jpeg', quality))
      if (blob && blob.size <= PHOTO_MAX_BYTES) break
      quality -= 0.15
    }
    if (!blob || blob.size > PHOTO_MAX_BYTES) return null
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const fr = new FileReader()
      fr.onload = () => resolve(String(fr.result))
      fr.onerror = () => reject(fr.error)
      fr.readAsDataURL(blob as Blob)
    })
    return {
      id: `${file.name}-${file.size}-${file.lastModified}`,
      name: file.name,
      type: 'image/jpeg',
      data: dataUrl.split(',')[1] ?? '',
      preview: dataUrl,
      bytes: blob.size,
    }
  } catch {
    return null
  }
}

export function StartFlow({ connected }: { connected: boolean }) {
  const [step, setStep] = useState<StepId>('offer')
  const [f, setF] = useState<StartForm>(emptyStart)
  const [photos, setPhotos] = useState<Photo[]>([])
  const [photoMsg, setPhotoMsg] = useState('')
  const [processing, setProcessing] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [errs, setErrs] = useState<Record<string, string>>({})
  const [sent, setSent] = useState<{ ref: string; name: string; replyVia: string; date: string; href: string; files: File[] } | null>(null)
  const [shareMsg, setShareMsg] = useState('')
  const [canShare, setCanShare] = useState(false)
  const [today, setToday] = useState('')
  const [openGroup, setOpenGroup] = useState('')
  /** The month on show. Until they turn the page it is the one with the day they chose, or the first day they could. */
  const [turned, setTurned] = useState<number | null>(null)
  const [draft, setDraft] = useState<Draft | null>(null)
  const [saved, setSaved] = useState(false)
  /** The form as we filled it in from what they chose. Nothing is worth saving until they add to it. */
  const [given, setGiven] = useState('')

  const heading = useRef<HTMLHeadingElement>(null)
  const fileInput = useRef<HTMLInputElement>(null)
  const detailsBox = useRef<HTMLTextAreaElement>(null)
  const firstRender = useRef(true)
  const sentRef = useRef(sent)
  const ready = useRef(false)

  /** Start from what they chose around the site, if they have chosen anything. */
  const fillIn = () => {
    const got = fromBrief(briefNow())
    if (!got.build) return
    const filled = { ...emptyStart(), ...got }
    setGiven(JSON.stringify(filled))
    setF(filled)
  }

  useEffect(() => {
    const q = new URLSearchParams(window.location.search)
    const like = demoBySlug(q.get('like') ?? '')
    if (like) {
      // Arrived from "Want one like this?" on a concept site: fill the request in.
      const feats = like.points.map((p) => p.title).join(', ')
      const text = `I’d like a website like your model ${like.name} (${like.trade.toLowerCase()}, ${like.place}). I liked: ${like.shows.join(', ').toLowerCase()}. I’d want: ${feats.toLowerCase()}.`
      const booking = /book/i.test(like.shows.join(' ') + like.ctaA)
      const pick = BUILD_GROUPS.find((g) => g.id === (booking ? 'booking' : 'website'))
      const val = pick ? buildValue(pick, booking ? 'Appointments' : 'Business or services site') : ''
      window.history.replaceState(null, '', window.location.pathname)
      window.history.pushState(null, '', '?step=details')
      setTimeout(() => {
        setF((x) => ({ ...x, build: x.build.length ? x.build : val ? [val] : [], details: x.details.trim() ? x.details : text }))
        setStep('details')
      }, 0)
    }
    const jump = q.get('build')
    if (jump && BUILD_GROUPS.some((g) => g.id === jump)) {
      // Arrived from a chip on the home page: open straight onto that heading.
      window.history.replaceState(null, '', window.location.pathname)
      window.history.pushState(null, '', '?step=build')
      setTimeout(() => {
        setStep('build')
        setOpenGroup(jump)
      }, 0)
    } else if (q.has('step')) window.history.replaceState(null, '', window.location.pathname)
    const t0 = setTimeout(() => {
      const d = like ? null : loadDraft()
      if (d && (d.f.build?.length || d.f.details?.trim() || d.f.name?.trim() || d.photoCount)) setDraft(d)
      else if (!like) fillIn()
      ready.current = true
    }, 0)
    const t = setTimeout(() => setToday(new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())), 0)
    return () => {
      clearTimeout(t)
      clearTimeout(t0)
    }
  }, [])

  useEffect(() => {
    if (!ready.current || sent || draft) return
    const t = setTimeout(() => {
      const blank = !f.build.length && !f.details.trim() && !f.name.trim() && !f.business.trim() && !f.website.trim() && !photos.length
      if (blank || (JSON.stringify(f) === given && !photos.length)) return
      saveDraft(f, step, photos.length)
      setSaved(true)
    }, 500)
    return () => clearTimeout(t)
  }, [f, step, photos.length, sent, draft, given])

  useEffect(() => {
    if (!ready.current || sent || draft) return
    void savePhotos(photos)
  }, [photos, sent, draft])

  useEffect(() => {
    sentRef.current = sent
    if (!sent?.files.length) return
    const t = setTimeout(() => setCanShare(typeof navigator.canShare === 'function' && navigator.canShare({ files: sent.files })), 0)
    return () => clearTimeout(t)
  }, [sent])

  useEffect(() => {
    const read = (): StepId => {
      const q = new URLSearchParams(window.location.search).get('step')
      return (IDS as readonly string[]).includes(q ?? '') ? (q as StepId) : 'offer'
    }
    const onPop = () => {
      if (sentRef.current) return goWithCurtain('/')
      setErrs({})
        setStep(read())
    }
    const onSwipe = (e: Event) => {
      if (sentRef.current) return
      if (read() !== 'offer') {
        e.preventDefault()
        window.history.back()
      }
    }
    window.addEventListener('popstate', onPop)
    window.addEventListener(SWIPE_BACK_EVENT, onSwipe)
    return () => {
      window.removeEventListener('popstate', onPop)
      window.removeEventListener(SWIPE_BACK_EVENT, onSwipe)
    }
  }, [])

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    heading.current?.focus({ preventScroll: true })
    window.scrollTo({ top: 0 })
  }, [step, sent])

  const set = <K extends keyof StartForm>(k: K, v: StartForm[K]) => {
    setF((prev) => ({ ...prev, [k]: v }))
    setErrs((prev) => {
      if (!prev[k as string]) return prev
      const next = { ...prev }
      delete next[k as string]
      return next
    })
  }

  async function resume() {
    if (!draft) return
    const d = draft
    setF({ ...emptyStart(), ...d.f, socials: d.f.socials?.length ? d.f.socials : [''] })
    if (d.photoCount) setPhotos(await loadPhotos())
    setDraft(null)
    const to = d.step === 'offer' ? 'build' : d.step
    window.history.pushState(null, '', `?step=${to}`)
    setStep(to)
  }

  function discardDraft() {
    void clearDraft()
    setDraft(null)
    setSaved(false)
    fillIn()
  }

  function goTo(id: StepId) {
    if (id === step) return
    if (draft) discardDraft()
    setErrs({})
    window.history.pushState(null, '', id === 'offer' ? window.location.pathname : `?step=${id}`)
    setStep(id)
  }

  function next() {
    const found = validateStep(step, f, today)
    if (Object.keys(found).length) {
      setErrs(found)
      const first = Object.keys(found)[0]
      requestAnimationFrame(() => document.getElementById(`sf-${first}`)?.focus())
      return
    }
    if (step === 'review') return submit()
    goTo(IDS[idx(step) + 1])
  }

  function back() {
    if (new URLSearchParams(window.location.search).get('step')) window.history.back()
    else goTo(IDS[Math.max(0, idx(step) - 1)])
  }

  async function addFiles(list: FileList | File[]) {
    const files = Array.from(list)
    if (!files.length) return
    setProcessing(true)
    setPhotoMsg('')
    const room = MAX_PHOTOS - photos.length
    const take = files.slice(0, Math.max(0, room))
    const skipped: string[] = []
    if (files.length > room) skipped.push(`${files.length - room} over the limit of ${MAX_PHOTOS}`)
    const done: Photo[] = []
    for (const file of take) {
      const p = await compress(file)
      if (p) done.push(p)
      else skipped.push(file.name)
    }
    setPhotos((prev) => {
      const seen = new Set(prev.map((p) => p.id))
      return [...prev, ...done.filter((p) => !seen.has(p.id))].slice(0, MAX_PHOTOS)
    })
    setProcessing(false)
    setPhotoMsg(
      done.length
        ? `Added ${done.length} photo${done.length === 1 ? '' : 's'}.${skipped.length ? ` Skipped: ${skipped.join(', ')}.` : ''}`
        : skipped.length
          ? `Could not add: ${skipped.join(', ')}. Photos only (JPG, PNG, HEIC from most phones works).`
          : ''
    )
  }

  function addPrompt(p: string) {
    if (f.details.includes(`${p}: `)) return
    const line = `${p}: `
    const cur = f.details
    const nextText = cur && !cur.endsWith('\n') ? `${cur}\n${line}` : `${cur}${line}`
    set('details', nextText)
    requestAnimationFrame(() => {
      const el = detailsBox.current
      if (!el) return
      el.focus()
      el.setSelectionRange(nextText.length, nextText.length)
    })
  }

  /** Sends the request as a WhatsApp message to Che. Runs inside the click, so the new tab is not blocked. */
  function submit() {
    const ref = `NB-${Math.random().toString(36).slice(2, 8).toUpperCase()}`
    const href = whatsappHref(`${composeRequest(f, today, photos.length)}\n\nRef ${ref}`)
    const files = photos.map((p) => {
      const bin = atob(p.data)
      const bytes = new Uint8Array(bin.length)
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
      return new File([bytes], `${p.name.replace(/\.[^.]+$/, '') || 'photo'}.jpg`, { type: 'image/jpeg' })
    })
    window.open(href, '_blank', 'noopener,noreferrer')
    void clearDraft()
    setSent({ ref, name: f.name, replyVia: f.replyVia, date: f.date, href, files })
  }

  async function sharePhotos() {
    if (!sent?.files.length) return
    try {
      await navigator.share({ files: sent.files, title: `Photos for ${sent.ref}` })
      setShareMsg('Shared. Pick my chat in WhatsApp if it did not open there.')
    } catch (e) {
      if ((e as Error)?.name !== 'AbortError') setShareMsg('Your browser could not share them. Attach them in the WhatsApp chat with the paperclip.')
    }
  }

  /** A heading: opens its list, and counts as chosen from the first press. Press it again while it is open to take it back. */
  function pickGroup(g: Group) {
    const mine = f.build.filter(inGroup(g))
    const rest = f.build.filter((v) => !inGroup(g)(v))
    const open = openGroup === g.id || (!g.items.length && mine.length > 0)
    if (open && mine.length) {
      setOpenGroup('')
      set('build', rest)
    } else {
      setOpenGroup(g.items.length ? g.id : '')
      if (!mine.length) set('build', [...f.build, vague(g)])
    }
  }
  function pickItem(g: Group, item: string) {
    const v = buildValue(g, item)
    const rest = f.build.filter((x) => !inGroup(g)(x))
    const mine = f.build.filter(inGroup(g)).filter((x) => x !== vague(g))
    if (v === vague(g)) return set('build', [...rest, v])
    const next = mine.includes(v) ? mine.filter((x) => x !== v) : [...mine, v]
    set('build', [...rest, ...(next.length ? next : [vague(g)])])
  }

  // ---- calendar ---------------------------------------------------------------
  const months = useMemo(() => {
    if (!today) return []
    const out: { key: string; label: string; cells: (string | null)[] }[] = []
    const [y0, m0] = today.split('-').map(Number)
    for (let k = 0; k < 5; k++) {
      const y = y0 + Math.floor((m0 - 1 + k) / 12)
      const m = ((m0 - 1 + k) % 12) + 1
      const first = `${y}-${String(m).padStart(2, '0')}-01`
      const lead = (new Date(`${first}T12:00:00Z`).getUTCDay() + 6) % 7
      const days = new Date(Date.UTC(y, m, 0)).getUTCDate()
      const cells: (string | null)[] = Array.from({ length: lead }, () => null)
      for (let d = 1; d <= days; d++) cells.push(`${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`)
      out.push({ key: first, label: fmtDay(first, { month: 'long', year: 'numeric' }), cells })
    }
    return out
  }, [today])

  const err = (k: string) =>
    errs[k] ? (
      <p className="err" role="alert" id={`sf-e-${k}`}>
        {errs[k]}
      </p>
    ) : null

  const input = (k: 'business' | 'trade' | 'website' | 'portfolio' | 'name' | 'email' | 'phone', label: string, opts: { type?: string; ac?: string; optional?: boolean; placeholder?: string } = {}) => (
    <div className="rq-field">
      <label htmlFor={`sf-${k}`}>
        {label}
        {opts.optional && <i>if you have one</i>}
      </label>
      <input id={`sf-${k}`} type={opts.type ?? 'text'} autoComplete={opts.ac ?? 'off'} placeholder={opts.placeholder} value={f[k]} onChange={(e) => set(k, e.target.value)} aria-invalid={errs[k] ? true : undefined} aria-describedby={errs[k] ? `sf-e-${k}` : undefined} />
      {err(k)}
    </div>
  )

  // ---- the blue page: their request so far, each line a way back to its question ---
  const socials = f.socials.filter((s) => s.trim())
  const short = (x: string, n: number) => (x.length > n ? `${x.slice(0, n).trimEnd()}…` : x)
  const lines: { id: StepId; text: string; ask: string }[] = [
    { id: 'build', ask: 'What to build', text: f.build.map((v) => v.replace(/: Not sure.*$/, '').replace(/^([^:]+): (.+)$/, (_, g: string, i: string) => `${g}, ${i.charAt(0).toLowerCase()}${i.slice(1)}`)).join(' and ') },
    { id: 'details', ask: 'The details', text: [f.business.trim(), f.trade.trim(), short(f.details.trim().replace(/\s+/g, ' '), 150)].filter(Boolean).join('. ') },
    { id: 'photos', ask: 'Photos', text: photos.length ? `${photos.length} photo${photos.length === 1 ? '' : 's'} to send` : '' },
    { id: 'links', ask: 'Where to see you now', text: [f.website.trim(), ...socials, f.portfolio.trim()].filter(Boolean).join(', ') },
    { id: 'date', ask: 'When you want it', text: f.date ? `Ready around ${fmtDay(f.date, { weekday: 'long', day: 'numeric', month: 'long' })}` : '' },
    { id: 'you', ask: 'Who it’s for', text: f.name.trim() ? `${f.name.trim()}${f.replyVia ? `, reply by ${f.replyVia === 'whatsapp' ? `WhatsApp${f.phone.trim() ? ` on ${f.phone.trim()}` : ''}` : `email${f.email.trim() ? ` to ${f.email.trim()}` : ''}`}` : ''}` : '' },
  ]
  const slip = (
    <ul className="rq-slip">
      {lines.map((l) => (
        <li key={l.id}>
          <button type="button" data-here={l.id === step ? '' : undefined} data-empty={l.text ? undefined : ''} onClick={() => goTo(l.id)}>
            {l.text || l.ask}
          </button>
        </li>
      ))}
    </ul>
  )

  // ---- sent ------------------------------------------------------------------------
  if (sent) {
    const first = sent.name.trim().split(/\s+/)[0] || 'friend'
    const d0 = today || sent.date
    const n = sent.files.length
    return (
      <div className="rq" data-blue="">
        <header className="rq-top">
          <LogoLink />
          <span>Ref {sent.ref}</span>
        </header>
        <main className="rq-q" id="main">
          <h1 tabIndex={-1} ref={heading}>
            Now press send in WhatsApp, {first}.
          </h1>
          <p className="more">Your request is typed out in a chat with me. Press send there and I’ll reply {sent.replyVia === 'email' ? 'by email' : 'in the same chat'}. Nothing is charged until you say go ahead.</p>
          <div className="rq-send">
            <a className="btn" href={sent.href} target="_blank" rel="noopener noreferrer">
              Open WhatsApp again
            </a>
            {n > 0 &&
              (canShare ? (
                <button type="button" className="go" onClick={sharePhotos}>
                  Send my {n} photo{n === 1 ? '' : 's'}
                </button>
              ) : (
                <p>Then attach your {n} photo{n === 1 ? '' : 's'} in the chat with the paperclip.</p>
              ))}
          </div>
          {shareMsg && (
            <p className="more" aria-live="polite">
              {shareMsg}
            </p>
          )}
          <ol className="rq-next" aria-label="What happens next">
            <li>
              <b>{fmtDay(d0, { weekday: 'long' })}</b> I read it and reply, within a day.
            </li>
            <li>
              <b>
                {fmtDay(addDays(d0, 1), { weekday: 'long' })} to {fmtDay(addDays(d0, 3), { weekday: 'long' })}
              </b>{' '}
              I build it. Three days is my estimate.
            </li>
            <li>
              <b>{fmtDay(sent.date, { weekday: 'long', day: 'numeric', month: 'long' })}</b> Around when it should be ready.
            </li>
          </ol>
          {connected && <EmailFallback name={f.name} email={f.email} refCode={sent.ref} message={`${composeRequest(f, d0, n)}\n\nRef ${sent.ref}`} />}
          <p className="more">
            <Link href="/work" className="go">
              Look round the twelve websites
            </Link>
          </p>
        </main>
      </div>
    )
  }

  const at = idx(step)
  const isOffer = step === 'offer'
  const can = (iso: string | null) => !!iso && ['maybe', 'open'].includes(dayKind(today, iso))
  const page = turned ?? Math.max(0, months.findIndex((m) => (f.date ? m.cells.includes(f.date) : m.cells.some(can))))
  const month = months[page]
  const soonest = today ? addDays(today, 4) : ''

  return (
    <div className="rq" data-first={isOffer ? '' : undefined} data-blue={step === 'review' ? '' : undefined}>
      {isOffer && (
        <span className="rq-parts">
          <Stack parts={TRAYS} front="heating" gap={2.3} sizes="(min-width: 760px) 38vw, 74vw" />
        </span>
      )}
      <header className="rq-top">
        <LogoLink />
        <span>{isOffer ? '' : step === 'review' ? 'Check it over' : `${at} of ${STEPS.length - 2}`}</span>
        <i style={{ scale: `${at / (STEPS.length - 1)} 1` }} aria-hidden="true" />
      </header>
      <main className="rq-in" id="main">
        <form
          className="rq-q"
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            next()
          }}
          aria-label={`Start a project: ${STEPS[at].label}`}
          id="sf-form"
          key={step}
        >
          {isOffer && (
            <>
              {draft && (
                <div className="rq-back" role="region" aria-label="Saved request">
                  <p>
                    <b>Welcome back{draft.f.name?.trim() ? `, ${draft.f.name.trim().split(/\s+/)[0]}` : ''}.</b> I kept what you’d filled in on this device.
                  </p>
                  <button type="button" className="btn" onClick={() => void resume()}>
                    Carry on
                  </button>
                  <button type="button" className="go" onClick={discardDraft}>
                    Start again
                  </button>
                </div>
              )}
              <h1 tabIndex={-1} ref={heading}>
                {HEADLINE}
              </h1>
              {given && !draft && (
                <p className="rq-given">
                  <Tick wait={500} /> What you’ve chosen is already filled in.
                </p>
              )}
              <ol className="rq-how">
                <li>Answer six short questions. You can skip the photos and links.</li>
                <li>It opens in WhatsApp, already typed out, and you press send.</li>
                <li>I reply within a day with the plan that fits. Nothing is charged until you say go ahead.</li>
              </ol>
              <p className="more">
                Not sure what it costs?{' '}
                <Link href="/services" className="go">
                  See the plans
                </Link>
              </p>
            </>
          )}

          {step === 'build' && (
            <>
              <h1 tabIndex={-1} ref={heading}>
                What should I build?
              </h1>
              <p className="more">Pick as many as you like.</p>
              <ul className="rq-build" id="sf-build" tabIndex={-1}>
                {BUILD_GROUPS.map((g) => {
                  const open = openGroup === g.id
                  const mine = f.build.filter(inGroup(g))
                  return (
                    <li key={g.id} data-open={open ? '' : undefined}>
                      <button type="button" className="pick" aria-pressed={mine.length > 0} aria-expanded={g.items.length ? open : undefined} onClick={() => pickGroup(g)}>
                        {g.title}
                        <Lit on={mine.length > 0} />
                      </button>
                      {g.items.length > 0 && (
                        <div className="rq-more" inert={!open}>
                          <div>
                            <p>
                              {g.items.map((item) => (
                                <button key={item} type="button" className="pick" aria-pressed={f.build.includes(buildValue(g, item))} onClick={() => pickItem(g, item)}>
                                  {item}
                                  <Lit on={open && f.build.includes(buildValue(g, item))} />
                                </button>
                              ))}
                            </p>
                          </div>
                        </div>
                      )}
                    </li>
                  )
                })}
              </ul>
              {err('build')}
            </>
          )}

          {step === 'details' && (
            <>
              <h1 tabIndex={-1} ref={heading}>
                Tell me about it.
              </h1>
              <p className="more rq-say">
                The more I know, the closer the first version will be. It helps to say{' '}
                {PROMPTS.map((p, i) => (
                  <Fragment key={p.line}>
                    {i === PROMPTS.length - 1 && 'and '}
                    <span>
                      <button type="button" className="pick" aria-pressed={f.details.includes(`${p.line}: `)} onClick={() => addPrompt(p.line)}>
                        {p.say}
                        <Lit on={f.details.includes(`${p.line}: `)} />
                      </button>
                      {i < PROMPTS.length - 2 && ','}
                      {i === PROMPTS.length - 1 && '.'}
                    </span>{' '}
                  </Fragment>
                ))}
              </p>
              <div className="rq-fields">
                <div className="rq-field">
                  <label htmlFor="sf-details" className="sr">
                    Your details
                  </label>
                  <textarea id="sf-details" ref={detailsBox} rows={6} value={f.details} onChange={(e) => set('details', e.target.value)} placeholder="What the business does, who it’s for, and what the website has to do" aria-invalid={errs.details ? true : undefined} aria-describedby={errs.details ? 'sf-e-details' : undefined} />
                  {err('details')}
                </div>
                {input('business', 'Business name', { optional: true, ac: 'organization' })}
                {input('trade', 'What you do', { placeholder: 'Mobile dog groomer in Leeds' })}
              </div>
            </>
          )}

          {step === 'photos' && (
            <>
              <h1 tabIndex={-1} ref={heading}>
                Got any photos?
              </h1>
              <p className="more">Your work, your place, your logo, your team. Up to {MAX_PHOTOS}. You drop them into our chat after you press send, and I can work without them.</p>
              <input
                ref={fileInput}
                id="sf-files"
                type="file"
                accept="image/*"
                multiple
                className="sr"
                tabIndex={-1}
                aria-hidden="true"
                onChange={(e) => {
                  if (e.target.files) void addFiles(e.target.files)
                  e.target.value = ''
                }}
              />
              <ul
                className="rq-photos"
                data-over={dragging ? '' : undefined}
                onDragOver={(e) => {
                  e.preventDefault()
                  setDragging(true)
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => {
                  e.preventDefault()
                  setDragging(false)
                  void addFiles(e.dataTransfer.files)
                }}
              >
                {photos.map((p) => (
                  <li key={p.id}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.preview} alt={p.name} />
                    <button type="button" aria-label={`Remove ${p.name}`} onClick={() => setPhotos((prev) => prev.filter((x) => x.id !== p.id))}>
                      <svg viewBox="0 0 18 18" aria-hidden="true">
                        <path d="M4 4l10 10M14 4 4 14" />
                      </svg>
                    </button>
                  </li>
                ))}
                {photos.length < MAX_PHOTOS && (
                  <li className="rq-add">
                    <button type="button" onClick={() => fileInput.current?.click()} disabled={processing}>
                      {processing ? 'Getting them ready' : photos.length ? 'Add more' : 'Choose photos'}
                    </button>
                  </li>
                )}
              </ul>
              <p className="more" aria-live="polite">
                {photoMsg}
              </p>
            </>
          )}

          {step === 'links' && (
            <>
              <h1 tabIndex={-1} ref={heading}>
                Where can I see you now?
              </h1>
              <p className="more">Skip anything you don’t have.</p>
              <div className="rq-fields">
                {input('website', 'Your website', { type: 'url', ac: 'url', placeholder: 'yourbusiness.co.uk' })}
                <div className="rq-field">
                  <span className="rq-label">Your social pages</span>
                  {f.socials.map((s, i) => (
                    <div key={i} className="rq-social">
                      <label htmlFor={`sf-social-${i}`} className="sr">
                        Social page {i + 1}
                      </label>
                      <input
                        id={`sf-social-${i}`}
                        type="text"
                        value={s}
                        placeholder={i === 0 ? '@yourbusiness' : 'Another page'}
                        onChange={(e) => {
                          const v = [...f.socials]
                          v[i] = e.target.value
                          set('socials', v)
                        }}
                        aria-invalid={errs[`social-${i}`] ? true : undefined}
                      />
                      {f.socials.length > 1 && (
                        <button type="button" aria-label={`Remove social page ${i + 1}`} onClick={() => set('socials', f.socials.filter((_, j) => j !== i))}>
                          <svg viewBox="0 0 18 18" aria-hidden="true">
                            <path d="M4 4l10 10M14 4 4 14" />
                          </svg>
                        </button>
                      )}
                      {err(`social-${i}`)}
                    </div>
                  ))}
                  {f.socials.length < 6 && f.socials[f.socials.length - 1].trim() !== '' && (
                    <button type="button" className="go" onClick={() => set('socials', [...f.socials, ''])}>
                      Add another
                    </button>
                  )}
                </div>
                {input('portfolio', 'Anywhere with more of your work', { type: 'url', placeholder: 'Google Drive, Behance, anything' })}
              </div>
            </>
          )}

          {step === 'date' && (
            <>
              <h1 tabIndex={-1} ref={heading}>
                Which day do you want it?
              </h1>
              <p className="more">
                I take up to a day to read your request and about three to build, so {soonest ? fmtDay(soonest, { weekday: 'long', day: 'numeric', month: 'long' }) : 'the fifth day'} is the earliest. Dotted days could slip on a big job.
              </p>
              {month && (
                <div className="rq-cal" id="sf-date" tabIndex={-1} role="group" aria-label={`Choose a day in ${month.label}`}>
                  <div className="rq-month">
                    <h2 aria-live="polite">{month.label}</h2>
                    <button type="button" aria-label="Earlier month" disabled={page === 0} onClick={() => setTurned(page - 1)}>
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M14.5 5.5 8 12l6.5 6.5" />
                      </svg>
                    </button>
                    <button type="button" aria-label="Later month" disabled={page >= months.length - 1} onClick={() => setTurned(page + 1)}>
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M9.5 5.5 16 12l-6.5 6.5" />
                      </svg>
                    </button>
                  </div>
                  <div className="rq-week" aria-hidden="true">
                    {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
                      <span key={d}>{d}</span>
                    ))}
                  </div>
                  <div className="rq-days" key={month.key}>
                    {month.cells.map((iso, i) => {
                      if (!iso) return <span key={`b${i}`} aria-hidden="true" />
                      const k = dayKind(today, iso)
                      const ok = (k === 'maybe' || k === 'open') && dayDiff(today, iso) <= LAST_BOOKABLE_DAYS
                      const why = k === 'processing' ? ', I’m reading your request' : k === 'building' ? ', I’m building' : k === 'maybe' ? ', could slip on a big job' : ''
                      return (
                        <button key={iso} type="button" data-kind={k} disabled={!ok} aria-pressed={ok ? f.date === iso : undefined} aria-label={`${fmtDay(iso, { weekday: 'long', day: 'numeric', month: 'long' })}${why}`} onClick={() => set('date', iso)}>
                          <span>
                            {Number(iso.slice(8))}
                            <Lit on={f.date === iso} />
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}
              {err('date')}
            </>
          )}

          {step === 'you' && (
            <>
              <h1 tabIndex={-1} ref={heading}>
                Who am I building it for?
              </h1>
              <div className="rq-fields">
                {input('name', 'Your name', { ac: 'name' })}
                <div className="rq-field">
                  <span className="rq-label" id="sf-how">
                    Where should I reply? I won’t ring you.
                  </span>
                  <p className="rq-reply" role="group" aria-labelledby="sf-how" id="sf-replyVia" tabIndex={-1}>
                    {REPLY_OPTIONS.map((r) => (
                      <button key={r.id} type="button" className="pick" aria-pressed={f.replyVia === r.id} onClick={() => set('replyVia', r.id)}>
                        {r.label}
                        <Lit on={f.replyVia === r.id} />
                      </button>
                    ))}
                  </p>
                  {err('replyVia')}
                </div>
                {f.replyVia === 'whatsapp' && input('phone', 'Your WhatsApp number', { type: 'tel', ac: 'tel', placeholder: '07123 456789' })}
                {f.replyVia === 'email' && input('email', 'Your email', { type: 'email', ac: 'email', placeholder: 'you@example.com' })}
              </div>
            </>
          )}

          {step === 'review' && (
            <>
              <h1 tabIndex={-1} ref={heading}>
                Here’s what I’ll get.
              </h1>
              <p className="more">Press any line to change it. Sending opens WhatsApp with all of it typed out, and there’s nothing to pay yet.</p>
              {slip}
              {photos.length > 0 && (
                <button type="button" className="rq-thumbs" onClick={() => goTo('photos')} aria-label="Change your photos">
                  {photos.map((p) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={p.id} src={p.preview} alt="" />
                  ))}
                </button>
              )}
            </>
          )}
        </form>

        {!isOffer && step !== 'review' && (
          <aside className="rq-side" aria-label="Your request so far">
            <h2>Your request so far</h2>
            {slip}
          </aside>
        )}
      </main>

      <div className="rq-foot">
        <div>
          {!isOffer && (
            <button type="button" className="rq-prev" onClick={back}>
              Back
            </button>
          )}
          <button className="btn" type="submit" form="sf-form" disabled={processing}>
            {isOffer ? 'Start' : step === 'review' ? 'Send on WhatsApp' : (step === 'photos' && !photos.length) || (step === 'links' && !lines[3].text) ? 'Skip' : 'Next'}
          </button>
          {!isOffer && saved && <p>Saved on this device.</p>}
        </div>
      </div>
    </div>
  )
}
