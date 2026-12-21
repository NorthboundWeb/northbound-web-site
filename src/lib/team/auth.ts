/**
 * Sign-in for the team Sales Kit (/team). Server only.
 *
 * - Everyone signs in with their name and a code.
 * - The owner adds a team member, which makes a starter code for them. They
 *   sign in with it the first time and are then offered the chance to set a
 *   code of their own.
 * - A starter code is kept readable so the owner can send it again. A code a
 *   member sets themselves is stored only as a scrypt hash: nobody, the owner
 *   included, can read it back.
 * - The owner can still open any member's page from his own (sessions.acting_as)
 *   and can replace a forgotten code with a new starter code.
 * - TEAM_CODE (an environment variable) creates the owner's account the first
 *   time, and always lets an owner back in if he forgets his own code.
 */
import { createHash, randomBytes, randomInt, scrypt, timingSafeEqual } from 'node:crypto'
import { cookies } from 'next/headers'
import { cache } from 'react'
import { db } from './db'
import type { ActionResult, Member, Role, Viewer } from './types'

export const TEAM_COOKIE = 'nb_team'
const SESSION_DAYS = 60
const MAX_FAILS = 8
/** No lookalike characters (0/o, 1/l/i), so a code reads clearly in a message. */
const ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789'
const BAD_LOGIN = 'That name and code don’t match. Check both and try again.'

/**
 * The setup code from Vercel. Empty if it is missing or too short to be safe.
 *
 * It is the one code that is never locked out (it is the owner's way back in),
 * so nothing slows down guesses at it except its length. Hence the minimum.
 */
export const SETUP_CODE_MIN = 12
export function teamCode() {
  const c = (process.env.TEAM_CODE ?? '').normalize('NFKC').trim()
  return c.length >= SETUP_CODE_MIN ? c : ''
}

/** True when TEAM_CODE is there but too short to use, so the sign-in screen can say so. */
export const teamCodeTooShort = () => {
  const c = (process.env.TEAM_CODE ?? '').trim()
  return c.length > 0 && c.length < SETUP_CODE_MIN
}

export function cleanName(raw: string) {
  return raw.normalize('NFKC').replace(/\s+/g, ' ').trim().slice(0, 40)
}

const cleanCode = (raw: string) => raw.normalize('NFKC').trim()

function kdf(code: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(code, salt, 32, { N: 16384, r: 8, p: 1 }, (err, key) => (err ? reject(err) : resolve(key)))
  })
}

async function hashCode(code: string) {
  const salt = randomBytes(16)
  const key = await kdf(code, salt)
  return `s1$${salt.toString('base64url')}$${key.toString('base64url')}`
}

async function verify(code: string, stored: string) {
  const [v, s, h] = stored.split('$')
  if (v !== 's1' || !s || !h) return false
  const want = Buffer.from(h, 'base64url')
  const got = await kdf(code, Buffer.from(s, 'base64url'))
  return want.length === got.length && timingSafeEqual(want, got)
}

/** Compares two strings without leaking where they differ. */
function sameText(a: string, b: string) {
  const x = createHash('sha256').update(a).digest()
  const y = createHash('sha256').update(b).digest()
  return timingSafeEqual(x, y)
}

function newStarterCode() {
  let s = ''
  for (let i = 0; i < 8; i++) s += ALPHABET[randomInt(ALPHABET.length)]
  return `${s.slice(0, 4)}-${s.slice(4)}`
}

const tokenHash = (token: string) => createHash('sha256').update(token).digest('base64url')

async function currentToken() {
  const t = (await cookies()).get(TEAM_COOKIE)?.value ?? ''
  return t && t.length <= 100 ? t : ''
}

/** `viaSetup` marks a sign-in made with the setup code, so the owner is offered a code of his own afterwards. */
async function startSession(memberId: string, viaSetup = false) {
  const token = randomBytes(32).toString('base64url')
  const sql = await db()
  await sql`delete from nb_team.sessions where expires_at < now()`
  await sql`
    insert into nb_team.sessions (token_hash, member_id, via_setup, expires_at)
    values (${tokenHash(token)}, ${memberId}, ${viaSetup}, now() + make_interval(days => ${SESSION_DAYS}))`
  ;(await cookies()).set(TEAM_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/team',
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  })
}

