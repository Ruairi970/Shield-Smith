import { brief } from './create.mjs'
import { clone, ref, symbol, keyOf, uid, bounds, clamp } from './model.mjs'
import { rgb, hex, resolve, serialize, validate } from './script.mjs'

const paint = {
  'midnight blue': '#121F42',
  'dark blue': '#14294A',
  'pale gold': '#FFE2A1',
  'sky blue': '#87CBE4',
  'forest green': '#164836',
  'deep red': '#771B2B',
  'dark green': '#153D32',
  'ice blue': '#B4D8F1',
  blue: '#215597',
  azure: '#215597',
  navy: '#12233F',
  silver: '#E4E9ED',
  argent: '#E4E9ED',
  white: '#FAF5E7',
  gold: '#F1BE57',
  golden: '#F1BE57',
  yellow: '#F6CC46',
  bronze: '#B87649',
  copper: '#CF774B',
  red: '#982337',
  gules: '#982337',
  crimson: '#8C1631',
  scarlet: '#CB2F2F',
  black: '#1C1D26',
  sable: '#1C1D26',
  green: '#236046',
  vert: '#236046',
  emerald: '#127159',
  purple: '#56256B',
  violet: '#613781',
  purpure: '#56256B',
  grey: '#697581',
  gray: '#697581',
  teal: '#145660',
  brown: '#713F2B',
  orange: '#D86327',
  pink: '#E28FAD',
}
const themes = [
  [
    'the harvest',
    /\b(farmers?|fertile|agricultur\w*|harvest\w*|peasants?|orchards?|vineyard\w*)\b/,
    ['tree', 'sun', 'bull'],
    ['#234832', '#EBC255', '#F0E4C1'],
  ],
  [
    'scholarship',
    /\b(scholars?|wisdom|knowledge|learned|learning|librar\w*|scribes?|secrets?)\b/,
    ['book', 'key', 'star'],
    ['#29324B', '#F4DA99', '#F4F0DA'],
  ],
  [
    'an enduring alliance',
    /\b(loyal\w*|honou?r\w*|vows?|oaths?|unity|faithful|alliance\w*|marriage)\b/,
    ['hand', 'heart'],
    ['#67253F', '#F3D07F', '#F8EFDE'],
  ],
  [
    'resilience',
    /\b(resilien\w*|endure|steadfast|unyielding|unbroken|surviv\w*)\b/,
    ['castle', 'tree'],
    ['#172B41', '#E5D6A8', '#C1DBDE'],
  ],

  [
    'the night sky',
    /\b(night|celestial|magic|magical|arcane|starlight|astronomers?|constellations?)\b/,
    ['star', 'crescent'],
    ['#151937', '#E6E8F4', '#FFE2A1'],
  ],
  [
    'the sea',
    /\b(sea|seafar\w*|ocean|sailors?|sailing|sail|navy|admirals?|traders?|merchants?|coast\w*|harbou?rs?|islands?|maritime|fisher\w*|pirates?)\b/,
    ['ship', 'anchor', 'dolphin'],
    ['#114669', '#FAF5E7', '#E3AF54'],
  ],
  [
    'the forest',
    /\b(forests?|woodland|woods|hunters?|hunting|foresters?|grove|wilds?|rangers?)\b/,
    ['stag', 'tree'],
    ['#164637', '#E6BC63', '#F4EACC'],
  ],
  [
    'the north',
    /\b(north\w*|norse|viking\w*|snow\w*|winter|frost\w*|ice|tundra)\b/,
    ['wolf', 'axe', 'bear'],
    ['#15293E', '#DAE6EF', '#BD9755'],
  ],
  [
    'the frontier',
    /\b(guard\w*|protect\w*|defen\w*|watch\w*|mountain\w*|fortified|fortress|sentinels?)\b/,
    ['tower', 'castle'],
    ['#4A243C', '#F3DEA4', '#C0CDD7'],
  ],
  [
    'royal ancestry',
    /\b(royal\w*|empire|imperial|kings?|queens?|emperors?|throne|princes?)\b/,
    ['crown', 'eagle'],
    ['#502558', '#ECC05B', '#EDE0CF'],
  ],
  [
    'a warrior tradition',
    /\b(smiths?|war\w*|forge\w*|fire|battle\w*|knights?|conquer\w*|courage\w*|brave\w*)\b/,
    ['sword', 'lion'],
    ['#722535', '#F7D697', '#E8E9E4'],
  ],
  [
    'pilgrimage',
    /\b(pilgrims?|pilgrimage|pious|monks?|monastery|crusader\w*|christian\w*)\b/,
    ['cross', 'chalice'],
    ['#6D2031', '#FFF0CE', '#ECB141'],
  ],
  [
    'a journey',
    /\b(adventur\w*|exile\w*|wander\w*|travell?er\w*|journey\w*|explor\w*|riders?)\b/,
    ['horse', 'star'],
    ['#193B5A', '#F4BF63', '#FAECDB'],
  ],
  [
    'the desert',
    /\b(sand\w*|desert\w*|dunes?|oasis|dawn)\b/,
    ['sun', 'falcon'],
    ['#61352F', '#FFCB65', '#F1E6C2'],
  ],
]
const synonyms = {
  wolves: 'wolf',
  direwolf: 'wolf',
  lions: 'lion',
  drake: 'dragon',
  dragons: 'dragon',
  wyverns: 'wyvern',
  stars: 'star',
  mullet: 'star',
  stags: 'stag',
  deer: 'stag',
  hart: 'stag',
  oak: 'tree',
  blade: 'sword',
  swords: 'sword',
  roses: 'rose',
  lily: 'fleur',
  boats: 'ship',
  boat: 'ship',
  ships: 'ship',
  moon: 'crescent',
  crescents: 'crescent',
  gryphon: 'griffin',
  gryffin: 'griffin',
  crosses: 'cross',
  axes: 'axe',
  eagles: 'eagle',
  crowns: 'crown',
}
const known =
  'lion wolf stag bear boar eagle raven falcon hawk owl horse swan dolphin fish stag snake serpent dragon wyvern griffin phoenix unicorn kraken cat hound fox tiger bat bull leopard stag sun star crescent rose rosette lily tree flower fleur sword axe hammer spear bow arrow crown anchor ship cross tower castle mountain shield heart key chalice wheel shell bell book anvil bridge oak'.split(
    ' ',
  )
