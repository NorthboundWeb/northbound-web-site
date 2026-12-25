export const MORNING = [
  { img: 'hands', w: 900, h: 1125, time: '4:00', alt: "A baker's hands dusting flour over a seeded loaf", text: 'The dough comes out of the fridge. Every loaf has had two days to rise slowly.' },
  { img: 'loaves', w: 900, h: 1350, time: '7:00', alt: 'Floury sourdough loaves resting on hessian', text: 'The first sourdough comes out of the oven as we open the door.' },
  { img: 'croissants', w: 900, h: 900, time: '8:30', alt: 'Croissants piled up in a basket behind the glass', text: 'Croissants and pain au chocolat, folded by hand the afternoon before.' },
  { img: 'counter', w: 900, h: 1200, time: '10:00', alt: 'A full pastry counter with a label on everything', text: "The counter's full and the coffee's on. On Saturdays, come early for sourdough." },
]

export const MENU: { title: string; items: { name: string; price: string; note?: string }[] }[] = [
  {
    title: 'Bread',
    items: [
      { name: 'Country sourdough', price: '£4.80', note: '800g, two-day ferment' },
      { name: 'Seeded rye', price: '£5.20', note: 'Sunflower, pumpkin and linseed' },
      { name: 'White bloomer', price: '£3.60', note: 'Sliced for you if you ask' },
      { name: 'Baguette', price: '£2.40', note: 'From 8am' },
      { name: 'Rosemary focaccia', price: '£3.80', note: 'A slab, with sea salt' },
    ],
  },
  {
    title: 'Pastry and savoury',
    items: [
      { name: 'Butter croissant', price: '£2.60' },
      { name: 'Pain au chocolat', price: '£2.90' },
      { name: 'Almond croissant', price: '£3.40', note: "Made with yesterday's croissants" },
      { name: 'Cinnamon bun', price: '£3.20', note: 'Out at 9' },
      { name: 'Sausage roll', price: '£3.50', note: 'Pork and fennel, from the butcher next door' },
    ],
  },
  {
    title: 'Coffee and drinks',
    items: [
      { name: 'Espresso', price: '£2.40' },
      { name: 'Flat white', price: '£3.30' },
      { name: 'Latte', price: '£3.50', note: 'Oat milk at no extra cost' },
      { name: 'Pot of tea', price: '£2.80' },
      { name: 'Hot chocolate', price: '£3.40' },
    ],
  },
]

export const SIZES = [
  { id: '6', label: '6 inch', serves: '8 to 10', price: 32 },
  { id: '8', label: '8 inch', serves: '14 to 16', price: 44 },
  { id: '10', label: '10 inch', serves: '20 to 24', price: 58 },
]
export const SPONGES = ['Vanilla', 'Lemon drizzle', 'Chocolate fudge', 'Carrot and walnut', 'Red velvet']
export const VELVET_EXTRA = 4

/** Opening hours by day of the week, 0 = Sunday. Days not listed are closed. */
export const HOURS: Record<number, [number, number] | undefined> = { 2: [7, 15], 3: [7, 15], 4: [7, 15], 5: [7, 15], 6: [8, 14] }
export const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

const ampm = (h: number) => (h === 12 ? '12pm' : h > 12 ? `${h - 12}pm` : `${h}am`)

export function openLine(now: Date): { open: boolean; text: string } {
  const day = now.getDay()
  const h = now.getHours() + now.getMinutes() / 60
  const today = HOURS[day]
  if (today && h >= today[0] && h < today[1]) return { open: true, text: `until ${ampm(today[1])}.` }
  if (today && h < today[0]) return { open: false, text: `Closed right now. We open at ${ampm(today[0])} today.` }
  for (let i = 1; i <= 7; i++) {
    const next = HOURS[(day + i) % 7]
    if (next) return { open: false, text: `Closed right now. We open again ${i === 1 ? 'tomorrow' : `on ${DAYS[(day + i) % 7]}`} at ${ampm(next[0])}.` }
  }
  return { open: false, text: '' }
}

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

/** The first day a cake can be collected: three days away, on a day the shop is open. */
export function firstCakeDay(now: Date): string {
  const d = new Date(now)
  d.setDate(d.getDate() + 3)
  while (!HOURS[d.getDay()]) d.setDate(d.getDate() + 1)
  return iso(d)
}

export function niceDay(v: string): string {
  const d = new Date(`${v}T12:00`)
  return `${DAYS[d.getDay()]} ${d.getDate()} ${d.toLocaleDateString('en-GB', { month: 'long' })}`
}

export function dayError(v: string, first: string): string {
  if (!v) return 'Pick a day to collect.'
  if (v < first) return `We need three days, so the first day we can do is ${niceDay(first)}.`
  if (!HOURS[new Date(`${v}T12:00`).getDay()]) return "We're closed on Sundays and Mondays. Pick Tuesday to Saturday."
  return ''
}
