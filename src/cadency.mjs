import { bounds, duplicate, keyOf, match } from './model.mjs'
import { resolve, serialize, validate } from './script.mjs'
import { brightness, legible, mix, unique } from './livery.mjs'
import { fit } from './composition.mjs'

const marks = [
  'star_06',
  'star_05',
  'crescent',
  'heart',
  'rosetta_06',
  'fleur',
  'crown',
  'lozenge',
  'key',
  'bell',
]
export function branchMarks(db, failed = new Set()) {
  return marks
    .map((name) => db.catalog.get('colored:ce_' + name))
    .filter((a) => a && !failed.has(a.id) && keyOf(a) === a.id && (!db.local || !a.sample))
}
function remap(d, editable, db, tones) {
  // Assign a new shade to each old ink once for the whole design. This keeps
  // field divisions, negative space and counterchanged pairs in register.
  const layers = [d.bg, ...d.layers.filter(editable)]
  const original = d.bg.colors
  const resolveInk = (c) => resolve(c, db.colors, original)
  const list = unique(layers.flatMap((l) => l.colors.map(resolveInk))).sort(
    (a, b) => brightness(a) - brightness(b),
  )
  if (list.length < 2) return false
  const palette = tones || list.slice().reverse()
  // Keep nearby tones close. A straight rank reversal can put a dark
  // crown onto an equally dark ground if a house has several dark inks.
  const tone = (c) => Math.sqrt(brightness(c))
  const light = tone(list.at(-1)),
    dark = tone(list[0])
  const mapping = new Map(
    list.map((c, i) => {
      const rank = i / (list.length - 1)
      const offset = (tone(c) - dark) / Math.max(light - dark, 0.001)
      if (!tones) {
        const reversed = palette[i]
        const difference = light + dark - tone(c) - tone(reversed)
        if (Math.abs(difference) < 0.09) return [c, reversed]
        const edge = difference > 0 ? list.at(-1) : list[0]
        const fraction = Math.abs(difference) / Math.max(0.001, Math.abs(tone(edge) - tone(reversed)))
        return [c, mix(reversed, edge, Math.min(0.85, fraction * 0.85))]
      }
      const t = (0.28 * rank + 0.72 * offset) * (palette.length - 1)
      return [c, mix(palette[Math.floor(t)], palette[Math.ceil(t)], t % 1)]
    }),
  )
  for (const l of layers) l.colors = l.colors.map((c) => mapping.get(resolveInk(c)) || c)
}
const structural = (l) => /^ce_(ordinary_|block_|per_|bendlet|fretty)/.test(l.file)
// On a divided or patterned shield reserve a chief instead of stamping a
// mark over a trim, a wave, or the two matching halves of a divided figure.
function chief(d, n, a, active, block, fields) {
  const base = legible(['#152235', '#F3DA95', '#7E2236'], fields)
  const paint = legible(['#FFDC86', '#152235', '#FFFAE9'], [base])
  const h = 0.253
  for (const l of active) {
    l.h *= 1 - h
    l.y = h + l.y * (1 - h)
    if (structural(l)) continue
    l.w *= 1 - h
    l.x = 0.5 + (l.x - 0.5) * (1 - h)
  }
  const band = (y, height, ink) => ({ ...fit(block, 0.5, y, 1, [ink]), w: 1, h: height })
  d.layers.push(band(h / 2, h, base), band(h - 0.008, 0.016, paint))
  return Array.from({ length: n }, (_, i) => {
    const x = 0.5 + (i - (n - 1) / 2) * 0.225
    const l = fit(a, x, 0.153, n === 1 ? 0.158 : 0.141, [paint, paint, paint])
    d.layers.push(l)
    return l.id
  })
}
function badge(d, n, a, editable, db, above, block) {
  const fields = d.bg.colors.map((c) => resolve(c, db.colors)).filter(Boolean)
  const ink = legible(['#F8D477', '#F5F0DE', '#141B2B', '#812A3C'], fields)
  const active = d.layers.filter((l) => !l.hidden)
  if (block && active.every(editable) && active.some((l) => structural(l) || l.mask?.length)) {
    return chief(d, n, a, active, block, fields)
  }
  const foot =
    active.length > 1 &&
    active.find((l) => {
      if (!editable(l) || l.group || l.mask?.length || structural(l)) return false
      const b = bounds(l, db.catalog)
      return Math.abs(b.x - 0.5) < 0.06 && b.y > 0.68 && Math.max(b.w, b.h) < 0.24
    })
  const replace = !above && foot
  const paint = replace ? resolve(foot.colors[0], db.colors, d.bg.colors) || ink : ink
  if (replace) d.layers.splice(d.layers.indexOf(foot), 1)
  // Reserve space for a mark without shrinking the pattern or dividing lines.
  if (!replace) {
    const eligible = active.filter((l) => editable(l) && !structural(l) && !l.mask?.length)
    const grouped = new Set(active.filter((l) => l.group && !editable(l)).map((l) => l.group))
    const movable = eligible.filter((l) => !l.group || !grouped.has(l.group))
    const boxes = movable.map((l) => bounds(l, db.catalog))
    const low = Math.max(0, ...boxes.map((b) => b.y + b.h / 2))
    const high = Math.min(1, ...boxes.map((b) => b.y - b.h / 2))
    const needs = above ? high < 0.277 : low > 0.656
    if (needs) {
      const scale = Math.min(1, (above ? 0.535 : 0.55) / Math.max(0.01, low - high))
      for (const l of movable) {
        l.w *= scale
        l.h *= scale
        l.x = 0.5 + (l.x - 0.5) * scale
        l.y = above ? 0.277 + (l.y - high) * scale : 0.656 + (l.y - low) * scale
      }
    }
  }
  const markIds = []
  for (let i = 0; i < n; i++) {
    const k = i - (n - 1) / 2
    const x = 0.5 + k * (above ? 0.222 : n === 2 ? 0.255 : 0.155)
    const y = above ? 0.181 : n === 2 ? 0.726 : 0.766 - Math.abs(k) * 0.05
    const size = above ? (n === 1 ? 0.206 : 0.148) : n === 2 ? 0.144 : 0.126
    const mark = fit(a, x, y, size, [paint, paint, paint])
    d.layers.push(mark)
    markIds.push(mark.id)
  }
  return markIds
}
export const deterministic = {
  generate(request, db, { failed = new Set() } = {}) {
    const { parent, locked, lockBackground } = request
    if (parent.layers.some((l) => l.sub)) return []
    const results = [],
      seen = new Set([serialize(parent)])
    const editable = (l) => !locked.includes(l.id) && !l.hidden && !l.icon && !l.sub
    const add = (title, reason, fn) => {
      const design = duplicate(parent, parent.name + ' · ' + title)
      const ids = fn(design)
      if (ids === false || validate(design, db.catalog, db.colors, failed, db.local).errors.length)
        return
      const code = serialize(design)
      if (seen.has(code)) return
      seen.add(code)
      results.push({ title, reason, design, marks: ids || [] })
    }
    if (!lockBackground) {
      add('Northern silver', 'Carry the old silhouette in frost and midnight.', (d) =>
        remap(d, editable, db, ['#F2F3E8', '#9CBCD3', '#3C6B8A', '#1E3656', '#0D132A']),
      )
      add('The rival line', 'Reverse the family colours to mark a break.', (d) => remap(d, editable, db))
      add('Ember oath', 'Take the old arms in oxblood and gold.', (d) =>
        remap(d, editable, db, ['#200F1E', '#701937', '#B63E31', '#F1AF4D', '#FFF0BB']),
      )
    }
    const available = branchMarks(db, failed).filter((a) => !request.avoid.some((s) => match(a, s)))
    const chosen =
      available.find((a) => a.id === request.mark) ||
      available.find((a) => request.motifs.some((m) => match(a, m))) ||
      available[0]
    const block = db.catalog.get('colored:ce_block_02')
    const band =
      block && !failed.has(block.id) && (!db.local || !block.sample) && !lockBackground ? block : null
    if (chosen) {
      add('Twin heirs', 'Two matching signs for a second line.', (d) =>
        badge(d, 2, chosen, editable, db, false, band),
      )
      add('Third line', 'Three marks distinguish the third branch.', (d) =>
        badge(d, 3, chosen, editable, db, false, band),
      )
      add('The heir', 'A single sign above the ancestral arms.', (d) =>
        badge(d, 1, chosen, editable, db, true, band),
      )
    }
    return results
  },
}
