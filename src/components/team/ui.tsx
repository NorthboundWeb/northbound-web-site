'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import type { Kit } from '@/lib/team/kit'
import type { ChatKind, Client, Member, ModeId, Viewer } from '@/lib/team/types'
import type { ChatStore } from './chat-store'

/* ---------- small things remembered on this phone (the mode you were last in, your name on the sign-in screen) ---------- */

const EVT = 'nb-team-store'
/** Mirrors localStorage so the kit still works where storage is blocked (private tabs). */
const mem = new Map<string, string>()

function read(key: string) {
  if (mem.has(key)) return mem.get(key) as string
  try {
    return localStorage.getItem(key) ?? ''
  } catch {
    return ''
  }
}

function subscribe(cb: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (e.key) mem.delete(e.key)
    cb()
  }
  window.addEventListener('storage', onStorage)
  window.addEventListener(EVT, cb)
  return () => {
    window.removeEventListener('storage', onStorage)
    window.removeEventListener(EVT, cb)
  }
}

/** `fallback` must be a constant (a literal, null, or something defined outside the component). */
export function useStored<T>(key: string, fallback: T): [T, (v: T) => void] {
  const raw = useSyncExternalStore(subscribe, () => read(key), () => '')
  const value = useMemo<T>(() => {
    if (!raw) return fallback
    try {
      return JSON.parse(raw) as T
    } catch {
      return fallback
    }
  }, [raw, fallback])
  const set = useCallback(
    (v: T) => {
      const next = JSON.stringify(v)
      mem.set(key, next)
      try {
        localStorage.setItem(key, next)
      } catch {}
      window.dispatchEvent(new Event(EVT))
    },
    [key],
  )
  return [value, set]
}

/** False on the server and during hydration, true after. For things that depend on this phone's storage. */
export function useHydrated() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  )
}

/* ---------- what every mode can reach ---------- */

export type TeamState = {
  viewer: Viewer
  kit: Kit
  /** True for the owner on his own page: he sees everyone's clients and the team. */
  ownerHome: boolean
  clients: Client[]
  setClients: (c: Client[]) => void
  members: Member[]
  setMembers: (m: Member[]) => void
  /** Which client's card is open in Clients. */
  openClient: string | null
  setOpenClient: (id: string | null) => void
  /** Jump to Clients with that client's card open. */
  showClient: (id: string) => void
  /** Switch mode. `checkUrl` opens Check and runs that address straight away; with `clientId` the result is saved onto that client. */
  go: (mode: ModeId, opts?: { checkUrl?: string; clientId?: string }) => void
  chat: ChatStore
  /** A request waiting in the chat box: which kind, and for which client once one is picked. */
  request: RequestDraft | null
  setRequest: (r: RequestDraft | null) => void
  /** Jump to Chat with a request started. */
  ask: (kind: Exclude<ChatKind, 'text'>, clientId?: string) => void
  toast: (text: string) => void
  /** Owner only: open a team member's page, or null to go back to his own. */
  openPage: (memberId: string | null, name?: string) => void
}

export type RequestDraft = { kind: Exclude<ChatKind, 'text'>; clientId: string | null }

export const TeamCtx = createContext<TeamState | null>(null)

export function useTeam() {
  const t = useContext(TeamCtx)
  if (!t) throw new Error('useTeam outside TeamApp')
  return t
}

/* ---------- helpers ---------- */

export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}

/** A WhatsApp link with the message typed in. With no number, WhatsApp asks who to send it to. */
export const waLink = (text: string, digits = '') => `https://wa.me/${digits}?text=${encodeURIComponent(text)}`

export const fmtDay = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'Europe/London' })

export const firstName = (s: string) => s.trim().split(/[\s,]+/)[0] ?? ''

