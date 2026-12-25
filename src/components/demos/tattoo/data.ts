export const WORK = [
  { n: 'line', style: 'line', by: 'Ines', what: 'Outline on a thigh, second hour', alt: 'A tattoo machine in a black glove working on a fine outline' },
  { n: 'small', style: 'line', by: 'Ines', what: 'Whale, forty minutes', alt: 'A small fine-line whale tattoo above an elbow' },
  { n: 'sleeve', style: 'black', by: 'Marsh', what: 'Full sleeve, six sessions', alt: 'A man in a rust shirt with a full black and grey sleeve' },
  { n: 'flash', style: 'trad', by: 'Corrie', what: 'A sheet of the usual suspects', alt: 'A painted sheet of traditional roses, a skull and daggers' },
  { n: 'arms', style: 'black', by: 'Marsh', what: 'Portraits, both hands', alt: 'Two tattooed forearms held out with a face on the back of each hand' },
  { n: 'stencil', style: 'trad', by: 'Corrie', what: 'Lining over the stencil', alt: 'A gloved hand lining a tattoo of a figure over a stencil' },
] as const

export const STYLES = [
  { v: 'all', l: 'All of it' },
  { v: 'line', l: 'Fine line' },
  { v: 'trad', l: 'Traditional' },
  { v: 'black', l: 'Black and grey' },
]
export const ARTISTS: Record<string, { name: string; about: string }> = {
  line: { name: 'Ines', about: 'Fine line, plants, animals, lettering small enough to make you squint.' },
  trad: { name: 'Corrie', about: 'Bold lines and four colours. Roses, daggers, swallows, your mum’s name.' },
  black: { name: 'Marsh', about: 'Black and grey, portraits and sleeves. Books further ahead than the others.' },
}
export const SIZES = [
  { id: 'coin', name: 'A coin', price: 80, dep: 30, time: 'under an hour' },
  { id: 'palm', name: 'Your palm', price: 140, dep: 40, time: 'about two hours' },
  { id: 'half', name: 'Half a sleeve', price: 500, dep: 100, time: 'a full day, maybe two' },
  { id: 'big', name: 'Bigger', price: 1000, dep: 150, time: 'several days' },
]
