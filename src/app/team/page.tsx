import type { Metadata } from 'next'
import { TeamApp } from '@/components/team/team-app'
import { TeamLogin, type LoginHint } from '@/components/team/team-login'
import { getViewer, listMembers, ownerExists, teamCode, teamCodeTooShort } from '@/lib/team/auth'
import { unreadFor } from '@/lib/team/chat'
import { isOwnerHome, listClients, scopeOf } from '@/lib/team/clients'
import { dbConfigured } from '@/lib/team/db'
import { kitData } from '@/lib/team/kit'

export const metadata: Metadata = {
  title: 'Sales Kit · Team',
  robots: { index: false, follow: false },
}

/* Google's speed test, part of the website check, can take 20–30 seconds. */
export const maxDuration = 60

/*
  /team — the team's Sales Kit: pitch, website check, price builder, saved
  clients and a chat with the owner, behind a name-and-code sign-in. Not linked
  from the site, noindex, and disallowed in robots.

  A seller sees their own clients and their own chat. The owner sees everyone's,
  manages the team, and can open any member's page. See src/lib/team/auth.ts for
  how codes work, and src/app/team/chat/route.ts for the chat.
*/
export default async function TeamPage() {
  if (!dbConfigured()) return <TeamLogin hint="nodb" />

  let viewer
  let hint: LoginHint = 'ready'
  try {
    viewer = await getViewer()
    if (!viewer && !(await ownerExists())) hint = teamCode() ? 'first' : teamCodeTooShort() ? 'shortcode' : 'nocode'
  } catch (e) {
    console.error('team page: database unreachable:', e instanceof Error ? e.message : e)
    return <TeamLogin hint="dberror" />
  }
  if (!viewer) return <TeamLogin hint={hint} />

  const [clients, members, unread] = await Promise.all([listClients(scopeOf(viewer)), isOwnerHome(viewer) ? listMembers() : Promise.resolve([]), unreadFor(viewer)])

  // The key makes the kit start fresh when the owner opens someone else's page or comes back to his own.
  return <TeamApp key={`${viewer.page.id}:${viewer.viewingAs}`} viewer={viewer} kit={kitData()} initialClients={clients} initialMembers={members} initialUnread={unread} />
}
