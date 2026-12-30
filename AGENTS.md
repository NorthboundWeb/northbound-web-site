# Northbound Web — live site

This repo (`NorthboundWeb/northbound-web-site`, branch `main`, Vercel project
`northbound-web-site`) is the **live site** at northboundweb.co.uk.
`Northbound-Trial` is an old copy and does not hold the domain. Next.js 16 App Router, Tailwind CSS v4,
TypeScript, deployed on Vercel. Old routes (/contact, /discover, /projects,
/approach) redirect in `next.config.ts` and must keep doing so.

This version of Next.js may differ from your training data. Read the relevant
guide in `node_modules/next/dist/docs/` before writing code, and heed
deprecation notices.

## Look

Laid out like Averlo's booking page (plain white page, mark top left, step
counter top right, hairline progress bar, one narrow column, Continue pinned to
the bottom) but with Northbound's own mark, intro, copy and blue. Do not copy
Averlo's logo, wording, icons or colours. The intro curtain
(`src/components/intro.tsx`, art in `public/brand/`) plays once per browser
session.

## Pages

`/` home, `/services` and `/services/[pro|ultimate|custom]` (`/services` is the plan comparison in
`src/components/plans/`; `/services/management` redirects to it),
`/work` and `/work/[slug]` (made-up concept businesses from
`src/lib/discover.ts`; always labelled as concepts), `/about`, `/tools` (see below), `/start`, `/demos/[slug]`. Package
copy, prices and terms come from `src/lib/services.ts`, copied from the live
site; keep the two in step. Swiping right on a touch screen goes back a page (`src/components/swipe-back.tsx`); booking steps are history entries (`?step=N`) so back, edge-swipe and the swipe step back one question. Clicking the logo plays the curtain
(`src/components/curtain.tsx`) and goes home.

## How it fits together

- `/start` — "Start a project", the website request
  (`src/components/start-flow.tsx`): offer, what to build, details, photos
  (up to 6, shrunk in the browser), links, delivery date, about you, review.
  The calendar marks today Processing, the next 3 days Building (neither
  pickable) and days 4–6 "may move for big requests". The step rail, the
  summary panel and every review row jump to their step. Copy, dates and
  validation are in `src/lib/start/options.ts`, not JSX.
- Sending a `/start` request opens a WhatsApp chat with Che (`whatsappHref`
  in `src/lib/contact.ts`) with the whole request typed out
  (`composeRequest`); photos are shared with the Web Share API or attached in
  the chat. "No WhatsApp?" on the sent screen emails the same request through
  the site instead (`src/components/email-fallback.tsx`).
- `/email` — "Email me", an on-site form (`src/app/email/`). No `mailto:`
  links anywhere; email goes through the site.
- `/portal` — the client area. Clients sign in with a one-time email link
  (20 minutes; Che can also make a 7-day link from the admin page to send on
  WhatsApp). The link lands on `/portal/verify`, which signs in only when the
  button is pressed, so mail scanners cannot use it up. Sessions are a signed
  `nb_session` cookie (`src/lib/portal/session.ts`, 30 days). `/portal/admin`
  is for emails in `ADMIN_EMAILS`: add projects, set stage/progress/dates/
  links/notes, post updates, make sign-in links.
- Storage and email are one Google Apps Script web app over a Google Sheet
  (`apps-script/portal.gs`: Projects, Updates, Messages and hidden Tokens
  tabs). It stores projects, emails sign-in links from Che's Google account,
  and delivers the Email me form to his inbox with Reply-To set. The site
  calls it from the server only (`src/lib/portal/script.ts`). Env vars, all
  server-side, never `NEXT_PUBLIC_*`: `PORTAL_SCRIPT_URL`,
  `PORTAL_SCRIPT_TOKEN` (also used to derive the session key unless
  `SESSION_SECRET` is set), `ADMIN_EMAILS` (comma-separated).
