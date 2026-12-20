import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { unzipSync } from 'fflate'
import { PNG } from 'pngjs'
import { examples, design, project, unpack, symbol, stockMap, keyOf } from '../src/model.mjs'
import { merge } from '../src/catalog.mjs'
import { readScript, serialize, resolve, validate } from '../src/script.mjs'
import { decode } from '../src/texture.mjs'
import { index, texture } from '../desktop/discover.mjs'
import { gameFiles, put } from './fixtures.mjs'
import { mosaic, rectangles, imageLayers, designerMask, iconFile } from '../src/icons.mjs'
import { modArchive } from '../src/pack.mjs'
import { localDesigner as designer } from '../src/suggest.mjs'
import { get, save } from '../src/store.mjs'

const story =
  'A northern adventurer discovered a blue dragon. The night sky, ancient magic and distant stars. Midnight blue, silver and pale gold. Elegant, intimidating and recognisable with a dragon and a prominent star.'
const start = examples()[0]
const suggest = (text, doc = start, db = merge(), opts = {}) =>
  designer.generate(designer.interpret(text, doc, db, opts), db, opts)

test('Story brief, assets, palette, distinct validated suggestions and deterministic ranking', () => {
  const { request, candidates } = suggest(story)
  assert.deepEqual(request.motifs, ['dragon', 'star'])
  assert.equal(request.emphasis, 'star')
  assert.equal(candidates.length, 4)
  assert.equal(new Set(candidates.map((c) => serialize(c.design))).size, 4)
  assert.deepEqual(
    candidates.map((c) => serialize(c.design)),
    suggest(story).candidates.map((c) => serialize(c.design)),
  )
  assert.ok(candidates.some((c) => c.design.layers[0].colors[0] === '#215597'))
  assert.ok(candidates.some((c) => c.focus.field === '#121F42' && c.focus.accent === '#FFE2A1'))
  for (const c of candidates) {
    assert.deepEqual(validate(c.design, stockMap).errors, [])
    assert.ok(c.reason)
    assert.ok(readScript(serialize(c.design)).layers.every((l) => stockMap.has(keyOf(l))))
  }
})
test('Exclusions, locked elements, follow-up language and context without explicit symbols', () => {
  const doc = structuredClone(start)
  doc.layers.at(-1).locked = true
  const one = suggest('Seafarers defending a coastal fort, no crowns or stars', doc, merge(), {
    lockBackground: true,
  })
  assert.equal(one.candidates.length, 4)
  for (const { design: d } of one.candidates) {
    assert.deepEqual(d.bg, doc.bg)
    assert.deepEqual(d.layers.at(-1), doc.layers.at(-1))
    assert.ok(d.layers.some((l) => l.file.includes('ship')))
    assert.ok(!d.layers.some((l) => l.file.includes('star') || l.file.includes('crown')))
  }
  const first = suggest(story),
    picked = first.candidates[0]
  const next = suggest('Remove the star and make it minimalist on a red field', picked.design, merge(), {
    previous: { ...first.request, focus: picked.focus },
  })
  assert.ok(next.candidates.length)
  for (const { design: d } of next.candidates) {
    assert.equal(d.layers.length, 1)
    assert.equal(d.layers[0].file, 'ce_dragon.dds')
    assert.equal(d.bg.colors[0], '#982337')
  }
})
test('Custom mod tag retrieval and rejection of unavailable assets, missing motifs and invented IDs', () => {
  const db = merge(),
    id = 'colored:ce_seal_212'
  db.catalog.set(id, {
    id,
    file: 'ce_seal_212.dds',
    kind: 'colored',
    name: 'Seal 212',
    source: 'Northern Isles',
    slots: 2,
  })
  const opts = { tags: { [id]: { tags: 'osprey, wind' } } }
  const result = suggest('A silver osprey', start, db, opts)
  assert.equal(result.candidates[0].design.layers[0].source, 'Northern Isles')
  assert.equal(
    suggest('A silver osprey', start, db, { ...opts, failed: new Set([id]) }).candidates.length,
    0,
  )
  const none = suggest('a phoenix')
  assert.match(none.warnings.join(' '), /phoenix/)
  assert.equal(none.candidates.length, 0)
  assert.equal(
    designer.generate({ ...result.request, assets: ['colored:ce_madeup'] }, db).candidates.length,
    0,
  )
  db.catalog.delete(id)
  assert.equal(designer.generate(result.request, db).candidates.length, 0)
})
function makeBlock() {
  const data = new Uint8Array(16 * 16 * 4)
  for (let y = 0; y < 8; y++)
    for (let x = 0; x < 16; x++) data.set(x < 8 ? [255, 0, 0, 255] : [0, 255, 0, 255], 4 * (16 * y + x))
  const { n, tiles, colors } = mosaic(data, 16, 3)
  const l = symbol('block_02', 0.5, 0.5, 0.8)
  return { ...l, colors, icon: { token: 'abcde12345678901', name: 'Pair', n, tiles } }
}
test('Transparent pixels omitted, neighbouring blocks merged and transforms, masks and depth preserved', () => {
  const l = makeBlock()
  assert.equal(l.icon.tiles.length, 2)
  l.mask = [1]
  l.w = -0.8
  l.h = 0.4
  const d = design('Mark', ['#122233'], 'solid', [l, symbol('star_05')])
  const script = serialize(d)
  assert.ok(!script.includes('data:image'))
  const restored = readScript(script)
  assert.equal(restored.layers.length, 3)
  assert.equal(restored.layers[0].x, 0.7)
  assert.deepEqual(restored.layers[0].mask, [1])
  assert.equal(resolve(restored.layers[0].colors[0]), '#FF0000')
  assert.equal(restored.layers[0].depth, 1)
  l.angle = 90
  assert.equal([...rectangles(l)][0].y, 0.6)
  l.angle = 33
  assert.equal(readScript(serialize(d)).layers.length, 129)
  const bare = new Map(stockMap)
  bare.delete(keyOf(l))
  assert.match(validate(d, bare).errors.join(' '), /Missing/)
  l.hidden = true
  assert.equal(validate(d, bare).errors.length, 0)
  assert.throws(() => mosaic(new Uint8Array(1024), 16, 3))
})
const embed = (colored = false) => {
  const token = colored ? 'a000000000000013' : 'a000000000000012'
  const l = symbol({
    file: iconFile(token, colored),
    source: 'ShieldSmith Icons',
    kind: colored ? 'colored' : 'textured',
    slots: colored ? 3 : 0,
  })
  const picture = new PNG({ width: 256, height: 256 })
  picture.data.set([180, 55, 98, 222, 0, 240, 30, 255, 10, 50, 240, 255])
  if (colored) designerMask(picture.data, ['#FF0000', '#00FF00', '#0000FF'])
  return {
    ...l,
    icon: {
      name: 'test',
      token,
      png: 'data:image/png;base64,' + PNG.sync.write(picture).toString('base64'),
    },
  }
}
const pixels = (l) => PNG.sync.read(Buffer.from(l.icon.png.split(',')[1], 'base64')).data
test('Mixed companion mod can be indexed like a launcher mod and CK3 references resolve to its decoded DDS files', async (t) => {
  const root = mkdtempSync(join(tmpdir(), 'shieldsmith-mod-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const docs = join(root, 'Documents'),
    steam = join(root, 'Steam')
  gameFiles(join(steam, 'steamapps/common/Crusader Kings III/game'))
  const content = join(docs, 'Paradox Interactive/Crusader Kings III')
  const d = design('Emblems', ['#122334'], 'solid', [embed(), embed(true)])
  const images = imageLayers(d)
  assert.equal(images.size, 2)
  assert.deepEqual(
    [...pixels(d.layers[1]).slice(0, 12)],
    [0, 0, 132, 222, 0, 255, 148, 255, 255, 0, 132, 255],
  )
  const { bytes, filename, name } = await modArchive(images, '1.20.1.2', pixels)
  const entries = unzipSync(bytes)
  const outer = filename.replace('.zip', '.mod')
  assert.match(Buffer.from(entries[outer]).toString(), /path="mod\/shieldsmith_\w+"/)
  for (const [file, buf] of Object.entries(entries))
    if (!file.endsWith('/')) put(content, 'mod/' + file, buf)
  put(content, 'dlc_load.json', JSON.stringify({ enabled_mods: ['mod/' + outer] }))
  const scan = await index({ docs, steam, cache: join(root, 'cache.json') })
  const db = merge(scan.sources)
  const reloaded = readScript(serialize(d), undefined, db.defs, db.catalog)
  assert.deepEqual(validate(reloaded, db.catalog, db.colors).errors, [])
  for (const [i, l] of d.layers.entries()) {
    const a = db.catalog.get(keyOf(l))
    assert.equal(a.source, name)
    assert.equal(a.slots, i ? 3 : 0)
    const { data } = decode(await texture(scan.tokens, a.token), a.file)
    assert.ok(Buffer.from(data).equals(pixels(l)))
  }
  d.layers[1].hidden = true
  assert.equal(imageLayers(d).size, 1)
  await assert.rejects(modArchive(images, '1.20"\npath="/tmp"', pixels))
})
test('Projects reject malformed embedded files, unsafe names, invalid tiles and ambiguous IDs', () => {
  const l = embed(),
    d = design('Check', ['#abcdef'], 'solid', [l, makeBlock()])
  assert.deepEqual(unpack(project(d)).design, d)
  const original = l.file
  l.file = '../' + original
  assert.throws(() => unpack(project(d)))
  l.file = original
  const second = structuredClone(l)
  second.icon.name = 'other'
  d.layers.push(second)
  assert.throws(() => unpack(project(d)))
  d.layers.pop()
  d.layers[1].icon.tiles[0][2] = 200
  assert.throws(() => unpack(project(d)))
  d.layers.pop()
  l.icon.png = 'https://example.invalid/image.png'
  assert.throws(() => unpack(project(d)))
})
test('Recent projects share image payloads and rehydrate all versions', () => {
  const storage = new Map()
  Object.defineProperty(globalThis, 'localStorage', {
    value: { getItem: (k) => storage.get(k), setItem: (k, v) => storage.set(k, v) },
    configurable: true,
  })
  try {
    const l = embed()
    const d = design('Initial', ['#123456'], 'solid', [l])
    save(d)
    d.name = 'Adjusted'
    save(d)
    const recent = get('projects', [])
    assert.equal(recent[0].versions[0].d.layers[0].icon.png, l.icon.png)
    assert.equal(storage.get('smith.projects').split(l.icon.png).length, 2)
  } finally {
    delete globalThis.localStorage
  }
})
