'use client'

import { useCallback, useMemo, useRef, useState, useTransition } from 'react'
import { deleteClientAction, saveClientAction } from '@/app/team/actions'
import { gbp } from '@/lib/team/copy'
import { COMMISSION, STATUSES, statusLabel, type Client, type ClientInput, type ClientStatus } from '@/lib/team/types'
import { HoldButton, contactLink, firstName, fmtDay, hostOf, safeHref, useTeam } from '../ui'
import { TeamPanel } from './team'

const EMPTY: ClientInput = { business: '', contact: '', phone: '', town: '', website: '', notes: '', status: 'talked' }

const scoreTone = (s: number) => (s >= 80 ? 'good' : s >= 60 ? 'ok' : s >= 40 ? 'weak' : 'poor')

/**
 * Saved clients. A seller sees their own and can ask Che for a build from a
 * client's card. The owner, on his own page, sees everyone's, can filter by
 * person, and manages the team from the second tab.
 */
export function ClientsMode() {
  const { viewer, ownerHome, clients, setClients, members, openClient, setOpenClient, go, chat, toast } = useTeam()
  const [view, setView] = useState<'clients' | 'team'>('clients')
  const [form, setForm] = useState<{ open: boolean; data: ClientInput; n: number }>({ open: false, data: EMPTY, n: 0 })
  const [status, setStatus] = useState<ClientStatus | 'all'>('all')
  const [owner, setOwner] = useState('all')
  const [q, setQ] = useState('')
  const [asking, setAsking] = useState<string | null>(null)
  const [pending, start] = useTransition()
  const formRef = useRef<HTMLElement>(null)
  // When another mode sends you here for one client, their card is scrolled into view, once.
  const focus = useRef(openClient)
  const scrollToFocused = useCallback((el: HTMLLIElement | null) => {
    if (!el || focus.current !== el.dataset.id) return
    focus.current = null
    el.scrollIntoView({ block: 'center' })
  }, [])
  const seller = viewer.me.role !== 'admin'

  const scoped = useMemo(() => (ownerHome && owner !== 'all' ? clients.filter((c) => c.ownerId === owner) : clients), [clients, ownerHome, owner])
  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return scoped.filter((c) => (status === 'all' || c.status === status) && (!needle || `${c.business} ${c.contact} ${c.town} ${c.notes} ${c.ownerName}`.toLowerCase().includes(needle)))
  }, [scoped, status, q])
  const count = (s: ClientStatus) => scoped.filter((c) => c.status === s).length
  const earned = (ownerHome ? scoped.filter((c) => c.status === 'sold' && c.ownerId !== viewer.me.id).length : count('sold')) * COMMISSION

  const save = (data: ClientInput, done?: () => void) =>
    start(async () => {
      const r = await saveClientAction(data)
      if (!r.ok) return toast(r.message)
      setClients(r.clients)
      done?.()
    })

  const setClientStatus = (c: Client, next: ClientStatus) => {
    if (c.status === next) return
    // Show the change at once; the saved list replaces it when the server answers.
    setClients(clients.map((x) => (x.id === c.id ? { ...x, status: next } : x)))
    save({ id: c.id, business: c.business, contact: c.contact, phone: c.phone, town: c.town, website: c.website, notes: c.notes, status: next }, () => {
      if (next === 'sold') toast(seller ? `Nice one. ${gbp(COMMISSION)} earned` : `${c.business} marked as sold`)
    })
  }

  const edit = (c: Client) => {
    setForm((f) => ({ open: true, n: f.n + 1, data: { id: c.id, business: c.business, contact: c.contact, phone: c.phone, town: c.town, website: c.website, notes: c.notes, status: c.status } }))
    requestAnimationFrame(() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }

  const remove = (id: string, business: string) =>
    start(async () => {
      const r = await deleteClientAction(id)
      if (!r.ok) return toast(r.message)
      setClients(r.clients)
      setForm((f) => ({ ...f, open: false, data: EMPTY }))
      toast(`${business} deleted`)
    })

  /** Sends "Request a build" to Che for this client, and says whether it went. */
  const requestBuild = async (c: Client) => {
    setAsking(c.id)
    const r = await chat.request({ kind: 'build', body: '', clientId: c.id })
    setAsking(null)
    toast(r.ok ? 'Sent to Che. He’ll reply in Chat.' : r.message)
  }

  const openChatWith = (memberId: string) => {
    chat.open(memberId)
    go('chat')
  }

  return (
    <div>
      {ownerHome && (
        <div className="tk-seg" role="group" aria-label="Clients or team">
          <button type="button" aria-pressed={view === 'clients'} onClick={() => setView('clients')}>
            Clients
          </button>
          <button type="button" aria-pressed={view === 'team'} onClick={() => setView('team')}>
            Team
          </button>
        </div>
      )}

      {view === 'team' && ownerHome ? (
        <TeamPanel />
      ) : (
        <div className="tk-stack tk-in">
          {scoped.length > 0 && (
            <p className="tk-tally">
              <b>{scoped.length}</b> {ownerHome ? (scoped.length === 1 ? 'client' : 'clients') : 'spoken to'} · <b>{count('sold')}</b> sold · <b className="money">{gbp(earned)}</b> {ownerHome ? 'team commission' : 'earned'}
            </p>
          )}

          <section className="tk-add" data-open={form.open} ref={formRef}>
            {form.open ? (
              <ClientForm
                key={form.n}
                initial={form.data}
                pending={pending}
                onCancel={() => setForm((f) => ({ ...f, open: false, data: EMPTY }))}
                onDelete={(id, business) => remove(id, business)}
                onSave={(data) =>
                  save(data, () => {
                    setForm((f) => ({ ...f, open: false, data: EMPTY }))
                    toast(data.id ? 'Changes saved' : `${data.business} saved`)
                  })
                }
              />
            ) : (
              <button type="button" className="btn solid tk-add-btn" onClick={() => setForm((f) => ({ open: true, data: EMPTY, n: f.n + 1 }))}>
                Add a client
              </button>
            )}
          </section>

          {ownerHome && members.length > 1 && (
            <div className="tk-chips" role="group" aria-label="Whose clients">
              <button type="button" aria-pressed={owner === 'all'} onClick={() => setOwner('all')}>
                Everyone <i>{clients.length}</i>
              </button>
              {members.map((m) => (
                <button key={m.id} type="button" aria-pressed={owner === m.id} onClick={() => setOwner(m.id)}>
                  {m.id === viewer.me.id ? 'Mine' : m.name} <i>{clients.filter((c) => c.ownerId === m.id).length}</i>
                </button>
              ))}
            </div>
          )}

          {/* Filters and search only appear once there is enough to need them. */}
          {scoped.length > 5 && (
            <>
              <div className="tk-chips" role="group" aria-label="Filter by stage">
                <button type="button" aria-pressed={status === 'all'} onClick={() => setStatus('all')}>
                  All <i>{scoped.length}</i>
                </button>
                {STATUSES.map((s) => (
                  <button key={s.id} type="button" aria-pressed={status === s.id} onClick={() => setStatus(s.id)}>
                    {s.label} <i>{count(s.id)}</i>
                  </button>
                ))}
              </div>
              <div className="field">
                <label className="tk-vh" htmlFor="tk-search">
                  Search clients
                </label>
                <input id="tk-search" type="text" placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} />
              </div>
            </>
          )}

          {scoped.length === 0 ? (
            <p className="tk-empty">{ownerHome && owner !== 'all' ? 'No clients saved here yet.' : 'No clients yet. Add the first business you talk to.'}</p>
          ) : shown.length === 0 ? (
            <p className="tk-empty">Nothing matches that.</p>
          ) : (
            <ul className="tk-clients">
              {shown.map((c) => {
                const open = openClient === c.id
                const href = safeHref(c.website)
                const reach = contactLink(c.phone)
                const theirs = ownerHome && c.ownerId !== viewer.me.id
                const live = c.status !== 'sold' && c.status !== 'no'
                return (
                  <li key={c.id} className="tk-client" data-open={open} data-id={c.id} ref={scrollToFocused}>
                    <button type="button" className="tk-client-head" aria-expanded={open} onClick={() => setOpenClient(open ? null : c.id)}>
                      <span className="tk-client-name">
                        <b>{c.business}</b>
                        {/* Whose client it is comes first, so it is never the part that gets cut off on a narrow phone. */}
                        <small>{[theirs ? `${c.ownerName}’s` : '', c.contact, c.town].filter(Boolean).join(' · ') || 'No details yet'}</small>
                      </span>
                      {c.scan && <span className={`tc-chip ${c.scan.unsure ? 'unsure' : scoreTone(c.scan.score)}`}>{c.scan.score}</span>}
                      <span className={`tk-status ${c.status}`}>{statusLabel(c.status)}</span>
                    </button>
                    {open && (
                      <div className="tk-client-body tk-in">
                        {(c.phone || href) && (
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
                          </div>
                        )}
                        {c.notes && <p className="tk-notes">{c.notes}</p>}
                        {c.scan && (
                          <p className="tk-scan">
                            <b>
                              Website {c.scan.score}/100{c.scan.unsure ? ' (rough guess)' : ''}
                            </b>
                            {c.scan.change.length > 0 && <> · {c.scan.change.slice(0, 3).join(' · ')}</>}
                          </p>
                        )}
                        <div className="tk-chips set" role="group" aria-label={`Stage for ${c.business}`}>
                          {STATUSES.map((s) => (
                            <button key={s.id} type="button" aria-pressed={c.status === s.id} disabled={pending} onClick={() => setClientStatus(c, s.id)}>
                              {s.label}
                            </button>
                          ))}
                        </div>
                        {c.requestedAt && (
                          <p className="tk-asked">
                            {seller ? 'You asked Che for a build' : `${firstName(c.ownerName)} asked for a build`} on {fmtDay(c.requestedAt)}
                          </p>
                        )}
                        <div className="tk-row">
                          {seller && !viewer.viewingAs && !c.requestedAt && live && (
                            <button type="button" className="btn small solid" disabled={asking === c.id} onClick={() => requestBuild(c)}>
                              {asking === c.id ? 'Sending…' : 'Request a build'}
                            </button>
                          )}
                          {(seller || viewer.viewingAs) && c.requestedAt && (
                            <button type="button" className="btn small solid" onClick={() => go('chat')}>
                              Open Chat
                            </button>
                          )}
                          {theirs && c.requestedAt && (
                            <button type="button" className="btn small solid" onClick={() => openChatWith(c.ownerId)}>
                              Reply to {firstName(c.ownerName)}
                            </button>
                          )}
                          {href && (
                            <button type="button" className="btn small" onClick={() => go('check', { checkUrl: c.website, clientId: c.id })}>
                              {c.scan ? 'Check again' : 'Check website'}
                            </button>
                          )}
                          <button type="button" className="btn small" onClick={() => edit(c)}>
                            Edit
                          </button>
                        </div>
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}

function ClientForm({ initial, pending, onSave, onCancel, onDelete }: { initial: ClientInput; pending: boolean; onSave: (d: ClientInput) => void; onCancel: () => void; onDelete: (id: string, business: string) => void }) {
  const [d, setD] = useState<ClientInput>(initial)
  const set = (k: keyof ClientInput) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setD({ ...d, [k]: e.target.value })
  return (
    <form
      className="tk-form tk-in"
      autoComplete="off"
      onSubmit={(e) => {
        e.preventDefault()
        if (d.business.trim()) onSave(d)
      }}
    >
      <h2 className="tk-h">{initial.id ? `Edit ${initial.business}` : 'Add a client'}</h2>
      <div className="field">
        <label htmlFor="tk-f-biz">Business name</label>
        <input id="tk-f-biz" type="text" required maxLength={80} placeholder="e.g. Rosie’s Café" value={d.business} onChange={set('business')} autoFocus />
      </div>
      <div className="tk-grid2">
        <div className="field">
          <label htmlFor="tk-f-who">Who you spoke to</label>
          <input id="tk-f-who" type="text" maxLength={60} placeholder="e.g. Rosie" value={d.contact} onChange={set('contact')} />
        </div>
        <div className="field">
          <label htmlFor="tk-f-phone">Mobile or Instagram</label>
          <input id="tk-f-phone" type="text" maxLength={40} placeholder="e.g. 07700 900123" value={d.phone} onChange={set('phone')} />
        </div>
        <div className="field">
          <label htmlFor="tk-f-town">Town</label>
          <input id="tk-f-town" type="text" maxLength={60} placeholder="e.g. Andover" value={d.town} onChange={set('town')} />
        </div>
        <div className="field">
          <label htmlFor="tk-f-web">Website, if they have one</label>
          <input id="tk-f-web" type="text" inputMode="url" autoCapitalize="none" maxLength={200} placeholder="e.g. rosiescafe.co.uk" value={d.website} onChange={set('website')} />
        </div>
      </div>
      <div className="field">
        <label htmlFor="tk-f-notes">Notes</label>
        <textarea id="tk-f-notes" rows={3} maxLength={2000} placeholder="What they do and what they want" value={d.notes} onChange={set('notes')} />
      </div>
      <div className="tk-row">
        <button type="submit" className="btn solid" disabled={pending || !d.business.trim()}>
          {pending ? 'Saving…' : initial.id ? 'Save changes' : 'Save client'}
        </button>
        <button type="button" className="btn" onClick={onCancel}>
          Cancel
        </button>
        {initial.id && <HoldButton onConfirm={() => onDelete(initial.id as string, initial.business)}>Hold to delete</HoldButton>}
      </div>
    </form>
  )
}
