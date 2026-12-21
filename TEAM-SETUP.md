# Team Sales Kit: setup and how it works

The Sales Kit lives at **northboundweb.co.uk/team**. It is not linked from the
site and search engines are told to ignore it. Everyone signs in with their
name and a code.

Five modes, each with its own colour:

| Mode | What it is for |
| --- | --- |
| **Pitch** | The script, answers to what people say back, and sites to show |
| **Check** | Scan a business's website: a score out of 100, what we'd keep, what we'd change |
| **Price** | Pick a package and management, see what they pay, send them the price |
| **Clients** | Everyone that person has spoken to. Yours shows the whole team's |
| **Chat** | Each person's chat with you. They can request a build in one tap |

Prices and wording come from the same files as the public site
(`src/lib/services.ts`), so the kit can never quote a price the website doesn't.

---

## Going live (once, about five minutes)

Two settings go into Vercel. Both stay on the server and are never sent to a
browser. Do these yourself: never paste either of them into a chat.

### 1. Connect the database

The kit keeps team members, saved clients and chat messages in your Supabase project
(**NorthboundWeb's Project**), in its own section called `nb_team`. It makes
its own tables the first time the page is opened, so there is no SQL to run.

`Vercel → Settings → Integrations → Browse Marketplace → Supabase → Add Integration`

1. Choose your Vercel account, then **Specific Projects** → **northbound-web-site**.
2. In the Supabase window that opens, pick the Vercel project
   **northbound-web-site** and the Supabase project **NorthboundWeb's Project**.

Check it worked: `Vercel → northbound-web-site → Settings → Environment Variables`
should now list **POSTGRES_URL**. (Button names in that flow change from time
to time. What matters is ending up with `POSTGRES_URL` on this project.)

### 2. Add your setup code

`Vercel → northbound-web-site → Settings → Environment Variables → Add`

- **Key:** `TEAM_CODE`
- **Value:** a phrase only you know, **12 characters or more** (three or four
  random words is ideal)
- **Environments:** Production and Preview

This is your master key. It makes your owner account the first time you sign
in, and it always lets you back in if you forget your own code. Nobody on the
team is ever given it.

### 3. Optional: Google's speed test key

Without it the website check still works, but Google only allows a handful of
anonymous speed tests a day.

`Google Cloud console → APIs & Services → Enable APIs → PageSpeed Insights API → Credentials → Create API key`

Add it in Vercel as `PAGESPEED_API_KEY` (same place as step 2). It is free.

### 4. Redeploy

Settings only reach the site on a new deployment.

`Vercel → northbound-web-site → Deployments → ⋯ on the newest one → Redeploy`

### 5. Sign in for the first time

Open **northboundweb.co.uk/team**. Type your name and the setup code. That
creates your account. You are then offered the chance to set a code of your
own for everyday use.

If something is missing, the sign-in page says which step it is waiting for.

---

## Adding your team

`Clients → Team → type their name → Add`

The kit shows a **starter code** and an invite message with the link, their
name and the code. Press **Send on WhatsApp**.

1. They sign in with their name and the starter code.
2. They are offered the chance to set their own code.
3. Once they do, you can no longer see it. The Team list says
   "Has their own code. You can't see it."

## Chat and requests

Every team member has one conversation, with you. Nobody else on the team can
see it.

**What they see.** A row of one-tap requests above the message box:

| Request | What it sends you |
| --- | --- |
| **Request a build** | "Please build a free model for …" with the client's saved details |
| **They want to buy** | "… wants to buy." |
| **Custom price** | Asks you to price something, with a line saying what the customer needs |
| **Change a model** | A change to a model you've built, with a line saying what |
| **Any update?** | A nudge about one client |

They tap a request, pick which saved client it is about, and it is sent. They
can also type anything. **Request a build** is on every client's card too, and
it moves that client to "Wants a model" by itself.

**What you see.** `Chat` lists your team, whoever wrote last at the top, with
a count of what you haven't read. Open one to read and reply. A request shows
the client's name, contact, notes and website score, with **Open client** to
jump to their card. Four quick replies sit above your message box: **On it**
and **Done** send straight away; **It's ready** and **Need more details** start
the message for you to finish.

Opening someone's page (`Clients → Team → Open …'s page`) shows your chat with
them there too.

**Knowing there's something new.** The Chat tab shows a red count, and so does
the browser tab's title if you leave the kit open on a computer. There is **no
notification when the kit is closed**: no ping, no email. It also isn't
instant: with Chat open it checks for new messages every few seconds, and a
kit sitting in a background tab checks every two minutes.

**"Seen"** under a message means the other person had the conversation open
and was using the kit, not just that it was left open on a screen.

**Someone paused** can't sign in, so they can't read or send. You can still
read the conversation, but not write to it.

## What you can always do

- **Open their page:** `Clients → Team → Open …'s page`. You see exactly what
  they see, and anything you add there is saved to them. A yellow bar across
  the top shows whose page you are on, with **Back to mine**.
- **Someone forgot their code:** `New code` (tap twice). They are signed out
  everywhere and you get a fresh starter code to send.
- **Someone leaves:** `Pause access` (tap twice). They can't sign in. Their
  clients stay saved on your page.

## How the codes are kept

- A **starter code** is stored so you can send it again. It stops existing the
  moment its owner sets their own.
- A code someone **sets themselves** is stored only as a one-way scramble
  (scrypt). It cannot be read back by you, by me, or by anyone with access to
  the database.
- Eight wrong tries lock that person's sign-in for 15 minutes.
- Signing in lasts 60 days on that phone.
- A seller can only ever read or change their own clients and their own chat
  with you. The server checks this on every request; it does not trust what
  the phone sends.

---

## Worth knowing

**The database login.** The integration in step 1 gives this website's server
the main login for that Supabase project, which also holds your other apps'
tables. The kit only ever touches `nb_team`, and the login never leaves the
server. A tighter option exists: a separate login that can see nothing except
the kit's own tables (the code already supports it, through
`TEAM_DATABASE_URL`). It takes a few more manual steps, so it is not the
default. Ask and I'll prepare it.

