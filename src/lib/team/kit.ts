/**
 * The facts the Sales Kit quotes: prices, plans, contact details and the demo
 * sites. Everything here is read from the same files the public site uses
 * (src/lib/services.ts, contact.ts, showcase.ts), so the kit can never quote a
 * price the website doesn't.
 */
import { INSTAGRAM_HANDLE, WHATSAPP_NUMBER } from '@/lib/contact'
import { buildPackages } from '@/lib/services'
import { demos } from '@/lib/showcase'
import { site } from '@/lib/site'

export type KitPackage = {
  slug: string
  name: string
  monthly: number
  yearly: number | null
  setup: number | null
  buyout: number | null
  /** True where the price is a starting point that Che quotes, not a fixed figure. */
  variable: boolean
  badge: string | null
  highlights: string[]
}

export type Kit = {
  packages: KitPackage[]
  contact: {
    whatsappDigits: string
    whatsappDisplay: string
    instagram: string
    siteHost: string
    siteUrl: string
    /** The public "Start a project" page: where a customer starts. */
    startUrl: string
    startHost: string
  }
  demos: { slug: string; name: string; trade: string; accent: string }[]
}

/** The demos with a full hand-built site. Keep in step with src/components/demos/registry.ts. */
const REAL_DEMOS = ['bakery', 'barber', 'lashes', 'garage', 'heating', 'electrician', 'florist', 'photographer', 'tattoo', 'grooming', 'windows', 'personal-trainer']

/** 447415273492 → 07415 273492 */
function ukDisplay(digits: string) {
  const local = digits.startsWith('44') ? '0' + digits.slice(2) : digits
  return local.length === 11 ? `${local.slice(0, 5)} ${local.slice(5)}` : local
}

export function kitData(): Kit {
  return {
    packages: buildPackages.map((p) => ({
      slug: p.slug,
      name: p.name,
      monthly: p.monthly,
      yearly: p.yearly,
      setup: p.setup,
      buyout: p.buyout,
      variable: !!p.variable,
      badge: p.badge ?? null,
      highlights: p.highlights,
    })),
    contact: {
      whatsappDigits: WHATSAPP_NUMBER,
      whatsappDisplay: ukDisplay(WHATSAPP_NUMBER),
      instagram: INSTAGRAM_HANDLE,
      siteHost: new URL(site.url).host,
      siteUrl: site.url,
      startUrl: `${site.url}/start`,
      startHost: `${new URL(site.url).host}/start`,
    },
    demos: REAL_DEMOS.flatMap((slug) => {
      const d = demos.find((x) => x.slug === slug)
      return d ? [{ slug: d.slug, name: d.name, trade: d.trade, accent: d.c.accent }] : []
    }),
  }
}
