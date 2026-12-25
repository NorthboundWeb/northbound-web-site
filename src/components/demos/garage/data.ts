import { type Hours, iso, pseudo } from '../_kit'

export const HOURS: Hours = { 1: [8, 17.5], 2: [8, 17.5], 3: [8, 17.5], 4: [8, 17.5], 5: [8, 17.5], 6: [8, 12] }

export const JOBS = [
  { id: 'mot', name: 'MOT', price: 45, time: 'About an hour' },
  { id: 'interim', name: 'Interim service', price: 119, time: 'Half a day' },
  { id: 'full', name: 'Full service', price: 189, time: 'Drop it off for the day' },
  { id: 'both', name: 'Full service and MOT', price: 219, time: 'Drop it off for the day' },
]
export const REPAIRS = [
  ['Tyres, fitted and balanced', 'from £55 each'],
  ['Front brake pads', 'from £95'],
  ['Battery, fitted', 'from £85'],
  ['Clutch', 'from £420'],
  ['Diagnostic check', '£48'],
  ['Anything else', '£62 an hour'],
]
export const SLOTS = ['8.00', '9.00', '10.00', '11.00', '12.00', '1.30', '2.30', '3.30']

export type Car = { reg: string; what: string; first: string; due: string; days: number }

/** Real plates carry their own age: 16 is March 2016, 66 is September 2016. */
export function readReg(raw: string, now: Date): Car | null {
  const reg = raw.toUpperCase().replace(/[^A-Z0-9]/g, '')
  const m = /^([A-Z]{2})(\d{2})([A-Z]{3})$/.exec(reg)
  if (!m) return null
  const n = Number(m[2])
  const autumn = n >= 51
  const year = 2000 + (autumn ? n - 50 : n)
  const p = pseudo(reg)
  const first = new Date(year, (autumn ? 8 : 2) + Math.floor(p * 5), 3 + Math.floor(p * 971) % 24)
  if (first > now) return null
  const due = new Date(first)
  due.setFullYear(first.getFullYear() + 3)
  while (due < now) due.setFullYear(due.getFullYear() + 1)
  const pick = <T,>(xs: T[], salt: string) => xs[Math.floor(pseudo(reg + salt) * xs.length)]
  return {
    reg: `${m[1]}${m[2]} ${m[3]}`,
    what: `${pick(['Blue', 'Silver', 'Black', 'Red', 'Grey', 'White'], 'c')} ${pick(['hatchback', 'estate', 'saloon', 'small SUV'], 'b')}, ${pick(['1.0 petrol', '1.4 petrol', '1.6 diesel', '2.0 diesel'], 'e')}`,
    first: `${first.toLocaleDateString('en-GB', { month: 'long' })} ${first.getFullYear()}`,
    due: iso(due),
    days: Math.ceil((due.getTime() - now.getTime()) / 86400000),
  }
}
