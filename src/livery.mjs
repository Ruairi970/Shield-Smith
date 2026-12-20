import { rgb, hex } from './script.mjs'

// Each line gives the field, principal charge and detail colour. A second
// family of colours lets the same story work on both dark and light cloth.
const schemes = {
  winter: [
    ['#E2E4DF', '#283747', '#9B292E'],
    ['#1C3143', '#C6DFEA', '#EBB969'],
    ['#427084', '#FFF3DD', '#172833'],
  ],
  ember: [
    ['#1E1B21', '#E14532', '#F0C16D'],
    ['#8B1F28', '#FFE5A0', '#25191C'],
    ['#D7A356', '#251723', '#9C2336'],
  ],
  tide: [
    ['#102E42', '#EAE3C2', '#CE853B'],
    ['#00616C', '#FFD78D', '#ECF3EB'],
    ['#BBDAD8', '#143346', '#992A35'],
  ],
  grove: [
    ['#123D32', '#EAB957', '#F4E8C9'],
    ['#F2DBA6', '#184838', '#912D23'],
    ['#314729', '#F9F3DD', '#CCA15C'],
  ],
  dusk: [
    ['#181937', '#F6DE9C', '#BECFE8'],
    ['#4B2958', '#F8EADC', '#FEBA58'],
    ['#A5A6C6', '#222343', '#F8E9CB'],
  ],
  sand: [
    ['#AA3B25', '#FFCB62', '#351D26'],
    ['#EAAF49', '#591D2A', '#F8ECBE'],
    ['#302239', '#F09046', '#F9DBA3'],
  ],
  iron: [
    ['#22242C', '#EABA57', '#F3E5BD'],
    ['#D1CAB3', '#332E3B', '#A32839'],
    ['#552036', '#EFDAB2', '#CE9449'],
  ],
  court: [
    ['#791F30', '#F1C466', '#FCEACA'],
    ['#242D54', '#F8E6BA', '#D99C43'],
    ['#F3DAA3', '#72213C', '#22223A'],
  ],
}
const cues = [
  ['winter', /\b(snow\w*|ice|frost\w*|winter\w*|north\w*|wolves|wolf|direwolf|bear\w*|tundra)\b/],
  [
    'tide',
    /\b(ships?|anchor\w*|fish\w*|sail\w*|sea\w*|ocean\w*|island\w*|river\w*|harbou?r\w*|coast\w*|tide\w*|wave\w*)\b/,
  ],
  ['grove', /\b(wood\w*|forests?|trees?|grove\w*|stags?|hunters?|roses?|thorn\w*|harvest\w*|oak\w*)\b/],
  ['dusk', /\b(night\w*|moon\w*|stars?|dusk|dream\w*|sky|arcane|eclipse|crescent\w*|magic\w*)\b/],
  ['ember', /\b(ash\w*|flames?|fire\w*|dragon\w*|wyrm\w*|blood\w*|volcan\w*|embers?)\b/],
  ['sand', /\b(sun\w*|dawn|desert\w*|dune\w*|sand\w*|oasis)\b/],
  ['iron', /\b(iron\w*|keep|tower\w*|castle\w*|steel|blades?|swords?|axes?|battles?|war\w*|knights?)\b/],
]
export function lineage(text, previous) {
  // An explicit new cue can change the palette during refinement.
  return cues.find(([_, pattern]) => pattern.test(text))?.[0] || previous || 'court'
}
export const unique = (list) => [...new Set(list.filter(Boolean))]
export function brightness(color) {
  return rgb(color).reduce((sum, v, i) => sum + [0.2126, 0.7152, 0.0722][i] * (v / 255) ** 2.2, 0)
}
export function contrast(a, b) {
  const x = brightness(a) + 0.05,
    y = brightness(b) + 0.05
  return Math.max(x, y) / Math.min(x, y)
}
export const mix = (a, b, t) => hex(rgb(a).map((v, i) => v * (1 - t) + rgb(b)[i] * t))
export function legible(colors, fields, threshold = 3.35) {
  const ratio = (c) => Math.min(...fields.map((f) => contrast(c, f)))
  return colors.find((c) => ratio(c) >= threshold) || [...colors].sort((a, b) => ratio(b) - ratio(a))[0]
}
export function liveries(req, lockedFields) {
  const { motifs, accents, preferred, prohibited, focus } = req
  const schemesForStory = schemes[req.lineage] || schemes.court
  const wanted = motifs.map((m) => accents[m]).map((c) => (prohibited.includes(c) ? null : c))
  const allowed = (list) => unique(list).filter((c) => !prohibited.includes(c))
  const specified = allowed(preferred.filter((c) => !wanted.includes(c)))
  const entries = []
  for (const [i, [ground, body, detail]] of schemesForStory.entries()) {
    const options = allowed([...specified, ground, detail, body, ...req.colors])
    let field =
      lockedFields[0] ||
      (!prohibited.includes(req.field) && req.field) ||
      specified[i % Math.max(1, specified.length)] ||
      (wanted[0] ? legible(options, [wanted[0]], 3.1) : options[0])
    if (!lockedFields.length) {
      if (req.alternate && field === focus?.field) field = options.filter((c) => c !== field)[i] || field
      if (req.dark && (!req.field || focus)) field = mix(field, '#090B1A', 0.38)
    }
    const fields = lockedFields.length ? lockedFields : [field]
    const pool = allowed([...preferred, body, detail, ground, ...req.colors])
    const pick = (index, base) => {
      const asked = wanted[index]
      if (asked) {
        if (req.exactColours) return asked
        const ratio = Math.min(...fields.map((f) => contrast(f, asked)))
        if (ratio >= 2.9) return asked
        // Keep an explicitly requested red-on-black (or similar) hue when
        // possible. A metal from the brief reads better in a dark-on-dark split.
        if (ratio > 1.45 && specified.length < 2) {
          const adjusted =
            brightness(fields[0]) < 0.35
              ? hex(rgb(asked).map((v) => v * 1.39))
              : mix(asked, '#17111D', 0.26)
          if (Math.min(...fields.map((f) => contrast(f, adjusted))) >= 2.6) return adjusted
        }
      }
      return legible(allowed([...base, ...pool]), fields)
    }
    const highlight = focus && !req.alternate && !req.dark ? focus.ink : null
    const ink = pick(0, [highlight, ...preferred.filter((c) => c !== wanted[1]), body])
    const accent = pick(1, [
      ...preferred.filter((c) => c !== ink),
      ...(preferred.length >= 2 ? [ink, detail] : [detail, ink]),
    ])
    const third = pick(2, [...preferred.filter((c) => c !== ink && c !== accent), ink])
    const stripe = legible(allowed([accent, ink, ...pool]), fields)
    const near = allowed([...preferred, ground, detail, body, ...pool]).find(
      (c) => contrast(c, ink) > 3 && contrast(c, field) >= 1.35 && contrast(c, field) < 3.5,
    )
    const shade = near || mix(field, brightness(field) > 0.5 ? '#784723' : stripe, 0.21)
    if (!entries.some((e) => e.field === field && e.ink === ink && e.accent === accent))
      entries.push({ field, ink, accent, third, shade, stripe, pool, fields })
  }
  return entries
}
