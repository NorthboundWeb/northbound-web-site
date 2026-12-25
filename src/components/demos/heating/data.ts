import type { Hours } from '../_kit'

export const HOURS: Hours = { 1: [8, 18], 2: [8, 18], 3: [8, 18], 4: [8, 18], 5: [8, 18], 6: [8, 13] }

export type Fault = { id: string; label: string; title: string; now: string[]; price: string; soon: string; stop?: boolean }

export const FAULTS: Fault[] = [
  { id: 'heat', label: 'No heating', title: 'Two things to check first', now: ['Look at the pressure dial on the boiler. It should sit between 1 and 1.5.', 'Check the thermostat’s batteries, then turn it up past the temperature of the room.', 'If neither does it, turn the boiler off and leave it off.'], price: 'Repairs from £85, agreed before we start', soon: 'Usually the same day if you book before 11.' },
  { id: 'water', label: 'No hot water', title: 'Is the heating still working?', now: ['If the radiators are warm but the taps aren’t, it’s often one valve inside the boiler.', 'If you have a tank with an electric heater, switch that on for now.'], price: 'Repairs from £85, agreed before we start', soon: 'Usually the same day if you book before 11.' },
  { id: 'leak', label: 'Something’s leaking', title: 'Turn the water off now', now: ['The stopcock is normally under the kitchen sink. Turn it clockwise until it stops.', 'Open the cold taps to drain what’s left in the pipes.', 'If water is near a light or a socket, turn the electric off at the fuse box.'], price: '£95 for the first hour, then £45', soon: 'We move leaks to the front of the day.' },
  { id: 'gas', label: 'I can smell gas', title: 'Don’t book us. Do this now.', now: ['Get everyone outside.', 'Don’t touch light switches, and don’t light anything.', 'From outside, ring the National Gas Emergency line on 0800 111 999. It’s free and open all day and night.'], price: '', soon: 'They’ll make it safe first. Then we can fix what caused it.', stop: true },
  { id: 'service', label: 'It just needs a service', title: 'Good. That’s the cheap one.', now: ['It takes about 45 minutes, and you’ll need to be in.', 'Clear the cupboard in front of the boiler if there is one.'], price: '£70, with the paperwork emailed to you', soon: 'Summer’s quieter, so you’ll get your pick of days.' },
]

export const SLOTS = [
  { v: '8', l: '8am to 10am' },
  { v: '10', l: '10am to 12pm' },
  { v: '12', l: '12pm to 2pm' },
  { v: '14', l: '2pm to 4pm' },
  { v: '16', l: '4pm to 6pm' },
]
