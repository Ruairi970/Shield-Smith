// These are optional readings of a story. A player naming a figure takes priority.
const roots = {
  bell: 'bell',
  wolf: 'wolf',
  wolves: 'wolf',
  direwolf: 'wolf',
  hart: 'stag',
  stag: 'stag',
  elk: 'stag',
  bear: 'bear',
  lion: 'lion',
  dragon: 'dragon',
  drake: 'dragon',
  wyrm: 'dragon',
  gryphon: 'griffin',
  griffin: 'griffin',
  oak: 'tree',
  ash: 'tree',
  thorn: 'tree',
  wood: 'tree',
  pine: 'tree',
  tree: 'tree',
  swan: 'swan',
  gull: 'gull',
  eagle: 'eagle',
  hawk: 'falcon',
  falcon: 'falcon',
  raven: 'raven',
  crow: 'raven',
  moon: 'crescent',
  night: 'crescent',
  dawn: 'sun',
  sun: 'sun',
  star: 'star',
  dusk: 'crescent',
  sea: 'ship',
  sail: 'ship',
  mast: 'ship',
  anchor: 'anchor',
  tide: 'anchor',
  haven: 'anchor',
  port: 'ship',
  blade: 'sword',
  sword: 'sword',
  steel: 'sword',
  axe: 'axe',
  crown: 'crown',
  king: 'crown',
  key: 'key',
  spire: 'tower',
  tower: 'tower',
  fort: 'castle',
  keep: 'castle',
  stone: 'tower',
  gate: 'key',
  heart: 'heart',
  rose: 'rose',
  bloom: 'rosette',
  shell: 'escallop',
  horse: 'horse',
  bull: 'bull',
  fish: 'fish',
}
const regions = [
  [
    /\b(river\w*|ferr(?:y|ies|ymen)|ford|drowned|coast\w*|sail\w*|salt|harbou?r\w*|ocean|sea|island\w*|tides?|waves?)\b/,
    'tide',
    'tide',
    'ship',
    'The band of surf marks the waters this house calls home.',
  ],
  [
    /\b(mountain\w*|peaks?|passes|ridge|cliffs?|highlands?|valley|crags?)\b/,
    'iron',
    'chevron',
    'tower',
    'A high ridge recalls the passes held by the family.',
  ],
  [
    /\b(winter|snow\w*|northern?|north|ice|frost\w*|tundra)\b/,
    'winter',
    'counter',
    'wolf',
    'Light and shadow divide the long northern winter.',
  ],
  [
    /\b(forest\w*|woodlands?|woods|groves?|hunters?|orchards?|foresters?)\b/,
    'grove',
    'brocade',
    'tree',
    'The woven field recalls branches growing together.',
  ],
  [
    /\b(desert|dunes?|sands?|sunrise|oasis)\b/,
    'sand',
    'seal',
    'sun',
    'A round seal echoes the sun over the sands.',
  ],
]
const tales = [
  [
    /\b(ferry\w*|ferries|river crossing|ford|pilots?|ferrymen)\b/,
    'ship',
    'star',
    'standard',
    'A crossing',
    'The stars guide the family’s boat through the crossing.',
  ],
  [
    /\b(kept watch|watchers?|sentinels?|guard\w*|wardens?|beacons?|held the|defend\w*)\b/,
    'tower',
    'star',
    'constellation',
    'The watch',
    'Stars above the tower recall a watch kept through the night.',
  ],
  [
    /\b(surviv\w*|endure\w*|rise again|unbroken|stood|siege|rebuilt|burned|ashes)\b/,
    'tree',
    'sun',
    'standard',
    'Rebirth',
    'A tree beneath the sun speaks of new life after ruin.',
  ],
  [
    /\b(rebel\w*|usur\w*|revolt\w*|defied|banished|exile\w*|betray\w*|vengeance)\b/,
    'crown',
    'sword',
    'pierced',
    'A broken oath',
    'A sword crosses a crown in defiance of a ruler.',
  ],
  [
    /\b(vows?|oath\w*|honou?r|sworn|loyal\w*|faithful|promis\w*)\b/,
    'heart',
    'sword',
    'pierced',
    'The vow',
    'Heart and blade bind a promise to its defence.',
  ],
  [
    /\b(heirs?|marriage|twins?|united|alliance|two families|bloodlines?)\b/,
    'griffin',
    'heart',
    'alliance',
    'Union',
    'Two guardians face each other for the joined lines.',
  ],
  [
    /\b(awake\w*|wake|ring|toll\w*|calling|silence|silent|sleep\w*)\b/,
    'bell',
    'crescent',
    'cradle',
    'The summons',
    'A bell above the moon calls the sleepers to rise.',
  ],
  [
    /\b(hidden|secrets?|lore|magic\w*|knowledge|scholars?|keepers of books|wisdom)\b/,
    'key',
    'star',
    'constellation',
    'The secret',
    'A key beneath the stars suggests knowledge held in trust.',
  ],
  [
    /\b(slayers?|slew|slain|hunted|hunts?|conquer\w*|victor\w*)\b/,
    'dragon',
    'sword',
    'pierced',
    'The hunt',
    'A blade across a beast records a dangerous victory.',
  ],
  [
    /\b(navigat\w*|voyag\w*|sailors?|explor\w*|wander\w*|follow the|lost at sea)\b/,
    'ship',
    'star',
    'standard',
    'Wayfinding',
    'The stars tell how the family found its way home.',
  ],
]
export function houseName(text) {
  const named = text.match(/\b(?:house(?:\s+of)?|clan|dynasty)\s+([a-z][a-z'-]{2,40})\b/i)
  if (
    !named ||
    /^(the|was|has|with|from|words|that|who|whose|had|is|for|under|keeps|ruled|founded|built|name|descend\w*|holds|lives|uses|and|wears|should|would|wants|were|bears|studies|rose|worships|colours?|colors?)$/i.test(
      named[1],
    )
  )
    return ''
  return named[1][0].toUpperCase() + named[1].slice(1)
}
export function legends(text, house, available) {
  const seat = text.match(/\b(?:seat(?: is| of)?|keep of|lords? of|from)\s+([a-z]{4,})\b/)?.[1]
  const place = regions.find(([pattern]) => pattern.test(text))
  const [, lineage, layout, local, meaning] = place || []
  const options = []
  function add(label, items, arrangement, reason, priority, region = lineage) {
    const motifs = [...new Set(items.filter((m) => m && available(m).length))]
    if (
      !motifs.length ||
      motifs.length !== items.length ||
      options.some((o) => o.motifs.join() === motifs.join() && o.arrangement === arrangement)
    )
      return
    options.push({ label, motifs, arrangement, reason, region, priority })
  }
  for (const name of [house, seat]) {
    if (!name) continue
    const token = name.toLowerCase()
    const matches = Object.keys(roots)
      .filter((r) => token.startsWith(r) || token.endsWith(r))
      .sort((a, b) => b.length - a.length)
    const figures = [
      ...new Set([...matches.map((r) => roots[r]), token].filter((m) => available(m).length)),
    ]
    if (!figures.length) continue
    const [m, s] = figures
    const title = name === house ? 'House name' : 'Ancestral seat'
    const root = name[0].toUpperCase() + name.slice(1)
    const subject = 'The ' + m + ' echoes the name ' + root
    const reason =
      lineage === 'tide' ? subject + ' and the waves recall the family’s waters.' : subject + '.'
    add(title, [m], layout || 'standard', reason, 8)
    if (s)
      add(
        'Double meaning',
        [m, s],
        'standard',
        'The ' + m + ' and ' + s + ' play on the name ' + root + '.',
        6,
      )
  }
  for (const [pattern, main, side, arrangement, title, why] of tales) {
    if (!pattern.test(text)) continue
    add(title, [main, side], arrangement, why, 6)
  }
  if (place) add('Homeland', [local], layout, meaning, 4)
  if (lineage === 'tide')
    add(
      'Safe harbour',
      ['ship', 'anchor'],
      'harbour',
      'An anchor beneath the ship recalls a haven after a storm.',
      4,
    )
  return options.slice(0, 4)
}