const ignore = new Set(
  'the an a our my by our in under no more big primary chief new on or of from fire with for one house field background left right plain small dark ancient northern royal first second head top double single rampant guardant simple family do use and black red gold green blue male old pattern border circle shield magic'.split(
    ' ',
  ),
)
const words = (t) =>
  String(t)
    .toLowerCase()
    .match(/[a-z]+/g) || []
const uniq = (a) => [...new Set(a)]
const canonical = (w) => (Object.hasOwn(synonyms, w) ? synonyms[w] : w)
const colorPattern = new RegExp('\\b(' + Object.keys(paint).join('|') + ')\\b', 'g')
function negative(text, i) {
  const clause = text
    .slice(0, i)
    .split(
      /[.;!?\n]|\b(?:but|instead use|with|use|keep|include|add|please give|except|show|featuring|prefer|make|against|on|change)\b/,
    )
    .at(-1)
  return /\b(?:no|not|without|avoid|remove|exclude|omit|drop|lose|never|instead of|don't want|do not want)\b/.test(
    clause,
  )
}
function indexAssets(db, tags, failed) {
  const index = new Map()
  for (const a of db.catalog.values()) {
    if (
      !['colored', 'textured'].includes(a.kind) ||
      failed.has(a.id) ||
      a.id !== keyOf(a) ||
      !/^[-a-z0-9_. ]+\.(dds|tga|png)$/i.test(a.file)
    )
      continue
    const tag = tags[a.id]
    const keys = uniq(
      words([a.name, tag?.name, tag?.tags, a.file.replace(/\.[^.]+$/, '')].join(' ')).map(canonical),
    )
    for (const key of keys) {
      if (key.length < 3 || ignore.has(key) || Object.hasOwn(paint, key)) continue
      if (!index.has(key)) index.set(key, [])
      index.get(key).push(a)
    }
  }
  return index
}
const luminance = (c) =>
  rgb(c).reduce((a, v, i) => a + [0.2126, 0.7152, 0.0722][i] * (v / 255) ** 2.2, 0)
