import { scriptReady } from '@/lib/portal/script'
import { Dock } from './dock/dock'
import { Reply } from './reply'
import { SiteFooter } from './site-footer'
import { SiteTop } from './site-top'
import './site.css'

/** The top, the footer and the bar at the bottom, around every page of the site. `reply` ends the page with the visitor's own message. */
export function PageShell({ children, reply }: { children: React.ReactNode; reply?: boolean }) {
  // Email and the client login only appear once they are connected, so nothing leads nowhere.
  const connected = scriptReady()
  return (
    <>
      <SiteTop />
      <main id="main">
        {children}
        {reply && <Reply />}
      </main>
      <SiteFooter connected={connected} />
      <Dock connected={connected} />
    </>
  )
}
