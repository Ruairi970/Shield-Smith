import { houseName, legends } from './legend.mjs'
import { recordIntent, choosePose, relation, readGeometry } from './intent.mjs'
import { brief } from './create.mjs'
import { keyOf } from './model.mjs'
import { resolve } from './script.mjs'
import { generate } from './composition.mjs'
import { lineage } from './livery.mjs'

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
  ivory: '#F4E8CA',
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
  wyrm: 'dragon',
  wyrms: 'dragon',
  direwolves: 'wolf',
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
  crescentmoon: 'crescent',
  moon: 'crescent',
  crescents: 'crescent',
  gryphon: 'griffin',
  gryffin: 'griffin',
  crosses: 'cross',
  axes: 'axe',
  eagles: 'eagle',
  crowns: 'crown',
  crowned: 'crown',
}
const known =
  'lion wolf stag bear boar eagle raven falcon hawk owl horse swan dolphin fish stag snake serpent dragon wyvern griffin phoenix unicorn kraken cat hound fox tiger bat bull leopard stag sun star crescent rose rosette lily tree flower fleur sword axe hammer spear bow arrow crown anchor ship cross tower castle mountain shield heart key chalice wheel shell bell book anvil bridge oak'.split(
    ' ',
  )
const ignore = new Set(
  'standing walking rearing statant displayed the an a our my by our in under no more big primary chief new on or of from fire with for one house field background left right plain small dark ancient northern royal first second head top double single rampant guardant simple family do use and black red gold green blue male old pattern border circle shield magic'.split(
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
      a.geometry ||
      a.block ||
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
      if (
        [
          'ordinary',
          'pale',
          'per',
          'bend',
          'bendlet',
          'chevron',
          'saltire',
          'fretty',
          'pile',
          'pall',
          'dexter',
          'chief',
          'split',
          'three',
          'solid',
          'block',
          'chevronels',
          'mask',
          'crossed',
          'passant',
        ].includes(key)
      )
        continue
      if (key.length < 3 || ignore.has(key) || Object.hasOwn(paint, key)) continue
      if (!index.has(key)) index.set(key, [])
      index.get(key).push(a)
    }
  }
  return index
}
const easy = /\b(only|alone|single|simple|minimal\w*|restrained|clean)\b/
const prominent = /\b(prominent|large|larger|bigger|emphasi\w*|dominant)\b/

