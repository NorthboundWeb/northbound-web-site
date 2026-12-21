'use client'

import { useState, useTransition } from 'react'
import { addMemberAction, resetCodeAction, setActiveAction } from '@/app/team/actions'
import { gbp } from '@/lib/team/copy'
import { COMMISSION } from '@/lib/team/types'
import { ConfirmButton, CopyButton, firstName, fmtDay, useTeam, waLink } from '../ui'

type Invite = { name: string; code: string }

/**
 * The owner's team list: add someone, send them their starter code, open their
 * page, give them a new code if they forget theirs, or pause their access.
 * A code someone has set for themselves is never shown here, because it isn't
 * stored anywhere it could be read.
 */
export function TeamPanel() {
  const { members, setMembers, clients, kit, openPage, toast } = useTeam()
  const [name, setName] = useState('')
  const [invite, setInvite] = useState<Invite | null>(null)
  const [pending, start] = useTransition()
  const link = `${kit.contact.siteUrl}/team`
  const inviteText = (i: Invite) => `Hi ${firstName(i.name)}, here’s the Northbound Sales Kit: ${link}\n\nYour name: ${i.name}\nYour starter code: ${i.code}\n\nOnce you’re in, you can change the code to one of your own.`

  const add = () =>
    start(async () => {
      const r = await addMemberAction(name)
      if (!r.ok) return toast(r.message)
      setMembers(r.members)
      setInvite(r.invite)
      setName('')
    })

  const newCode = (id: string) =>
    start(async () => {
      const r = await resetCodeAction(id)
      if (!r.ok) return toast(r.message)
      setMembers(r.members)
      setInvite(r.invite)
      toast(`${r.invite.name} has a new starter code and has been signed out`)
    })

  const pause = (id: string, active: boolean, who: string) =>
    start(async () => {
      const r = await setActiveAction(id, active)
      if (!r.ok) return toast(r.message)
      setMembers(r.members)
      toast(active ? `${who} can sign in again` : `${who} can’t sign in any more. Their clients are still saved.`)
    })

  return (
    <div className="tk-stack tk-in">
      <section className="tk-box">
        <h2 className="tk-h">Add a team member</h2>
        <form
          className="tk-inline"
          onSubmit={(e) => {
            e.preventDefault()
            if (name.trim().length >= 2) add()
          }}
        >
          <label className="tk-vh" htmlFor="tk-newname">
            Their name
          </label>
          <input id="tk-newname" type="text" maxLength={40} autoComplete="off" autoCapitalize="words" placeholder="Their name, e.g. Lola" value={name} onChange={(e) => setName(e.target.value)} />
          <button type="submit" className="btn solid" disabled={pending || name.trim().length < 2}>
            {pending ? 'Adding…' : 'Add'}
          </button>
        </form>
        <p className="note">They get a starter code to sign in with, then set their own.</p>
      </section>

      {invite && (
        <section className="tk-invite" aria-live="polite">
          <p className="tk-tag">Send this to {invite.name}</p>
          <p className="tk-code">{invite.code}</p>
          <p className="tk-msg">{inviteText(invite)}</p>
          <div className="tk-row">
            <a className="btn solid" href={waLink(inviteText(invite))} target="_blank" rel="noopener noreferrer">
              Send on WhatsApp
            </a>
            <CopyButton text={inviteText(invite)} className="btn">
              Copy invite
            </CopyButton>
            <button type="button" className="btn" onClick={() => setInvite(null)}>
              Done
            </button>
          </div>
        </section>
      )}

      <section>
        <h2 className="tk-h">Your team</h2>
        <ul className="tk-members">
          {members.map((m) => {
            const owner = m.role === 'admin'
            // Counted from the client list on screen, so a sale marked a moment ago shows here straight away.
            const theirs = clients.filter((c) => c.ownerId === m.id)
            const sold = theirs.filter((c) => c.status === 'sold').length
            return (
              <li key={m.id} data-off={!m.active}>
                <div className="tk-member-top">
                  <b>{m.name}</b>
                  {owner && <em>You</em>}
                  {!m.active && <em className="off">Paused</em>}
                </div>
                <p className="tk-member-line">
                  {theirs.length} {theirs.length === 1 ? 'client' : 'clients'} · {sold} sold{owner ? '' : ` · ${gbp(sold * COMMISSION)} commission`}
                </p>
                <p className="tk-member-line">
                  {owner
                    ? m.firstCode
                      ? 'You’re on the setup code. Set your own from the button top right.'
                      : 'You have your own code.'
                    : m.firstCode && m.starterCode
                      ? `Starter code: ${m.starterCode}`
                      : 'Has their own code. You can’t see it.'}
                  {' · '}
                  {m.lastLoginAt ? `last signed in ${fmtDay(m.lastLoginAt)}` : 'hasn’t signed in yet'}
                </p>
                {!owner && (
                  <div className="tk-row">
                    <button type="button" className="btn small solid" onClick={() => openPage(m.id, m.name)}>
                      Open {firstName(m.name)}’s page
                    </button>
                    {m.firstCode && m.starterCode && (
                      <button type="button" className="btn small" onClick={() => setInvite({ name: m.name, code: m.starterCode as string })}>
                        Send code again
                      </button>
                    )}
                    <ConfirmButton disabled={pending} onConfirm={() => newCode(m.id)}>
                      New code
                    </ConfirmButton>
                    <ConfirmButton disabled={pending} onConfirm={() => pause(m.id, !m.active, m.name)}>
                      {m.active ? 'Pause access' : 'Let back in'}
                    </ConfirmButton>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
        <p className="note">“New code” is for a forgotten code: it signs them out and gives you a fresh one to send. Pausing keeps their clients and chat.</p>
      </section>
    </div>
  )
}
