# Northbound Web — live site

This repo (`NorthboundWeb/northbound-web-site`) is the **live site**: every push
to `main` deploys to northboundweb.co.uk through the Vercel project
`northbound-web-site` (checked in Vercel on 19 December 2026; the trial design
was merged in here, so this is no longer the sandbox). Work on a branch, look
at its Vercel preview, then merge. The Vercel project `northbound-draft-sandbox`
builds the same repo. The old motorway design is on the
`backup-before-trial-switch` branch. Next.js 16 App Router, Tailwind CSS v4,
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

`/` home, `/services` and `/services/[pro|ultimate|custom|management]`,
`/work` and `/work/[slug]` (made-up concept businesses from
`src/lib/discover.ts`; always labelled as concepts), `/about`, `/tools` (the
site self-check, runs in the browser only), `/start`, `/demos/[slug]`. Package
copy, prices and terms come from `src/lib/services.ts`, copied from the live
site; keep the two in step. Swiping right on a touch screen goes back a page (`src/components/swipe-back.tsx`); booking steps are history entries (`?step=N`) so back, edge-swipe and the swipe step back one question. Clicking the logo plays the curtain
(`src/components/curtain.tsx`) and goes home.

## How it fits together

- `/start` — "Start a project", the free-build request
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
- `theme-toggle.tsx` (a real switch in the header pill, on for dark; the new
  theme spreads from it in a circle; every visit opens dark, a switch to light
  lasts for that tab's session only), `aurora.tsx` (the pointer-reactive canvas
  background behind the home "Message me" panel).
- **NB Craft** — ten small, high-craft transitions kept as one kit (v1.0.0).
  Behaviour is `src/lib/craft.ts` and the look is `src/app/nb-craft.css`; both
  are copied unchanged from the Northbound Web design system on claude.ai (its
  `craft/` folder has the reference copy, each transition has a card under
  Components, and the rules are in its `build-rules.txt`), so change the kit
  there and copy it across rather than editing it here.
  `src/components/craft.tsx` holds the React bindings (`HoldButton`,
  `ProgressButton`, `useMagnetic`, `usePillGlide`, and `CraftAuto`, which wires
  server-rendered `data-nbc` elements from the root layout).
  `src/app/craft-site.css` is everything site-specific: the kit's colours taken
  from the site's tokens, and the size and look of each use. The three
  stylesheets load in that order in `layout.tsx`; keep it.
  - In use: toggle squash (the theme switch); hold to confirm ("Hold to start
    again" on `/start`, "Hold to delete project" in the admin); magnetic button
    (header "Start a project", floating "Message me"; mouse only); tap pill
    glide (home "How it works" tabs, the `/start` step rail); skeleton handoff
    (`/start` photo tiles); button to progress (`/start` photos, Email me,
    client sign-in, the email fallback, the store code); origin-aware menu (the
    language list).
  - In the kit but not on the site, because nothing here calls for them:
    search expand, velocity tilt, liquid heart.
  - A progress bar only ever shows a real figure (`/start` photos: photos done
    out of photos chosen). Where there is no real figure pass
    `progress="waiting"`, which sweeps a segment and shows no number.
  - A skeleton is never forced (Che's rule, 23 December 2026). It is only for a
    real wait: under a quarter of a second the content just appears, and there is
    never a made-up delay to show one.
  - Anything that throws work away is held, not clicked. A hold button never
    acts on a plain click; a screen reader's first activation arms it and the
    second confirms.
  - Each use keeps a line for screen readers (`role="status"`) saying what is
    happening, because the bar itself is only something to look at.
  - With `prefers-reduced-motion` everything still works, without the travel.
    The kit sets no cursors, so the pointer rules below hold as they are.
- **NB Library** — Che's scroll wheel of Northbound's designs and features,
  kept on claude.ai: https://claude.ai/artifact/CyiMa81WqXGGvd9EHVwTeY. His
  rule (20 December 2026): every feature added to this site also gets its own
  stop on that wheel, in the same piece of work. A stop is one working demo
  and next to no words; the steps are at the top of that page's `index.html`.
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

Prices are real: Pro £249, Ultimate £349, management £29 a month or £150 a year, and
Custom management from £29 a month, first month free and optional. No unlimited or guaranteed promises, no invented
social proof. The free build is for a client's **first** website only (no deposit, buy it
only if you like it, no further contact if not); every later website or system
starts with the 50% deposit. That is Che's own wording; keep it as written.
The 72-hour build is an estimate, never a guarantee.

## Known gaps

Supabase is not used (the old `nb_booking` schema can be dropped). Without
`PORTAL_SCRIPT_URL` and `PORTAL_SCRIPT_TOKEN` the client area and Email me form
show a friendly "being set up" message and point to WhatsApp.

Run `npm run typecheck && npm run lint && npm run build` before committing.