// The interpretation step can be replaced independently. Plans only store identifiers.
// Optional revisions inherit the selected design's colours and motifs.
export function interpret(
  text,
  parent,
  db,
  {
    tags = {},
    failed = new Set(),
    lockBackground = false,
    previous,
    style,
    shape,
    exactColours = false,
  } = {},
) {
  const description = text.trim().toLowerCase().slice(0, 2400).replaceAll('-', ' ')
  const house = houseName(text) || previous?.house
  const intents = structuredClone(previous?.intents || {})
  const mentions = []
  const look = /\b(ornate|intricate|elaborate|richly|decorated|opulent)\b/.test(description)
    ? 'ornate'
    : /\b(minimal\w*|plain|unadorned)\b/.test(description)
      ? 'minimal'
      : /\b(classic\w*|traditional|medieval)\b/.test(description)
        ? 'classic'
        : style || previous?.style || 'sigil'
  const arrangement = [
    [/\b(in a wheel|wheel of|threefold|whirl|circle of|circling)\b/, 'wheel'],
    [/\b(moonrise|rising moon|full moon)\b/, 'moonrise'],
    [/\b(tide|waves|surf|coast)\b/, 'tide'],
    [/\b(pierc\w*|impal\w*|through|across|crossing)\b/, 'pierced'],
    [/\b(crowned|wearing a crown)\b/, 'crowned'],
    [/\b(counterchang\w*|reverse colours|split in two)\b/, 'counter'],
    [/\b(chevron|mountain\w*|peak\w*)\b/, 'chevron'],
    [/\b(chief|upper band)\b/, 'chief'],
    [/\b(mirrored|twins?|facing each other)\b/, 'alliance'],
    [/\b(diagonal|bend)\b/, 'bend'],
    [/\b(halo|seal|roundel)\b/, 'seal'],
    [/\b(constellation\w*)\b/, 'constellation'],
    [/\b(saltire)\b/, 'sunburst'],
    [/\b(lattice|woven|fretty)\b/, 'brocade'],
    [/\b(three|trio)\b/, 'three'],
  ].find(([pattern]) => {
    const match = description.match(pattern)
    return match && !negative(description, match.index)
  })?.[1]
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
    // A wheel may be the subject itself, or describe a circular arrangement.
    if (key === 'wheel' && arrangement === 'wheel') continue
    if (key === 'mountain' && arrangement === 'chevron' && !index.has(key)) continue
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
    mentions.push([key, m.index])
    recordIntent(intents, key, before, after)
    const c = [...before.matchAll(colorPattern)].at(-1)
    const afterColor = after.match(/^\s+(?:in|to|is)\s+([a-z]+(?: [a-z]+)?)/)?.[1]
    if (
      c &&
      /^(?:\s+(?:walking|rearing|standing|rampant|passant|guardant))*\s+$/.test(
        before.slice(c.index + c[0].length),
      )
    )
      accents[key] = paint[c[0]]
    const inheritedTint = after.match(
      /^\s+(?:but )?(?:changed?|changing|make) (?:its |the )?colou?r (?:to )?([a-z]+(?: [a-z]+)?)/,
    )?.[1]
    const tint =
      (inheritedTint && (paint[inheritedTint] || paint[inheritedTint.split(' ')[0]])) ||
      (afterColor && (paint[afterColor] || paint[afterColor.split(' ')[0]]))
    if (tint) accents[key] = tint
    if (
      prominent.test(before.split(/\s+/).slice(-3).join(' ')) ||
      /^\s+(?:more )?(?:prominent|larger|bigger)\b/.test(after)
    )
      emphasis = key
  }
  const available = (key) =>
    (index.get(key) || []).filter((a) => ![...exclude].some((x) => index.get(x)?.includes(a)))
  const missing = uniq(explicit.filter((k) => !exclude.has(k) && !available(k).length))
  const layout = relation(description, mentions, previous?.relation)
  if (layout.facing && explicit[0]) intents[explicit[0]].count ??= 2
  let geometry
  if (!explicit.length && (!previous || previous.geometry)) {
    const oldShape = previous?.geometry
    geometry = readGeometry(description, requested, field, negative, oldShape)
    if (oldShape && !geometry)
      geometry = {
        ...oldShape,
        ground: field || oldShape.ground,
        ink: requested.find((c) => c !== field) || oldShape.ink,
      }
  }
  const readings =
    !explicit.length && !previous && !geometry ? legends(description, house, available) : []
  const reading = readings[0]
  const inferred = cues.flatMap((t) => t[2])
  const old = previous?.motifs || []
  let motifs = uniq([...old, ...explicit]).filter((k) => !exclude.has(k) && available(k).length)
  if (reading) motifs = reading.motifs.slice()
  else if (!motifs.length && !explicit.length && !previous && !geometry)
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
  // Prefer the beast or building as the principal charge when a small attribute is named first.
  if (
    motifs.length >= 2 &&
    ['crown', 'star', 'crescent', 'sun', 'heart', 'sword', 'key'].includes(motifs[0]) &&
    !['crown', 'star', 'crescent', 'sun', 'heart', 'sword', 'key'].includes(motifs[1])
  ) {
    ;[motifs[0], motifs[1]] = [motifs[1], motifs[0]]
  }
  const warning = []
  if (
    parent.layers.some(
      (l) =>
        l.locked && !l.hidden && [...exclude].some((k) => index.get(k)?.some((a) => a.id === keyOf(l))),
    )
  )
    warning.push('A locked symbol conflicts with an exclusion. Unlock it to remove it.')
  if (previous && !geometry && !motifs.length) warning.push('Keep at least one motif or add a new one.')
  if (
    previous &&
    !matched.size &&
    !arrangement &&
    look === previous.style &&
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
  const chooseAsset = (k) => {
    const list = available(k)
    const posed = choosePose(k, list, intents[k]?.pose, warning)
    if (posed) return posed.id
    const prior = previous?.assets[old.indexOf(k)]
    const swap = description.includes('different ' + k) || description.includes('another ' + k)
    if (prior && !swap && list.some((a) => a.id === prior)) return prior
    if (swap && list.length === 1) warning.push('Only one ' + k + ' is available.')
    const prefer = list.find(
      (a) => a.id !== prior && words(a.name).map(canonical).includes(k) && words(a.name).length === 1,
    )
    return (prefer || list.find((a) => a.id !== prior) || list[0]).id
  }
  const assets = motifs.map(chooseAsset)
  const palette = theme?.[3] || ['#193969', '#F1BE57', '#F0E8DB']
  const related = /\b(parent|ancestr\w*|inherited|resemble)\b/.test(description)
  const inherited = related ? parent.bg.colors.map((c) => resolve(c, db.colors)).filter(Boolean) : []
  const past = previous?.colors || []
  const preferred = uniq([field, ...requested, ...inherited, ...(previous?.preferred || [])]).filter(
    (c) => c && !prohibited.has(c),
  )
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
    house,
    intents,
    relation: layout,
    geometry,
    reading,
    exactColours,
    alternatives: readings
      .slice(1)
      .map((option) => ({ ...option, assets: option.motifs.map(chooseAsset) })),
    motifs,
    assets,
    preferred,
    style: look,
    lineage: reading?.region || lineage(description, previous?.lineage),
    arrangement: reading?.arrangement || arrangement,
    round: shape === 'Round',
    single: intents[motifs[0]]?.count === 1 || /\b(alone|only)\b/.test(description),
    triple: intents[motifs[0]]?.count === 3,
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
      look === 'minimal' ||
      (look !== 'ornate' && /\b(only|alone|simple|minimal\w*|restrained|clean)\b/.test(description)),
    dark: /\b(darker|darken|grim)\b/.test(description),
    alternate: /\b(change|different|new)\b.*\b(field|background)\b/.test(description),
    focus: previous?.focus,
  })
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
  const idea = association[req.story]
  req.symbolism = idea && motifs.some((m) => words(idea).includes(m)) ? idea : ''
  return req
}

export const localDesigner = { interpret, generate }
