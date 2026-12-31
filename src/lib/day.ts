/**
 * What time it is in the UK and what that looks like: how high the sun is, which
 * of the five photographs of the street to show, and the colour of the sky. The
 * sums are the ordinary ones for the middle of England, good to a few minutes.
 */
export type Light = 'night' | 'dusk' | 'am' | 'noon' | 'pm'
export const LIGHTS: Light[] = ['night', 'dusk', 'am', 'noon', 'pm']

/** Minutes past midnight, the date, the day of the week (0 is Sunday) and how far ahead of GMT the clocks are. */
export type Moment = { min: number; date: string; wd: number; ahead: number }

export function ukNow(d = new Date()): Moment {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(d).map((x) => [x.type, x.value]))
  const local = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute)
  return { min: +p.hour * 60 + +p.minute, date: `${p.year}-${p.month}-${p.day}`, wd: new Date(local).getUTCDay(), ahead: Math.round((local - d.getTime()) / 60000 / 60) * 60 }
}

export const clock = (min: number) => `${String(Math.floor(min / 60) % 24).padStart(2, '0')}:${String(Math.floor(min % 60)).padStart(2, '0')}`

const RAD = Math.PI / 180
function sun({ min, date, ahead }: Moment) {
  const [y, m, d] = date.split('-').map(Number)
  const n = Math.round((Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 1)) / 864e5) + 1
  const lean = 23.44 * Math.sin((2 * Math.PI * (284 + n)) / 365)
  const b = (2 * Math.PI * (n - 81)) / 364
  const eq = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b)
  const hour = (min - ahead - 7.6 + eq - 720) / 4
  const [lat, dec] = [52.5 * RAD, lean * RAD]
  const alt = Math.asin(Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(hour * RAD)) / RAD
  return { alt, top: 90 - 52.5 + lean, morning: hour < 0 }
}

/* top and bottom of the sky */
const SKY: Record<Light | 'dawn', [string, string]> = {
  night: ['#060b26', '#17265f'],
  dawn: ['#26367f', '#d98f94'],
  dusk: ['#1d2a70', '#c9788a'],
  am: ['#86b6ea', '#ffdcb4'],
  noon: ['#57a6f2', '#cfe9fc'],
  pm: ['#8fb4ea', '#ffc184'],
}
const mix = (a: string, b: string, t: number) =>
  `#${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('')}`

/** `under` is the photograph at the back, `over` the one fading in on top of it by `by`. */
export type Look = { under: Light; over: Light; by: number; sky: [string, string]; dark: boolean; alt: number; high: number }

export function look(at: Moment): Look {
  const { alt, top, morning } = sun(at)
  const keys: [number, Light, Light | 'dawn'][] = [
    [-10, 'night', 'night'],
    [-3, 'dusk', morning ? 'dawn' : 'dusk'],
    [3.5, morning ? 'am' : 'pm', morning ? 'am' : 'pm'],
    [Math.min(12, top - 1.5), 'noon', 'noon'],
  ]
  let i = keys.findIndex(([a]) => alt < a)
  if (i < 0) i = keys.length
  const [lo, hi] = [keys[Math.max(0, i - 1)], keys[Math.min(keys.length - 1, i)]]
  const t = hi[0] === lo[0] ? 0 : (alt - lo[0]) / (hi[0] - lo[0])
  const [p, q] = [SKY[lo[2]], SKY[hi[2]]]
  return { under: lo[1], over: hi[1], by: Math.round(t * 1000) / 1000, sky: [mix(p[0], q[0], t), mix(p[1], q[1], t)], dark: alt < -0.6, alt, high: Math.max(0, alt / top) }
}

/** The one light that suits best, for things with a single picture. */
export const nearest = (l: Look): Light => (l.by > 0.5 ? l.over : l.under)

/** What the time means for somebody with a business, in a sentence. The keys are translated in lib/i18n/dict. */
export function headline({ min, wd }: Moment): string {
  const weekend = wd === 0 || wd === 6
  if (min < 330) return 'It’s {time}. The shops are shut. Their websites aren’t.'
  if (min < 510) return 'It’s {time}. Too early to answer the phone. Not for a website.'
  if (min < 1020) return weekend ? 'It’s {time} on a {day}. This is when people get round to it.' : 'It’s {time}. You’re busy. Your website could be too.'
  if (min < 1260) return 'It’s {time}. You’ve shut up shop. They’ve just sat down to look.'
  return 'It’s {time}. You’ve clocked off. Your website hasn’t.'
}
