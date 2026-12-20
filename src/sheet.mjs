import { render, prepare, failed } from './render.mjs'
import { validate } from './script.mjs'

const papers = {
  Vellum: ['#FBF4DE', '#D8BD8B', '#32222A', '#714228', '#AF8045', '#FDEECC'],
  Midnight: ['#243D4B', '#0C1926', '#FFF2D0', '#E4C58B', '#AA8752', '#233743'],
}
export function layout(n) {
  const columns = n < 4 ? n : n === 4 ? 2 : n > 6 ? 4 : 3
  const rows = Math.ceil(n / columns)
  const w = n === 1 ? 660 : columns * 500 + 100
  const h = n === 1 ? 788 : rows * 532 + 225
  return { w, h, columns, rows }
}
function lettering(g, value, x, y, width, size, font, maxLines = 1) {
  const text = value.trim()
  if (!text) return
  let result = []
  for (let s = size; s >= size * 0.48; s--) {
    g.font = '600 ' + s + 'px ' + font
    const words = text.split(/\s+/)
    result = ['']
    for (const word of words) {
      const phrase = (result.at(-1) + ' ' + word).trim()
      if (result.at(-1) && g.measureText(phrase).width > width) result.push(word)
      else result[result.length - 1] = phrase
    }
    if (result.length <= maxLines && result.every((line) => g.measureText(line).width <= width)) break
  }
  if (result.length > maxLines)
    result = [...result.slice(0, maxLines - 1), result.slice(maxLines - 1).join(' ')]
  for (const [i, line] of result.entries())
    g.fillText(line, x, y + (i - (result.length - 1) / 2) * size * 0.92, width)
}
export async function sheet(houses, title, paper, shape, db, preview = false) {
  const { w, h, columns, rows } = layout(houses.length)
  const single = houses.length === 1
  const scale = preview ? Math.min(1.35, 1180 / Math.max(w, h)) : single ? 2.5 : 1.6
  const out = document.createElement('canvas')
  out.width = Math.round(w * scale)
  out.height = Math.round(h * scale)
  const g = out.getContext('2d')
  g.scale(scale, scale)
  await Promise.all([
    document.fonts.load('600 26px Cinzel'),
    document.fonts.load('600 32px "Source Serif"'),
  ])
  const [center, edge, ink, secondary, gold, fill] = papers[paper]
  const back = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.hypot(w, h) * 0.54)
  back.addColorStop(0, center)
  back.addColorStop(1, edge)
  g.fillStyle = back
  g.fillRect(0, 0, w, h)
  function stroke(x, y, a, b, colour = gold, line = 1) {
    g.beginPath()
    g.moveTo(x, y)
    g.lineTo(a, b)
    g.strokeStyle = colour
    g.lineWidth = line
    g.stroke()
  }
  function jewel(x, y, r = 6) {
    g.save()
    g.translate(x, y)
    g.rotate(Math.PI / 4)
    g.fillStyle = fill
    g.strokeStyle = gold
    g.lineWidth = 1.8
    g.fillRect(-r, -r, 2 * r, 2 * r)
    g.strokeRect(-r, -r, r * 2, r * 2)
    g.fillStyle = gold
    g.fillRect(-r / 2, -r / 2, r, r)
    g.restore()
  }
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  for (const inset of [19, 26]) {
    g.strokeStyle = gold
    g.lineWidth = inset === 19 ? 2.6 : 1
    g.strokeRect(inset, inset, w - 2 * inset, h - 2 * inset)
  }
  for (const x of [26, w - 26]) for (const y of [26, h - 26]) jewel(x, y, 11)
  const rule = (x, y, span) => {
    stroke(x - span, y, x - 14, y)
    stroke(x + 14, y, x + span, y)
    jewel(x, y, 5)
  }
  if (!single) {
    g.fillStyle = ink
    lettering(g, title || 'Roll of arms', w / 2, 92, w - 158, 53, 'Cinzel,serif')
    rule(w / 2, 147, w * 0.36)
  } else rule(w / 2, 65, 135)
  const warnings = []
  for (const [i, d] of houses.entries()) {
    const row = Math.floor(i / columns)
    const count = Math.min(columns, houses.length - row * columns)
    const x = w / 2 + ((i % columns) - (count - 1) / 2) * 500
    const y = single ? 92 : 184 + row * 532
    const span = single ? 450 : 342
    const icon = document.createElement('canvas')
    icon.width = icon.height = Math.ceil(span * scale)
    await prepare(d, shape)
    if (validate(d, db.catalog, db.colors, failed, db.local).errors.length) warnings.push(d.name)
    render(icon, d, { shape })
    g.drawImage(icon, x - span / 2, y, span, span)
    g.fillStyle = ink
    lettering(
      g,
      d.name,
      x,
      y + span + (single ? 56 : 41),
      single ? 535 : 443,
      single ? 45 : 34,
      '"Source Serif",serif',
      2,
    )
    rule(x, y + span + (single ? 107 : 82), single ? 110 : 83)
    g.fillStyle = secondary
    lettering(
      g,
      d.motto || '',
      x,
      y + span + (single ? 155 : 119),
      single ? 515 : 425,
      single ? 24 : 20,
      'Cinzel,serif',
      2,
    )
    if (i % columns !== 0) stroke(x - 250, y + 17, x - 250, y + 463, gold, 0.75)
    if (row < rows - 1) stroke(x - 209, y + 496, x + 209, y + 496, gold, 0.75)
  }
  return { out, warnings }
}
