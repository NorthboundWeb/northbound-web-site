/**
 * Google PageSpeed Insights (mobile), for the speed and accessibility parts of
 * the website check. Free. Works without a key at low volume; set
 * PAGESPEED_API_KEY (Google Cloud → APIs → PageSpeed Insights API → key) so it
 * doesn't run out. If it fails or is slow, the check carries on without it.
 */
export type SpeedResult = {
  performance: number | null
  accessibility: number | null
  seo: number | null
  lcpMs: number | null
  cls: number | null
}

type Lighthouse = {
  lighthouseResult?: {
    categories?: Record<string, { score?: number | null }>
    audits?: Record<string, { numericValue?: number }>
  }
}

export async function pageSpeed(url: string, timeoutMs = 40_000): Promise<SpeedResult | null> {
  const q = new URLSearchParams({ url, strategy: 'mobile' })
  for (const c of ['performance', 'accessibility', 'seo']) q.append('category', c)
  const key = process.env.PAGESPEED_API_KEY?.trim()
  if (key) q.set('key', key)
  try {
    const res = await fetch('https://www.googleapis.com/pagespeedonline/v5/runPagespeed?' + q.toString(), {
      signal: AbortSignal.timeout(timeoutMs),
      cache: 'no-store',
    })
    if (!res.ok) return null
    const j = (await res.json()) as Lighthouse
    const cat = j.lighthouseResult?.categories ?? {}
    const aud = j.lighthouseResult?.audits ?? {}
    const s = (k: string) => (typeof cat[k]?.score === 'number' ? (cat[k].score as number) : null)
    const n = (k: string) => (typeof aud[k]?.numericValue === 'number' ? (aud[k].numericValue as number) : null)
    const out = { performance: s('performance'), accessibility: s('accessibility'), seo: s('seo'), lcpMs: n('largest-contentful-paint'), cls: n('cumulative-layout-shift') }
    return out.performance === null && out.accessibility === null ? null : out
  } catch {
    return null
  }
}
