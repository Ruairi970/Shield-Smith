import { clone, uid, duplicate } from './model.mjs'
export { deterministic } from './cadency.mjs'
export const arrangements = [
  'Side by side',
  'Triangle',
  'Vertical trio',
  'Four corners',
  'Circle',
  'Rows',
  'Columns',
  'Border',
  'Mirror left and right',
  'Mirror top and bottom',
  'Four-way symmetry',
  'Face inward',
  'Face outward',
]
export function arrange(layer, mode, qty = 6, spacing = 100) {
  let points = [],
    gap = spacing / 100,
    size = 0.34
  const add = (x, y, fx = 1, fy = 1) => points.push([x, y, fx, fy])
  if (mode === 'Triangle') {
    add(-0.19, -0.165)
    add(0.19, -0.165)
    add(0, 0.17)
  } else if (mode === 'Vertical trio') {
    size = 0.265
    ;[-0.26, 0, 0.26].forEach((y) => add(0, y))
  } else if (mode === 'Four corners') {
    for (const x of [-0.18, 0.18]) for (const y of [-0.17, 0.17]) add(x, y)
  } else if (mode === 'Circle' || mode === 'Border') {
    size = Math.min(0.25, 1.75 / qty)
    for (let i = 0; i < qty; i++) {
      let a = (i * Math.PI * 2) / qty,
        x = Math.sin(a),
        y = -Math.cos(a)
      const scale = mode === 'Border' ? 0.32 / Math.max(Math.abs(x), Math.abs(y)) : 0.29
      add(x * scale * (mode === 'Border' && y > 0 ? 1 - y * 0.42 : 1), y * scale)
    }
  } else if (mode === 'Rows' || mode === 'Columns') {
    const n = Math.ceil(Math.sqrt(qty)),
      m = Math.ceil(qty / n)
    size = 0.74 / n
    for (let i = 0; i < qty; i++) {
      let x = ((i % n) - (n - 1) / 2) * size,
        y = (Math.floor(i / n) - (m - 1) / 2) * size
      mode === 'Rows' ? add(x, y) : add(y, x)
    }
  } else if (mode.startsWith('Mirror') || mode === 'Four-way symmetry') {
    const x = layer.x - 0.5,
      y = layer.y - 0.5,
      h = mode !== 'Mirror top and bottom',
      v = mode !== 'Mirror left and right'
    const dx = h && Math.abs(x) < 0.025 ? -0.185 : x,
      dy = v && Math.abs(y) < 0.025 ? -0.17 : y
    size = Math.min(0.4, Math.abs(layer.w))
    add(dx, dy)
    if (h) add(-dx, dy, -1)
    if (v) add(dx, -dy, 1, -1)
    if (h && v) add(-dx, -dy, -1, -1)
  } else {
    add(-0.19, 0, mode === 'Face inward' ? -1 : 1)
    add(0.19, 0, mode === 'Face outward' ? -1 : 1)
    size = 0.4
  }
  return points.map(([x, y, fx, fy]) => ({
    ...clone(layer),
    group: undefined,
    id: uid(),
    x: 0.5 + x * gap,
    y: (mode.startsWith('Mirror') || mode === 'Four-way symmetry' ? 0.5 : 0.45) + y * gap,
    w: size * Math.sign(layer.w) * fx,
    h: ((size * layer.h) / Math.abs(layer.w)) * fy,
    angle: layer.angle * fx * fy,
    depth: undefined,
  }))
}
export function replaceArrangement(d, id, ...args) {
  const result = clone(d),
    i = result.layers.findIndex((l) => l.id === id)
  if (i >= 0) result.layers.splice(i, 1, ...arrange(result.layers[i], ...args))
  return result
}
export const divisions = [
  'Left and right',
  'Top and bottom',
  'Four quarters',
  'Alternating quarters',
  'Central inset',
]
export function combine(a, b, mode) {
  const d = duplicate(a, a.name + ' & ' + b.name)
  const sub = (s, x, y, w, h) => ({
    kind: 'sub',
    file: '',
    sub: clone(s),
    colors: [],
    x,
    y,
    w,
    h,
    id: uid(),
    angle: 0,
    mask: [],
  })
  if (mode === 'Central inset') {
    d.layers.push(sub(b, 0.5, 0.46, 0.38, 0.38))
    return d
  }
  d.onlySubs = true
  if (mode === 'Left and right') d.layers = [sub(a, 0.25, 0.5, 0.5, 1), sub(b, 0.75, 0.5, 0.5, 1)]
  else if (mode === 'Top and bottom') d.layers = [sub(a, 0.5, 0.25, 1, 0.5), sub(b, 0.5, 0.75, 1, 0.5)]
  else
    d.layers = [a, b, mode === 'Four quarters' ? a : b, mode === 'Four quarters' ? b : a].map((s, i) =>
      sub(s, 0.25 + (i % 2) * 0.5, i < 2 ? 0.25 : 0.75, 0.5, 0.5),
    )
  return d
}
// A provider consumes only the structured brief and a catalogue of validated references.
export const brief = (parent, options = {}) => ({
  parent,
  description: '',
  motifs: [],
  avoid: [],
  palette: 'Royal',
  lockBackground: false,
  locked: parent.layers.filter((l) => l.locked).map((l) => l.id),
  ...options,
})
