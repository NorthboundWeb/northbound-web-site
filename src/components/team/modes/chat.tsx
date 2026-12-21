'use client'

import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { REPLIES, REQUESTS, requestFor, requestLine } from '@/lib/team/copy'
import { statusLabel, type ChatClient, type ChatMessage, type ChatThread } from '@/lib/team/types'
import { chatClientOf, type ChatState } from '../chat-store'
import { Sheet, contactLink, firstName, hostOf, safeHref, useTeam } from '../ui'

const MAX = 1000

/*
  Chat times are shown in the phone's own time zone (the rest of the kit uses UK
  time). Messages only ever render in the browser, after they have been
  fetched, so the server never has to guess what that zone is.
*/
const fmtTime = (iso: string) => new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })

const dayKey = (when: string | number) => {
  const d = new Date(when)
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
}

function dayLabel(iso: string) {
  const key = dayKey(iso)
  if (key === dayKey(Date.now())) return 'Today'
  if (key === dayKey(Date.now() - 86_400_000)) return 'Yesterday'
  return new Date(iso).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
}

/** The time for something from today, the date for anything older. */
const shortWhen = (iso: string) => (dayKey(iso) === dayKey(Date.now()) ? fmtTime(iso) : new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }))

const toEnd = (smooth: boolean) => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: smooth && !window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'auto' })

/** One line that says what a message is, for the owner's list of conversations. */
function preview(t: ChatThread) {
  if (!t.last) return 'No messages yet'
  const said = t.last.kind === 'text' ? t.last.body : `${requestFor(t.last.kind)?.tag ?? 'Request'}${t.last.business ? `: ${t.last.business}` : ''}`
  return (t.last.fromOwner ? 'You: ' : '') + said
}

