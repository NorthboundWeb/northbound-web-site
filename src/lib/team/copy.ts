/**
 * The words in the Sales Kit: the pitch, the answers, the price message and
 * the chat presets. Prices are never typed here; they come from the kit data,
 * which is read from src/lib/services.ts.
 *
 * Copy rules (same as the public site): the model is free, the final website
 * is not; estimates are never promises; no pressure, no invented praise;
 * contact is by message, never a phone call. The public site calls the free
 * first build a "model", so the kit does too.
 */
import type { Kit } from './kit'
import type { ChatKind, ModeId } from './types'

export const gbp = (n: number) => '£' + (Number.isInteger(n) ? n.toLocaleString('en-GB') : n.toFixed(2))

const pkg = (kit: Kit, slug: string) => kit.packages.find((p) => p.slug === slug)

/** "Pro £249 or Ultimate £349" */
export function buildPrices(kit: Kit) {
  const pro = pkg(kit, 'pro')
  const ult = pkg(kit, 'ultimate')
  return [pro && `${pro.name} ${gbp(pro.price)}`, ult && `${ult.name} ${gbp(ult.price)}`].filter(Boolean).join(' or ')
}

export function script(kit: Kit) {
  return `Hi, I’m with Northbound Web. We make websites for local businesses. We’ll build a free model of your own website, no deposit, so you can see how it could look and work. If you like it, you buy the final site: ${buildPrices(kit)}, one-off, and it’s yours outright. If you don’t, you owe nothing and we won’t contact you again.`
}

/** The three things a seller must never get wrong. */
export const RULES = ['It’s a free model. Never say “a free website”.', 'About 72 hours to build is an estimate. Never promise a day.', 'Customers message Che. He doesn’t ring them.']

export function answers(kit: Kit): { q: string; a: string; mode?: ModeId }[] {
  const m = kit.management
  const ult = pkg(kit, 'ultimate')
  const custom = pkg(kit, 'custom')
  return [
    { q: '“Is it really free?”', a: `The model is free, and there’s no deposit. They see how their own website could look before they decide. The final website is what they pay for: ${buildPrices(kit)}.` },
    { q: '“I’ve already got a website.”', a: 'Check it with them. It gives a score out of 100, what we’d keep and what we’d change. Then offer a free model of a better one.', mode: 'check' },
    { q: '“I’ve already got a Facebook page.”', a: 'Keep it. A website is what shows up when people search on Google, with prices, opening hours and photos in one place.' },
    { q: '“I can’t afford it right now.”', a: 'That’s fine. The model costs nothing, so they can see it first and decide later. The price is one-off, not a monthly bill.', mode: 'price' },
    { q: '“Do I have to pay every month?”', a: `No. Having it looked after is optional: ${gbp(m.monthly)} a month, or ${gbp(m.yearly)} for the year.${ult?.freeMonth ? ` With ${ult.name} the first month is free, and it only carries on if they choose to.` : ''}`, mode: 'price' },
    { q: '“How long does it take?”', a: 'Up to 24 hours for Che to pick it up, then about 72 hours to build. Bigger requests take longer. It’s an estimate, so never promise a day.' },
    { q: '“Who owns the site?”', a: 'They do. Once they’ve bought it, the site is theirs outright.' },
    { q: '“What if I don’t like it?”', a: 'Then that’s it. They owe nothing, and we won’t contact them again.' },
    { q: '“Can you do booking, ordering, or something custom?”', a: `Yes. Anything bigger than a normal site is a Custom build${custom ? `, from ${gbp(custom.price)}` : ''}, and Che prices it first. Ask him in Chat with “Custom price”.`, mode: 'chat' },
    { q: '“OK, I want one.”', a: 'Save them in Clients, then press “Request a build”. Che gets their details and takes it from there.', mode: 'clients' },
    { q: 'A question you can’t answer', a: 'Say: “Good question, I’ll find out.” Then ask Che in Chat. Never guess a price or a feature.', mode: 'chat' },
  ]
}

/** The price message a seller sends a customer from Price mode. */
export function priceMessage(kit: Kit, pick: { pkg: string; care: 'none' | 'monthly' | 'yearly' }) {
  const p = pkg(kit, pick.pkg) ?? kit.packages[0]
  const m = kit.management
  const lines = [
    'Hi, it was good to chat. Here’s how Northbound Web works:',
    '',
    '1. We build a free model of your own website. No deposit.',
    p.variable ? `2. If you like it, Che agrees the price with you before any work is charged. ${p.name} builds start from ${gbp(p.price)}.` : `2. If you like it, the final ${p.name} website is ${gbp(p.price)}, one-off, and it’s yours outright.`,
  ]
  if (pick.care === 'monthly') {
    lines.push(`3. Having it looked after is optional: ${gbp(m.monthly)} a month for hosting, security upkeep and up to 2 hours of changes.${p.freeMonth ? ' Your first month is free, and it only carries on if you choose to.' : ''}`)
  } else if (pick.care === 'yearly') {
    lines.push(`3. Having it looked after is optional: ${gbp(m.yearly)} for the year for hosting, security upkeep and up to 2 hours of changes a month.`)
  }
  lines.push('', 'If you don’t like the model, you owe nothing and we won’t contact you again.')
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
  { kind: 'change', label: 'Change a model', tag: 'Change a model', ask: 'What should change?' },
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
      return `Please build a free model for ${b}.`
    case 'sold':
      return `${B} wants to buy.`
    case 'price':
      return `Can you price something custom for ${b}?`
    case 'change':
      return `${B} would like a change to their model.`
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
