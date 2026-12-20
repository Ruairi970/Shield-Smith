import { assetFor, keyOf, named, red, gold, cream, blue, each } from './model.mjs'
import { resolve, rgb } from './script.mjs'
import { tint } from './texture.mjs'
import { clothKey, paths } from './preview.mjs'
import art from '../generated/art.json' with { type: 'json' }
import loader from '../generated/worker.txt'
const canvas = (width = 512, height = width) =>
  Object.assign(document.createElement('canvas'), { width, height })
const ctx = (c) => c.getContext('2d')
const scratch = new Map()
function temp(size, k, read = false) {
  let t = scratch.get(k)
  if (t?.width !== size) {
    t = canvas(size)
    if (read) t.getContext('2d', { willReadFrequently: true })
    scratch.set(k, t)
  } else ctx(t).clearRect(0, 0, size, size)
  return t
}
export let library, table
export const failed = new Set(),
  inputs = new Map()
const pending = new Map(),
  cache = new Map(),
  raw = new Map(),
  events = new Set()
let memory = 0,
  job = 0,
  worker
const jobs = new Map()
export function setAssets(db) {
  library = db.catalog
  table = db.colors
  failed.clear()
}
let scheduled = false
function invalidate() {
  if (!scheduled) {
    scheduled = true
    requestAnimationFrame(() => {
      scheduled = false
      for (const fn of events) fn()
    })
  }
}
export function subscribe(fn) {
  events.add(fn)
  return () => events.delete(fn)
}
function store(k, c) {
  memory += c.width * c.height * 4
  cache.set(k, c)
  while (memory > 128e6 && cache.size > 1) {
    const [old, t] = cache.entries().next().value
    memory -= t.width * t.height * 4
    cache.delete(old)
  }
  return c
}
function pixels(c) {
  return ctx(c).getImageData(0, 0, c.width, c.height).data
}
function fromPixels({ width, height, data }) {
  const c = canvas(width, height)
  ctx(c).putImageData(new ImageData(data, width, height), 0, 0)
  return c
}
function decodeWorker(buf, file, thumb) {
  if (!worker) {
    worker = new Worker(URL.createObjectURL(new Blob([loader], { type: 'text/javascript' })))
    worker.onmessage = ({ data: { id, img } }) => {
      jobs.get(id)?.(img)
      jobs.delete(id)
    }
    worker.onerror = () => {
      jobs.forEach((done) => done())
      jobs.clear()
      worker.terminate()
      worker = null
    }
  }
  return new Promise((done) => {
    jobs.set(++job, done)
    worker.postMessage({ buf, file, thumb, id: job })
  })
}
// Preview-only masks based on the published proportions in the research notes.
// Keep the game channels separate so the same tint path works with installed DDS.
function geometryTexture(a) {
  const c = canvas(512),
    g = ctx(c)
  g.scale(512, 512)
  g.fillStyle = g.strokeStyle = '#000080'
  if (a.slots === 2) {
    g.fillRect(0, 0, 1, 1)
    g.fillStyle = g.strokeStyle = '#00ff80'
  }
  const key = a.geometry
  const line = (width, ...points) => {
    g.beginPath()
    for (const [x, y] of points) g.lineTo(x, y)
    g.lineWidth = width
    g.stroke()
  }
  if (key === 'per_bend') g.fill(new Path2D('M0 0L1 1H0Z'))
  else if (key === 'per_saltire') g.fill(new Path2D('M0 0L1 1V0L0 1Z'))
  else if (key === 'per_fess_indented') {
    g.beginPath()
    g.moveTo(0, 1)
    for (let i = 0; i <= 8; i++) g.lineTo(i / 8, i % 2 ? 0.37 : 0.63)
    g.lineTo(1, 1)
    g.fill()
  } else if (key === 'fretty') {
    for (let i = -3; i <= 5; i++) {
      const t = (60.5 + 195 * i) / 512
      line(0.072, [0, t], [1, t + 1])
      line(0.072, [0, t], [1, t - 1])
    }
  } else if (key === 'ordinary_chevron_5') line(0.2, [-0.1, 0.957], [0.5, 0.357], [1.1, 0.957])
  else if (key === 'ordinary_chevron_3') {
    for (const y of [0.13, 0.455, 0.78]) line(0.113, [-0.1, y + 0.6], [0.5, y], [1.1, y + 0.6])
  } else if (key === 'ordinary_pall_5') {
    line(0.2, [-0.1, -0.1], [0.5, 0.5], [1.1, -0.1])
    line(0.2, [0.5, 0.48], [0.5, 1])
  } else if (key === 'ordinary_pile') g.fill(new Path2D('M0 0H1L.5 .5Z'))
  else {
    line(key === 'bendlet' ? 0.105 : 0.2, [-0.1, -0.1], [1.1, 1.1])
    if (key === 'ordinary_saltire_5') line(0.2, [-0.1, 1.1], [1.1, -0.1])
  }
  return c
}
async function loadTexture(a, thumb) {
  const k = (a.stamp || a.id) + (thumb ? 's' : 'l')
  if (raw.has(k)) return raw.get(k)
  if (pending.has(k)) return pending.get(k)
  if (failed.has(a.id)) return
  const task = async () => {
    try {
      let c
      if (a.icon?.png) {
        const img = new Image()
        img.src = a.icon.png
        await img.decode()
        if (img.width !== 256 || img.height !== 256) throw Error('Invalid image dimensions')
        c = canvas(256)
        ctx(c).drawImage(img, 0, 0)
      } else if (a.geometry) c = geometryTexture(a)
      else if (a.block) {
        c = canvas(16)
        const g = ctx(c)
        g.fillStyle = '#000080'
        g.fillRect(0, 0, 16, 16)
      } else if (a.sample && a.pattern) {
        c = canvas(256)
        const g = ctx(c)
        g.fillStyle = 'red'
        g.fillRect(0, 0, 256, 256)
        g.fillStyle = 'yellow'
        if (a.pattern.includes('vertical')) g.fillRect(128, 0, 128, 256)
        if (a.pattern.includes('horizontal')) g.fillRect(0, 128, 256, 128)
        if (a.pattern.includes('checkers') || a.pattern.startsWith('barr')) {
          let n = a.pattern.endsWith('08') ? 8 : 6
          for (let i = 0; i < n; i++)
            for (let j = 0; j < n; j++)
              if (((a.pattern.includes('checkers') ? i : 0) + j) % 2)
                g.fillRect(
                  Math.round((i * 256) / n),
                  Math.round((j * 256) / n),
                  Math.ceil(256 / n),
                  Math.ceil(256 / n),
                )
        }
      } else {
        const buf = a.sample
          ? null
          : inputs.has(a.token)
            ? await inputs.get(a.token).arrayBuffer()
            : await window.desktop.read(a.token)
        if (!a.sample && !buf) throw Error('missing')
        if (a.sample || a.file.endsWith('.png')) {
          const img = new Image()
          const url = a.sample ? art[a.art] : URL.createObjectURL(new Blob([buf], { type: 'image/png' }))
          img.src = url
          try {
            await img.decode()
          } finally {
            if (!a.sample) URL.revokeObjectURL(url)
          }
          const scale = Math.min(1, (thumb ? 112 : 2048) / Math.max(img.width, img.height))
          c = canvas(Math.round(img.width * scale), Math.round(img.height * scale))
          ctx(c).drawImage(img, 0, 0, c.width, c.height)
        } else {
          // These channels store weights. A canvas round trip premultiplies them
          // by alpha, erasing even fully selected colours in transparent texels.
          c = await decodeWorker(buf, a.file, thumb)
          if (!c) throw Error('Invalid texture')
          if (a.kind === 'pattern' || a.kind === 'cloth')
            for (let i = 3; i < c.data.length; i += 4) c.data[i] = 255
        }
      }
      const scale = 128 / Math.max(c.width, c.height)
      if (thumb && scale < 1) {
        const small = canvas(
          Math.max(1, Math.round(c.width * scale)),
          Math.max(1, Math.round(c.height * scale)),
        )
        ctx(small).drawImage(c.data ? fromPixels(c) : c, 0, 0, small.width, small.height)
        c = small
      }
      const data = c.data || pixels(c)
      if (!a.sample && a.kind !== 'pattern' && a.kind !== 'shape' && a.kind !== 'cloth') {
        let l = c.width,
          r = 0,
          t = c.height,
          b = 0
        for (let i = 0; i < data.length; i += 4)
          if (data[i + 3] > 12) {
            const x = (i / 4) % c.width,
              y = Math.floor(i / 4 / c.width)
            l = Math.min(l, x)
            r = Math.max(r, x)
            t = Math.min(t, y)
            b = Math.max(b, y)
          }
        if (r >= l && (!thumb || !a.bounds))
          a.bounds = [l / c.width, t / c.height, (r + 1) / c.width, (b + 1) / c.height]
      }
      const item = { width: c.width, height: c.height, data }
      raw.set(k, item)
      let total = 0
      for (const [key, v] of [...raw].reverse()) {
        total += v.data.length
        if (total > 80e6) raw.delete(key)
      }
      return item
    } catch {
      failed.add(a.id)
    } finally {
      invalidate()
    }
  }
  const promise = task().finally(() => pending.delete(k))
  pending.set(k, promise)
  return promise
}
export async function prepare(d, shape, thumb = false) {
  const assets = new Set()
  each(d, (l) => {
    const a = assetFor(l, library)
    if (a && !a.icon?.tiles) assets.add(a)
  })
  if (library.has(shape)) assets.add(library.get(shape))
  if (library.has(clothKey)) assets.add(library.get(clothKey))
  await Promise.all([...assets].map((a) => loadTexture(a, thumb)))
}
export async function iconPixels(l) {
  const im = await loadTexture(assetFor(l, library), false)
  if (!im) throw Error('Unable to read the embedded texture.')
  return im.data
}
export function imageFor(a, colors, mask = [], thumb = false) {
  if (!a) return
  const source = (a.stamp || a.id) + (thumb ? 's' : 'l')
  const k = source + colors.join(',') + '|' + mask.join(',')
  if (cache.has(k)) return cache.get(k)
  if (a.icon?.tiles) {
    const { n, tiles } = a.icon
    const kScale = thumb ? 4 : 12,
      c = canvas(n * kScale),
      g = ctx(c)
    for (const [x, y, w, h, index] of tiles) {
      g.fillStyle = colors[index]
      g.fillRect(x * kScale, y * kScale, w * kScale, h * kScale)
    }
    return store(k, c)
  }
  const im = raw.get(source)
  if (!im) {
    loadTexture(a, thumb)
    return
  }
  if (a.kind === 'textured') return store(k, fromPixels(im))
  if (a.kind === 'cloth') {
    if (mask[0] === 'paint') return store(k, fromPixels(im))
    const data = im.data.slice()
    for (let i = 0; i < data.length; i += 4) {
      data[i] = data[i + 1] = data[i + 2]
      data[i + 3] = 255
    }
    return store(k, fromPixels({ ...im, data }))
  }
  if (a.kind === 'shape') {
    const data = im.data.slice()
    // Standard frames use alpha. Some mods provide a grey mask with
    // opaque alpha. A solid black RGB channel on its own is not a cutout.
    let useGrey = false
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] !== 255 || data[i] !== data[i + 1] || data[i] !== data[i + 2]) {
        useGrey = false
        break
      }
      if (data[i] !== data[0]) useGrey = true
    }
    if (useGrey) for (let i = 0; i < data.length; i += 4) data[i + 3] = data[i]
    return store(k, fromPixels({ ...im, data }))
  }
  const cs = [0, 1, 2].map((i) => rgb(colors[i] || named.red))
  const { data, count } = tint(im.data, a.kind, cs, mask, a.sample)
  if (!a.slots || (!thumb && !a.sample)) a.slots = count
  return store(k, fromPixels({ ...im, data }))
}
export const colours = (obj, d) =>
  (obj.icon?.tiles ? obj.colors.map((_, i) => i) : [0, 1, 2]).map(
    (i) =>
      resolve(obj.colors[i], table, d.bg.colors) ||
      (obj.kind === 'pattern' ? '#808080' : resolve('red', table) || named.red),
  )
