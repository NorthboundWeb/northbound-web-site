'use client'

import type { ChatClient, ChatKind, ChatMessage, ChatThread, Client } from '@/lib/team/types'

/**
 * The chat's state in the browser, and the loop that keeps it fresh.
 *
 * It asks the server for anything new every few seconds while a conversation
 * is active, slowing to every half minute once it has gone quiet, and every
 * half minute on the other modes (enough to keep the badge on the Chat tab
 * right). In a background tab, or when nobody has touched the kit for a
 * quarter of an hour, it asks every two minutes, and nothing is marked as
 * read until someone is back. If the server can't be reached it backs off.
 *
 * A message you send shows at once, marked as sending, and is confirmed or
 * marked "not sent" when the server answers. Every send carries a one-off
 * label, so trying again after a dropped connection can never post it twice.
 */

export type ChatState = {
  /** False until the server has answered once. */
  ready: boolean
  /** Messages waiting to be read, for the badge on the Chat tab. */
  unread: number
  /** The owner's list of conversations. Empty for everyone else. */
  threads: ChatThread[]
  /** The conversation on screen: a team member's id. Null while the owner is on his list. */
  thread: string | null
  /** Who that conversation is with. */
  with: string
  /** False when that team member is paused. */
  active: boolean
  /** True once this conversation's messages have arrived. */
  loaded: boolean
  messages: ChatMessage[]
  hasOlder: boolean
  loadingOlder: boolean
  /** The newest of your own messages that the other person has seen. */
  seenUpTo: number
  problem: '' | 'offline' | 'signedout'
}

export type SendInput = { kind: ChatKind; body: string; clientId?: string | null }

/** After this long with no tap or key press, the kit is treated as left open with nobody at it. */
const AWAY_MS = 15 * 60_000

type Conversation = { id: string; with: string; active: boolean; messages: ChatMessage[]; hasOlder?: boolean; seenUpTo: number; cursor: number }
type Reply = {
  ok: boolean
  message?: string | ChatMessage
  signedOut?: boolean
  unread?: number
  threads?: ChatThread[]
  conversation?: Conversation
  messages?: ChatMessage[]
  hasOlder?: boolean
  clients?: Client[]
}

