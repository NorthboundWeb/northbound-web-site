/**
 * The facts the Sales Kit quotes: prices, plans, contact details and the demo
 * sites. Everything here is read from the same files the public site uses
 * (src/lib/services.ts, contact.ts, showcase.ts), so the kit can never quote a
 * price the website doesn't.
 */
import { INSTAGRAM_HANDLE, WHATSAPP_NUMBER } from '@/lib/contact'
import { ADVANCED_MANAGEMENT_PRICE, COMPLIMENTARY_MONTH_TERMS, MANAGEMENT_YEAR_PRICE, buildPackages } from '@/lib/services'
import { demos } from '@/lib/showcase'
import { site } from '@/lib/site'

export type KitPackage = {
  slug: string
  name: string
  price: number
  /** True where the price is a starting point that Che quotes, not a fixed figure. */
  variable: boolean
  badge: string | null
  highlights: string[]
  freeMonth: boolean
}

export type Kit = {
  packages: KitPackage[]
  management: { monthly: number; yearly: number }
  freeMonthTerms: string
  contact: {
    whatsappDigits: string
    whatsappDisplay: string
    instagram: string
    siteHost: string
    siteUrl: string
    /** The public "get a free model" page: where a customer starts. */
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
      price: p.price,
      variable: !!p.variable,
      badge: p.badge ?? null,
      highlights: p.highlights,
      freeMonth: !!p.freeAdvancedMonth,
    })),
    management: { monthly: ADVANCED_MANAGEMENT_PRICE, yearly: MANAGEMENT_YEAR_PRICE },
    freeMonthTerms: COMPLIMENTARY_MONTH_TERMS,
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
