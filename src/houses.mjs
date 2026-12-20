import { design, stockMap, keyOf, each } from './model.mjs'
import { fit } from './composition.mjs'

// A small roll of original arms. Every stroke here is a regular CK3 layer.
const ebony = '#191824',
  pearl = '#F4E8CA',
  wine = '#7C1930',
  gold = '#F2BD54',
  jade = '#14554D',
  flame = '#CD3932',
  night = '#101B36'
const charge = (id, x, y, d, c, b = c, flip = false, angle = 0) =>
  fit(stockMap.get('colored:ce_' + id), x, y, d, [c, b, c], flip, angle)
const cloth = (id, y, h, c, b = c) => ({ ...charge(id, 0.5, y, 1, c, b), h })
const gem = (x, y, s, c) => ({ ...charge('lozenge', x, y, s, c), w: s * 1.55 })
const star = (x, y, d, c) => charge('star_06', x, y, d, c)
const roundel = (y, d, c) => charge('circle_mask', 0.5, y, d, c)
const house = (name, bg, layers) => design('House ' + name, [bg], '_solid_designer', layers)
const words = {
  Moonholt: 'The night knows our step',
  Saltspire: 'We stand where the sea breaks',
  Gildmere: 'Still waters, steady hearts',
  Thornvale: 'The old paths are ours',
  Emberfall: 'From the last ember',
  Hollowmere: 'Two shores, one oath',
  Ironbloom: 'The blade guards the bloom',
  Sunwake: 'We follow the morning',
  Winterfen: 'The pass holds',
  Goldhollow: 'Our hearts outrank gold',
  Silverflight: 'Above the highest peak',
  Lastlight: 'We keep the final watch',
}
export const roll = [
  house('Moonholt', '#236077', [
    roundel(0.391, 0.522, pearl),
    charge('wolf_passant', 0.5, 0.45, 0.697, ebony, ebony),
    star(0.5, 0.756, 0.14, pearl),
  ]),
  house('Saltspire', night, [
    cloth('block_02', 0.845, 0.31, '#328C91'),
    cloth('per_fess_indented', 0.671, 0.218, night, '#328C91'),
    cloth('block_02', 0.924, 0.152, night),
    cloth('per_fess_indented', 0.782, 0.21, '#328C91', night),
    charge('tower', 0.5, 0.372, 0.484, pearl),
    star(0.222, 0.23, 0.145, gold),
    star(0.778, 0.23, 0.145, gold),
  ]),
  house('Gildmere', wine, [
    cloth('fretty', 0.5, 1, wine, '#9F2B3C'),
    roundel(0.449, 0.659, gold),
    roundel(0.449, 0.617, night),
    charge('swan', 0.5, 0.451, 0.465, pearl, gold),
    gem(0.186, 0.171, 0.119, gold),
    gem(0.814, 0.171, 0.119, gold),
    gem(0.5, 0.832, 0.091, gold),
  ]),
  house('Thornvale', '#ECE1BB', [charge('stag', 0.5, 0.451, 0.667, '#342147', wine)]),
  house('Emberfall', '#241531', [
    ...[0, 120, 240].map((a) =>
      charge(
        'dragon',
        0.5 + 0.19 * Math.sin((a * Math.PI) / 180),
        0.447 - 0.19 * Math.cos((a * Math.PI) / 180),
        0.298,
        flame,
        gold,
        false,
        a,
      ),
    ),
    star(0.5, 0.447, 0.114, gold),
  ]),
  design('House Hollowmere', [jade, pearl], 'vertical_split_01', [
    charge('griffin_rampant', 0.304, 0.406, 0.329, pearl, pearl, true),
    charge('griffin_rampant', 0.696, 0.406, 0.329, jade),
    ...[1, 2].map((mask) => ({
      ...charge('fleur', 0.5, 0.718, 0.195, mask === 1 ? pearl : jade),
      mask: [mask],
    })),
  ]),
  house('Ironbloom', ebony, [
    charge('sword_simple', 0.5, 0.437, 0.691, gold, pearl),
    ...[0.272, 0.728].map((x) => charge('rosetta_06', x, 0.366, 0.194, flame, gold)),
    gem(0.272, 0.54, 0.079, gold),
    gem(0.728, 0.54, 0.079, gold),
  ]),
  house('Sunwake', '#CD7530', [
    roundel(0.411, 0.582, '#F8D375'),
    charge('ship_lymphad', 0.5, 0.409, 0.449, '#241C31', wine),
    cloth('block_02', 0.877, 0.246, '#241C31'),
    cloth('per_fess_indented', 0.784, 0.19, '#CD7530', '#241C31'),
  ]),
  house('Winterfen', '#243D53', [
    cloth('ordinary_chevron_5', 0.495, 0.609, pearl),
    charge('axe', 0.25, 0.241, 0.202, gold, pearl, true, 22),
    charge('axe', 0.75, 0.241, 0.202, gold, pearl, false, -22),
    charge('bear_rampant', 0.5, 0.677, 0.241, gold),
  ]),
  house('Goldhollow', '#241931', [
    cloth('per_bend', 0.5, 1, '#274970', wine),
    cloth('bendlet', 0.5, 1, gold),
    charge('crown', 0.682, 0.274, 0.338, gold, pearl),
    charge('heart', 0.356, 0.616, 0.21, pearl),
  ]),
  house('Silverflight', '#391E4C', [
    cloth('ordinary_saltire_5', 0.5, 1, '#D5CEDD'),
    roundel(0.469, 0.644, '#D5CEDD'),
    roundel(0.469, 0.579, '#391E4C'),
    charge('falcon', 0.5, 0.462, 0.425, pearl, gold),
  ]),
  house('Lastlight', '#14212A', [
    charge('crescent', 0.5, 0.45, 0.625, gold),
    star(0.5, 0.265, 0.204, pearl),
    star(0.245, 0.192, 0.096, gold),
    star(0.755, 0.192, 0.096, gold),
    gem(0.5, 0.754, 0.154, pearl),
  ]),
].map((d, i) => ({ ...d, id: 'sigil-' + i, motto: words[d.name.slice(6)] }))

export function usable(d, db, failed = new Set()) {
  let ok = true
  each(d, (l) => {
    const key = keyOf(l)
    if (!db.catalog.has(key) || failed.has(key) || db.catalog.get(key).source !== l.source) ok = false
  })
  return ok
}