/** Only http(s) addresses are ever turned into links. */
export const safeHref = (url: string) => (/^https?:\/\//i.test(url) ? url : undefined)

export const hostOf = (url: string) => {
  try {
    return new URL(url).host.replace(/^www\./, '')
  } catch {
    return url
  }
}

/**
 * What to do with the "phone or Instagram" a seller saved for a client.
 * Northbound talks to customers by message, not by phone call, so a UK mobile
 * number opens a WhatsApp chat and an @handle opens Instagram. Anything else
 * (a landline, a note) is shown as plain text.
 */
export function contactLink(raw: string): { label: string; href: string; wa?: string } | null {
  const v = raw.trim()
  const handle = v.match(/^(?:https?:\/\/(?:www\.)?instagram\.com\/|@)([a-z0-9._]{2,30})\/?$/i)
  if (handle) return { label: `Instagram @${handle[1]}`, href: `https://instagram.com/${handle[1]}` }
  const digits = v.replace(/[^\d+]/g, '').replace(/^\+/, '').replace(/^00/, '')
  const intl = /^07\d{9}$/.test(digits) ? '44' + digits.slice(1) : /^447\d{9}$/.test(digits) ? digits : ''
  if (intl) return { label: `WhatsApp ${v}`, href: `https://wa.me/${intl}`, wa: intl }
  return null
}

/* ---------- icons: plain strokes, one per mode ---------- */

const PATHS: Record<ModeId, React.ReactNode> = {
  pitch: <path d="M4 5h16v11H10l-6 4V5z" />,
  check: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="M20.5 20.5l-4.6-4.6" />
    </>
  ),
  price: (
    <>
      <path d="M3.5 12.5V4h8.5l8.5 8.5-8 8-9-8z" />
      <circle cx="8" cy="8.5" r="1.3" />
    </>
  ),
  clients: (
    <>
      <circle cx="9" cy="8.5" r="3.3" />
      <path d="M2.8 20c0-3.4 2.8-6 6.2-6s6.2 2.6 6.2 6" />
      <path d="M16 5.6a3.3 3.3 0 010 5.8M18 14.6c1.9.9 3.2 2.9 3.2 5.4" />
    </>
  ),
  chat: (
    <>
      <path d="M3 4h12v8.5H8.4L3 16.2V4z" />
      <path d="M18.4 9H21v11.6l-4.4-3.3H9.6v-1.7" />
    </>
  ),
}

export function ModeIcon({ mode, size = 22 }: { mode: ModeId; size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      {PATHS[mode]}
    </svg>
  )
}

/* ---------- buttons that confirm before doing something you can't undo ---------- */

/** Press and hold for about a second. A quick tap does nothing. */
export function HoldButton({ onConfirm, children, className = '' }: { onConfirm: () => void; children: React.ReactNode; className?: string }) {
  const [holding, setHolding] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const stop = () => {
    if (timer.current) clearTimeout(timer.current)
    timer.current = null
    setHolding(false)
  }
  const start = () => {
    if (timer.current) return
    setHolding(true)
    timer.current = setTimeout(() => {
      timer.current = null
      setHolding(false)
      onConfirm()
    }, 900)
  }
  return (
    <button
      type="button"
      className={`btn small tk-hold ${holding ? 'on' : ''} ${className}`}
      onPointerDown={start}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onKeyDown={(e) => {
        if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) start()
      }}
      onKeyUp={stop}
      onContextMenu={(e) => e.preventDefault()}
    >
      <i aria-hidden="true" />
      <span>{holding ? 'Keep holding…' : children}</span>
    </button>
  )
}

/** Tap once to arm, tap again within three seconds to do it. */
export function ConfirmButton({ onConfirm, children, className = '', disabled }: { onConfirm: () => void; children: React.ReactNode; className?: string; disabled?: boolean }) {
  const [armed, setArmed] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  return (
    <button
      type="button"
      disabled={disabled}
      className={`btn small ${armed ? 'tk-armed' : ''} ${className}`}
      onClick={() => {
        if (timer.current) clearTimeout(timer.current)
        if (armed) {
          setArmed(false)
          onConfirm()
        } else {
          setArmed(true)
          timer.current = setTimeout(() => setArmed(false), 3000)
        }
      }}
    >
      {armed ? 'Tap again to confirm' : children}
    </button>
  )
}

/** A button that copies text and says so. */
export function CopyButton({ text, children = 'Copy', className = 'btn small' }: { text: string; children?: React.ReactNode; className?: string }) {
  const [done, setDone] = useState(false)
  const { toast } = useTeam()
  return (
    <button
      type="button"
      className={`${className} ${done ? 'tk-pulse' : ''}`}
      onClick={async () => {
        if (await copyText(text)) {
          setDone(true)
          setTimeout(() => setDone(false), 1600)
        } else toast('Couldn’t copy on this browser. Press and hold the text instead.')
      }}
    >
      {done ? 'Copied' : children}
    </button>
  )
}

/** A panel that slides up from the bottom on a phone and sits in the middle on a bigger screen. */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current
    if (d && !d.open) d.showModal()
  }, [])
  return (
    <dialog
      ref={ref}
      className="tk-sheet"
      aria-label={title}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="tk-sheet-in">
        <div className="tk-sheet-head">
          <h2>{title}</h2>
          <button type="button" className="tk-x" aria-label="Close" onClick={onClose}>
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
