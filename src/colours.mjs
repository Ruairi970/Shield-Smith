// Work from the unmodified project on every preview. This allows simultaneous
// swaps and preserves named and linked CK3 colours unless an ink actually changes.
import { brightness, mix } from './livery.mjs'
import { resolve } from './script.mjs'

export const themes = {
  Frost: ['#0D1C39', '#254564', '#5389A7', '#A3C6D4', '#F4F4EA'],
  Wildwood: ['#0B2927', '#135044', '#578458', '#D1AE57', '#FBEDC3'],
  Embers: ['#260F22', '#7B1936', '#BC4937', '#F7A443', '#FFF1BB'],
  Amethyst: ['#1D153A', '#462F73', '#835880', '#E8908C', '#FFECCD'],
  'Salt sea': ['#10273F', '#13515C', '#258D90', '#E7AD52', '#FAEBCD'],
}
export function visitEditable(d, fn, keepField = false) {
  if (!d.onlySubs && !keepField) fn(d.bg, d)
  for (const l of d.layers) {
    if (l.locked) continue
    if (l.sub) visitEditable(l.sub, fn, keepField)
    else if (l.kind !== 'textured') fn(l, d)
  }
}
function ink(c, d, table) {
  if (!c || /^"?color[1-5]"?$/.test(c)) return
  return resolve(c, table, d.bg.colors)?.toUpperCase()
}
export function projectInks(d, table, keepField = false) {
  const keys = new Set()
  visitEditable(
    d,
    (l, doc) => {
      for (const c of l.colors) {
        const value = ink(c, doc, table)
        if (value) keys.add(value)
      }
    },
    keepField,
  )
  return [...keys]
}
export function colourMap(keys, tones) {
  const order = [...keys].sort((a, b) => brightness(a) - brightness(b))
  const values = order.map((c) => Math.sqrt(brightness(c)))
  return Object.fromEntries(
    order.map((c, i) => {
      const light = values.at(-1) - values[0]
      const rank = order.length < 2 ? values[0] : i / (order.length - 1)
      const relative = light > 0.02 ? (values[i] - values[0]) / light : rank
      const t = Math.max(0, Math.min(1, 0.52 * rank + 0.48 * relative)) * (tones.length - 1)
      return [c, mix(tones[Math.floor(t)], tones[Math.ceil(t)], t % 1)]
    }),
  )
}
export function recolour(root, map, table, keepField = false) {
  const next = structuredClone(root)
  visitEditable(
    next,
    (l, doc) => {
      l.colors = l.colors.map((c) => {
        const original = ink(c, doc, table)
        return original && map[original] && map[original] !== original ? map[original] : c
      })
    },
    keepField,
  )
  return next
}
