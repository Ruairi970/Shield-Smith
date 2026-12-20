// Compare the rendered figures with their own field at map-icon scale.
// The frame, cloth texture and highlights are intentionally excluded.
import { prepare, render, failed } from './render.mjs'
import { localDesigner } from './suggest.mjs'
import { selectArms } from './composition.mjs'
import { keyOf } from './model.mjs'
import { validate } from './script.mjs'

const pixels = 40
const luminance = (data, i) => 0.22 * data[i] + 0.69 * data[i + 1] + 0.09 * data[i + 2]

function proof(item, canvas, g, shape) {
  const { design, roles } = item
  const figures = new Set(roles.map((r) => r.id))
  const field = { ...design, layers: design.layers.filter((l) => !figures.has(l.id)) }
  const sample = (d, flat) => {
    render(canvas, d, { shape, plain: true, thumb: true, flat })
    return g.getImageData(0, 0, pixels, pixels).data
  }
  const clipped = sample(design, false)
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

export async function suggestShields(req, db, shape) {
  // Measure actual installed textures before placing their centres. Linked
  // playsets often use radically different padding from the starter drawings.
  const targets = req.assets.map((id) => db.catalog.get(id)).filter(Boolean)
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
  result.pool = result.pool.filter((item) => {
    if (failed.size && validate(item.design, db.catalog, db.colors, failed, db.local).errors.length)
      return false
    return proof(item, canvas, g, shape)
  })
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