/** Message text with any web addresses in it turned into links. Nothing else in a message is ever treated as markup. */
function Linked({ text }: { text: string }) {
  return (
    <>
      {text.split(/(https?:\/\/[^\s]*[^\s.,;:!?)\]'"])/g).map((part, i) =>
        safeHref(part) ? (
          <a key={i} href={part} target="_blank" rel="noopener noreferrer">
            {part.replace(/^https?:\/\//, '')}
          </a>
        ) : (
          part
        ),
      )}
    </>
  )
}

/**
 * Chat: a seller's conversation with Che, with one-tap requests. For Che it is
 * a list of his team, each opening that person's conversation.
 */
export function ChatMode({ showing }: { showing: boolean }) {
  const { chat, ownerHome, go } = useTeam()
  const s = useSyncExternalStore(chat.subscribe, chat.get, chat.get)

  if (s.problem === 'signedout') {
    return (
      <p className="tk-empty">
        You’ve been signed out. <a href="/team">Sign in again</a>.
      </p>
    )
  }

  if (ownerHome && !s.thread) {
    if (!s.ready) return <p className="tk-chat-wait">Loading…</p>
    if (!s.threads.length) {
      return (
        <div className="tk-empty">
          <p>Nobody to chat with yet. Add your first team member and they’ll show up here.</p>
          <button type="button" className="btn small solid" onClick={() => go('clients')}>
            Open Clients
          </button>
        </div>
      )
    }
    return (
      <ul className="tk-threads tk-in">
        {s.threads.map((t) => (
          <li key={t.id}>
            <button type="button" onClick={() => chat.open(t.id)}>
              <span className="tk-face" aria-hidden="true">
                {t.name.charAt(0).toUpperCase()}
              </span>
              <span className="tk-thread-t">
                <b>
                  {t.name}
                  {!t.active && <em>Paused</em>}
                </b>
                <small>{preview(t)}</small>
              </span>
              {t.unread > 0 ? (
                <b className="tk-badge in">
                  {t.unread > 9 ? '9+' : t.unread}
                  <span className="tk-vh"> unread</span>
                </b>
              ) : (
                t.last && <time dateTime={t.last.at}>{shortWhen(t.last.at)}</time>
              )}
            </button>
          </li>
        ))}
      </ul>
    )
  }

  return <Conversation s={s} showing={showing} key={s.thread} />
}

function Conversation({ s, showing }: { s: ChatState; showing: boolean }) {
  const { chat, ownerHome, showClient } = useTeam()
  const asOwner = chat.asOwner
  const last = s.messages[s.messages.length - 1]
  const lastId = last?.id
  const lastMine = !!last && last.fromOwner === asOwner
  const firstId = s.messages[0]?.id
  const seenId = useMemo(() => {
    let id = 0
    for (const m of s.messages) if (!m.pending && m.fromOwner === asOwner && m.id <= s.seenUpTo) id = m.id
    return id
  }, [s.messages, s.seenUpTo, asOwner])
  const rows = useMemo(() => {
    const out: { m: ChatMessage; day: string | null }[] = []
    let day = ''
    for (const m of s.messages) {
      const key = dayKey(m.at)
      out.push({ m, day: key !== day ? dayLabel(m.at) : null })
      day = key
    }
    return out
  }, [s.messages])

  // Opening Chat: let the header finish changing colour, then glide down to the newest message.
  useEffect(() => {
    if (!showing) return
    const id = setTimeout(() => toEnd(true), 450)
    return () => clearTimeout(id)
  }, [showing])

  // A new message at the end: follow it, unless you have scrolled up to read something older.
  const seenLast = useRef<number | undefined>(undefined)
  useEffect(() => {
    const before = seenLast.current
    seenLast.current = lastId
    if (!showing || lastId === undefined || before === lastId) return
    const gap = document.documentElement.scrollHeight - window.innerHeight - window.scrollY
    if (before === undefined || lastMine || gap < 360) toEnd(before !== undefined)
  }, [showing, lastId, lastMine])

  // "Show earlier messages" adds them above without moving what you were reading.
  const anchor = useRef<number | null>(null)
  useLayoutEffect(() => {
    if (anchor.current === null) return
    window.scrollTo({ top: document.documentElement.scrollHeight - anchor.current })
    anchor.current = null
  }, [firstId])

  return (
    <div className="tk-chat">
      {ownerHome && (
        <div className="tk-chat-top">
          <button type="button" onClick={() => chat.open(null)}>
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M15 5l-7 7 7 7" />
            </svg>
            Everyone
          </button>
          <b>{s.with}</b>
        </div>
      )}

      <div className="tk-chat-list" role="log" aria-live="polite" aria-label={`Messages with ${s.with || 'Che'}`}>
        {s.hasOlder && (
          <button
            type="button"
            className="tk-older"
            disabled={s.loadingOlder}
            onClick={() => {
              anchor.current = document.documentElement.scrollHeight - window.scrollY
              void chat.loadOlder()
            }}
          >
            {s.loadingOlder ? 'Loading…' : 'Show earlier messages'}
          </button>
        )}
        {!s.loaded ? (
          <p className="tk-chat-wait">Loading…</p>
        ) : rows.length === 0 ? (
          <p className="tk-chat-wait">{asOwner ? `No messages with ${firstName(s.with)} yet.` : 'No messages yet. Tap a request below, or type anything.'}</p>
        ) : (
          rows.map(({ m, day }) => (
            <div key={m.pending ? m.nonce : m.id} className="tk-msg-wrap">
              {day && <p className="tk-day">{day}</p>}
              <Bubble m={m} mine={m.fromOwner === asOwner} seen={m.id === seenId} onOpenClient={asOwner ? showClient : undefined} />
            </div>
          ))
        )}
      </div>

      <Composer s={s} />
    </div>
  )
}

function Bubble({ m, mine, seen, onOpenClient }: { m: ChatMessage; mine: boolean; seen: boolean; onOpenClient?: (id: string) => void }) {
  const { chat } = useTeam()
  const req = m.kind === 'text' ? null : requestFor(m.kind)
  return (
    <div className={`tk-msg-row ${mine ? 'mine' : 'theirs'}`} data-kind={m.kind} data-pending={m.pending}>
      <div className={`tk-bubble ${req ? 'req' : ''}`}>
        {req && <p className="tk-req-tag">{req.tag}</p>}
        {req && <p className="tk-req-line">{requestLine(m.kind, m.client?.business ?? null)}</p>}
        {m.body && (
          <p className="tk-bubble-text">
            <Linked text={m.body} />
          </p>
        )}
        {req && m.client && !mine && <Details c={m.client} onOpen={onOpenClient} />}
        <p className="tk-msg-meta">
          {m.pending === 'sending' ? 'Sending…' : m.pending === 'failed' ? 'Not sent' : fmtTime(m.at)}
          {seen && ' · Seen'}
        </p>
      </div>
      {m.pending === 'failed' && m.nonce && (
        <div className="tk-msg-fail">
          <button type="button" onClick={() => chat.retry(m.nonce as string)}>
            Try again
          </button>
          <button type="button" onClick={() => chat.discard(m.nonce as string)}>
            Delete
          </button>
        </div>
      )}
    </div>
  )
}

/** What Che needs to act on a request: the client's saved details, with a way into their card. */
function Details({ c, onOpen }: { c: ChatClient; onOpen?: (id: string) => void }) {
  const reach = contactLink(c.phone)
  const href = safeHref(c.website)
  const who = [c.contact, c.town].filter(Boolean).join(' · ')
  return (
    <div className="tk-req-card">
      {who && <p>{who}</p>}
      {c.notes && <p className="tk-req-notes">{c.notes}</p>}
      {c.score !== null && <p>Their website scored {c.score}/100</p>}
      <div className="tk-row">
        {reach ? (
          <a className="btn small" href={reach.href} target="_blank" rel="noopener noreferrer">
            {reach.label}
          </a>
        ) : (
          c.phone && <span className="tk-plain">{c.phone}</span>
        )}
        {href && (
          <a className="btn small" href={href} target="_blank" rel="noopener noreferrer">
            {hostOf(c.website)}
          </a>
        )}
        {onOpen && (
          <button type="button" className="btn small" onClick={() => onOpen(c.id)}>
            Open client
          </button>
        )}
      </div>
    </div>
  )
}

/** The message box, with the one-tap presets above it. */
function Composer({ s }: { s: ChatState }) {
  const { chat, clients, request, setRequest, go } = useTeam()
  const [text, setText] = useState('')
  const box = useRef<HTMLTextAreaElement>(null)
  const asOwner = chat.asOwner
  const req = request ? requestFor(request.kind) : null
  const client = request?.clientId ? clients.find((c) => c.id === request.clientId) : undefined
  const picking = !asOwner && !!request && !client
  // Who a request can be about: no second build request for the same client, and nothing to sell to someone who has bought or said no.
  const options = useMemo(() => {
    const open = clients.filter((c) => c.status !== 'sold' && c.status !== 'no')
    return request?.kind === 'build' ? open.filter((c) => !c.requestedAt) : request?.kind === 'sold' ? open : clients
  }, [clients, request?.kind])
  const body = text.trim()
  // A request that needs a line of detail can't go without one; the others can go as they are.
  const canSend = body.length <= MAX && (request && client ? !req?.ask || !!body : !!body)

  /** The box grows with what's typed, up to about five lines. If you were at the newest message, it stays in view above the taller box. */
  const grow = () => {
    const el = box.current
    if (!el) return
    const atEnd = document.documentElement.scrollHeight - window.innerHeight - window.scrollY < 80
    const was = el.offsetHeight
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 132)}px`
    if (atEnd && el.offsetHeight !== was) toEnd(false)
  }

  const clear = () => {
    setText('')
    requestAnimationFrame(grow)
  }

  const submit = () => {
    if (!canSend) return
    if (request && client) {
      chat.send({ kind: request.kind, body, clientId: client.id }, chatClientOf(client))
      setRequest(null)
    } else chat.send({ kind: 'text', body })
    clear()
  }

  /** A client has been picked for a request: send it, or wait for the line of detail it needs. */
  const pick = (id: string) => {
    const c = clients.find((x) => x.id === id)
    if (!request || !c) return
    if (requestFor(request.kind)?.ask) {
      setRequest({ kind: request.kind, clientId: id })
      requestAnimationFrame(() => box.current?.focus())
    } else {
      chat.send({ kind: request.kind, body: '', clientId: id }, chatClientOf(c))
      setRequest(null)
    }
  }

  if (asOwner && !s.active) return <p className="tk-chat-off">{firstName(s.with)} is paused, so they can’t see new messages.</p>

  return (
    <div className="tk-chat-box">
      {s.problem === 'offline' && <p className="tk-chat-off">Can’t reach the kit right now. It’ll keep trying.</p>}
      {request && client && req ? (
        <p className="tk-chat-for">
          <span>
            <b>{req.tag}</b> · {client.business}
          </span>
          <button type="button" aria-label="Cancel this request" onClick={() => setRequest(null)}>
            Cancel
          </button>
        </p>
      ) : (
        <div className="tk-presets" role="group" aria-label={asOwner ? 'Quick replies' : 'Requests'}>
          {asOwner
            ? REPLIES.map((r) => (
                <button
                  key={r.label}
                  type="button"
                  onClick={() => {
                    if (r.send) return chat.send({ kind: 'text', body: r.text })
                    setText(r.text)
                    requestAnimationFrame(() => {
                      grow()
                      box.current?.focus()
                    })
                  }}
                >
                  {r.label}
                </button>
              ))
            : REQUESTS.map((r) => (
                <button key={r.kind} type="button" onClick={() => setRequest({ kind: r.kind, clientId: null })}>
                  {r.label}
                </button>
              ))}
        </div>
      )}

      <form
        className="tk-chat-form"
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
      >
        <label className="tk-vh" htmlFor="tk-chat-text">
          Message
        </label>
        <textarea
          ref={box}
          id="tk-chat-text"
          rows={1}
          maxLength={MAX}
          placeholder={request && client && req?.ask ? req.ask : asOwner ? `Message ${firstName(s.with) || 'them'}` : 'Message Che'}
          value={text}
          onChange={(e) => {
            setText(e.target.value)
            grow()
          }}
          onKeyDown={(e) => {
            // Enter sends on a computer. On a phone it starts a new line, and the button sends.
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
              e.preventDefault()
              submit()
            }
          }}
        />
        <button type="submit" className="tk-send" disabled={!canSend} aria-label="Send">
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 19V5M5.5 11.5L12 5l6.5 6.5" />
          </svg>
        </button>
      </form>

      {picking && req && (
        <Sheet title={req.label} onClose={() => setRequest(null)}>
          {options.length ? (
            <>
              <p className="tk-sheet-p">Which client is it for?</p>
              <ul className="tk-pick">
                {options.map((c) => (
                  <li key={c.id}>
                    <button type="button" onClick={() => pick(c.id)}>
                      <b>{c.business}</b>
                      <small>{[c.town, statusLabel(c.status)].filter(Boolean).join(' · ')}</small>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="tk-sheet-p">{clients.length ? 'There’s nobody saved that this fits. Add the client first.' : 'Save the client first, so Che gets their details with the request.'}</p>
          )}
          <button
            type="button"
            className={options.length ? 'tk-link' : 'btn solid'}
            onClick={() => {
              setRequest(null)
              go('clients')
            }}
          >
            {options.length ? 'Someone new? Add them in Clients first' : 'Add a client'}
          </button>
        </Sheet>
      )}
    </div>
  )
}
