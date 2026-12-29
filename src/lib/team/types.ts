/**
 * Types and labels shared by the server and the browser for the team Sales Kit
 * (/team). Nothing secret lives here: this file is bundled for the browser.
 */
export type Role = 'admin' | 'seller'

export type ClientStatus = 'talked' | 'model' | 'sold' | 'no'

export const STATUSES: { id: ClientStatus; label: string }[] = [
  { id: 'talked', label: 'Talked to' },
  { id: 'model', label: 'Wants a website' },
  { id: 'sold', label: 'Sold' },
  { id: 'no', label: 'Not interested' },
]

export const statusLabel = (s: ClientStatus) => STATUSES.find((x) => x.id === s)?.label ?? s

/** What a seller earns for each website that sells, in pounds. */
export const COMMISSION = 100

/** The short version of a website check that is kept with a client. */
export type ScanSummary = {
  url: string
  host: string
  score: number
  grade: string
  unsure: boolean
  verdict: string
  keep: string[]
  change: string[]
  scannedAt: string
}

export type Client = {
  id: string
  ownerId: string
  ownerName: string
  business: string
  contact: string
  phone: string
  town: string
  website: string
  notes: string
  status: ClientStatus
  scan: ScanSummary | null
  /** When a build was last asked for in Chat, if it ever was. */
  requestedAt: string | null
  createdAt: string
  updatedAt: string
}

export type ClientInput = {
  id?: string
  business: string
  contact: string
  phone: string
  town: string
  website: string
  notes: string
  status: ClientStatus
  scan?: ScanSummary | null
}

export type Member = {
  id: string
  name: string
  role: Role
  active: boolean
  /** Still on the code they were given (or the setup code), not one of their own. */
  firstCode: boolean
  /** Shown to the owner only while it is a starter code he issued. Null once they set their own. */
  starterCode: string | null
  lastLoginAt: string | null
}

export type Viewer = {
  /** Who is signed in. `since` is when this sign-in happened; it changes every time they sign in. */
  me: { id: string; name: string; role: Role; firstCode: boolean; since: string }
  /** Whose page is on screen: the same person, unless the owner has opened someone else's. */
  page: { id: string; name: string }
  viewingAs: boolean
}

/* ---------- modes ---------- */

export type ModeId = 'pitch' | 'check' | 'price' | 'clients' | 'chat'

export const MODES: { id: ModeId; label: string; purpose: string }[] = [
  { id: 'pitch', label: 'Pitch', purpose: 'What to say, and sites to show.' },
  { id: 'check', label: 'Check', purpose: 'Score their website.' },
  { id: 'price', label: 'Price', purpose: 'Build a price and send it.' },
  { id: 'clients', label: 'Clients', purpose: 'Everyone you’ve spoken to.' },
  { id: 'chat', label: 'Chat', purpose: 'Ask Che. Request a build.' },
]

/** Each mode has its own colour, so it is obvious which one you are in. `soft` is for text on a dark page. */
export const MODE_COLOUR: Record<ModeId, { deep: string; soft: string }> = {
  pitch: { deep: '#1f5fd1', soft: '#8fb6ff' },
  check: { deep: '#6d3fd4', soft: '#c4b0ff' },
  price: { deep: '#12704a', soft: '#6fdcae' },
  clients: { deep: '#0b7285', soft: '#7fd6e6' },
  chat: { deep: '#b24d0e', soft: '#ffb27a' },
}

export const isMode = (v: unknown): v is ModeId => MODES.some((m) => m.id === v)

/* ---------- chat ---------- */

/**
 * What a chat message is. `text` is something typed. The rest are the team's
 * one-tap requests, each about one saved client.
 */
export type ChatKind = 'text' | 'build' | 'sold' | 'price' | 'change' | 'update'

export const CHAT_KINDS: ChatKind[] = ['text', 'build', 'sold', 'price', 'change', 'update']

/** The client a request is about, as it is saved right now (not a copy taken when the request was sent). */
export type ChatClient = {
  id: string
  business: string
  contact: string
  phone: string
  town: string
  website: string
  notes: string
  score: number | null
}

export type ChatMessage = {
  /** Negative while it is still being sent. */
  id: number
  nonce: string | null
  fromOwner: boolean
  kind: ChatKind
  body: string
  client: ChatClient | null
  at: string
  /** Only on a message this phone is sending or failed to send. */
  pending?: 'sending' | 'failed'
}

/** One conversation: the owner and one team member. */
export type ChatThread = {
  id: string
  name: string
  active: boolean
  unread: number
  last: { kind: ChatKind; body: string; business: string | null; fromOwner: boolean; at: string } | null
}

export type ActionResult<T = object> = ({ ok: true } & T) | { ok: false; message: string }
