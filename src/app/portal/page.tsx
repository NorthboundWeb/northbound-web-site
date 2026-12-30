import type { Metadata } from 'next'
import Link from 'next/link'
import { PageShell } from '@/components/page-shell'
import { listProjects, type Project } from '@/lib/portal/data'
import { getSession } from '@/lib/portal/session'
import { signOut } from './actions'
import { ProjectProgress } from './progress'
import { SignInForm } from './sign-in-form'

export const metadata: Metadata = {
  title: 'Client login',
  description: 'See how your website is coming along.',
  robots: { index: false, follow: false },
}

export default async function PortalPage({ searchParams }: { searchParams: Promise<{ link?: string }> }) {
  const { link } = await searchParams
  const session = await getSession()
  const google = process.env.GOOGLE_CLIENT_ID || undefined

  if (!session) {
    return (
      <PageShell>
        <section className="pg head pt-wrap">
          <h1 className="say">See how your website is coming along.</h1>
          <p className="more">{google ? 'Sign in with Google, or enter' : 'Enter'} the email you used with me and I’ll send you a one-tap link. No password to remember.</p>
          {link === 'bad' && (
            <div className="banner" role="alert">
              That sign-in link has expired or was already used. Ask for a fresh one below.
            </div>
          )}
          <SignInForm googleClientId={google} />
          <p className="more">
            Not a client yet?{' '}
            <Link className="go" href="/start">
              Start a project
            </Link>
          </p>
        </section>
      </PageShell>
    )
  }

  let projects: Project[] = []
  let failed = false
  try {
    projects = await listProjects(session.email)
  } catch (error) {
    console.error('Could not load projects:', error)
    failed = true
  }
  const first = projects[0]?.client_name.split(/\s+/)[0]

  return (
    <PageShell>
      <section className="pg head pt-wrap">
        <h1 className="say">
          {first ? `Hi ${first}.` : 'Hello.'} {projects.length ? 'Here’s where things are.' : 'Nothing here yet.'}
        </h1>
        <div className="pt-top">
          <p>Signed in as {session.email}</p>
          <div className="pt-top-btns">
            {session.admin && (
              <Link className="btn small" href="/portal/admin">
                Admin
              </Link>
            )}
            <form action={signOut}>
              <button className="btn small" type="submit">
                Sign out
              </button>
            </form>
          </div>
        </div>
        {failed && (
          <div className="banner" role="alert">
            I could not load your project just now. Please refresh in a minute, or message me on WhatsApp.
          </div>
        )}
        {!failed && projects.length === 0 && (
          <p className="more">
            There’s no project under this email yet. If you’ve sent me a request, I’ll add it here once I’ve read it.{' '}
            <Link className="go" href="/start">
              Start a project
            </Link>
          </p>
        )}
        <div className="pt-list">
          {projects.map((p) => (
            <ProjectProgress key={p.id} p={p} />
          ))}
        </div>
      </section>
    </PageShell>
  )
}
