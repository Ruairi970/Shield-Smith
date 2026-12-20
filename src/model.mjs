import { blockFile, checkIcon } from './icons.mjs'
import stock from './stock.json' with { type: 'json' }
export const uid = () => crypto.randomUUID()
export const clone = structuredClone
export const clamp = (n, min, max) => Math.max(min, Math.min(n, max))
export const clean = (s) =>
  s
    .replace(/\.(dds|tga|png)$/i, '')
    .replace(/^(ce|te|pattern|coa|dynn|house|[ekdcb])_+/i, '')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/_+/g, ' ')
    .replace(/\b\w/g, (x) => x.toUpperCase())
export const fileKey = (kind, file) =>
  kind +
  ':' +
  String(file)
    .replace(/\\/g, '/')
    .split('/')
    .pop()
    .replace(/\.(dds|tga|png)$/i, '')
    .toLowerCase()
export const gold = '#E8B957',
  cream = '#FFE8A2',
  red = '#992334',
  blue = '#193969'
export const named = {
  red: '#722116',
  blue: '#143E66',
  yellow: '#BF852F',
  green: '#1E4C23',
  black: '#191613',
  white: '#CCC9C7',
  purple: '#591A40',
  orange: '#993A00',
  grey: '#7F7F7F',
  blue_light: '#2A5D8C',
  green_light: '#336638',
  yellow_light: '#FFAD32',
  red_dark: '#4C0707',
  blue_dark: '#072B4C',
  brown: '#723B1D',
}
export const palettes = {
  Royal: [
    gold,
    cream,
    '#FAF4DF',
    '#BDBFC5',
    '#30333C',
    '#16171B',
    red,
    '#D94647',
    '#CF7337',
    '#68396E',
    blue,
    '#295B98',
    '#417D9E',
    '#2F6B62',
    '#23503E',
    '#663829',
  ],
  Northern: ['#EDF3EF', '#ACBAC4', '#6E8C99', '#3B536A', '#152335', '#252729', '#596347', '#8F4C40'],
  Imperial: ['#4D2772', '#713B77', '#722227', '#AF3633', '#D4892C', '#F7C25A', '#F2E4C3', '#3B2328'],
  Woodland: ['#F2E7C5', '#E1BD6F', '#837C45', '#577744', '#2D563E', '#183C30', '#653B21', '#B85F35'],
  Maritime: ['#102841', '#15578A', '#127D91', '#59BFC0', '#B4D8DF', '#F4F0DD', '#F4B958', '#C04C40'],
  Celestial: ['#151738', '#2B3064', '#525BA2', '#7767AE', '#BFA1CF', '#E8DFEB', '#FFF6C4', '#EBB14E'],
}
export const cats = {
  Mythical: /dragon|griff|wyvern|basil|unicorn|kraken/,
  Birds: /bird|eagle|raven|falcon|swan|hawk|owl|martlet/,
  Animals:
    /wolf|wolves|lion|stag|deer|boar|bear|horse(?![_ ]?shoe)|cat|bull|fish|dolphin|leopard|hound|serpent|tiger/,
  Weapons: /sword|blade|axe|spear|bow|dagger|sabre|mace/,
  Celestial: /star|moon|crescent|sun|comet/,
  Plants: /tree|rose|lily|fleur|plant|flower|leaf|oak|palm/,
  Crowns: /crown|helm|tiara/,
  Faith: /cross|jerusalem|chi_rho/,
  Buildings: /castle|tower|church|wall|bridge/,
  Borders: /border|orle|tressure/,
  Shapes: /circle|block|annulet|lozenge|mascle|billet|triangle|square|diamond|ordinary/,
  'Letters & numbers': /letter|number|alphabet/,
}
export function classify(file) {
  return Object.keys(cats).find((k) => cats[k].test(file.toLowerCase())) || 'Objects'
}
export function match(item, search, tags = '') {
  const words = [item.name, item.file, item.category, tags, item.source]
    .join(' ')
    .toLowerCase()
    .replaceAll('_', ' ')
  const synonyms = [
    ['night', 'celestial', 'star', 'moon', 'crescent', 'constellation'],
    ['direwolf', 'wolf', 'wolves', 'dire wolf'],
    ['sword', 'blade', 'sabre'],
    ['dragon', 'wyvern', 'drake'],
    ['flower', 'rose', 'fleur'],
    ['deer', 'stag', 'hart'],
    ['ship', 'boat', 'lymphad'],
  ]
  return search
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .every(
      (t) =>
        words.includes(t) || synonyms.some((g) => g.includes(t) && g.some((s) => words.includes(s))),
    )
}
const patterns = {
  _solid_designer: ['Solid', 1],
  vertical_split_01: ['Vertical split', 2],
  horizontal_split_01: ['Horizontal split', 2],
  checkers_06: ['Checkers', 2],
  barry_06: ['Six stripes', 2],
  barruly_08: ['Eight stripes', 2],
  solid: ['Plain', 1],
}
const titles = {
  fleur: 'Fleur-de-lis',
  star_05: 'Star',
  star_06: 'Six-pointed star',
  wolf_passant: 'Wolf',
  sword_simple: 'Sword',
  circle_mask: 'Circle',
  eagle_double: 'Double-headed eagle',
  rosetta_06: 'Rosette',
  ship_lymphad: 'Sailing ship',
}
// Documented base game identifiers. These geometric previews are drawn by the
// editor. Linked game content replaces them like the other starter symbols.
const ordinaries = [
  ['ordinary_chevron_5', 'Chevron'],
  ['ordinary_bend_dexter_5', 'Bend'],
  ['ordinary_saltire_5', 'Saltire'],
  ['bendlet', 'Bendlet'],
  ['per_bend', 'Per bend', 2],
  ['per_saltire', 'Per saltire', 2],
  ['per_fess_indented', 'Indented division', 2],
  ['fretty', 'Fretty', 2],
  ['ordinary_chevron_3', 'Three chevronels'],
  ['ordinary_pall_5', 'Pall'],
  ['ordinary_pile', 'Pile'],
]
export const starter = [
  ...stock.map(([art, file, bounds, slots]) => ({
    kind: 'colored',
    art,
    file,
    bounds,
    slots,
    category: classify(file),
    name: titles[file.slice(3, -4)] || clean(file),
  })),
  { kind: 'colored', file: blockFile, name: 'Solid block', slots: 1, category: 'Shapes', block: true },
  ...ordinaries.map(([geometry, name, slots = 1]) => ({
    kind: 'colored',
    file: 'ce_' + geometry + '.dds',
    geometry,
    name,
    slots,
    category: 'Ordinaries',
  })),
  ...Object.entries(patterns).map(([key, [name, slots]]) => ({
    kind: 'pattern',
    pattern: key,
    file: 'pattern_' + key + '.dds',
    slots,
    name,
    category: 'Patterns',
  })),
].map((a) => ({ ...a, source: 'Base game', id: fileKey(a.kind, a.file), sample: true }))
export const stockMap = new Map(starter.map((a) => [a.id, a]))
export const ref = (a) => ({ kind: a.kind, file: a.file, source: a.source })
export const keyOf = (a) => fileKey(a.kind, a.file)
export function assetFor(l, catalog) {
  if (!l.icon) return catalog.get(keyOf(l))
  return {
    kind: l.kind,
    file: l.file,
    id: 'image:' + l.icon.token,
    name: l.icon.name,
    icon: l.icon,
    slots: l.colors.length,
  }
}
export function symbol(a, x = 0.5, y = 0.46, size = 0.49, colors = [gold, cream, red]) {
  if (typeof a === 'string') a = stockMap.get('colored:ce_' + a)
  return {
    ...ref(a),
    id: uid(),
    x,
    y,
    w: size,
    h: size,
    angle: 0,
    colors: Array.from({ length: a.slots }, (_, i) => colors[i] || gold),
    mask: [],
  }
}
export function design(
  name = 'Untitled design',
  colors = [blue],
  pattern = '_solid_designer',
  layers = [],
) {
  return { id: uid(), name, bg: { ...ref(stockMap.get('pattern:pattern_' + pattern)), colors }, layers }
}
export function examples() {
  const star = (x, y) => symbol('star_06', x, y, 0.13)
  const house = design('House Valemont', [blue, red], 'vertical_split_01', [
    star(0.18, 0.17),
    star(0.82, 0.17),
    star(0.5, 0.819),
    symbol('lion_rampant', 0.506, 0.445, 0.72, [gold, '#DA7336']),
  ])
  return [
    house,
    design('House Drakemere', ['#251C32'], '_solid_designer', [
      symbol('dragon', 0.5, 0.46, 0.86, ['#DA4943', gold, cream]),
      symbol('star_05', 0.5, 0.12, 0.16),
    ]),
    design('House Hawthorne', ['#164536'], '_solid_designer', [
      symbol('stag', 0.5, 0.48, 0.9, [cream, gold, gold]),
    ]),
    design('House Argent', [red, '#202535'], 'horizontal_split_01', [
      symbol('eagle_double', 0.5, 0.43, 0.86, ['#F1E3CA', gold, gold]),
    ]),
    design(
      'House Bellamy',
      [blue],
      '_solid_designer',
      [
        [0.3, 0.29],
        [0.7, 0.29],
        [0.5, 0.63],
      ].map(([x, y]) => symbol('fleur', x, y, 0.37)),
    ),
    design('House Highrock', ['#453368'], '_solid_designer', [
      symbol('castle', 0.5, 0.5, 0.77, [cream, red]),
      symbol('crown', 0.5, 0.156, 0.25),
    ]),
  ]
}
export function duplicate(d, name = d.name + ' copy') {
  return { ...clone(d), name, id: uid() }
}
export function each(d, fn) {
  fn(d.bg)
  for (const l of d.layers)
    if (l.sub) each(l.sub, fn)
    else fn(l)
}
export function allColors(d) {
  let s = new Set()
  each(d, (l) =>
    l.colors.forEach((c) => {
      if (c) s.add(c)
    }),
  )
  return [...s]
}
export function at(root, path) {
  return path.reduce((d, id) => d.layers.find((l) => l.id === id).sub, root)
}
export function project(d, view = {}) {
  return JSON.stringify({ app: 'ShieldSmith', version: 1, design: d, view }, null, 2)
}
export function unpack(text) {
  const p = JSON.parse(text)
  if (p.app !== 'ShieldSmith' || p.version !== 1) throw Error('version')
  let count = 0
  const icons = new Map()
  function check(d, depth) {
    if (
      depth > 8 ||
      !d ||
      !Array.isArray(d.layers) ||
      typeof d.name !== 'string' ||
      (d.motto !== undefined && (typeof d.motto !== 'string' || d.motto.length > 100)) ||
      typeof d.id !== 'string' ||
      d.bg?.kind !== 'pattern'
    )
      throw Error('document')
    for (const l of [d.bg, ...d.layers]) {
      if (++count > 10000 || !l) throw Error('size')
      if (
        l !== d.bg &&
        (![l.x, l.y, l.w, l.h, l.angle].every(Number.isFinite) ||
          typeof l.id !== 'string' ||
          !Array.isArray(l.mask))
      )
        throw Error('transform')
      if (l.sub) {
        check(l.sub, depth + 1)
        continue
      }
      if (
        (l.extra && !Array.isArray(l.extra)) ||
        (l.ix && !Array.isArray(l.ix)) ||
        (l.source && typeof l.source !== 'string')
      )
        throw Error('properties')
      if (
        typeof l.file !== 'string' ||
        !['colored', 'textured', 'pattern'].includes(l.kind) ||
        !Array.isArray(l.colors) ||
        !l.colors.every((c) => c === null || typeof c === 'string')
      )
        throw Error('asset')
      if (l.icon) {
        checkIcon(l)
        const id = l.icon.token,
          data = JSON.stringify(l.icon)
        if (icons.has(id) && icons.get(id) !== data) throw Error('Conflicting icons')
        icons.set(id, data)
      }
    }
  }
  check(p.design, 0)
  if (p.view && p.view.shape && typeof p.view.shape !== 'string') throw Error('shape')
  return p
}
export function bounds(l, assets) {
  const [x, y, r, b] = (!l.icon && assets?.get(keyOf(l))?.bounds) || [0, 0, 1, 1]
  const s = Math.sin((l.angle * Math.PI) / 180),
    c = Math.cos((l.angle * Math.PI) / 180)
  const X = ((x + r - 1) / 2) * Math.sign(l.w),
    Y = ((y + b - 1) / 2) * Math.sign(l.h)
  return {
    x: l.x + Math.abs(l.w) * (X * c - Y * s),
    y: l.y + Math.abs(l.h) * (X * s + Y * c),
    w: Math.abs(l.w) * (Math.abs(c) * (r - x) + Math.abs(s) * (b - y)),
    h: Math.abs(l.h) * (Math.abs(s) * (r - x) + Math.abs(c) * (b - y)),
  }
}
