/**
 * Chat for the team Sales Kit: one conversation per team member, between them
 * and the owner. Server only.
 *
 * Whose conversation a request may touch is worked out from the signed-in
 * session (`chatScope`), never from what the browser sends: a seller only ever
 * reads and writes their own; the owner can open any team member's.
 *
 * A request ("Request a build" and the rest) points at a saved client instead
 * of copying their details into the message, so the details shown are always
 * the current ones and deleting the client removes them from the chat too.
 */
import { requestFor } from './copy'
import { db } from './db'
import type { ActionResult, ChatKind, ChatMessage, ChatThread, Viewer } from './types'

export const MESSAGE_MAX = 1000
/** How many messages one screenful loads. */
const PAGE = 40

export type ChatScope = {
  /** True for the owner, who is one side of every conversation. */
  asOwner: boolean
  /** A seller's own conversation, or the one whose page the owner is on. Null for the owner at home, who picks. */
  fixedThread: string | null
}

export const chatScope = (v: Viewer): ChatScope => (v.me.role === 'admin' ? { asOwner: true, fixedThread: v.viewingAs ? v.page.id : null } : { asOwner: false, fixedThread: v.me.id })

export type Thread = { id: string; name: string; active: boolean }

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** The conversation this session may use: its own, or, for the owner at home, the one asked for if it is a real team member's. */
export async function resolveThread(scope: ChatScope, asked: unknown): Promise<Thread | null> {
  const id = scope.fixedThread ?? (typeof asked === 'string' && UUID.test(asked) ? asked : null)
  if (!id) return null
  const sql = await db()
  const [m] = await sql`select id, name, active from nb_team.members where id = ${id} and role = 'seller'`
  return m ? { id: m.id, name: m.name, active: m.active } : null
}

export async function ownerName() {
  const sql = await db()
  const [m] = await sql`select name from nb_team.members where role = 'admin'`
  return (m?.name as string | undefined) ?? 'Che'
}

type Row = {
  id: string | number
  nonce: string | null
  from_owner: boolean
  kind: string
  body: string
  created_at: Date
  c_id: string | null
  business: string | null
  contact: string | null
  phone: string | null
  town: string | null
  website: string | null
  notes: string | null
  score: number | null
}

const toMessage = (r: Row): ChatMessage => ({
  id: Number(r.id),
  nonce: r.nonce,
  fromOwner: r.from_owner,
  kind: r.kind as ChatKind,
  body: r.body,
  client: r.c_id ? { id: r.c_id, business: r.business ?? '', contact: r.contact ?? '', phone: r.phone ?? '', town: r.town ?? '', website: r.website ?? '', notes: r.notes ?? '', score: r.score } : null,
  at: new Date(r.created_at).toISOString(),
})

/**
 * Messages newer than `after`, oldest first. With `after` 0 it is the first
 * load: the latest screenful, and whether there are older ones above it.
 */
export async function messagesAfter(threadId: string, after: number): Promise<{ messages: ChatMessage[]; hasOlder: boolean }> {
  const sql = await db()
  if (after > 0) {
    const rows = await sql<Row[]>`
      select m.id, m.nonce, m.from_owner, m.kind, m.body, m.created_at,
        c.id as c_id, c.business, c.contact, c.phone, c.town, c.website, c.notes, (c.scan->>'score')::int as score
      from nb_team.messages m
      left join nb_team.clients c on c.id = m.client_id
      where m.thread_id = ${threadId} and m.id > ${after}
      order by m.id asc
      limit 200`
    return { messages: rows.map(toMessage), hasOlder: false }
  }
  return page(threadId, null)
}

/** The screenful before message `before`. */
export const messagesBefore = (threadId: string, before: number) => page(threadId, before)

async function page(threadId: string, before: number | null) {
  const sql = await db()
  const rows = await sql<Row[]>`
    select m.id, m.nonce, m.from_owner, m.kind, m.body, m.created_at,
      c.id as c_id, c.business, c.contact, c.phone, c.town, c.website, c.notes, (c.scan->>'score')::int as score
    from nb_team.messages m
    left join nb_team.clients c on c.id = m.client_id
    where m.thread_id = ${threadId} ${before === null ? sql`` : sql`and m.id < ${before}`}
    order by m.id desc
    limit ${PAGE + 1}`
  return { messages: rows.slice(0, PAGE).reverse().map(toMessage), hasOlder: rows.length > PAGE }
}

/**
 * For one conversation, from one side of it: how many messages are waiting to
 * be read, the newest of this side's messages the other side has seen, and the
 * newest message old enough that nothing can still land before it (two
 * messages written in the same moment can be saved out of order, so a phone
 * asks again from `settled`, not from the newest it has).
 */
export async function threadStats(threadId: string, asOwner: boolean) {
  const sql = await db()
  const [r] = await sql`
    select
      (count(*) filter (where from_owner <> ${asOwner} and seen_at is null))::int as unread,
      coalesce(max(id) filter (where from_owner = ${asOwner} and seen_at is not null), 0)::float8 as seen_up_to,
      coalesce(max(id) filter (where created_at < now() - interval '5 seconds'), 0)::float8 as settled
    from nb_team.messages
    where thread_id = ${threadId}`
  return { unread: (r?.unread as number) ?? 0, seenUpTo: Number(r?.seen_up_to ?? 0), settled: Number(r?.settled ?? 0) }
}