function contrast(a, b) {
  const x = luminance(a) + 0.05,
    y = luminance(b) + 0.05
  return Math.max(x, y) / Math.min(x, y)
}
const darken = (c) => hex(rgb(c).map((v) => v * 0.64))
const easy =
  /\b(only|alone|single|simple|minimal\w*|restrained|clean|bold|distance|recognis\w*|recogniz\w*)\b/
const prominent = /\b(prominent|large|larger|bigger|emphasi\w*|dominant)\b/

// The interpretation step can be replaced independently. Plans only store identifiers.
// Optional revisions inherit the selected design's colours and motifs.
export function interpret(
  text,
  parent,
  db,
  { tags = {}, failed = new Set(), lockBackground = false, previous } = {},
) {
  const description = text.trim().toLowerCase().slice(0, 2400)
  const index = indexAssets(db, tags, failed)
  const cues = themes.filter((t) => {
    const match = t[1].exec(description)
    return match && !negative(description, match.index)
  })
  const theme = cues[0]
  const exclude = new Set(previous?.avoid || []),
    explicit = [],
    accents = { ...previous?.accents }
  const prohibited = new Set(previous?.prohibited || []),
    requested = []
  let field
  for (const m of description.matchAll(colorPattern)) {
    const c = paint[m[0]]
    if (negative(description, m.index)) {
      prohibited.add(c)
      continue
    }
    prohibited.delete(c)
    requested.push(c)
    if (
      /\b(?:on|upon|against)(?: an?| the)?\s*$/.test(description.slice(0, m.index)) ||
      /^\s+(background|field|shield)\b/.test(description.slice(m.index + m[0].length)) ||
      /\b(?:background|field)(?: to| in| is| of)?\s*$/.test(description.slice(0, m.index))
    )
      field = c
  }
  const categories = {
    weapons: 'sword axe bow arrow spear mace dagger sabre blade',
    animals: 'wolf lion bear stag fox bull leopard tiger horse hound cat rabbit boar',
    birds: 'eagle falcon owl raven hawk swan',
    celestial: 'star crescent sun comet',
  }
  for (const m of description.matchAll(/[a-z]+/g)) {
    if (Object.hasOwn(categories, m[0]) && negative(description, m.index))
      for (const name of words(categories[m[0]])) exclude.add(name)
  }
  const matched = new Set()
  let emphasis
  for (const m of description.matchAll(/[a-z]+/g)) {
    const raw = m[0],
      word = canonical(raw)
    const key = index.has(word) || known.includes(word) ? word : word.replace(/s$/, '')
    if (ignore.has(key) || (!index.has(key) && !known.includes(key))) continue
    if (negative(description, m.index)) {
      exclude.add(key)
      continue
    }
    exclude.delete(key)
    matched.add(key)
    explicit.push(key)
    const before = description.slice(0, m.index),
      after = description.slice(m.index + raw.length)
    const c = [...before.matchAll(colorPattern)].at(-1)
    const afterColor = after.match(/^\s+(?:in|to|is)\s+([a-z]+(?: [a-z]+)?)/)?.[1]
    if (c && c.index + c[0].length === m.index - 1) accents[key] = paint[c[0]]
    if (afterColor) accents[key] = paint[afterColor] || paint[afterColor.split(' ')[0]]
    if (
      prominent.test(before.split(/\s+/).slice(-3).join(' ')) ||
      /^\s+(?:more )?(?:prominent|larger|bigger)\b/.test(after)
    )
      emphasis = key
  }
  const available = (key) =>
    (index.get(key) || []).filter((a) => ![...exclude].some((x) => index.get(x)?.includes(a)))
  const missing = uniq(explicit.filter((k) => !exclude.has(k) && !available(k).length))
  const inferred = cues.flatMap((t) => t[2])
  const old = previous?.motifs || []
  let motifs = uniq([...old, ...explicit]).filter((k) => !exclude.has(k) && available(k).length)
  if (!motifs.length && !explicit.length && !previous)
    motifs = uniq(inferred)
      .filter((k) => !exclude.has(k) && available(k).length)
      .slice(0, 2)
  else if (
    !previous &&
    motifs.length === 1 &&
    !easy.test(description) &&
    !/\b(only|alone|single)\b/.test(description)
  ) {
    const extra = inferred.find((k) => !matched.has(k) && !exclude.has(k) && available(k).length)
    if (extra) motifs.push(extra)
  }
  const warning = []
  if (
    parent.layers.some(
      (l) =>
        l.locked && !l.hidden && [...exclude].some((k) => index.get(k)?.some((a) => a.id === keyOf(l))),
    )
  )
    warning.push('A locked symbol conflicts with an exclusion. Unlock it to remove it.')
  if (previous && !motifs.length) warning.push('Keep at least one motif or add a new one.')
  if (
    previous &&
    !matched.size &&
    !requested.length &&
    !exclude.size &&
    !easy.test(description) &&
    !prominent.test(description) &&
    !/(dark|ancient|field|background|parent|different)/.test(description)
  )
    warning.push(
      'No specific edit recognised. Try naming a symbol, a background colour or a simpler style.',
    )
  if (missing.length)
    warning.push('No active match for ' + missing.join(', ') + '. Try a library tag or enable its mod.')
  if (motifs.length > 3) warning.push('Using the first three matches for readability.')
  motifs = motifs.slice(0, 3)
  const assets = motifs.map((k) => {
    const list = available(k)
    const prior = previous?.assets[old.indexOf(k)]
    const swap = description.includes('different ' + k) || description.includes('another ' + k)
    if (prior && !swap && list.some((a) => a.id === prior)) return prior
    if (swap && list.length === 1) warning.push('Only one ' + k + ' is available.')
    const prefer = list.find(
      (a) => a.id !== prior && words(a.name).map(canonical).includes(k) && words(a.name).length === 1,
    )
    return (prefer || list.find((a) => a.id !== prior) || list[0]).id
  })
  const palette = theme?.[3] || ['#193969', '#F1BE57', '#F0E8DB']
  const related = /\b(parent|ancestr\w*|inherited|resemble)\b/.test(description)
  const inherited = related ? parent.bg.colors.map((c) => resolve(c, db.colors)).filter(Boolean) : []
  const past = previous?.colors || []
  const preferred = uniq([field, ...requested, ...inherited, ...(previous?.preferred || [])]).filter(
    (c) => c && !prohibited.has(c),
  )
  const fieldChoices = preferred.filter((c) => !Object.values(accents).includes(c))
  if (!fieldChoices.length) fieldChoices.push(...palette)
  const colors = uniq([
    field,
    ...requested,
    ...inherited,
    ...past,
    ...palette,
    '#F7EFDC',
    '#1B2032',
  ]).filter((c) => c && !prohibited.has(c))
  const req = brief(parent, {
    description,
    motifs,
    assets,
    preferred,
    fieldChoices,
    avoid: [...exclude],
    accents,
    prohibited: [...prohibited],
    colors,
    field: field || (!requested.length ? previous?.focus?.field || previous?.field : undefined),
    lockBackground,
    warning,
    story: theme?.[0] || previous?.story,
    emphasis: emphasis || previous?.emphasis,
    minimal:
      easy.test(description) ||
      (!/\b(ornate|detailed|intricate)\b/.test(description) && previous?.minimal),
    dark: /\b(darker|darken|grim)\b/.test(description),
    alternate: /\b(change|different|new)\b.*\b(field|background)\b/.test(description),
    focus: previous?.focus,
  })
  return req
}