**Supabase's advisor** may list the `nb_team` tables as "RLS enabled, no
policy". That is deliberate: it means the public Supabase API cannot read them
at all. Only this website's server can.

**Personal data.** Saved clients include names and phone numbers of people the
team has spoken to, so UK GDPR applies. Keep notes to what is needed, and
delete anyone who asks (`Clients → open them → Edit → Hold to delete`). The
privacy page does not yet mention notes on businesses you have approached; that
is worth a sentence.

A request in Chat points at the saved client instead of copying their details,
so deleting the client removes their details from the chat as well (the
request stays, saying the client has since been deleted). Anything typed into a
message is kept as typed, and there is no delete button for messages. If
someone asks to be forgotten and was mentioned by name in a message, the
message has to be removed in the database:
`Supabase → SQL Editor`, then
`delete from nb_team.messages where body ilike '%their name%';`
(run the same line with `select *` in place of `delete` first, to see what it
would remove).

**What the chat costs to run.** It uses the same database. To stay up to date,
each open kit asks the server whether there is anything new: every 4 seconds
while a conversation is active, slowing to every 30 seconds once it has gone
quiet; every 30 seconds on the other modes; and every 2 minutes in a
background tab or when nobody has touched it for 15 minutes. A kit left open
all day comes to a few thousand small requests at most. Vercel counts each one
as a function invocation, so `Vercel → Usage` shows the real figure after a
week of use. If the Vercel account is on the free Hobby plan, note that
Vercel's own terms keep that plan for non-commercial use.

**Commission.** Each sale counts as £100 for the seller (`COMMISSION` in
`src/lib/team/types.ts`). It is one number for everyone.

**Phones.** On an iPhone: `Share → Add to Home Screen` puts the kit on the
home screen like an app.

## Not tested from the build machine

- Google's live speed test (its servers could not be reached from where this
  was built). The rest of the website check was run against real sites.
- The connection to Supabase itself. Everything was tested against a local
  Postgres database with the same code; the first real sign-in is the test.
- Real phones. It was tested in Chrome at phone sizes (320 and 390 wide),
  on desktop, in light and dark, and with reduced motion. The one thing only
  a real phone can show is how the chat's message box sits above the
  on-screen keyboard.
