/**
 * Artwork for the mouse pointer (see `src/components/pointer.tsx`): a black
 * arrow with a thin white edge, so it shows on dark and light pages alike,
 * and a pair of grab hands drawn the same way.
 *
 * Everything is drawn as an SVG and used as a real CSS cursor. The arrow can
 * be drawn at any size; its tip sits on the same pixel at every size, so
 * growing and shrinking never moves the point being aimed with.
 */

/** The hot-spot: the tip of the arrow, in px from the top-left of the image. */
export const POINTER_TIP = 1

/** The smallest and largest sizes the arrow is animated between. The largest is 20x31px, inside the 32px every browser allows. */
export const POINTER_MIN = 0.8
export const POINTER_MAX = 1.66

/** Every arrow image carries this name, so a cursor can be recognised as the arrow (and not a hand, or the system's own). */
export const POINTER_NAME = 'nbp-arrow'

/**
 * The arrow at size 1, tip at 0,0, in px. Even numbers where an edge is level
 * or upright, so the two sizes it rests at (1 and 1.5) land on whole pixels.
 */
const ARROW: ReadonlyArray<readonly [number, number]> = [
  [0, 0],
  [0, 14],
  [3.3, 11],
  [5.9, 16.6],
  [8.2, 15.6],
  [5.7, 10],
  [10, 10],
]
const ARROW_W = 10
const ARROW_H = 16.6

/** Width of the white edge, px. One crisp pixel on a normal screen, two on a sharp one. */
const EDGE = 1
/** The black shape is rounded by half a pixel, so the path starts half a pixel in from the hot-spot. */
const ORIGIN = POINTER_TIP + 0.5
/** Room around the path for that rounding and the white edge: origin on one side, half a pixel and the edge on the other. */
const MARGIN = ORIGIN + 0.5 + EDGE

const round = (n: number) => Math.round(n * 100) / 100
const svg = (w: number, h: number, body: string, name = '') =>
  `<svg xmlns='http://www.w3.org/2000/svg'${name && ` id='${name}'`} width='${w}' height='${h}' viewBox='0 0 ${w} ${h}'>${body}</svg>`

/**
 * The arrow as an SVG document, `size` times its resting size. The image is
 * only as big as the arrow in it (13x20px at size 1): Chrome drops any custom
 * cursor whose image would poke out of the page, so spare room around the
 * arrow would cost reach at the right and bottom edges.
 */
export function pointerSvg(size: number): string {
  const d = 'M' + ARROW.map(([x, y]) => `${round(ORIGIN + x * size)} ${round(ORIGIN + y * size)}`).join('L') + 'Z'
  // The white edge goes down first and the black arrow on top of it. The edge keeps its width at every size.
  return svg(
    Math.ceil(ARROW_W * size + MARGIN),
    Math.ceil(ARROW_H * size + MARGIN),
    `<path d='${d}' fill='white' stroke='white' stroke-width='${1 + EDGE * 2}' stroke-linejoin='round'/>` +
      `<path d='${d}' stroke='black' stroke-linejoin='round'/>`,
    POINTER_NAME,
  )
}

/** A black dot four pixels across: the last thing shown before the very edge of the page. */
const DOT = svg(4, 4, `<rect width='4' height='4' rx='1' fill='white'/><rect x='1' y='1' width='2' height='2' fill='black'/>`)

/** The sizes tried, in turn, when the wanted one will not fit between the mouse and the edge of the page. */
const SMALLER = [1, 0.62] as const

const image = (doc: string, x: number = POINTER_TIP, y: number = x) =>
  `url("data:image/svg+xml,${doc.replace(/%/g, '%25').replace(/#/g, '%23').replace(/</g, '%3C').replace(/>/g, '%3E')}") ${x} ${y}`

/**
 * A value for the CSS `cursor` property: the arrow at `size`.
 *
 * It is a list. Chrome refuses a custom cursor whose image would reach past
 * the edge of the page and takes the next one in the list instead, so the
 * arrow is followed by smaller ones and finally a dot, for the right and
 * bottom edges, and then by itself with the hot-spot on its corner, for the
 * left and top edges. That keeps the pointer black right up to the edges,
 * where otherwise the system's own arrow (white, on Windows) would cut in.
 */
export function pointerCursor(size: number): string {
  const s = Math.min(POINTER_MAX, Math.max(POINTER_MIN, size))
  const arrow = pointerSvg(s)
  const list = [image(arrow), ...SMALLER.filter((x) => x < s - 0.1).map((x) => image(pointerSvg(x))), image(DOT), image(arrow, 0), image(DOT, 0)]
  return list.join(', ') + ', auto'
}

/**
 * The grab hands, for things that are dragged (the home wall, the Work
 * wheel). A hand is a few rounded bars: four fingers, the palm and the thumb,
 * each `[x, y, width, height, corner radius, turn in degrees]`, with one-pixel
 * white lines between the fingers. Open and shut share a 24px image and a
 * hot-spot, so the hand closes on the spot.
 */
type Bar = readonly [number, number, number, number, number, number?]
type Gap = readonly [number, number, number]
const OPEN: ReadonlyArray<Bar> = [[7, 5, 3, 9, 1.5], [11, 3, 3, 11, 1.5], [15, 4, 3, 10, 1.5], [19, 7, 2.5, 7, 1.25], [7, 11, 14.5, 10, 5], [6.2, 10.4, 3.4, 7, 1.7, -58]]
const OPEN_GAPS: ReadonlyArray<Gap> = [[10, 7, 14], [14, 6, 14], [18, 8, 14]]
const SHUT: ReadonlyArray<Bar> = [[7, 9, 3, 5, 1.5], [11, 8, 3, 6, 1.5], [15, 8.5, 3, 5.5, 1.5], [19, 10, 2.5, 4, 1.25], [7, 11, 14.5, 10, 4.5], [6.6, 12, 3.2, 5, 1.6, -30]]
const SHUT_GAPS: ReadonlyArray<Gap> = [[10, 10, 13], [14, 9.5, 13], [18, 10.5, 13]]

function handSvg(bars: ReadonlyArray<Bar>, gaps: ReadonlyArray<Gap>): string {
  // A bar is turned about the middle of its lower end, which is where the thumb joins the palm.
  const bar = ([x, y, w, h, r, turn]: Bar, paint: string) =>
    `<rect x='${x}' y='${y}' width='${w}' height='${h}' rx='${r}'${turn ? ` transform='rotate(${turn} ${round(x + w / 2)} ${round(y + h - w / 2)})'` : ''} ${paint}/>`
  return svg(
    24,
    24,
    bars.map((b) => bar(b, `fill='white' stroke='white' stroke-width='${EDGE * 2}' stroke-linejoin='round'`)).join('') +
      bars.map((b) => bar(b, `fill='black'`)).join('') +
      gaps.map(([x, top, bottom]) => `<rect x='${x}' y='${top}' width='1' height='${bottom - top}' fill='white'/>`).join(''),
  )
}

/** A value for the CSS `cursor` property: the open hand, or the shut one while something is being dragged. */
export function handCursor(shut: boolean): string {
  return `${image(shut ? handSvg(SHUT, SHUT_GAPS) : handSvg(OPEN, OPEN_GAPS), 12, 6)}, ${shut ? 'grabbing' : 'grab'}`
}
