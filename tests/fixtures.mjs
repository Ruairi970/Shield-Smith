import fs from 'node:fs'
import path from 'node:path'
export function texture(
  w = 16,
  h = 16,
  pixel = (x, y) => [x < w / 2 ? 0 : 255, y < h / 2 ? 0 : 255, 128, 255],
) {
  let data = Buffer.alloc(128 + 4 * w * h)
  data.write('DDS ')
  for (const [offset, n] of [
    [4, 124],
    [8, 4103 + 8],
    [12, h],
    [16, w],
    [20, w * 4],
    [76, 32],
    [80, 65],
    [88, 32],
    [92, 0xff0000],
    [96, 0xff00],
    [100, 255],
    [104, 0xff000000],
    [108, 4096],
  ])
    data.writeUInt32LE(n, offset)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const [r, g, b, a] = pixel(x, y)
      data.set([b, g, r, a], 128 + 4 * (y * w + x))
    }
  return data
}
export function put(dir, file, data) {
  const p = path.join(dir, file)
  fs.mkdirSync(path.dirname(p), { recursive: true })
  fs.writeFileSync(p, data)
  return p
}
export function gameFiles(game) {
  put(
    game,
    'gfx/coat_of_arms/patterns/pattern_vertical_split_01.dds',
    texture(32, 32, (x) => [255, x < 16 ? 0 : 255, 0, 255]),
  )
  put(
    game,
    'gfx/coat_of_arms/patterns/pattern_solid.dds',
    texture(8, 8, () => [255, 0, 0, 255]),
  )
  put(game, 'gfx/coat_of_arms/colored_emblems/ce_lion_rampant.dds', texture())
  put(game, 'gfx/coat_of_arms/colored_emblems/ce_star_06.dds', texture())
  put(game, 'gfx/coat_of_arms/colored_emblems/ce_faulty.dds', Buffer.from('bad data'))
  put(game, 'gfx/coat_of_arms/textured_emblems/te_picture.dds', texture())
  put(game, 'common/named_colors/default.txt', 'colors={ test_color = rgb { 10 20 30 } }')
  put(
    game,
    'common/coat_of_arms/coat_of_arms/houses.txt',
    'house_first = { pattern="pattern_solid.dds" color1=test_color }',
  )
  put(game, 'localization/english/houses_l_english.yml', 'l_english:\n house_first:0 "Lionheart"')
}
