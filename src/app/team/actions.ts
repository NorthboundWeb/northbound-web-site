'use server'

import { redirect } from 'next/navigation'
import { z } from 'zod'
import { limited } from '@/lib/portal/session'
import { analyse, type ScanResult } from '@/lib/team/analyse'
import { addMember, getViewer, listMembers, resetCode, setActive, setOwnCode, setViewingAs, signInWith, signOut } from '@/lib/team/auth'
import { deleteClient, isOwnerHome as ownerHome, listClients, saveClient, scopeOf } from '@/lib/team/clients'
import { TeamSetupError, dbConfigured } from '@/lib/team/db'
import { ScanError, fetchSite, httpUpgrades, looksBlocked, normaliseUrl } from '@/lib/team/fetch-site'
import { pageSpeed } from '@/lib/team/pagespeed'
import type { ActionResult, Client, Member, Viewer } from '@/lib/team/types'

/*
  Every action here is a public endpoint, so each one works out who is signed
  in from the session cookie and what they are allowed to touch. Nothing the
  browser sends is trusted to say whose data it is.
*/

const SIGNED_OUT = 'You’ve been signed out. Reload the page and sign in again.'
const DB_DOWN = 'Couldn’t reach the database. Try again in a moment.'
const OWNER_ONLY = 'Only the owner can do that, from their own page.'

async function guarded<T>(fn: (v: Viewer) => Promise<ActionResult<T>>): Promise<ActionResult<T>> {
  try {
    const v = await getViewer()
    if (!v) return { ok: false, message: SIGNED_OUT }
    return await fn(v)
  } catch (e) {
    console.error('team action failed:', e instanceof Error ? e.message : e)
    return { ok: false, message: e instanceof TeamSetupError ? e.message : DB_DOWN }
  }
}

/* ---------- signing in and out ---------- */

export type SignInState = { message: string }

export async function signIn(_prev: SignInState, form: FormData): Promise<SignInState> {
  if (String(form.get('website') ?? '')) return { message: '' }
  if (!dbConfigured()) return { message: 'The team area isn’t set up yet.' }
  if (await limited('team-login', 12, 15 * 60 * 1000)) return { message: 'Too many tries. Wait a few minutes and try again.' }
  let res: ActionResult
  try {
    res = await signInWith(String(form.get('name') ?? '').slice(0, 80), String(form.get('code') ?? '').slice(0, 80))
  } catch (e) {
    console.error('team sign-in failed:', e instanceof Error ? e.message : e)
    return { message: DB_DOWN }
  }
  if (!res.ok) return { message: res.message }
  redirect('/team')
}

export async function signOutAction() {
  try {
    await signOut()
  } catch (e) {
    console.error('team sign-out failed:', e instanceof Error ? e.message : e)
  }
  redirect('/team')
}

/** A member sets a code of their own. Never available while the owner is on someone else's page. */
export async function changeCode(code: string): Promise<ActionResult> {
  return guarded<object>(async (v) => {
    if (v.viewingAs) return { ok: false, message: 'Go back to your own page to change your code.' }
    if (await limited('team-code', 10, 15 * 60 * 1000)) return { ok: false, message: 'Too many tries. Wait a few minutes.' }
    return setOwnCode(v.me.id, String(code ?? '').slice(0, 80))
  })
}

/* ---------- clients ---------- */

const text = (max: number) => z.string().trim().max(max)

const ScanSchema = z.object({
  url: z.string().max(500),
  host: z.string().max(255),
  score: z.number().int().min(0).max(100),
  grade: z.string().max(20),
  unsure: z.boolean(),
  verdict: z.string().max(400),
  keep: z.array(z.string().max(140)).max(8),
  change: z.array(z.string().max(140)).max(8),
  scannedAt: z.string().max(40),
})

const ClientSchema = z.object({
  id: z.uuid().optional(),
  business: text(80).min(1),
  contact: text(60),
  phone: text(40),
  town: text(60),
  website: text(200),
  notes: text(2000),
  status: z.enum(['talked', 'model', 'sold', 'no']),
  scan: ScanSchema.nullable().optional(),
})

export async function loadClients(): Promise<ActionResult<{ clients: Client[] }>> {
  return guarded<{ clients: Client[] }>(async (v) => ({ ok: true, clients: await listClients(scopeOf(v)) }))
}

