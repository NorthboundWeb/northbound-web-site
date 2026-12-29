/**
 * The words in the Sales Kit: the pitch, the answers, the price message and
 * the chat presets. Prices are never typed here; they come from the kit data,
 * which is read from src/lib/services.ts.
 *
 * Copy rules (same as the public site): there is no free build, preview or
 * month; estimates are never promises; no pressure, no invented praise;
 * contact is by message, never a phone call.
 */
import type { Kit } from './kit'
import type { ChatKind, ModeId } from './types'

export const gbp = (n: number) => '£' + (Number.isInteger(n) ? n.toLocaleString('en-GB') : n.toFixed(2))

const pkg = (kit: Kit, slug: string) => kit.packages.find((p) => p.slug === slug)

/** "Pro £39 a month or Ultimate £59 a month" */
export function buildPrices(kit: Kit) {
  const pro = pkg(kit, 'pro')
  const ult = pkg(kit, 'ultimate')
  return [pro && `${pro.name} ${gbp(pro.monthly)} a month`, ult && `${ult.name} ${gbp(ult.monthly)} a month`].filter(Boolean).join(' or ')
}

const setupPrice = (kit: Kit) => gbp(pkg(kit, 'pro')?.setup ?? 0)

export function script(kit: Kit) {
  return `Hi, I’m with Northbound Web. We make websites for local businesses and look after them once they’re live. It’s ${setupPrice(kit)} to set up, then ${buildPrices(kit)}. That covers hosting, security and a health check every month, with booking and ordering built in.`
}

/** The three things a seller must never get wrong. */
export const RULES = ['Nothing is free. Never offer a free website, preview or month.', 'About 72 hours to build is an estimate. Never promise a day.', 'Customers message Che. He doesn’t ring them.']

export function answers(kit: Kit): { q: string; a: string; mode?: ModeId }[] {
  const pro = pkg(kit, 'pro')
  const ult = pkg(kit, 'ultimate')
  const custom = pkg(kit, 'custom')
  return [
    { q: '“What does it cost?”', a: `${setupPrice(kit)} to set up, then ${buildPrices(kit)}.`, mode: 'price' },
    { q: '“I’ve already got a website.”', a: 'Check it with them. It gives a score out of 100, what we’d keep and what we’d change.', mode: 'check' },
    { q: '“I’ve already got a Facebook page.”', a: 'Keep it. A website is what shows up when people search on Google, with prices, opening hours and photos in one place.' },
    { q: '“Do I have to pay every month?”', a: `Yes, it’s a monthly plan, and it covers hosting, security, backups and changes. A year up front is a bit cheaper: ${gbp(pro?.yearly ?? 0)} Pro or ${gbp(ult?.yearly ?? 0)} Ultimate.`, mode: 'price' },
    { q: '“Am I tied in?”', a: 'No. Cancel a monthly plan before the next payment and no more payments are taken.' },
    { q: '“How long does it take?”', a: 'Up to 24 hours for Che to pick it up, then about 72 hours to build. Bigger requests take longer. It’s an estimate, so never promise a day.' },
    { q: '“Who owns the site?”', a: `Their domain and content are always theirs. The website is theirs after 12 months, or they can buy it sooner: ${gbp(pro?.buyout ?? 0)} Pro, ${gbp(ult?.buyout ?? 0)} Ultimate.` },
    { q: '“Can you do booking, ordering, or something custom?”', a: `Booking and ordering come with every plan. Anything bigger is Custom${custom ? `, from ${gbp(custom.monthly)} a month` : ''}, and Che prices it first. Ask him in Chat with “Custom price”.`, mode: 'chat' },
    { q: '“OK, I want one.”', a: 'Save them in Clients, then press “Request a build”. Che gets their details and takes it from there.', mode: 'clients' },
    { q: 'A question you can’t answer', a: 'Say: “Good question, I’ll find out.” Then ask Che in Chat. Never guess a price or a feature.', mode: 'chat' },
  ]
}

/** The price message a seller sends a customer from Price mode. */
export function priceMessage(kit: Kit, pick: { pkg: string; pay: 'monthly' | 'yearly' }) {
  const p = pkg(kit, pick.pkg) ?? kit.packages[0]
  const lines = ['Hi, it was good to chat. Here’s how Northbound Web works:', '']
  if (p.setup === null) {
    lines.push(`${p.name} plans start from ${gbp(p.monthly)} a month. Che quotes the setup and monthly price in writing before anything starts.`)
  } else {
    lines.push(
      `1. ${gbp(p.setup)} to set up your ${p.name} website, paid before we start.`,
      pick.pay === 'yearly' && p.yearly !== null
        ? `2. Then ${gbp(p.yearly)} for the year, paid up front.`
        : `2. Then ${gbp(p.monthly)} a month, taken on the 1st.`,
      '3. Hosting, security, a monthly health check, and booking and ordering are all included.',
      '',
      `Your domain and content are always yours. The website is yours after 12 months, or you can buy it sooner for ${gbp(p.buyout ?? 0)}.`,
    )
  }
  return lines.join('\n')
}

/* ---------- chat ---------- */

/**
 * The team's one-tap requests. Each is about one saved client, so Che always
 * gets the details with it. `ask` is set where a request needs a line of detail
 * typed before it can be sent.
 */
export const REQUESTS: { kind: Exclude<ChatKind, 'text'>; label: string; tag: string; ask?: string }[] = [
  { kind: 'build', label: 'Request a build', tag: 'Build request' },
  { kind: 'sold', label: 'They want to buy', tag: 'Ready to buy' },
  { kind: 'price', label: 'Custom price', tag: 'Custom price', ask: 'What do they need?' },
  { kind: 'change', label: 'Change a website', tag: 'Website change', ask: 'What should change?' },
  { kind: 'update', label: 'Any update?', tag: 'Update' },
]

export const requestFor = (kind: ChatKind) => REQUESTS.find((r) => r.kind === kind)

/** What a request says, in one line. */
export function requestLine(kind: ChatKind, business: string | null) {
  // A request outlives its client: once the client is deleted, the message stays and says so.
  const gone = 'a client who has since been deleted'
  const b = business || gone
  const B = business || gone.charAt(0).toUpperCase() + gone.slice(1)
  switch (kind) {
    case 'build':
      return `Please start a build for ${b}.`
    case 'sold':
      return `${B} wants to buy.`
    case 'price':
      return `Can you price something custom for ${b}?`
    case 'change':
      return `${B} would like a change to their website.`
    case 'update':
      return `Any update on ${b}?`
    default:
      return ''
  }
}

/** Che's quick replies. `send` goes straight away; the others start a message for him to finish. */
export const REPLIES: { label: string; text: string; send: boolean }[] = [
  { label: 'On it', text: 'On it. I’ll message here when it’s ready.', send: true },
  { label: 'It’s ready', text: 'It’s ready: ', send: false },
  { label: 'Need more details', text: 'I need a bit more before I start: ', send: false },
  { label: 'Done', text: 'Done.', send: true },
]