/** Who is signed in, and whose page they are looking at. Null when signed out. */
export const getViewer = cache(async (): Promise<Viewer | null> => {
  const token = await currentToken()
  if (!token) return null
  const sql = await db()
  const [r] = await sql`
    select m.id, m.name, m.role, m.first_code, s.via_setup, s.created_at, a.id as as_id, a.name as as_name
    from nb_team.sessions s
    join nb_team.members m on m.id = s.member_id and m.active
    left join nb_team.members a on a.id = s.acting_as and m.role = 'admin' and a.id <> m.id
    where s.token_hash = ${tokenHash(token)} and s.expires_at > now()`
  if (!r) return null
  const viewingAs = !!r.as_id
  return {
    // On a starter code, or signed in with the setup code: either way, time to offer a code of their own.
    me: { id: r.id, name: r.name, role: r.role as Role, firstCode: r.first_code || r.via_setup, since: new Date(r.created_at).toISOString() },
    page: viewingAs ? { id: r.as_id, name: r.as_name } : { id: r.id, name: r.name },
    viewingAs,
  }
})

/** True once the owner's account exists. Used to show the right hint on the sign-in screen. */
export async function ownerExists() {
  const sql = await db()
  const [r] = await sql`select exists (select 1 from nb_team.members where role = 'admin') as yes`
  return !!r?.yes
}

export async function signInWith(rawName: string, rawCode: string): Promise<ActionResult> {
  const name = cleanName(rawName)
  const code = cleanCode(rawCode)
  if (!name || !code || code.length > 64) return { ok: false, message: BAD_LOGIN }
  const sql = await db()
  const master = teamCode()
  const [m] = await sql`
    select id, role, code_hash, first_code, active, locked_until
    from nb_team.members where name_key = ${name.toLowerCase()}`

  if (!m) {
    // The very first sign-in: the setup code from Vercel creates the owner's account.
    if (master && sameText(code, master) && !(await ownerExists())) {
      // The stored hash is of random bytes nobody knows: until the owner sets a
      // code of his own, the only way in is the setup code in Vercel, so changing
      // it there takes effect straight away. "on conflict" also covers the
      // one-owner rule, if two people try this at the same moment.
      const [made] = await sql`
        insert into nb_team.members (name, name_key, role, code_hash, first_code)
        values (${name}, ${name.toLowerCase()}, 'admin', ${await hashCode(randomBytes(32).toString('base64url'))}, true)
        on conflict do nothing
        returning id`
      if (made) {
        await sql`update nb_team.members set last_login_at = now() where id = ${made.id}`
        await startSession(made.id, true)
        return { ok: true }
      }
    }
    // Do the same amount of work whether or not the name exists.
    await kdf(code, Buffer.alloc(16))
    return { ok: false, message: BAD_LOGIN }
  }

  // The setup code always lets an owner back in, even if his account is locked.
  const viaMaster = m.role === 'admin' && !!master && sameText(code, master)
  if (!viaMaster) {
    if (!m.active) {
      await kdf(code, Buffer.alloc(16))
      return { ok: false, message: BAD_LOGIN }
    }
    if (m.locked_until && new Date(m.locked_until) > new Date()) {
      return { ok: false, message: 'Too many wrong tries. Wait 15 minutes and try again, or ask Che for a new code.' }
    }
    // Starter codes are lower case with a dash; forgive capitals and spaces a phone keyboard adds.
    let ok = await verify(code, m.code_hash)
    if (!ok && m.first_code) ok = await verify(code.toLowerCase().replace(/\s+/g, ''), m.code_hash)
    if (!ok) {
      await sql`
        update nb_team.members set
          locked_until = case when failed_attempts + 1 >= ${MAX_FAILS} then now() + interval '15 minutes' else locked_until end,
          failed_attempts = case when failed_attempts + 1 >= ${MAX_FAILS} then 0 else failed_attempts + 1 end
        where id = ${m.id}`
      return { ok: false, message: BAD_LOGIN }
    }
  }

  await sql`
    update nb_team.members set failed_attempts = 0, locked_until = null, last_login_at = now()
    where id = ${m.id}`
  await startSession(m.id, viaMaster)
  return { ok: true }
}

export async function signOut() {
  const token = await currentToken()
  if (token) {
    const sql = await db()
    await sql`delete from nb_team.sessions where token_hash = ${tokenHash(token)}`
  }
  ;(await cookies()).delete({ name: TEAM_COOKIE, path: '/team' })
}

/** The codes people reach for first. Wrong tries are limited, but these would fall inside the limit. */
const TOO_COMMON = new Set(['123456', '1234567', '12345678', '123456789', '1234567890', '654321', '123123', '112233', '121212', 'abc123', 'abcdef', 'qwerty', 'qwertyuiop', 'password', 'password1', 'letmein', 'iloveyou', 'northbound', 'northboundweb', 'saleskit', 'changeme'])

function tooEasy(code: string, name: string) {
  const c = code.toLowerCase().replace(/\s+/g, '')
  const n = name.toLowerCase().replace(/\s+/g, '')
  return new Set(c).size < 3 || TOO_COMMON.has(c) || (n.length >= 3 && (c === n || c === n + n || c.replace(/\d+$/, '') === n))
}