export async function saveClientAction(input: unknown): Promise<ActionResult<{ clients: Client[] }>> {
  return guarded<{ clients: Client[] }>(async (v) => {
    const parsed = ClientSchema.safeParse(input)
    if (!parsed.success) return { ok: false, message: 'Type the business name first.' }
    const data = parsed.data
    if (data.website) {
      try {
        data.website = normaliseUrl(data.website).toString()
      } catch {
        return { ok: false, message: 'That website address doesn’t look right. Fix it or leave it empty.' }
      }
    }
    const scope = scopeOf(v)
    if (!(await saveClient(scope, data))) return { ok: false, message: 'That client isn’t on this page any more.' }
    return { ok: true, clients: await listClients(scope) }
  })
}

export async function deleteClientAction(id: string): Promise<ActionResult<{ clients: Client[] }>> {
  return guarded<{ clients: Client[] }>(async (v) => {
    if (!z.uuid().safeParse(id).success) return { ok: false, message: 'That client isn’t on this page any more.' }
    const scope = scopeOf(v)
    await deleteClient(scope, id)
    return { ok: true, clients: await listClients(scope) }
  })
}

/* ---------- the website check ---------- */

export async function scanWebsite(input: string): Promise<ActionResult<{ result: ScanResult }>> {
  return guarded<{ result: ScanResult }>(async () => {
    if (await limited('team-scan', 40, 60 * 60 * 1000)) return { ok: false, message: 'That’s a lot of checks in an hour. Give it a few minutes.' }
    try {
      const url = normaliseUrl(String(input ?? '').slice(0, 500))
      const [page, speed] = await Promise.all([fetchSite(url), pageSpeed(url.toString())])
      if (looksBlocked(page)) {
        const g = speed?.performance != null ? ` Google could load it: mobile speed ${Math.round(speed.performance * 100)}/100.` : ''
        return { ok: false, message: `That site turned our check away (it has robot protection), so it can’t be scored. It still works for real visitors: open it and judge it by eye.${g}` }
      }
      const upgrades = new URL(page.finalUrl).protocol === 'https:' ? await httpUpgrades(new URL(page.finalUrl).host) : null
      return { ok: true, result: analyse({ ...page, httpUpgrades: upgrades, speed }) }
    } catch (e) {
      if (e instanceof ScanError) return { ok: false, message: e.message }
      console.error('team scan failed:', e instanceof Error ? e.message : e)
      return { ok: false, message: 'Something went wrong checking that site. Try again in a moment.' }
    }
  })
}

/* ---------- the owner's team tools ---------- */

type Invite = { name: string; code: string }

export async function addMemberAction(name: string): Promise<ActionResult<{ members: Member[]; invite: Invite }>> {
  return guarded<{ members: Member[]; invite: Invite }>(async (v) => {
    if (!ownerHome(v)) return { ok: false, message: OWNER_ONLY }
    const res = await addMember(String(name ?? '').slice(0, 80))
    if (!res.ok) return res
    return { ok: true, members: await listMembers(), invite: { name: res.name, code: res.code } }
  })
}

export async function resetCodeAction(memberId: string): Promise<ActionResult<{ members: Member[]; invite: Invite }>> {
  return guarded<{ members: Member[]; invite: Invite }>(async (v) => {
    if (!ownerHome(v)) return { ok: false, message: OWNER_ONLY }
    if (!z.uuid().safeParse(memberId).success) return { ok: false, message: 'That team member no longer exists.' }
    const res = await resetCode(memberId)
    if (!res.ok) return res
    return { ok: true, members: await listMembers(), invite: { name: res.name, code: res.code } }
  })
}

export async function setActiveAction(memberId: string, active: boolean): Promise<ActionResult<{ members: Member[] }>> {
  return guarded<{ members: Member[] }>(async (v) => {
    if (!ownerHome(v)) return { ok: false, message: OWNER_ONLY }
    if (!z.uuid().safeParse(memberId).success) return { ok: false, message: 'That team member no longer exists.' }
    const res = await setActive(memberId, active === true)
    if (!res.ok) return res
    return { ok: true, members: await listMembers() }
  })
}

/** The owner opens a member's page. Pass null to go back to his own. */
export async function viewAsAction(memberId: string | null): Promise<ActionResult> {
  const res = await guarded<object>(async (v) => {
    if (v.me.role !== 'admin') return { ok: false, message: OWNER_ONLY }
    if (memberId !== null && !z.uuid().safeParse(memberId).success) return { ok: false, message: 'That team member no longer exists.' }
    return setViewingAs(memberId)
  })
  if (!res.ok) return res
  redirect('/team')
}
