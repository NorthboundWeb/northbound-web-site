/**
 * Saved clients for the team Sales Kit. Server only.
 *
 * Every read and write takes a scope worked out from the signed-in session,
 * never from anything the browser sends: a seller can only ever touch their
 * own clients, and only the owner on his own page sees everyone's.
 */
import { db } from './db'
import type { Client, ClientInput, ClientStatus, ScanSummary, Viewer } from './types'

/** `any` is true only for the owner on his own page. */
export type Scope = { ownerId: string; any: boolean }

export const isOwnerHome = (v: Viewer) => v.me.role === 'admin' && !v.viewingAs

/** Whose clients this session may read and write. */
export const scopeOf = (v: Viewer): Scope => ({ ownerId: v.page.id, any: isOwnerHome(v) })

type Row = {
  id: string
  owner_id: string
  owner_name: string
  business: string
  contact: string
  phone: string
  town: string
  website: string
  notes: string
  status: string
  scan: ScanSummary | null
  requested_at: Date | null
  created_at: Date
  updated_at: Date
}

const toClient = (r: Row): Client => ({
  id: r.id,
  ownerId: r.owner_id,
  ownerName: r.owner_name,
  business: r.business,
  contact: r.contact,
  phone: r.phone,
  town: r.town,
  website: r.website,
  notes: r.notes,
  status: r.status as ClientStatus,
  scan: r.scan,
  requestedAt: r.requested_at ? new Date(r.requested_at).toISOString() : null,
  createdAt: new Date(r.created_at).toISOString(),
  updatedAt: new Date(r.updated_at).toISOString(),
})

export async function listClients(scope: Scope): Promise<Client[]> {
  const sql = await db()
  const rows = await sql<Row[]>`
    select c.id, c.owner_id, m.name as owner_name, c.business, c.contact, c.phone, c.town, c.website, c.notes,
      c.status, c.scan, c.created_at, c.updated_at,
      (select max(x.created_at) from nb_team.messages x where x.client_id = c.id and x.kind = 'build') as requested_at
    from nb_team.clients c
    join nb_team.members m on m.id = c.owner_id
    ${scope.any ? sql`` : sql`where c.owner_id = ${scope.ownerId}`}
    order by c.updated_at desc
    limit 1000`
  return rows.map(toClient)
}

/** Adds a client to the scope's owner, or updates one the scope is allowed to touch. False if nothing matched. */
export async function saveClient(scope: Scope, input: ClientInput): Promise<boolean> {
  const sql = await db()
  const scan = input.scan ? sql.json(input.scan) : null
  if (!input.id) {
    await sql`
      insert into nb_team.clients (owner_id, business, contact, phone, town, website, notes, status, scan)
      values (${scope.ownerId}, ${input.business}, ${input.contact}, ${input.phone}, ${input.town}, ${input.website},
        ${input.notes}, ${input.status}, ${scan})`
    return true
  }
  const rows = await sql`
    update nb_team.clients set
      business = ${input.business}, contact = ${input.contact}, phone = ${input.phone}, town = ${input.town},
      website = ${input.website}, notes = ${input.notes}, status = ${input.status},
      ${input.scan === undefined ? sql`` : sql`scan = ${scan},`}
      updated_at = now()
    where id = ${input.id} ${scope.any ? sql`` : sql`and owner_id = ${scope.ownerId}`}
    returning id`
  return rows.length > 0
}

export async function deleteClient(scope: Scope, id: string): Promise<boolean> {
  const sql = await db()
  const rows = await sql`
    delete from nb_team.clients
    where id = ${id} ${scope.any ? sql`` : sql`and owner_id = ${scope.ownerId}`}
    returning id`
  return rows.length > 0
}
