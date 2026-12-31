'use client'

import { useSyncExternalStore } from 'react'
import { whatsappHref } from './contact'
import { NEEDS, TRADES, type NeedId } from './models'
import { buildPackages, type PlanId } from './services'
import { PAINTS, type PaintId } from './street'

/**
 * What a visitor has chosen so far, and the message it adds up to. Every page
 * writes into the same brief, so choosing a trade on the home page and a plan
 * on the plans page ends up as one message to Che. It lasts for the browser
 * tab and goes nowhere until the visitor presses send in WhatsApp themselves.
 */
export type Brief = {
  /** A model website's slug, or 'own' when their trade is not one of the twelve. */
  trade: string
  /** What they do, in their words, when `trade` is 'own'. */
  own: string
  /** What the business is called, and the colour its shop is painted (home page). */
  name: string
  paint: PaintId | ''
  needs: NeedId[]
  plan: PlanId | ''
  yearly: boolean
  /** Whole sentences from the Tools page: what they told the plan finder, and how their website was marked. */
  wants: string
  marks: string
  /** The message once they have changed it by hand. Until then it writes itself. */
  text: string | null
}

const EMPTY: Brief = { trade: '', own: '', name: '', paint: '', needs: [], plan: '', yearly: false, wants: '', marks: '', text: null }
const KEY = 'nb-brief'

/** What they do, as the start of a sentence. Blank if they have not said. */
export function whoLine(b: Brief): string {
  if (b.trade === 'own') {
    const own = b.own.trim().replace(/[.\s]+$/, '')
    if (!own) return ''
    return /^(i|we|my|our)\b/i.test(own) ? own : `What I do: ${own}`
  }
  const t = TRADES.find((x) => x.slug === b.trade)
  return t ? `I’m ${t.am}` : ''
}

/** A piece of the message. `hit` marks the words that came from something they chosen. */
export type Part = { s: string; hit?: boolean }

export function partsOf(b: Brief): Part[] {
  const t = TRADES.find((x) => x.slug === b.trade)
  const own = b.trade === 'own' ? whoLine(b) : ''
  const needs = NEEDS.filter((n) => b.needs.includes(n.id))
  const plan = buildPackages.find((p) => p.slug === b.plan)
  const name = b.name.trim()
  if (!t && !own && !name && !needs.length && !plan && !b.wants && !b.marks) return [{ s: 'Hi Che, I’d like to talk about a website for my business.' }]
  const out: Part[] = [{ s: 'Hi Che. ' }]
  if (t) out.push({ s: `I’m ${/^an? /.exec(t.am)![0]}` }, { s: t.am.replace(/^an? /, ''), hit: true }, { s: '. ' })
  else if (own) out.push({ s: own, hit: true }, { s: '. ' })
  if (name) out.push({ s: 'My business is called ' }, { s: name, hit: true }, { s: /[.!?]$/.test(name) ? ' ' : '. ' })
  if (needs.length) {
    out.push({ s: 'I’d like a website that can ' })
    needs.forEach((n, i) => {
      if (i) out.push({ s: i === needs.length - 1 ? ' and ' : ', ' })
      out.push({ s: n.ask, hit: true })
    })
    out.push({ s: '.' })
  } else out.push({ s: 'I’d like to talk about a website.' })
  if (plan) out.push({ s: ' I’m looking at the ' }, { s: plan.name, hit: true }, { s: ` plan${plan.yearly === null ? '' : b.yearly ? ', paid for the year' : ', paid monthly'}.` })
  if (b.wants) out.push({ s: ` ${b.wants}` })
  if (b.marks) out.push({ s: ` ${b.marks}` })
  return out
}

export const compose = (b: Brief): string => partsOf(b).map((x) => x.s).join('')

/* ---------- one store for the whole tab ---------- */

let now: Brief = EMPTY
let read = false
const subs = new Set<() => void>()

function load(): Brief {
  if (read) return now
  read = true
  try {
    const raw = sessionStorage.getItem(KEY)
    if (raw) {
      const v = JSON.parse(raw) as Partial<Brief>
      now = {
        trade: v.trade === 'own' || TRADES.some((t) => t.slug === v.trade) ? v.trade! : '',
        own: typeof v.own === 'string' ? v.own.slice(0, 120) : '',
        name: typeof v.name === 'string' ? v.name.slice(0, 40) : '',
        paint: PAINTS.some((p) => p.id === v.paint) ? v.paint! : '',
        needs: NEEDS.map((n) => n.id).filter((id) => v.needs?.includes(id)),
        plan: buildPackages.some((p) => p.slug === v.plan) ? v.plan! : '',
        yearly: v.yearly === true,
        wants: typeof v.wants === 'string' ? v.wants.slice(0, 300) : '',
        marks: typeof v.marks === 'string' ? v.marks.slice(0, 600) : '',
        text: typeof v.text === 'string' ? v.text.slice(0, 2000) : null,
      }
    }
  } catch {
    // Storage blocked or unreadable: start with a blank page.
  }
  return now
}

export function setBrief(patch: Partial<Brief>) {
  const was = load()
  const next = { ...was, ...patch }
  // They have rewritten the message: swap our part of it for the new one if it is still in there, and leave the rest alone.
  if (was.text !== null && !('text' in patch)) {
    const old = compose(was)
    if (was.text.includes(old)) next.text = was.text.replace(old, compose(next))
  }
  if (next.text !== null && next.text === compose(next)) next.text = null
  now = next
  try {
    sessionStorage.setItem(KEY, JSON.stringify(now))
  } catch {}
  subs.forEach((f) => f())
}

export function toggleNeed(id: NeedId) {
  const has = load().needs
  setBrief({ needs: has.includes(id) ? has.filter((x) => x !== id) : [...has, id] })
}

const subscribe = (f: () => void) => {
  subs.add(f)
  return () => subs.delete(f)
}

/** The brief as it stands, for code that is not a component. */
export const briefNow = (): Brief => load()

export const useBrief = (): Brief => useSyncExternalStore(subscribe, load, () => EMPTY)

export const messageOf = (b: Brief) => b.text ?? compose(b)
export const sendHref = (b: Brief) => whatsappHref(messageOf(b).trim() || undefined)

/** Opens the message at the bottom of the screen (components/dock). */
export const MESSAGE_EVENT = 'nb:message'
export const openMessage = () => window.dispatchEvent(new Event(MESSAGE_EVENT))
