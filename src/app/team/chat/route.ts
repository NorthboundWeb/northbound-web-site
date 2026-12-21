import { z } from 'zod'
import { limited } from '@/lib/portal/session'
import { getViewer } from '@/lib/team/auth'
import { chatScope, listThreads, markSeen, messagesAfter, messagesBefore, ownerName, resolveThread, sendMessage, threadStats } from '@/lib/team/chat'
import { listClients, scopeOf } from '@/lib/team/clients'
import { TeamSetupError, dbConfigured } from '@/lib/team/db'
import { CHAT_KINDS } from '@/lib/team/types'

/*
  /team/chat — the Sales Kit's chat, as one small endpoint the kit calls.

  It is a Route Handler, not a Server Action, on purpose: Next sends Server
  Actions one at a time, so a website check (up to half a minute) would hold up
  every message behind it. This endpoint is not queued.

  It answers only the kit itself: same-origin requests carrying the session
  cookie. Who you are and which conversation you may touch come from that
  session, never from the request body.
*/

const SIGNED_OUT = 'You’ve been signed out. Reload the page and sign in again.'
const DB_DOWN = 'Couldn’t reach the database. Try again in a moment.'

const json = (body: object, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })

/** Only the kit's own pages may call this. The cookie is SameSite=Lax as well; this is the second lock. */
function sameOrigin(request: Request) {
  const site = request.headers.get('sec-fetch-site')
  if (site && site !== 'same-origin') return false
  const origin = request.headers.get('origin')
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host')
  if (!origin || !host) return false
  try {
    return new URL(origin).host === host
  } catch {
    return false
  }
}

const thread = z.uuid().nullable().optional()
const id = z.number().int().min(0).max(Number.MAX_SAFE_INTEGER)

const Body = z.discriminatedUnion('do', [
  /** New messages since `after`, unread counts, and (with `open`) mark what's on screen as read. */
  z.object({ do: z.literal('sync'), thread, after: id.default(0), open: z.boolean().default(false) }),
  z.object({ do: z.literal('older'), thread, before: id.min(1) }),
  z.object({
    do: z.literal('send'),
    thread,
    kind: z.enum(CHAT_KINDS),
    body: z.string().max(4000),
    clientId: z.uuid().nullable().optional(),
    nonce: z
      .string()
      .regex(/^[A-Za-z0-9_-]{8,64}$/)
      .nullable()
      .optional(),
  }),
])

export async function POST(request: Request) {
  if (!sameOrigin(request)) return json({ ok: false, message: 'Not allowed.' }, 403)
  if (!dbConfigured()) return json({ ok: false, message: 'The team area isn’t set up yet.' }, 503)

  let data: z.infer<typeof Body>
  try {
    const text = await request.text()
    if (text.length > 20_000) throw new Error('too big')
    data = Body.parse(JSON.parse(text))
  } catch {
    return json({ ok: false, message: 'That request wasn’t understood.' }, 400)
  }

  try {
    const viewer = await getViewer()
    if (!viewer) return json({ ok: false, signedOut: true, message: SIGNED_OUT }, 401)
    const scope = chatScope(viewer)
    const picks = scope.asOwner && !scope.fixedThread

    if (data.do === 'send') {
      if (await limited('team-chat-send', 30, 60_000)) return json({ ok: false, message: 'That’s a lot of messages in a minute. Give it a moment.' }, 429)
      const t = await resolveThread(scope, data.thread)
      if (!t) return json({ ok: false, message: 'That conversation doesn’t exist any more.' }, 404)
      if (scope.asOwner && !t.active) return json({ ok: false, message: `${t.name} is paused, so they can’t see new messages.` }, 409)
      const res = await sendMessage(t, scope.asOwner, { kind: data.kind, body: data.body, clientId: data.clientId ?? null, nonce: data.nonce ?? null })
      if (!res.ok) return json(res, 422)
      // "Request a build" moves the client on a stage, so the fresh list goes back with it.
      return json({ ok: true, message: res.message, clients: res.moved || data.kind === 'build' ? await listClients(scopeOf(viewer)) : undefined })
    }

    if (await limited('team-chat-sync', 240, 60_000)) return json({ ok: false, message: 'Slow down a little.' }, 429)
    const t = await resolveThread(scope, data.thread)

    if (data.do === 'older') {
      if (!t) return json({ ok: false, message: 'That conversation doesn’t exist any more.' }, 404)
      return json({ ok: true, ...(await messagesBefore(t.id, data.before)) })
    }

    let conversation
    let unread = 0
    if (t) {
      if (data.open) await markSeen(t.id, scope.asOwner)
      const [found, stats, other] = await Promise.all([messagesAfter(t.id, data.after), threadStats(t.id, scope.asOwner), scope.asOwner ? t.name : ownerName()])
      unread = stats.unread
      conversation = {
        id: t.id,
        with: other,
        active: t.active,
        messages: found.messages,
        // Only a first load knows whether there is more above it.
        hasOlder: data.after === 0 ? found.hasOlder : undefined,
        seenUpTo: stats.seenUpTo,
        cursor: Math.max(data.after, stats.settled),
      }
    }
    const threads = picks ? await listThreads() : undefined
    if (threads) unread = threads.reduce((n, x) => n + x.unread, 0)
    return json({ ok: true, unread, threads, conversation })
  } catch (e) {
    console.error('team chat failed:', e instanceof Error ? e.message : e)
    return json({ ok: false, message: e instanceof TeamSetupError ? e.message : DB_DOWN }, 500)
  }
}