const centred = [0.5, 0.455, 0.625]
const layouts = [
  [
    'High beacon',
    [[0.5, 0.537, 0.522]],
    [[0.5, 0.186, 0.19]],
    'A single high mark draws the eye to the centre.',
  ],
  [
    'Twin guards',
    [[0.5, 0.49, 0.555]],
    [
      [0.205, 0.2, 0.174],
      [0.795, 0.2, 0.174],
    ],
    'Two flanking marks frame the main figure.',
  ],
  [
    'In constellation',
    [[0.5, 0.49, 0.518]],
    [
      [0.202, 0.216, 0.134],
      [0.5, 0.156, 0.145],
      [0.798, 0.216, 0.134],
      [0.5, 0.838, 0.108],
    ],
    'Small repeated marks surround a central figure.',
  ],
  [
    'In balance',
    [
      [0.31, 0.36, 0.333],
      [0.69, 0.36, 0.333],
    ],
    [[0.5, 0.69, 0.246]],
    'A pair above a single mark gives the shield a clear point.',
  ],
  [
    'At the heart',
    [[0.5, 0.37, 0.52]],
    [[0.5, 0.747, 0.19]],
    'The lower mark follows the taper of the shield.',
  ],
  [
    'At the summit',
    [[0.5, 0.567, 0.422]],
    [[0.5, 0.203, 0.235]],
    'The upper mark takes a more prominent place.',
  ],
]
const single = [
  ['Single charge', [centred], [], 'One clear silhouette keeps the arms legible at a distance.'],
  [
    'In three',
    [
      [0.309, 0.32, 0.308],
      [0.691, 0.32, 0.308],
      [0.5, 0.638, 0.311],
    ],
    [],
    'Three repeated figures follow the outline of the shield.',
  ],
  [
    'In pale',
    [
      [0.5, 0.288, 0.342],
      [0.5, 0.655, 0.319],
    ],
    [],
    'A vertical pair emphasises the height of the shield.',
  ],
  [
    'In fess',
    [
      [0.31, 0.415, 0.344],
      [0.69, 0.415, 0.344],
    ],
    [],
    'A level pair gives both sides equal weight.',
  ],
]
function overlap(a, b) {
  const dx = (a.w + b.w) / 2 - Math.abs(a.x - b.x),
    dy = (a.h + b.h) / 2 - Math.abs(a.y - b.y)
  return Math.max(0, dx) * Math.max(0, dy)
}
const fit = (asset, [x, y, span], colors) => {
  const [left, top, right, bottom] = asset.bounds || [0, 0, 1, 1]
  const size = clamp(span / Math.max(0.2, right - left, bottom - top), 0.08, 1.2)
  return symbol(
    { ...asset, slots: asset.slots ?? 3 },
    x - ((right + left - 1) * size) / 2,
    y - ((top + bottom - 1) * size) / 2,
    size,
    colors,
  )
}
function chooseColor(palette, fields, preferred) {
  const score = (c) => Math.min(...fields.map((f) => contrast(f, c)))
  const options = uniq([preferred, ...palette]).filter((c) => palette.includes(c))
  return options.find((c) => score(c) > 3.2) || options.sort((a, b) => score(b) - score(a))[0]
}
function generate(request, db, { failed = new Set() } = {}) {
  const { parent, assets, motifs, locked, colors, lockBackground, minimal, focus } = request
  const keep = parent.layers.filter((l) => locked.includes(l.id)).map((l) => clone(l))
  const result = { candidates: [], warnings: [...request.warning], request }
  const references = assets.map((id) => db.catalog.get(id))
  if (
    !assets.length ||
    references.some(
      (a, i) =>
        !a || keyOf(a) !== assets[i] || !['colored', 'textured'].includes(a.kind) || failed.has(a.id),
    )
  ) {
    result.warnings.push(
      'Mention an available symbol, personal library tag or theme such as seafarers or winter.',
    )
    return result
  }
  const already = references.map((a) => keep.some((l) => !l.hidden && keyOf(l) === a.id))
  const patterns = [
    'pattern__solid_designer',
    'pattern_solid',
    'pattern_vertical_split_01',
    'pattern_horizontal_split_01',
  ]
    .map((k) => db.catalog.get('pattern:' + k))
    .map((a) => (a && !failed.has(a.id) ? a : null))
  const solid = patterns.find(Boolean)
  if (!lockBackground && !solid) {
    result.warnings.push(
      'A plain or split background is missing. Keep the current field or change your playset.',
    )
    return result
  }
  const multi = assets.length > 1
  const ranked = [],
    seen = new Set()
  const main = references[0].name,
    other = references[1]?.name
  const association = {
    'the harvest': 'A tree can stand for generations on the same land.',
    scholarship: 'A key can symbolise the pursuit of knowledge.',
    'an enduring alliance': 'A hand can recall a sworn promise.',
    resilience: 'A castle can stand for endurance through a siege.',
    'the night sky': 'A star can guide a traveller through darkness.',
    'the sea': 'A ship suggests a family built on voyages.',
    'the forest': 'The stag suggests a bond with the woods.',
    'the north': 'A wolf evokes a northern pack.',
    'the frontier': 'A tower stands watch over the frontier.',
    'royal ancestry': 'A crown recalls a claim to rule.',
    'a warrior tradition': 'The sword suggests a military lineage.',
    pilgrimage: 'The cross marks a pilgrimage.',
    'a journey': 'The horse evokes a long journey.',
    'the desert': 'The sun evokes the desert heat.',
  }
  const idea = association[request.story]
  result.symbolism = idea && motifs.some((m) => words(idea).includes(m)) ? idea : ''
  const meanings = multi
    ? [
        'The ' + motifs[1] + ' above the ' + motifs[0] + ' suggests a guiding sign.',
        'Flanking marks stand guard on either side of the ' + motifs[0] + '.',
        'A ring of small marks draws the family together around the ' + motifs[0] + '.',
        'Paired figures suggest two branches with a shared origin.',
        'The ' + motifs[1] + ' at the base can mark the place where the house began.',
        'A larger ' + motifs[1] + ' gives it equal weight with the ' + motifs[0] + '.',
      ]
    : []
  const plans = multi ? layouts : single
  let offset = 0
  if (request.alternate && focus) offset = 1
  for (let j = 0; j < plans.length * 2; j++) {
    const i = j % plans.length
    const [title, pri, sec, reason] = plans[i]
    const variant = j >= plans.length
    const split = (!minimal || !multi) && [1, 3].includes(i) !== variant
    const pattern = (split && patterns[2 + (i === 3 ? 1 : 0)]) || solid
    const pool = request.fieldChoices.filter((c) => !request.prohibited.includes(c))
    if (!pool.length) pool.push(...colors)
    const base = pool[(i + (variant ? 1 : 0) + offset) % Math.min(3, pool.length)]
    let field = request.field || base
    if (request.alternate && field === focus?.field)
      field = colors.filter((c) => c !== field)[i % 2] || base
    if (request.dark && (!request.field || focus)) field = darken(field)
    const halves = pattern && /split/.test(pattern.file)
    const related = hex(
      rgb(field).map((v, k) => v * 0.64 + rgb(colors.find((c) => c !== field) || field)[k] * 0.36),
    )
    const bg = lockBackground
      ? clone(parent.bg)
      : { ...ref(pattern), colors: halves ? [field, related] : [field] }
    const fields = bg.colors.map((c) => resolve(c, db.colors)).filter(Boolean)
    if (!fields.length) continue
    const common = colors.filter((c) => !request.prohibited.includes(c))
    const requestedAccent = request.accents[motifs[1]]
    const secondary = common.includes(requestedAccent) ? requestedAccent : undefined
    const ink = chooseColor(
      [...common.filter((c) => c !== secondary), secondary].filter(Boolean),
      fields,
      request.accents[motifs[0]],
    )
    const accent = chooseColor([...common.filter((c) => c !== ink), ink], fields, secondary)
    let layers = [],
      collisions = 0
    const add = (index, point) => {
      if (already[index]) return
      const palette = index === 0 ? [ink, accent, fields[0]] : [accent, ink, fields[0]]
      let [x, y, s] = point
      if (request.emphasis === motifs[index] && index > 0) s = Math.min(0.27, s * 1.22)
      let l = fit(references[index], [x, y, s], palette)
      const occupied = [...keep, ...layers].filter((a) => !a.hidden)
      const penalty = (l) =>
        occupied.reduce(
          (sum, other) => sum + overlap(bounds(l, db.catalog), bounds(other, db.catalog)),
          0,
        )
      if (penalty(l) > 0.003 && keep.length) {
        const positions = [
          [0.2, 0.2, 0.16],
          [0.8, 0.2, 0.16],
          [0.5, 0.16, 0.14],
          [0.5, 0.818, 0.12],
          [0.23, 0.52, 0.16],
          [0.77, 0.52, 0.16],
        ]
        const options = [l, ...positions.map((point) => fit(references[index], point, palette))]
        l = options.sort((a, b) => penalty(a) - penalty(b))[0]
      }
      collisions += penalty(l)
      layers.push(l)
    }
    const plain = minimal && !multi
    const mainPoints = plain ? [[0.5, 0.45, [0.62, 0.54, 0.67, 0.59][i]]] : pri
    for (const p of mainPoints) add(0, p)
    if (multi) {
      const anchors =
        assets.length === 3 && sec.length === 1
          ? [
              [0.2, 0.19, 0.166],
              [0.8, 0.19, 0.166],
            ]
          : sec
      if (minimal && (i === 2 || i === 3)) continue
      anchors.forEach((point, k) => add(assets.length > 2 && k % 2 ? 2 : 1, point))
    }
    if (!layers.length || layers.some((l) => l.kind === 'colored' && !l.colors.length)) continue
    const name = plain ? ['Single charge', 'Quiet field', 'Bold silhouette', 'Clear outline'][i] : title
    const doc = { id: uid(), name: main + ' · ' + name, bg, layers: [...layers, ...clone(keep)] }
    const check = validate(doc, db.catalog, db.colors, failed, db.local)
    if (check.errors.length) continue
    const code = serialize(doc)
    if (seen.has(code)) continue
    seen.add(code)
    const minContrast = Math.min(...fields.map((f) => contrast(f, ink)))
    const preserves = request.accents[motifs[0]] === ink
    const contextual = focus?.layout === title
    const fidelity = uniq([fields[0], ink, accent]).filter((c) => request.preferred.includes(c)).length
    const score =
      Math.min(6, minContrast) -
      collisions * 60 +
      (preserves ? 3 : 0) +
      fidelity * 1.75 +
      (request.emphasis === motifs[1] && i === 5 ? 3 : 0) +
      (contextual ? 4 : 0) -
      (minimal ? layers.length * 2 : layers.length * 0.12) -
      (variant ? 0.25 : 0)
    const details = [main, other, references[2]?.name].filter(Boolean).join(' · ')
    const meaning = keep.length
      ? 'New symbols are arranged around locked layers.'
      : plain
        ? single[0][3]
        : assets.length === 2
          ? meanings[i]
          : reason
    ranked.push({
      design: doc,
      title: name,
      details,
      reason: meaning,
      score,
      layout: title,
      focus: { layout: title, field: fields[0], ink, accent },
      main: layers[0],
    })
  }
  ranked.sort((a, b) => b.score - a.score)
  const chosen = new Set()
  const fields = new Set()
  for (const item of [...ranked, ...ranked]) {
    if (chosen.has(item.layout)) continue
    const field = item.focus.field
    if (fields.has(field) && ranked.some((c) => !fields.has(c.focus.field) && !chosen.has(c.layout)))
      continue
    fields.add(field)
    chosen.add(item.layout)
    result.candidates.push(item)
    if (result.candidates.length === 4) break
  }
  if (
    result.candidates.length &&
    motifs.some(
      (m, i) =>
        request.accents[m] &&
        !result.candidates.some((c) =>
          c.design.layers.some((l) => keyOf(l) === assets[i] && l.colors[0] === request.accents[m]),
        ),
    )
  )
    result.warnings.push(
      'Some requested colours were adjusted for contrast or fixed artwork. You can recolour editable layers in Properties.',
    )
  if (!result.candidates.length)
    result.warnings.push('No valid variations. Check locked layers or add another motif.')
  return result
}
export const localDesigner = { interpret, generate }
