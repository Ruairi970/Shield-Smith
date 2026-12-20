import { parseDDSHeader, decodeImage } from 'dds-ktx-parser'
export function decode(bytes, filename, thumb = false) {
  const b = new Uint8Array(bytes)
  if (/\.tga$/i.test(filename)) {
    if (b.length < 18) throw Error('Truncated TGA')
    const v = new DataView(b.buffer),
      w = v.getUint16(12, true),
      h = v.getUint16(14, true),
      step = b[16] / 8,
      rle = b[2] === 10
    if (
      ![24, 32].includes(b[16]) ||
      (!rle && b[2] !== 2) ||
      b[1] ||
      b[17] & 192 ||
      !w ||
      !h ||
      w * h > 16777216
    )
      throw Error('Unsupported TGA')
    const data = new Uint8ClampedArray(w * h * 4)
    let src = 18 + b[0],
      i = 0
    while (i < w * h) {
      const packet = rle ? b[src++] : 0,
        repeat = packet & 128,
        count = rle ? (packet & 127) + 1 : w * h
      if (i + count > w * h || src + (repeat ? 1 : count) * step > b.length)
        throw Error('Invalid TGA packet')
      for (let end = i + count; i < end; i++) {
        const row = Math.floor(i / w),
          col = i % w,
          j = 4 * ((b[17] & 32 ? row : h - 1 - row) * w + (b[17] & 16 ? w - 1 - col : col))
        data[j] = b[src + 2]
        data[j + 1] = b[src + 1]
        data[j + 2] = b[src]
        data[j + 3] = step === 4 ? b[src + 3] : 255
        if (!repeat) src += step
      }
      if (repeat) src += step
    }
    return { width: w, height: h, data }
  }
  const header = parseDDSHeader(b)
  if (!header || header.shape.width * header.shape.height > 16777216) throw Error('DDS')
  const candidates = header.layers.filter((l) => !l.face && !l.arrayIndex)
  const part =
    (thumb && candidates.find((l) => Math.max(l.shape.width, l.shape.height) <= 128)) || candidates[0]
  return {
    width: part.shape.width,
    height: part.shape.height,
    data: ['BC1', 'BC2', 'BC3'].includes(header.format)
      ? blocks(b, part, header.format)
      : new Uint8ClampedArray(decodeImage(b, header.format, part)),
  }
}
export function tint(raw, kind, cs, mask = [], sample = false) {
  const data = new Uint8ClampedArray(raw.length)
  let count = 1
  const a = cs[0],
    b = cs[1] || a,
    c = cs[2] || a
  for (let i = 0; i < raw.length; i += 4) {
    const r = raw[i] / 255,
      g = raw[i + 1] / 255,
      z = raw[i + 2] / 255,
      pattern = kind === 'pattern'
    if (!pattern && !raw[i + 3]) continue
    if (pattern ? z > 0.12 : r > 0.12) count = 3
    else if (g > 0.12 && count < 2) count = 2
    if (mask.length) {
      data[i + 3] =
        255 *
        ((mask.includes(1) ? Math.max(0, r - g - z) : 0) +
          (mask.includes(2) ? Math.max(0, g - z) : 0) +
          (mask.includes(3) ? z : 0))
      continue
    }
    for (let j = 0; j < 3; j++) {
      // Game patterns mix the three inks in RGB order over neutral grey.
      let x = pattern && !sample ? 128 + (a[j] - 128) * r : a[j]
      x += (b[j] - x) * g
      if (pattern) x += (c[j] - x) * z
      else {
        x += (c[j] - x) * r
        x = z < 0.5 ? x * 2 * z : 255 - 2 * (1 - z) * (255 - x)
      }
      data[i + j] = x
    }
    data[i + 3] = pattern ? 255 : raw[i + 3]
  }
  return { data, count }
}
// Decode the first three BC formats with full 565 endpoints. The generic
// decoder truncates low bits, which can turn a fully selected mask grey.
function blocks(bytes, part, format) {
  const { width, height } = part.shape
  const dst = new Uint8ClampedArray(width * height * 4),
    dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const two = format === 'BC2',
    three = format === 'BC3',
    stride = two || three ? 16 : 8
  function endpoint(n) {
    return [
      Math.round(((n >> 11) * 255) / 31),
      Math.round((((n >> 5) & 63) * 255) / 63),
      Math.round(((n & 31) * 255) / 31),
    ]
  }
  let p = part.offset
  for (let y = 0; y < height; y += 4)
    for (let x = 0; x < width; x += 4, p += stride) {
      const q = p + stride - 8,
        c0 = dv.getUint16(q, true),
        c1 = dv.getUint16(q + 2, true),
        a = endpoint(c0),
        b = endpoint(c1),
        opaque = stride === 16 || c0 > c1
      const palette = [
        a,
        b,
        a.map((v, i) => (opaque ? (2 * v + b[i]) / 3 : (v + b[i]) / 2)),
        a.map((v, i) => (opaque ? (v + 2 * b[i]) / 3 : 0)),
      ]
      const indices = dv.getUint32(q + 4, true)
      const alpha = [bytes[p], bytes[p + 1]]
      if (three) {
        const n = alpha[0] > alpha[1] ? 7 : 5
        for (let j = 1; j < n; j++) alpha.push(((n - j) * alpha[0] + j * alpha[1]) / n)
        if (n === 5) alpha.push(0, 255)
      }
      for (let j = 0; j < 16; j++) {
        const px = x + (j % 4),
          py = y + (j >> 2)
        if (px >= width || py >= height) continue
        const idx = (indices >>> (j * 2)) & 3,
          off = (py * width + px) * 4
        const rgb = palette[idx]
        dst[off] = rgb[0]
        dst[off + 1] = rgb[1]
        dst[off + 2] = rgb[2]
        if (three)
          dst[off + 3] = alpha[(dv.getUint16(p + 2 + ((3 * j) >> 3), true) >> ((3 * j) % 8)) & 7]
        else if (two) dst[off + 3] = ((bytes[p + (j >> 1)] >> ((j % 2) * 4)) & 15) * 17
        else dst[off + 3] = opaque || idx !== 3 ? 255 : 0
      }
    }
  return dst
}