- `/team` — the team's Sales Kit (`src/app/team/`, `src/components/team/`,
  `src/lib/team/`). One page, five modes behind a bottom tab bar: Pitch (the
  script, answers, sites to show), Check (the website scanner), Price (package
  + management, what they pay, a message to send), Clients, and Chat (each
  team member's conversation with the owner). It is kept small on purpose:
  before adding anything, ask whether a seller needs it while standing in
  front of a customer. Each mode has its own colour (`MODE_COLOUR` in
  `types.ts`) and switching wipes the header from the side of the tab pressed;
  keep that obvious, and keep it free of rotation. Not linked from the site,
  noindex, disallowed in robots. Setup steps for Che are in `TEAM-SETUP.md`.
  - Words and prices: `copy.ts` holds every line a seller is told to say, the
    one-tap chat requests (`REQUESTS`) and the owner's quick replies
    (`REPLIES`); `kit.ts` reads prices, contact details and demos from the same
    files the public site uses. Never type a price into the kit. The copy rules
    above apply here too: nothing is free, estimates are never promises, contact is by message and there are no
    `tel:` links (a client's UK mobile opens WhatsApp, an @handle Instagram).
  - Sign-in (`auth.ts`): name + code. The owner adds a member, which makes a
    starter code that stays readable to him until the member sets their own;
    after that only a scrypt hash exists and nobody can read it back. He can
    still open any member's page (`sessions.acting_as`), give a new starter
    code, or pause access. `TEAM_CODE` (12+ characters) makes the owner's
    account on first sign-in and always lets him back in. Eight wrong tries
    lock an account for 15 minutes. There is exactly one owner (a unique
    index enforces it).
  - Data (`db.ts`, `clients.ts`, `chat.ts`): Postgres on Supabase through
    `postgres` (postgres.js), server-side only, from `TEAM_DATABASE_URL`,
    `POSTGRES_URL` or `DATABASE_URL`. Tables live in the `nb_team` schema
    (`members`, `sessions`, `clients`, `messages`), which makes itself on first
    use (raise `SCHEMA_VERSION` and append idempotent SQL to change it); RLS is
    on with no policies and the schema is not exposed to the Supabase API.
    Everything works out who is signed in and whose page they are on from the
    session cookie, never from what the browser sends: a seller only ever
    reads or writes their own clients and their own conversation.
  - Chat (`chat.ts`, `src/app/team/chat/route.ts`, `chat-store.ts`,
    `modes/chat.tsx`): one conversation per team member, between them and the
    owner. It is a Route Handler, not a Server Action, on purpose: Next sends
    Server Actions one at a time, so a website check would hold every message
    up behind it. The handler answers same-origin requests only. The browser
    polls it (every 4 seconds while Chat is open, slower when quiet, off
    screen or in a background tab, backing off on errors); there are no
    websockets and no push notifications. A request (build, ready to buy,
    custom price, change a website, any update) points at a saved client by id,
    so the owner always sees that client's current details and deleting the
    client removes them from the chat. "Request a build" also moves the client
    to "Wants a website". Every send carries a one-off label (`nonce`), so a
    retry after a dropped connection can never post twice. The owner sends
    plain messages only. Message text is rendered as text; only http(s)
    addresses become links.
  - Check: the server fetches the page (`fetch-site.ts`: public addresses
    only, ports 80/443, redirects re-checked, 3 MB cap), runs Google PageSpeed
    (`pagespeed.ts`, optional `PAGESPEED_API_KEY`) and scores it
    (`analyse.ts`, a pure function: score out of 100, what we'd keep, what
    we'd change). Sites that block robots are reported as "couldn't check",
    never as broken. A check started from a client's card saves onto that
    client.
  - The root `.tk` element carries `data-noswipe` (the site's swipe-back
    would take a seller off the kit) and `overflow-x: clip` (the mode slide
    must never widen the page on a phone). In Chat the message box is
    `position: sticky` above the fixed tab bar; the page itself scrolls.
- `/tools` — the website check, a plan finder and a job counter
  (`src/components/tools/`). The check is public: `src/app/tools/check/route.ts`
  runs the Sales Kit's scanner (`src/lib/team/analyse.ts`), same-origin and
  limited per visitor, in two calls (the page, then Google's slower speed
  test). `src/lib/check.ts` sorts the checks into five customer questions and holds
  the visitor's wording; the seller's wording and pitch stay in `analyse.ts`
  and are never sent to the public page. The look is a marked paper: `pen.tsx`
  draws the rings, ticks and tally marks, and what is ringed is the visitor's
  own Google title, share picture and so on (`Seen` in `check.ts`). Plan prices come from
  `src/lib/services.ts`.
- `/store` — the store, locked while it is built (`src/lib/store/gate.ts`).
  Visitors see an under-construction screen; entering `STORE_CODE` (env var)
  or being signed in as an admin shows the real page
  (`src/components/store/storefront.tsx`): an order builder over the real
  packages and plans, flip cards, a compare slider and a basket bar that
  hands the order to `/start` or WhatsApp. Nothing is charged on the site.
  `/privacy` and `/terms` are plain pages; terms are generated from
  `src/lib/services.ts`.
- "Message me" opens WhatsApp (`src/lib/contact.ts`). No phone calls anywhere.
- Home hero: `site-wall.tsx` (the demo sites drifting on a tilted plane; the
  dot-field morph on its canvas is switched off with `DOTS_ENABLED`) and
  `service-ticker.tsx`. Demo sites are in
  `src/lib/showcase.ts`, drawn by `demo-site.tsx`, full pages at
  `/demos/[slug]`; all made-up businesses, always labelled.
- `page-turn.tsx` — how one page becomes the next. Links use
  `@/components/turn-link` instead of `next/link`. `MOVE` at the top of the
  file picks what plays: `'letters'` (now) is "Letter roll" from Che's Menu
  transitions canvas: the old page's name and line roll away letter by letter
  as the next one's roll in (words from `pageName()` and `pageLine()` in
  `src/lib/nav.ts`; add new pages there), and the menu's labels roll to blue
  (`roll-label.tsx`); `'ridges'` sends three mountain
  ridges up the screen. Both run downwards for links marked `back` and for the
  swipe back, and wear a demo's colours on the way to it.
  A demo card on the wall, the wheel or a list grows into its page instead.
  `turnTo()` in `src/lib/turn.ts` starts one from code. Reduced motion, new
  tabs and the browser's own back button change page normally; the logo keeps
  its curtain; `/team` and `/portal` do not use it.
- `theme-toggle.tsx` (light/dark, circle reveal; every visit opens dark, a
  switch to light lasts for that tab's session only), `aurora.tsx` (the
  pointer-reactive canvas background behind the home "Message me" panel).
- `pointer.tsx` — the mouse pointer: a plain black arrow that grows over
  anything clickable, squeezes while the button is held and pops back on
  release. It is the real system cursor, not an element that follows the
  mouse: the arrow (drawn by `src/lib/pointer-art.ts`) is the `cursor` of
  `<html>`, set at the end of `globals.css`, and the component swaps in
  bigger and smaller copies under the mouse. Mouse only. Three rules:
  - Clickable things say so and take the arrow:
    `--nbp-click: 1; cursor: var(--nbp, pointer)`. Never a bare
    `cursor: pointer`, or the system's own hand shows there. For a plain arrow,
    `--nbp-click: 0; cursor: var(--nbp, default)`, never `cursor: default`.
  - A box with a cursor of its own hands it down to the links inside it. So
    the grab hand on the home wall and the Work wheel sits on a `::before`
    layer behind the sites, not on the box. The hands are black too:
    `cursor: var(--nbp-grab, grab)` and `var(--nbp-grabbing, grabbing)`.
  - The animation stays local: the component puts the bigger and smaller
    arrows on the clickable thing and a small box around it, as an inline
    `cursor`. Animating `<html>`'s cursor or a custom property restyles every
    element that inherits it on every frame (30ms a frame on the home page).

## Copy rules (same as the live site)

Prices are real and live in `src/lib/services.ts`: Pro £79 setup then £39 a month (£420 a year),
Ultimate £79 setup then £59 a month (£640 a year), Custom from £59 a month with setup quoted.
Setup is paid in full before building; monthly is due on the 1st. Domain and content are always
the client's; the website is theirs after 12 months, or bought sooner for £249 / £349.
There is **no** free build, free preview, free model, free month or deposit offer: Che removed
them all on 29 Dec 2026. Do not reintroduce them. No unlimited or guaranteed promises, no
invented social proof. The 72-hour build is an estimate, never a guarantee.

## Known gaps

Supabase is not used (the old `nb_booking` schema can be dropped). Without
`PORTAL_SCRIPT_URL` and `PORTAL_SCRIPT_TOKEN` the client area and Email me form
show a friendly "being set up" message and point to WhatsApp.

Run `npm run typecheck && npm run lint && npm run build` before committing.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