function imageBox(a) {
  return a?.sample && a.bounds ? a.bounds : [0, 0, 1, 1]
}
function paintItem(g, img, a) {
  const [l, t, r, b] = imageBox(a)
  g.drawImage(img, l - 0.5, t - 0.5, r - l, b - t)
}
export function tile(c, a, colors = [gold, cream, '#DC844A']) {
  const g = ctx(c)
  g.clearRect(0, 0, c.width, c.height)
  const im = imageFor(a, colors, [], true)
  if (!im) return false
  if (a.kind === 'pattern') {
    g.drawImage(im, 0, 0, c.width, c.height)
    return true
  }
  const [x, y, r, b] = a.sample ? [0, 0, 1, 1] : a.bounds || [0, 0, 1, 1]
  const w = im.width * (r - x),
    h = im.height * (b - y),
    scale = (c.width * 0.89) / Math.max(w, h)
  g.drawImage(
    im,
    x * im.width,
    y * im.height,
    w,
    h,
    (c.width - w * scale) / 2,
    (c.height - h * scale) / 2,
    w * scale,
    h * scale,
  )
  return true
}
function layer(g, l, a, im, size, relief) {
  g.save()
  g.translate(l.x * size, l.y * size)
  g.scale(Math.abs(l.w) * size, Math.abs(l.h) * size)
  g.rotate((l.angle * Math.PI) / 180)
  g.scale(Math.sign(l.w), Math.sign(l.h))
  if (relief && !l.sub) {
    const offset = 0.0025 / Math.abs(l.h)
    g.save()
    g.translate(0.0015 / Math.abs(l.w), offset)
    g.globalCompositeOperation = 'source-over'
    g.shadowColor = '#170c0699'
    g.shadowBlur = 0.004 * size
    g.shadowOffsetY = 0.002 * size
    paintItem(g, im, a)
    g.restore()
  }
  paintItem(g, im, a)
  g.restore()
}
// The green paint map is in field coordinates, independent of each
// emblem's rotation and offset. Scale it just once per output resolution.
let lastPaint
function paintMap(img, size) {
  if (!img) return
  if (lastPaint?.img === img && lastPaint.size === size) return lastPaint.data
  const c = temp(size, 'coverage', true)
  ctx(c).drawImage(img, 0, 0, size, size)
  const pixelsRGBA = pixels(c)
  const data = new Uint8Array(size * size)
  for (let j = 0; j < data.length; j++) data[j] = pixelsRGBA[j * 4 + 1]
  lastPaint = { img, size, data }
  return data
}
function drawPainted(out, g, layer, map, size) {
  // Clamp *after* multiplying the two alphas, so partially transparent
  // edges can become more opaque. Only touch the rotated emblem's bounds.
  const r = (layer.angle * Math.PI) / 180,
    span = (Math.abs(Math.cos(r)) + Math.abs(Math.sin(r))) / 2
  const dx = Math.abs(layer.w) * span,
    dy = Math.abs(layer.h) * span
  const left = Math.max(0, Math.floor((layer.x - dx) * size) - 1),
    top = Math.max(0, Math.floor((layer.y - dy) * size) - 1),
    w = Math.min(size, Math.ceil((layer.x + dx) * size) + 1) - left,
    h = Math.min(size, Math.ceil((layer.y + dy) * size) + 1) - top
  if (w <= 0 || h <= 0) return
  const rect = g.getImageData(left, top, w, h)
  let a = 3
  for (let y = top; y < top + h; y++) {
    let p = y * size + left
    for (let x = 0; x < w; x++, a += 4) rect.data[a] *= (2 * map[p++]) / 255
  }
  g.putImageData(rect, left, top)
  out.drawImage(g.canvas, left, top, w, h, left, top, w, h)
}
function designArt(out, d, relief, depth = 0, thumb = false, paint) {
  const g = ctx(out),
    size = out.width
  const coverage = paintMap(paint, size)
  const bg = library.get(keyOf(d.bg))
  const tex = imageFor(bg, colours(d.bg, d), [], thumb)
  if (tex && !d.onlySubs) g.drawImage(tex, 0, 0, size, size)
  else if (!d.onlySubs) {
    g.fillStyle = '#453e42'
    g.fillRect(0, 0, size, size)
  }
  for (const l of d.layers) {
    if (l.hidden) continue
    const a = assetFor(l, library)
    const im = l.sub
      ? designArt(
          temp(
            Math.min(size, Math.max(96, Math.round(Math.max(Math.abs(l.w), Math.abs(l.h)) * size))),
            'sub' + depth,
          ),
          l.sub,
          relief,
          depth + 1,
          thumb,
          paint,
        )
      : imageFor(a, colours(l, d), [], thumb)
    if (!im) continue
    if (l.mask?.length || (coverage && !l.sub)) {
      const t = temp(size, coverage ? 'paint' : 'mask', !!coverage),
        m = ctx(t)
      layer(m, l, a, im, size, relief)
      if (l.mask?.length) {
        const mask = imageFor(bg, [], l.mask, thumb)
        if (!mask) continue
        m.globalCompositeOperation = 'destination-in'
        m.drawImage(mask, 0, 0, size, size)
        m.globalCompositeOperation = 'source-over'
      }
      if (coverage && !l.sub) drawPainted(g, m, l, coverage, size)
      else g.drawImage(t, 0, 0)
    } else layer(g, l, a, im, size, relief)
  }
  return out
}
export function hit(d, x, y, view = {}) {
  if (x < 0 || y < 0 || x >= 1 || y >= 1) return
  let coverage = 1
  if (!view.flat) {
    const frame = imageFor(library.get(view.shape), [])
    if (
      frame
        ? ctx(frame).getImageData(x * frame.width, y * frame.height, 1, 1).data[3] < 16
        : !ctx(temp(1, 'hit')).isPointInPath(shield(view.shape), x * 1000, y * 1000)
    )
      return
    const cloth = view.game && imageFor(library.get(clothKey), [], ['paint'])
    if (cloth)
      coverage = (2 * ctx(cloth).getImageData(x * cloth.width, y * cloth.height, 1, 1).data[1]) / 255
  }
  for (const l of [...d.layers].reverse()) {
    if (l.hidden || l.locked) continue
    const X = (x - l.x) / Math.abs(l.w),
      Y = (y - l.y) / Math.abs(l.h),
      rad = (l.angle * Math.PI) / 180
    const u = (X * Math.cos(rad) + Y * Math.sin(rad)) * Math.sign(l.w) + 0.5,
      v = (Y * Math.cos(rad) - X * Math.sin(rad)) * Math.sign(l.h) + 0.5
    if (l.sub && u >= 0 && u < 1 && v >= 0 && v < 1) return l
    const a = assetFor(l, library),
      [x1, y1, x2, y2] = imageBox(a)
    if (u < x1 || v < y1 || u >= x2 || v >= y2) continue
    const img = imageFor(a, colours(l, d))
    const mask = l.mask?.length && imageFor(library.get(keyOf(d.bg)), [], l.mask)
    const opacity = mask
      ? ctx(mask).getImageData(x * mask.width, y * mask.height, 1, 1).data[3] / 255
      : 1
    if (
      img &&
      ctx(img).getImageData(
        ((u - x1) / (x2 - x1)) * img.width,
        ((v - y1) / (y2 - y1)) * img.height,
        1,
        1,
      ).data[3] *
        opacity *
        coverage >
        16
    )
      return l
  }
}