/** A member swaps their code for one of their own. Only its hash is kept. */
export async function setOwnCode(memberId: string, rawCode: string): Promise<ActionResult> {
  const code = cleanCode(rawCode)
  if (code.length < 6) return { ok: false, message: 'Use at least 6 characters.' }
  if (code.length > 64) return { ok: false, message: 'That’s too long. Keep it under 64 characters.' }
  const sql = await db()
  const [m] = await sql`select name, starter_code from nb_team.members where id = ${memberId}`
  if (!m) return { ok: false, message: 'That account no longer exists.' }
  if (m.starter_code && code.toLowerCase().replace(/\s+/g, '') === m.starter_code) {
    return { ok: false, message: 'That’s your starter code. Pick a new one so only you know it.' }
  }
  if (tooEasy(code, m.name)) return { ok: false, message: 'That one is too easy to guess. Try a few words, or mix letters and numbers.' }
  await sql`
    update nb_team.members
    set code_hash = ${await hashCode(code)}, starter_code = null, first_code = false, failed_attempts = 0, locked_until = null
    where id = ${memberId}`
  // Sign out any other phone or browser still using the old code.
  const token = await currentToken()
  await sql`delete from nb_team.sessions where member_id = ${memberId} and token_hash <> ${tokenHash(token)}`
  await sql`update nb_team.sessions set via_setup = false where member_id = ${memberId}`
  return { ok: true }
}

/* ---------- the owner's tools ---------- */

export async function listMembers(): Promise<Member[]> {
  const sql = await db()
  const rows = await sql`
    select id, name, role, active, first_code, starter_code, last_login_at
    from nb_team.members
    order by (role = 'admin') desc, name_key`
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    role: r.role as Role,
    active: r.active,
    firstCode: r.first_code,
    starterCode: r.starter_code,
    lastLoginAt: r.last_login_at ? new Date(r.last_login_at).toISOString() : null,
  }))
}

export async function addMember(rawName: string): Promise<ActionResult<{ name: string; code: string }>> {
  const name = cleanName(rawName)
  if (name.length < 2) return { ok: false, message: 'Type their name first.' }
  const code = newStarterCode()
  const sql = await db()
  const [made] = await sql`
    insert into nb_team.members (name, name_key, role, code_hash, first_code, starter_code)
    values (${name}, ${name.toLowerCase()}, 'seller', ${await hashCode(code)}, true, ${code})
    on conflict (name_key) do nothing
    returning id`
  if (!made) return { ok: false, message: 'Someone on the team already has that name. Add a surname or initial.' }
  return { ok: true, name, code }
}

/** Replaces a member's code with a fresh starter code and signs them out everywhere. */
export async function resetCode(memberId: string): Promise<ActionResult<{ name: string; code: string }>> {
  const code = newStarterCode()
  const sql = await db()
  const [m] = await sql`
    update nb_team.members
    set code_hash = ${await hashCode(code)}, starter_code = ${code}, first_code = true, failed_attempts = 0, locked_until = null
    where id = ${memberId} and role = 'seller'
    returning name`
  if (!m) return { ok: false, message: 'That team member no longer exists.' }
  await sql`delete from nb_team.sessions where member_id = ${memberId}`
  return { ok: true, name: m.name, code }
}

/** Pauses or restores a member's access. Their clients stay saved either way. */
export async function setActive(memberId: string, active: boolean): Promise<ActionResult> {
  const sql = await db()
  const [m] = await sql`
    update nb_team.members set active = ${active} where id = ${memberId} and role = 'seller' returning id`
  if (!m) return { ok: false, message: 'That team member no longer exists.' }
  if (!active) await sql`delete from nb_team.sessions where member_id = ${memberId}`
  return { ok: true }
}

/** The owner opens a member's page (or goes back to his own with null). */
export async function setViewingAs(memberId: string | null): Promise<ActionResult> {
  const token = await currentToken()
  if (!token) return { ok: false, message: 'You’ve been signed out.' }
  const sql = await db()
  if (memberId) {
    const [m] = await sql`select id from nb_team.members where id = ${memberId} and role = 'seller'`
    if (!m) return { ok: false, message: 'That team member no longer exists.' }
  }
  // Only an owner's session can point at someone else's page, whoever calls this.
  const done = await sql`
    update nb_team.sessions s set acting_as = ${memberId}
    from nb_team.members m
    where s.token_hash = ${tokenHash(token)} and m.id = s.member_id and m.role = 'admin' and m.active
    returning s.member_id`
  if (!done.length) return { ok: false, message: 'Only the owner can do that.' }
  return { ok: true }
}