/** Everything the other side has written in this conversation is now read. */
export async function markSeen(threadId: string, asOwner: boolean) {
  const sql = await db()
  await sql`update nb_team.messages set seen_at = now() where thread_id = ${threadId} and from_owner <> ${asOwner} and seen_at is null`
}

/** The owner's list: every team member, newest conversation first. A paused member is listed only if there is something to read. */
export async function listThreads(): Promise<ChatThread[]> {
  const sql = await db()
  const rows = await sql`
    select m.id, m.name, m.active,
      (select count(*)::int from nb_team.messages x where x.thread_id = m.id and not x.from_owner and x.seen_at is null) as unread,
      l.kind, l.body, l.from_owner, l.created_at, lc.business
    from nb_team.members m
    left join lateral (
      select x.kind, x.body, x.from_owner, x.created_at, x.client_id
      from nb_team.messages x where x.thread_id = m.id order by x.id desc limit 1
    ) l on true
    left join nb_team.clients lc on lc.id = l.client_id
    where m.role = 'seller' and (m.active or l.created_at is not null)
    order by l.created_at desc nulls last, m.name_key`
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    active: r.active,
    unread: r.unread,
    last: r.created_at ? { kind: r.kind as ChatKind, body: r.body, business: r.business ?? null, fromOwner: r.from_owner, at: new Date(r.created_at).toISOString() } : null,
  }))
}

/** How many messages are waiting for whoever is signed in, for the badge on the Chat tab. */
export async function unreadFor(v: Viewer): Promise<number> {
  const scope = chatScope(v)
  const sql = await db()
  const [r] = scope.fixedThread
    ? await sql`select count(*)::int as n from nb_team.messages where thread_id = ${scope.fixedThread} and from_owner <> ${scope.asOwner} and seen_at is null`
    : await sql`
        select count(*)::int as n
        from nb_team.messages x
        join nb_team.members m on m.id = x.thread_id and m.role = 'seller'
        where not x.from_owner and x.seen_at is null`
  return (r?.n as number) ?? 0
}

export type SendInput = { kind: ChatKind; body: string; clientId: string | null; nonce: string | null }

/**
 * Adds a message to a conversation. A request must be about a client that
 * belongs to the team member whose conversation it is. "Request a build" also
 * moves that client from "Talked to" to "Wants a website".
 *
 * `moved` says whether a client changed, so the caller knows to send the list again.
 */
export async function sendMessage(thread: Thread, asOwner: boolean, input: SendInput): Promise<ActionResult<{ message: ChatMessage; moved: boolean }>> {
  const body = input.body.normalize('NFC').replace(/\r\n?/g, '\n').trim()
  if (body.length > MESSAGE_MAX) return { ok: false, message: `That’s too long. Keep it under ${MESSAGE_MAX.toLocaleString('en-GB')} characters.` }
  const request = input.kind === 'text' ? null : requestFor(input.kind)
  if (input.kind !== 'text' && (!request || asOwner)) return { ok: false, message: 'That kind of message can’t be sent from here.' }
  if (!request && !body) return { ok: false, message: 'Type a message first.' }
  if (request && !input.clientId) return { ok: false, message: 'Pick which client it’s about.' }
  if (request?.ask && !body) return { ok: false, message: `Add a line first: ${request.ask.toLowerCase()}` }
  const clientId = request ? input.clientId : null

  const sql = await db()
  return sql.begin(async (tx) => {
    let status = ''
    if (clientId) {
      const [c] = await tx`select status from nb_team.clients where id = ${clientId} and owner_id = ${thread.id}`
      if (!c) return { ok: false as const, message: 'That client isn’t saved on this page any more.' }
      status = c.status
    }
    const [made] = await tx`
      insert into nb_team.messages (thread_id, from_owner, kind, body, client_id, nonce)
      values (${thread.id}, ${asOwner}, ${input.kind}, ${body}, ${clientId}, ${input.nonce})
      on conflict (thread_id, nonce) where nonce is not null do nothing
      returning id`
    let moved = false
    if (made && input.kind === 'build' && status === 'talked') {
      await tx`update nb_team.clients set status = 'model', updated_at = now() where id = ${clientId}`
      moved = true
    }
    // No row back means this exact message is already saved: the phone is trying again after a dropped connection.
    const [row] = made
      ? await tx<Row[]>`
          select m.id, m.nonce, m.from_owner, m.kind, m.body, m.created_at,
            c.id as c_id, c.business, c.contact, c.phone, c.town, c.website, c.notes, (c.scan->>'score')::int as score
          from nb_team.messages m left join nb_team.clients c on c.id = m.client_id
          where m.id = ${made.id}`
      : await tx<Row[]>`
          select m.id, m.nonce, m.from_owner, m.kind, m.body, m.created_at,
            c.id as c_id, c.business, c.contact, c.phone, c.town, c.website, c.notes, (c.scan->>'score')::int as score
          from nb_team.messages m left join nb_team.clients c on c.id = m.client_id
          where m.thread_id = ${thread.id} and m.nonce = ${input.nonce}`
    if (!row) return { ok: false as const, message: 'Couldn’t send that. Try again.' }
    return { ok: true as const, message: toMessage(row), moved }
  })
}