const shield = (shape) => new Path2D(paths[shape] || paths.Heater)
function brass(g, x = 0, y = 0, r = 920, b = 680) {
  const grad = g.createLinearGradient(x, y, r, b)
  ;[
    '#69431f',
    '#d6a651',
    '#ffe5a3',
    '#91622e',
    '#503216',
    '#d6a052',
    '#fff0bb',
    '#ae7738',
    '#503515',
    '#ce9d55',
    '#f8da8b',
    '#74491d',
  ].forEach((v, i) => grad.addColorStop(i / 11, v))
  return grad
}
let grain
function surface() {
  if (grain) return grain
  grain = canvas(1024)
  const g = ctx(grain),
    im = g.createImageData(1024, 1024)
  let seed = 54
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  let n = new Float32Array(1024 * 1024)
  for (let scale of [128, 32, 8, 4, 2, 1]) {
    const side = 1024 / scale + 1,
      f = Float32Array.from({ length: side * side }, () => random() - 0.5)
    for (let y = 0; y < 1024; y++)
      for (let x = 0; x < 1024; x++) {
        let ox = (x % scale) / scale,
          oy = (y % scale) / scale,
          i = Math.floor(y / scale) * side + Math.floor(x / scale)
        n[y * 1024 + x] +=
          ((1 - oy) * (f[i] * (1 - ox) + f[i + 1] * ox) +
            oy * (f[i + side] * (1 - ox) + f[i + side + 1] * ox)) *
          (scale === 1 ? 88 : scale <= 4 ? 46 : 25)
      }
  }
  for (let i = 0; i < n.length; i++) {
    let v = 127 + n[i] + Math.sin((i % 1024) * 1.78) * 6 + Math.sin(Math.floor(i / 1024) * 1.71) * 6
    im.data.set([v, v, v, 255], i * 4)
  }
  g.putImageData(im, 0, 0)
  return grain
}
function frame(g, p) {
  g.lineJoin = 'round'
  const trim = brass(g)
  for (const [width, stroke] of [
    [38, '#110f0c'],
    [34, trim],
    [28, '#513519'],
    [26, brass(g, 200, 770, 820, 20)],
    [17, trim],
    [12, '#392310'],
    [9, brass(g, 320, 830, 60, 0)],
    [5, '#382412'],
    [2, trim],
  ]) {
    g.lineWidth = width
    g.strokeStyle = stroke
    g.stroke(p)
  }
}
function stud(g, x, y) {
  const r = g.createRadialGradient(x - 2, y - 3, 0, x, y, 6)
  ;['#fff6c6', '#e9bd67', '#855126', '#39200d'].forEach((v, i) => r.addColorStop(i / 3, v))
  g.fillStyle = r
  g.beginPath()
  g.arc(x, y, 5, 0, Math.PI * 2)
  g.fill()
}
function lighting(g, p, decorated) {
  const lights = g.createRadialGradient(412, 285, 12, 500, 460, 620)
  lights.addColorStop(0, '#ffedb91a')
  lights.addColorStop(0.46, '#fff0c307')
  lights.addColorStop(0.72, '#230f081c')
  lights.addColorStop(1, '#07050691')
  g.fillStyle = lights
  g.fillRect(0, 0, 1000, 1000)
  const sweep = g.createLinearGradient(64, 0, 936, 0)
  ;[
    [0, '#14070191'],
    [0.05, '#ffdb8733'],
    [0.145, '#0a020518'],
    [0.43, '#fff4c722'],
    [0.5, '#fff1b911'],
    [0.51, '#1004090a'],
    [0.77, '#1d050d26'],
    [0.93, '#fff3c616'],
    [1, '#0c050980'],
  ].forEach(([x, c]) => sweep.addColorStop(x, c))
  g.fillStyle = sweep
  g.fillRect(0, 0, 1000, 1000)
  if (decorated) {
    g.lineWidth = 14
    g.shadowColor = '#130806'
    g.shadowBlur = 16
    g.strokeStyle = '#2c170c'
    g.stroke(p)
    g.shadowBlur = 0
    g.save()
    g.translate(500, 470)
    g.scale(0.929, 0.928)
    g.translate(-500, -470)
    g.strokeStyle = '#ffda7dab'
    g.lineWidth = 2.1
    g.stroke(p)
    g.restore()
  }
}
function overlayLayer(size, shape, p, part) {
  const key = part + '-' + shape + '-' + size
  if (cache.has(key)) return cache.get(key)
  const c = canvas(size),
    g = ctx(c)
  g.scale(size / 1000, size / 1000)
  if (part === 'light') {
    g.clip(p)
    lighting(g, p, true)
  } else {
    frame(g, p)
    if (shape === 'Heater')
      for (const [x, y] of [
        [78, 57],
        [922, 57],
        [500, 48],
        [500, 962],
        [78, 328],
        [922, 328],
      ])
        stud(g, x, y)
  }
  return store(key, c)
}
export function render(
  out,
  d,
  { flat = false, shape = 'Heater', plain = false, thumb = false, moving = false, game = false } = {},
) {
  const g = ctx(out),
    size = out.width
  g.clearRect(0, 0, size, size)
  const styled = !flat && !plain && !game
  const cloth = !flat && !plain && library.get(clothKey)
  const paint = game && cloth && imageFor(cloth, [], ['paint'], thumb)
  const art = designArt(temp(size, 'main'), d, styled && !thumb && !moving, 0, thumb, paint)
  if (flat) {
    g.drawImage(art, 0, 0)
    return out
  }
  const mask = library.get(shape)
  const p = shield(shape),
    custom = mask && imageFor(mask, [], [], thumb)
  g.save()
  g.scale(size / 1000, size / 1000)
  if (!custom) g.clip(p)
  g.drawImage(art, 0, 0, 1000, 1000)
  if (styled) {
    if (custom) lighting(g, p, false)
    else g.drawImage(overlayLayer(size, shape, p, 'light'), 0, 0, 1000, 1000)
    const original = cloth && imageFor(cloth, [], [], thumb)
    g.globalCompositeOperation = 'overlay'
    g.globalAlpha = original ? 0.23 : 0.55
    g.drawImage(original || surface(), 0, 0, 1000, 1000)
  } else if (paint) {
    // GetOverlay branches on cloth blue, which is the source in canvas
    // hard-light. It's affine in the ink, so shade the stack only once.
    g.globalCompositeOperation = 'hard-light'
    g.globalAlpha = 0.2
    g.drawImage(imageFor(cloth, [], [], thumb), 0, 0, 1000, 1000)
    // A design consisting solely of sections can leave empty field space.
    if (d.onlySubs) {
      g.globalAlpha = 1
      g.globalCompositeOperation = 'destination-in'
      g.drawImage(art, 0, 0, 1000, 1000)
    }
  }
  g.restore()
  if (custom) {
    g.globalCompositeOperation = 'destination-in'
    g.drawImage(custom, 0, 0, size, size)
    g.globalCompositeOperation = 'source-over'
  } else if (styled) {
    g.drawImage(overlayLayer(size, shape, p, 'frame'), 0, 0)
  }
  return out
}
export async function png(d, view, size = 2048) {
  await prepare(d, view.shape)
  const out = render(canvas(size), d, view)
  return new Promise((done) => out.toBlob(done, 'image/png'))
}
