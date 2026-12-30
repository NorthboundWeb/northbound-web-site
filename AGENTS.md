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

**Circle what you need.** The site is a short letter from Che in very big type.
Words in grey can be circled in blue pen, and whatever a visitor circles, on any
page, writes their WhatsApp message to him. Near-black page, white type, one
blue, Inter Tight. The model websites are the only pictures.

- One accent, and it is the pen (`--pen` in `src/components/pen.css`). It means
  "chosen" or "look here". Do not use it to decorate.
- Every loop is a new one each time it is drawn, a little uneven, and it always
  closes (`ring()` in `src/components/pen.tsx`; the sweep must stay over a full
  turn). No rotation or spinning anywhere, and nothing scrolls the page under
  somebody.
- No cards, pills, icons in circles, small capitals above headings, or
  gradients as filler. Boxes appear only where something is typed or chosen.
- Northbound's own mark and opening (`src/components/intro.tsx`, art in
  `public/brand/`) are used exactly as they are. The opening plays once per
  browser session.

Shared look: `src/components/site.css` (margins, the big type, things that can be
circled, top and foot). Each page's own CSS sits beside its parts. `globals.css`
holds the base, the opening, moving between pages, the client area, the store and
the Sales Kit. A CSS file is only loaded on pages whose components import it, so
anything a transition needs must be in `globals.css`.

## Pages

`/` home, `/work` the twelve model websites, `/services` the plans ("Plans" in
the menu) with `/services/[pro|ultimate|custom]`, `/tools`, `/about`, `/start`,
`/demos/[slug]`, `/terms`, `/privacy`, `/email`. `/work/[slug]` redirects to
`/demos/[slug]`; `/services/management` to `/services`. Package copy, prices and
terms come from `src/lib/services.ts`. Swiping right on a touch screen goes back
a page (`src/components/swipe-back.tsx`); request steps are history entries
(`?step=N`), so back, edge-swipe and the swipe step back one question. Clicking
the logo plays the curtain (`src/components/curtain.tsx`) and goes home.

## How it fits together

- `src/lib/brief.ts` — what a visitor has circled so far and the message it adds
  up to (`partsOf`, `compose`). One store for the browser tab, kept in
  `sessionStorage` (`nb-brief`) and sent nowhere until they press send in
  WhatsApp. Pages write to it with `setBrief` and `toggleNeed`. If someone edits
  the message by hand their words are kept, and only our part is swapped when
  they circle something else. The message is always in English, because Che reads
  it.
- `src/lib/models.ts` — the trades and jobs that can be circled, in the words
  each sentence needs, and which model website shows each one.
- `src/components/dock/` — the bar at the bottom of every page: Menu and Message
  me. The same bar grows into the menu (pages, search, language, light or dark)
  or the message. On a plan it says "Ask about Ultimate".
- `src/components/reply.tsx` — the blue end of a page: the message, already
  written, with what they circled ringed in it.
- `src/components/home/` — `opening.tsx` (the sentence of trades, and the model
  website that opens beside it through a hand-drawn hole; "you" opens a sketched
  website with their words as its heading), `needs.tsx`, `prices.tsx`,
  `week.tsx` (real dates: a day to reply, about three to build).
- `src/components/work/` — twelve slits, one per model website, each cut where
  its picture is best. Pressing one opens it into the real website.
- `public/sites/` — photographs of the model websites used on the home and Work
  pages. When a model website changes, retake them: see
  `scripts/photograph-models.mjs`.
- `src/components/page-shell.tsx` wraps every page. `reply` adds the blue ending.
  Email me and Client login only appear once `scriptReady()` says they are
  connected, so nothing leads nowhere.
- Languages: English is the source; `t('…')` swaps in French, Spanish or Polish
  from `src/lib/i18n/dict/`. The home page, menu, message, footer and terms are
  translated. Work, Plans, Tools, About and Start are English only.
- `/start` — "Start a project", the request form
  (`src/components/start/flow.tsx`): what to build, details, photos (up to 6,
  shrunk in the browser), links, delivery date, about you, then a last look. It
  starts from whatever has been circled, and on a wide screen the request writes
  itself down the side; every line there jumps to its question. The calendar
  marks today Processing, the next 3 days Building (neither pickable) and days
  4 to 6 "may move for big requests". `?like=<slug>` fills it in from a model
  website, `?build=<group>` opens that kind of work. Dates and validation are in
  `src/lib/start/options.ts`, not JSX.
- Sending a `/start` request opens a WhatsApp chat with Che (`whatsappHref`
  in `src/lib/contact.ts`) with the whole request typed out
  (`composeRequest`); photos are shared with the Web Share API or attached in
  the chat. "No WhatsApp?" on the sent screen emails the same request through
  the site instead (`src/components/start/email-fallback.tsx`).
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
  and are never sent to the public page. What gets ringed is the
  visitor's own Google title, share picture and so on (`Seen` in `check.ts`), and
  the marks and the plan it picks go into their message. Plan prices come from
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
- Model websites: `src/lib/showcase.ts` lists them, `src/components/demos/` holds
  them (one folder each, see `DEMOS.md`), and `registry.tsx` loads only the one
  being opened. All made-up businesses, always labelled. The way to ask for one
  like it (`pitch.tsx`) keeps off the first screen until someone scrolls or has
  been there a few seconds.
- `page-turn.tsx` — how one page becomes the next. Links use
  `@/components/turn-link` instead of `next/link`. Between pages the old name and
  line roll away letter by letter as the next ones roll in (words from
  `pageName()` and `pageLine()` in `src/lib/nav.ts`; add new pages there). A link
  beside a model website's picture (`data-window="<slug>"`) opens the picture out
  into the page instead, and marks that website's own way in as seen, so the two
  join without a jump. `turnTo()` in `src/lib/turn.ts` starts one from code.
  Reduced motion, new tabs and the browser's own back button change page
  normally; the logo keeps its curtain; `/team` and `/portal` do not use it.
- `theme-toggle.tsx` (light/dark, circle reveal; every visit opens dark, a
  switch to light lasts for that tab's session only). `aurora.tsx` is the canvas
  behind the store's request strip.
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
  - A box with a cursor of its own hands it down to the links inside it. If
    something needs the grab hand, put it on a `::before` layer behind the
    links, not on the box: `cursor: var(--nbp-grab, grab)` and
    `var(--nbp-grabbing, grabbing)`.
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
`PORTAL_SCRIPT_URL` and `PORTAL_SCRIPT_TOKEN` the links to the client area and
Email me are hidden, and the pages themselves say they are being set up and point
to WhatsApp.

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
