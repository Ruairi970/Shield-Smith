// Compare the rendered figures with their own field at map-icon scale.
// The frame, cloth texture and highlights are intentionally excluded.
import { prepare, render, failed } from './render.mjs'
import { localDesigner } from './suggest.mjs'
import { selectArms } from './composition.mjs'
import { keyOf } from './model.mjs'
import { validate } from './script.mjs'

const pixels = 40
const luminance = (data, i) => 0.22 * data[i] + 0.69 * data[i + 1] + 0.09 * data[i + 2]

// Only compare simple, available projects with a matching figure. Limit
// memory, texture work and comparison time even on long campaign histories.
async function nearby(projects, db, targets, shape, canvas, g) {
  const names = new Set(targets.map(keyOf))
  const matches = []
  for (const { d } of projects.slice(0, 8)) {
    if (!d?.layers?.length || d.layers.length > 32 || d.layers.some((l) => l.sub || l.icon)) continue
    const shared = d.layers.filter((l) => !l.hidden && names.has(keyOf(l))).map(keyOf)
    if (!shared.length || validate(d, db.catalog, db.colors, failed, db.local).errors.length) continue
    try {
      await prepare(d, shape, true)
      if (validate(d, db.catalog, db.colors, failed, db.local).errors.length) continue
      render(canvas, d, { shape, plain: true, thumb: true })
      matches.push({ name: d.name, shared, rgba: g.getImageData(0, 0, pixels, pixels).data })
    } catch {
      // A project made with another playset must never block a new design.
    }
  }
  return matches
}
function nearest(image, main, neighbours) {
  let name
  // Compare unframed colour and placement, allowing small rendering differences.
  let best = 18 ** 2 * pixels * pixels * 3
  for (const entry of neighbours) {
    if (!entry.shared.includes(main)) continue
    let distance = 0
    for (let i = 0; i < image.length && distance < best; i += 4) {
      for (let c = i; c < i + 3; c++) distance += (image[c] - entry.rgba[c]) ** 2
    }
    if (distance < best) {
      best = distance
      name = entry.name
    }
  }
  return name
}
function proof(item, canvas, g, shape, neighbours) {
  const { design, roles } = item
  const figures = new Set(roles.map((r) => r.id))
  const field = { ...design, layers: design.layers.filter((l) => !figures.has(l.id)) }
  const sample = (d, flat) => {
    render(canvas, d, { shape, plain: true, thumb: true, flat })
    return g.getImageData(0, 0, pixels, pixels).data
  }
  const clipped = sample(design, false)
  if (neighbours.length) {
    const hero = roles.find((r) => r.index === 0 && !r.outline)
    if (hero)
      item.similar = nearest(clipped, keyOf(design.layers.find((l) => l.id === hero.id)), neighbours)
  }
  const image = sample(design, true)
  const ground = sample(field, true)
  const signature = new Uint8Array(pixels * pixels)
  let ink = 0,
    lost = 0,
    readable = 0
  for (let i = 0; i < image.length; i += 4) {
    const diff = Math.abs(luminance(image, i) - luminance(ground, i))
    const weight = Math.min(1, diff / 58)
    ink += weight
    if (clipped[i + 3] < 150) lost += weight
    else {
      signature[i / 4] = Math.min(255, 2.5 * diff)
      if (diff > 66) readable += weight
    }
  }
  item.proof = signature
  item.faint = readable < ink * 0.18
  const area = (ink - lost) / (pixels * pixels)
  // Clipped figures, faint colours and scattered tiny motifs lose priority.
  // A dividing line or border intentionally reaches the rim and isn't a figure.
  item.score +=
    Math.min(1, area / 0.13) * 1.65 +
    (readable / Math.max(1, ink)) * 1.4 -
    Math.min(12, Math.max(0, lost / Math.max(1, ink) - 0.008) * 85) -
    Math.max(0, 0.056 - area) * 95
  return area > 0.005
}