async function call(body: object): Promise<Reply> {
  const res = await fetch('/team/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), cache: 'no-store', credentials: 'same-origin' })
  const data = (await res.json().catch(() => null)) as Reply | null
  if (!data || typeof data.ok !== 'boolean') throw new Error('no answer')
  return data
}

function newNonce() {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('')
}

/** Adds server messages to what's on screen: no doubles, oldest first, anything still sending kept at the end. */
function merge(old: ChatMessage[], fresh: ChatMessage[]) {
  const confirmed = new Map<number, ChatMessage>()
  let pending: ChatMessage[] = []
  for (const m of old) {
    if (m.pending) pending.push(m)
    else confirmed.set(m.id, m)
  }
  const before = pending.length
  const added: ChatMessage[] = []
  for (const m of fresh) {
    if (!confirmed.has(m.id)) {
      added.push(m)
      confirmed.set(m.id, m)
    }
    if (m.nonce) pending = pending.filter((p) => p.nonce !== m.nonce)
  }
  if (!added.length && pending.length === before) return { list: old, added }
  return { list: [...confirmed.values()].sort((a, b) => a.id - b.id).concat(pending), added }
}

export const chatClientOf = (c: Client): ChatClient => ({ id: c.id, business: c.business, contact: c.contact, phone: c.phone, town: c.town, website: c.website, notes: c.notes, score: c.scan?.score ?? null })

export class ChatStore {
  private s: ChatState
  private subs = new Set<() => void>()
  private timer: ReturnType<typeof setTimeout> | null = null
  private running = false
  private inFlight = false
  private wantAgain = false
  /** Goes up each time the owner changes conversation, so a late answer for the old one is ignored. */
  private gen = 0
  private cursor = 0
  private showing = false
  private lastNews = 0
  /** Failed checks in a row. Each one doubles the wait, up to two minutes. */
  private fails = 0
  private lastTouch = 0
  private unsent = new Map<string, SendInput & { thread: string }>()

  private onIncoming: ((from: string) => void) | null = null
  private onClients: ((clients: Client[]) => void) | null = null
  private onNotice: ((text: string) => void) | null = null

  /**
   * @param asOwner  which side of a conversation this person is on
   * @param fixed    a seller's own conversation, or the one whose page the owner has open; null for the owner at home, who picks
   * @param unread   what the server counted when it rendered the page
   */
  constructor(
    readonly asOwner: boolean,
    private readonly fixed: string | null,
    unread: number,
  ) {
    this.s = { ready: false, unread, threads: [], thread: fixed, with: '', active: true, loaded: false, messages: [], hasOlder: false, loadingOlder: false, seenUpTo: 0, problem: '' }
  }

  subscribe = (cb: () => void) => {
    this.subs.add(cb)
    return () => {
      this.subs.delete(cb)
    }
  }

  get = () => this.s

  private set(patch: Partial<ChatState>) {
    this.s = { ...this.s, ...patch }
    this.subs.forEach((f) => f())
  }

  /**
   * How the kit hears from the chat.
   * @param on.incoming  a message has arrived from someone while Chat was not on screen
   * @param on.clients   the server sent a fresh client list ("Request a build" moves a client on a stage)
   * @param on.notice    something the person should be told, in words
   */
  listen(on: { incoming: (from: string) => void; clients: (clients: Client[]) => void; notice: (text: string) => void }) {
    this.onIncoming = on.incoming
    this.onClients = on.clients
    this.onNotice = on.notice
  }

  /* ---------- the loop ---------- */

  start() {
    if (this.running) return
    this.running = true
    this.lastNews = this.lastTouch = Date.now()
    document.addEventListener('visibilitychange', this.wake)
    window.addEventListener('online', this.wake)
    window.addEventListener('pageshow', this.wake)
    window.addEventListener('pointerdown', this.touch, { passive: true })
    window.addEventListener('keydown', this.touch)
    void this.sync()
  }

  stop() {
    this.running = false
    if (this.timer) clearTimeout(this.timer)
    this.timer = null
    document.removeEventListener('visibilitychange', this.wake)
    window.removeEventListener('online', this.wake)
    window.removeEventListener('pageshow', this.wake)
    window.removeEventListener('pointerdown', this.touch)
    window.removeEventListener('keydown', this.touch)
  }

  private wake = () => {
    if (document.visibilityState !== 'visible') return
    this.lastTouch = Date.now()
    void this.sync()
  }

  /** A tap or a key press: somebody is here. Coming back after a break catches up straight away. */
  private touch = () => {
    const wasAway = this.away()
    this.lastTouch = Date.now()
    if (wasAway) void this.sync()
  }

  private away() {
    return document.visibilityState !== 'visible' || Date.now() - this.lastTouch > AWAY_MS
  }

  /** Quick while a conversation is active, slower once it has gone quiet or Chat isn't on screen, slowest when nobody is at the kit. */
  private delay() {
    let wait = 30_000
    if (this.away()) wait = 120_000
    else if (this.showing) {
      const quiet = Date.now() - this.lastNews
      wait = quiet < 120_000 ? 4000 : quiet < 600_000 ? 10_000 : 30_000
    }
    return Math.min(120_000, wait * 2 ** Math.min(this.fails, 5))
  }

  private schedule() {
    if (this.timer) clearTimeout(this.timer)
    this.timer = this.running ? setTimeout(() => void this.sync(), this.delay()) : null
  }

  /** Chat mode has come on screen, or left it. */
  setShowing(showing: boolean) {
    if (this.showing === showing) return
    this.showing = showing
    this.lastNews = Date.now()
    if (showing) void this.sync()
    else this.schedule()
  }

  /** The owner opens a conversation from his list, or goes back to the list with null. */
  open(thread: string | null) {
    if (this.fixed || thread === this.s.thread) return
    this.gen++
    this.cursor = 0
    const t = this.s.threads.find((x) => x.id === thread)
    this.set({ thread, with: t?.name ?? '', active: t?.active ?? true, loaded: false, messages: [], hasOlder: false, loadingOlder: false, seenUpTo: 0 })
    this.lastNews = Date.now()
    void this.sync()
  }

  async sync(): Promise<void> {
    if (!this.running) return
    if (this.inFlight) {
      this.wantAgain = true
      return
    }
    this.inFlight = true
    const gen = this.gen
    const thread = this.s.thread
    // What's on screen counts as read only while someone is there to see it.
    const looking = this.showing && !!thread && !this.away()
    try {
      const r = await call({ do: 'sync', thread, after: this.cursor, open: looking })
      if (r.signedOut) {
        this.set({ ready: true, problem: 'signedout' })
        this.stop()
        return
      }
      if (!r.ok) throw new Error('refused')
      this.fails = 0
      const patch: Partial<ChatState> = { ready: true, problem: '', unread: r.unread ?? 0 }
      // Someone has written while Chat was off screen: say who, once.
      if (this.s.ready && !this.showing && (r.unread ?? 0) > this.s.unread) {
        const who = r.threads ? r.threads.find((t) => t.unread > (this.s.threads.find((o) => o.id === t.id)?.unread ?? 0))?.name : r.conversation?.with
        if (who) this.onIncoming?.(who)
      }
      if (r.threads) patch.threads = r.threads
      const c = r.conversation
      if (c && gen === this.gen && c.id === thread) {
        const { list, added } = merge(this.s.messages, c.messages)
        if (added.length) this.lastNews = Date.now()
        this.cursor = Math.max(this.cursor, c.cursor)
        Object.assign(patch, { messages: list, loaded: true, with: c.with, active: c.active, seenUpTo: c.seenUpTo })
        if (c.hasOlder !== undefined && !this.s.loaded) patch.hasOlder = c.hasOlder
      }
      this.set(patch)
    } catch {
      this.fails++
      this.set({ problem: 'offline' })
    } finally {
      this.inFlight = false
      if (this.wantAgain) {
        this.wantAgain = false
        void this.sync()
      } else this.schedule()
    }
  }

  /* ---------- sending ---------- */

  /** Sends from the chat box: the message shows straight away and is confirmed when the server answers. */
  send(input: SendInput, client: ChatClient | null = null) {
    const thread = this.s.thread
    if (!thread) return
    const nonce = newNonce()
    this.unsent.set(nonce, { ...input, thread })
    const temp: ChatMessage = { id: -(Date.now() + Math.random()), nonce, fromOwner: this.asOwner, kind: input.kind, body: input.body.trim(), client, at: new Date().toISOString(), pending: 'sending' }
    this.set({ messages: [...this.s.messages, temp] })
    this.lastNews = Date.now()
    void this.deliver(nonce)
  }

  retry(nonce: string) {
    if (!this.unsent.has(nonce)) return
    this.mark(nonce, 'sending')
    void this.deliver(nonce)
  }

  discard(nonce: string) {
    this.unsent.delete(nonce)
    this.set({ messages: this.s.messages.filter((m) => m.nonce !== nonce || !m.pending) })
  }

  private mark(nonce: string, pending: 'sending' | 'failed') {
    this.set({ messages: this.s.messages.map((m) => (m.nonce === nonce && m.pending ? { ...m, pending } : m)) })
  }

  private async deliver(nonce: string) {
    const p = this.unsent.get(nonce)
    if (!p) return
    const gen = this.gen
    let r: Reply
    try {
      r = await call({ do: 'send', thread: p.thread, kind: p.kind, body: p.body, clientId: p.clientId ?? null, nonce })
    } catch {
      // No answer at all: it may or may not have arrived. Trying again is safe.
      return this.mark(nonce, 'failed')
    }
    if (r.signedOut) {
      this.mark(nonce, 'failed')
      return this.set({ problem: 'signedout' })
    }
    if (!r.ok || typeof r.message !== 'object') {
      // The server said no, and said why. Sending the same thing again won't help.
      this.discard(nonce)
      return this.onNotice?.(typeof r.message === 'string' ? r.message : 'Couldn’t send that.')
    }
    this.unsent.delete(nonce)
    if (r.clients) this.onClients?.(r.clients)
    if (gen === this.gen) this.set({ messages: merge(this.s.messages, [r.message]).list })
  }

  /**
   * Sends a request from outside the chat (a client's card) and waits for the
   * answer, so the button that sent it can say truthfully whether it went.
   */
  async request(input: SendInput): Promise<{ ok: boolean; message: string }> {
    const thread = this.s.thread
    if (!thread) return { ok: false, message: 'Open a conversation first.' }
    const gen = this.gen
    try {
      const r = await call({ do: 'send', thread, kind: input.kind, body: input.body, clientId: input.clientId ?? null, nonce: newNonce() })
      if (r.signedOut) this.set({ problem: 'signedout' })
      if (!r.ok || typeof r.message !== 'object') return { ok: false, message: typeof r.message === 'string' ? r.message : 'Couldn’t send that.' }
      if (r.clients) this.onClients?.(r.clients)
      if (gen === this.gen) this.set({ messages: merge(this.s.messages, [r.message]).list })
      this.lastNews = Date.now()
      return { ok: true, message: '' }
    } catch {
      return { ok: false, message: 'Couldn’t send. Check your signal and try again.' }
    }
  }

  /** Loads the screenful above the oldest message showing. */
  async loadOlder() {
    const thread = this.s.thread
    const first = this.s.messages.find((m) => !m.pending)
    if (!thread || !first || this.s.loadingOlder) return
    const gen = this.gen
    this.set({ loadingOlder: true })
    try {
      const r = await call({ do: 'older', thread, before: first.id })
      if (gen !== this.gen) return
      if (!r.ok || !r.messages) throw new Error('refused')
      this.set({ messages: merge(this.s.messages, r.messages).list, hasOlder: !!r.hasOlder, loadingOlder: false })
    } catch {
      if (gen === this.gen) this.set({ loadingOlder: false })
      this.onNotice?.('Couldn’t load earlier messages. Try again.')
    }
  }
}
