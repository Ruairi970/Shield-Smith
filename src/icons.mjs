export const blockFile = 'ce_block_02.dds'
export const iconFile = (token, tintable = false) =>
  (tintable ? 'ce_' : 'te_') + 'shieldsmith_' + token + '.dds'
export const size = 256
const distance = (v, w) => (v[0] - w[0]) ** 2 + (v[1] - w[1]) ** 2 + (v[2] - w[2]) ** 2
const hex = (rgb) =>
  '#' +
  rgb
    .map((c) => Math.round(c).toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase()

// Reduce the palette locally. Farthest-point seeds keep small, bright details in flat art.
export function mosaic(data, n, limit) {
  if (![16, 24, 32, 48].includes(n) || data.length !== n * n * 4 || ![1, 2, 3, 5].includes(limit))
    throw Error('Image size')
  const palette = [],
    grid = new Int16Array(n * n).fill(-1)
  const pixels = []
  for (let i = 0; i < data.length; i += 4)
    if (data[i + 3] >= 128) pixels.push({ at: i / 4, rgb: [data[i], data[i + 1], data[i + 2]] })
  if (!pixels.length)
    throw Error('No solid pixels at this detail level. Try a larger grid or full colour.')
  const frequency = new Map()
  for (const p of pixels) {
    const key = hex(p.rgb)
    frequency.set(key, (frequency.get(key) || 0) + 1)
  }
  const common = pixels.reduce((best, p) =>
    frequency.get(hex(p.rgb)) > frequency.get(hex(best.rgb)) ? p : best,
  )
  palette.push(common.rgb)
  while (palette.length < limit) {
    let best = 0,
      far
    for (const { rgb } of pixels) {
      const d = Math.min(...palette.map((c) => distance(c, rgb)))
      if (d > best) {
        best = d
        far = rgb
      }
    }
    if (!far) break
    palette.push(far)
  }
  for (let round = 0; round < 8; round++) {
    const sums = palette.map(() => [0, 0, 0, 0])
    for (const { rgb, at } of pixels) {
      let winner = 0
      for (let i = 1; i < palette.length; i++)
        if (distance(rgb, palette[i]) < distance(rgb, palette[winner])) winner = i
      grid[at] = winner
      const s = sums[winner]
      for (let j = 0; j < 3; j++) s[j] += rgb[j]
      s[3]++
    }
    sums.forEach(([r, g, b, w], i) => {
      if (w) palette[i] = [r / w, g / w, b / w]
    })
  }
  const tiles = []
  for (let p = 0; p < n * n; p++) {
    const c = grid[p]
    if (c < 0) continue
    const x = p % n,
      y = Math.floor(p / n)
    let w = 1,
      h = 1
    while (x + w < n && grid[p + w] === c) w++
    outer: while (y + h < n) {
      for (let i = 0; i < w; i++) if (grid[p + h * n + i] !== c) break outer
      h++
    }
    for (let j = 0; j < h; j++) grid.fill(-1, p + j * n, p + j * n + w)
    tiles.push([x, y, w, h, c])
  }
  return { n, tiles, colors: limit === 1 ? ['#E8B957'] : palette.map(hex) }
}

// The renderer rotates before axial scaling. For oblique rotations use square
// cells, since rotating a stretched block would give the wrong footprint.
export function* rectangles(l) {
  const { tiles, n } = l.icon,
    rad = (l.angle * Math.PI) / 180,
    sin = Math.sin(rad),
    cos = Math.cos(rad)
  const cell = (x, y, w, h, c) => {
    const u = ((x + w / 2) / n - 0.5) * Math.sign(l.w),
      v = ((y + h / 2) / n - 0.5) * Math.sign(l.h)
    const oblique = l.angle % 90 !== 0,
      swap = !oblique && l.angle % 180 !== 0
    return {
      x: l.x + Math.abs(l.w) * (cos * u - sin * v),
      y: l.y + Math.abs(l.h) * (sin * u + cos * v),
      w: (Math.abs(l.w) * (swap ? h : w)) / n,
      h: (Math.abs(l.h) * (swap ? w : h)) / n,
      angle: oblique ? l.angle : 0,
      color: l.colors[c],
    }
  }
  for (const [x, y, w, h, c] of tiles) {
    if (l.angle % 90 === 0) yield cell(x, y, w, h, c)
    else for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) yield cell(x + i, y + j, 1, 1, c)
  }
}
export function checkIcon(l) {
  const { png, token, name, n, tiles } = l.icon
  if (
    typeof name !== 'string' ||
    name.length > 96 ||
    typeof token !== 'string' ||
    !/^[a-f0-9]{16}$/.test(token)
  )
    throw Error('Icon metadata')
  if (png) {
    const colored = l.kind === 'colored'
    if (
      (!colored && l.kind !== 'textured') ||
      l.file !== iconFile(token, colored) ||
      (colored
        ? l.colors.length < 1 || l.colors.length > 3 || l.colors.some((c) => !c)
        : l.colors.length !== 0) ||
      tiles ||
      typeof png !== 'string' ||
      png.length > 420000 ||
      !/^data:image\/png;base64,iVBORw0KGgoAAAANSUhEUgAAAQAAAAEA[A-Za-z0-9+/=]+$/.test(png)
    )
      throw Error('Invalid embedded image')
    return
  }
  if (
    l.kind !== 'colored' ||
    l.file !== blockFile ||
    ![16, 24, 32, 48].includes(n) ||
    !Array.isArray(tiles) ||
    !tiles.length ||
    tiles.length > n * n ||
    l.colors.length > 5
  )
    throw Error('Invalid block icon')
  let cells = 0
  for (const t of tiles) {
    if (!Array.isArray(t) || t.length !== 5 || !t.every(Number.isInteger)) throw Error('Tile')
    const [x, y, w, h, c] = t
    if (
      x < 0 ||
      y < 0 ||
      w < 1 ||
      h < 1 ||
      w + x > n ||
      h + y > n ||
      c < 0 ||
      !l.colors[c] ||
      (cells += w * h) > n * n
    )
      throw Error('Tile bounds')
  }
}
export function imageLayers(d, list = new Map()) {
  for (const l of d.layers) {
    if (l.hidden) continue
    if (l.sub) imageLayers(l.sub, list)
    else if (l.icon?.png) {
      checkIcon(l)
      if (list.has(l.file) && list.get(l.file).icon.png !== l.icon.png)
        throw Error('Conflicting image files')
      list.set(l.file, l)
    }
  }
  return list
}
// The designer uses three fixed mask values for the editable inks.
export function designerMask(data, colors) {
  const palette = colors.map((c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)))
  const codes = [
    [0, 0, 132],
    [0, 255, 148],
    [255, 0, 132],
  ]
  for (let i = 0; i < data.length; i += 4) {
    if (!data[i + 3]) continue
    const rgb = data.subarray(i, i + 3)
    let winner = 0
    for (let j = 1; j < palette.length; j++)
      if (distance(rgb, palette[j]) < distance(rgb, palette[winner])) winner = j
    data.set(codes[winner], i)
  }
  return data
}
export function dds(rgba) {
  if (rgba.length !== 4 * size * size) throw Error('Texture dimensions')
  const bytes = new Uint8Array(128 + rgba.length)
  const header = new DataView(bytes.buffer)
  // DDSD_CAPS | HEIGHT | WIDTH | PITCH | PIXELFORMAT, uncompressed A8R8G8B8.
  for (const [offset, value] of [
    [0, 0x20534444],
    [4, 124],
    [8, 0x100f],
    [12, size],
    [16, size],
    [20, size * 4],
    [76, 32],
    [80, 65],
    [88, 32],
    [92, 0xff0000],
    [96, 0xff00],
    [100, 0xff],
    [104, 0xff000000],
    [108, 4096],
  ])
    header.setUint32(offset, value, true)
  for (let i = 0; i < rgba.length; i += 4) {
    bytes[i + 128] = rgba[i + 2]
    bytes[i + 129] = rgba[i + 1]
    bytes[i + 130] = rgba[i]
    bytes[i + 131] = rgba[i + 3]
  }
  return bytes
}