export async function suggestShields(req, db, shape, projects = []) {
  // Measure actual installed textures before placing their centres. Linked
  // playsets often use radically different padding from the starter drawings.
  const targets = [...new Set([...req.assets, ...(req.alternatives || []).flatMap((o) => o.assets)])]
    .map((id) => db.catalog.get(id))
    .filter(Boolean)
  await prepare({ bg: req.parent.bg, layers: targets }, shape)
  const result = localDesigner.generate(req, db, { failed })
  if (!result.pool.length) return result
  const assets = new Map()
  for (const { design } of result.pool)
    for (const l of [design.bg, ...design.layers]) {
      if (!l.sub && !l.icon) assets.set(keyOf(l), l)
      else assets.set(l.id, l)
    }
  const list = { bg: req.parent.bg, layers: [...assets.values()] }
  await prepare(list, shape, true)
  const canvas = Object.assign(document.createElement('canvas'), { width: pixels, height: pixels })
  const g = canvas.getContext('2d', { willReadFrequently: true })
  const neighbours = await nearby(projects, db, targets, shape, canvas, g)
  result.pool = result.pool.filter((item) => {
    if (failed.size && validate(item.design, db.catalog, db.colors, failed, db.local).errors.length)
      return false
    return !item.roles.length || proof(item, canvas, g, shape, neighbours)
  })
  if (!result.pool.length && req.exactColours)
    result.warnings.push(
      'These figures disappear against the field. Try a different background or turn off Keep named colours.',
    )
  result.candidates = await pageOf(result.pool, db, shape)
  return result
}
export async function pageOf(pool, db, shape, excluded = []) {
  // A tiny preview may succeed even if the full texture cannot be decoded.
  let available = pool,
    page = []
  while (available.length) {
    page = selectArms(available, 4, excluded)
    await Promise.all(page.map((c) => prepare(c.design, shape)))
    const invalid = page.filter(
      (c) => validate(c.design, db.catalog, db.colors, failed, db.local).errors.length,
    )
    if (!invalid.length) return page
    available = available.filter((c) => !invalid.includes(c))
  }
  return []
}

// Remove just one figure at a time. A bold backdrop can conceal a missing
// branch mark in the combined silhouette, especially in a recoloured design.
export function inspectFigures(design, ids, shape, size) {
  const canvas = Object.assign(document.createElement('canvas'), { width: size, height: size })
  const g = canvas.getContext('2d', { willReadFrequently: true })
  function draw(d) {
    render(canvas, d, { shape, plain: true, thumb: true })
    return g.getImageData(0, 0, size, size).data
  }
  const full = draw(design)
  return ids.map((id) => {
    const without = draw({ ...design, layers: design.layers.filter((l) => l.id !== id) })
    let area = 0
    for (let i = 0; i < full.length; i += 4) {
      if (full[i + 3] < 150) continue
      const delta = Math.abs(luminance(full, i) - luminance(without, i))
      if (delta > 32) area += Math.min(1, delta / 95)
    }
    return area
  })
}
export async function checkBranches(parent, results, db, shape) {
  // Sample prominent family figures while bounding work on large imports.
  const main = parent.layers
    .filter(
      (l) =>
        !l.hidden && !l.sub && !/^ce_(ordinary_|block_|per_|bendlet|fretty|circle_mask)/.test(l.file),
    )
    .sort((a, b) => Math.abs(b.w * b.h) - Math.abs(a.w * a.h))
    .slice(0, 3)
    .map((l) => l.id)
  await Promise.all([parent, ...results.map((c) => c.design)].map((d) => prepare(d, shape, true)))
  const before = inspectFigures(parent, main, shape, 40)
  return results.filter((c) => {
    if (validate(c.design, db.catalog, db.colors, failed, db.local).errors.length) return false
    const areas = inspectFigures(c.design, main, shape, 40)
    const faint = areas.some(
      (v, i) => before[i] > 6 && v < before[i] * 0.25 && c.design.layers.some((l) => l.id === main[i]),
    )
    const weak =
      c.marks.length &&
      [24, 40].some((n) => inspectFigures(c.design, c.marks, shape, n).some((v) => v < n * n * 0.0015))
    if (faint || weak)
      c.caution = weak
        ? 'A branch mark is hard to see at map size.'
        : 'A family symbol loses contrast at map size.'
    return true
  })
}
