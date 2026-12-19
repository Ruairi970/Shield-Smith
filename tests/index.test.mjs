import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { zipSync } from 'fflate'
import { index, texture as bytes } from '../desktop/discover.mjs'
import { merge, record } from '../src/catalog.mjs'
import { decode, tint } from '../src/texture.mjs'
import { gameFiles, texture, put } from './fixtures.mjs'
import { readScript, validate, resolve } from '../src/script.mjs'
import { examples, stockMap } from '../src/model.mjs'
test('Uncompressed DDS, RGB channels, alpha, masks, BC1, invalid data', () => {
  const raw = decode(texture(), 'a.dds')
  assert.deepEqual([...raw.data.slice(0, 4)], [0, 0, 128, 255])
  const palette = [
    [255, 0, 0],
    [0, 255, 0],
    [0, 0, 255],
  ]
  assert.deepEqual(
    [...tint(new Uint8Array([255, 255, 0, 255]), 'pattern', palette).data],
    [0, 255, 0, 255],
  )
  const shaded = tint(new Uint8Array([255, 0, 128, 155]), 'colored', palette)
  assert.deepEqual([...shaded.data], [1, 1, 255, 155])
  assert.equal(tint(new Uint8Array([255, 255, 0, 255]), 'pattern', palette, [1]).data[3], 0)
  assert.throws(() => decode(new Uint8Array([42]), 'broken.dds'))
  let bc = texture(4, 4).subarray(0, 136)
  bc.writeUInt32LE(4, 80)
  bc.write('DXT1', 84)
  bc.writeUInt16LE(0xf800, 128)
  bc.writeUInt16LE(0, 130)
  bc.fill(0, 132)
  assert.deepEqual([...decode(bc, 'bc.dds').data.slice(0, 4)], [255, 0, 0, 255])
})
test('Discovery, second Steam library, DLC zip, Workshop, local mod, load order, overrides, dependencies and cache', async (t) => {
  const root = fs.mkdtempSync(join(tmpdir(), 'shieldsmith-'))
  t.after(() => fs.rmSync(root, { recursive: true, force: true }))
  const docs = join(root, 'Documents'),
    steam = join(root, 'Steam'),
    library = join(root, 'Games'),
    game = join(library, 'steamapps/common/Crusader Kings III/game')
  const content = join(docs, 'Paradox Interactive/Crusader Kings III')
  const archive = join(game, 'dlc/expansion')
  const mod = join(library, 'steamapps/workshop/content/1158310/100')
  put(steam, 'steamapps/libraryfolders.vdf', '"path" "' + library + '"')
  gameFiles(game)
  const file = 'gfx/coat_of_arms/colored_emblems/ce_lion_rampant.dds'
  put(archive, 'art.zip', zipSync({ 'gfx/coat_of_arms/colored_emblems/ce_zip.dds': texture() }))
  put(mod, 'descriptor.mod', 'name="Workshop" remote_file_id="100" dependencies={"Missing"}')
  put(mod, file, texture(24))
  put(mod, 'common/named_colors/default.txt', 'colors={test_mod=rgb { 1 2 3 }}')
  const local = join(content, 'mod', 'local')
  put(
    content,
    'mod/local.mod',
    'name="Local" path="mod/local" replace_path="gfx/coat_of_arms/textured_emblems"',
  )
  put(local, file, texture(36))
  const order = ['mod/local.mod', 'mod/ugc_100.mod']
  const set = (arr) => put(content, 'dlc_load.json', JSON.stringify({ enabled_mods: arr }))
  set(order)
  const opts = { docs, steam, cache: join(root, 'index.json') }
  const scan = await index(opts)
  const db = merge(scan.sources),
    id = 'colored:ce_lion_rampant'
  assert.ok(db.local)
  assert.equal(db.catalog.get(id).source, 'Workshop')
  assert.equal(db.messages.length, 1)
  assert.equal(db.designs[0].name, 'Lionheart')
  assert.equal(resolve('test_mod', db.colors), '#010203')
  assert.ok(!db.catalog.has('textured:te_picture'))
  assert.equal(
    decode(await bytes(scan.tokens, db.catalog.get('colored:ce_zip').token), 'zip.dds').width,
    16,
  )
  const base = merge(scan.sources, 'base')
  assert.equal(base.catalog.get(id).source, 'Base game')
  assert.ok(base.catalog.has('textured:te_picture'))
  const old = db.catalog.get(id).stamp
  set(order.reverse())
  const second = await index(opts)
  assert.equal(merge(second.sources).catalog.get(id).source, 'Local')
  const custom = merge(second.sources, 'custom', [second.sources.find((s) => s.name === 'Workshop').id])
  assert.equal(custom.catalog.get(id).stamp, old)
  put(mod, file, texture(19))
  set(['mod/ugc_100.mod'])
  assert.notEqual(merge((await index(opts)).sources).catalog.get(id).stamp, old)
  fs.renameSync(mod, join(root, 'removed'))
  assert.equal(merge((await index(opts)).sources).catalog.get(id).source, 'Base game')
})
test('Five-digit library and unavailable mod references', () => {
  const files = Array.from({ length: 12000 }, (_, i) => {
    let p = 'gfx/coat_of_arms/colored_emblems/ce_dragon_' + i + '.dds'
    return { p, ...record(p) }
  })
  const db = merge([{ name: 'Dragon pack', id: 'pack', files, enabled: true }])
  assert.ok(db.catalog.size > 12000)
  const d = readScript(
    'a={pattern=pattern_solid.dds color1=blue colored_emblem={texture="ce_dragon_1111.dds"}}',
    null,
    db.defs,
    db.catalog,
  )
  assert.ok(validate(d, db.catalog).warnings.some((s) => s.includes('Dragon pack')))
  assert.ok(validate(d, stockMap).errors.some((s) => s.includes('Dragon pack')))
})
test('Launcher playset and read-only selection with a local launcher database fixture', async (t) => {
  const { DatabaseSync } = await import('node:sqlite')
  const docs = fs.mkdtempSync(join(tmpdir(), 'smith-launcher-'))
  t.after(() => fs.rmSync(docs, { recursive: true, force: true }))
  const dir = join(docs, 'Paradox Interactive/Crusader Kings III')
  put(dir, 'mod/test.mod', 'path="mod/example" name="From playset"')
  put(dir, 'mod/example/gfx/coat_of_arms/colored_emblems/ce_eagle.dds', texture())
  const f = join(dir, 'launcher-v2.sqlite')
  const db = new DatabaseSync(f)
  db.exec(
    "CREATE TABLE playsets(id INTEGER,name TEXT,isActive INTEGER); CREATE TABLE mods(id INTEGER,gameRegistryId TEXT); CREATE TABLE playsets_mods(playsetId INTEGER,modId INTEGER,position INTEGER,enabled INTEGER); INSERT INTO playsets VALUES(1,'Active',1); INSERT INTO mods VALUES(2,'mod/test.mod'); INSERT INTO playsets_mods VALUES(1,2,0,1);",
  )
  db.close()
  const before = fs.readFileSync(f)
  const scanned = await index({ docs })
  assert.equal(scanned.playset, 'Active')
  assert.equal(merge(scanned.sources).catalog.get('colored:ce_eagle').source, 'From playset')
  assert.deepEqual(fs.readFileSync(f), before)
})
test('BC2, BC3 alpha and full red endpoints', () => {
  for (const type of ['DXT3', 'DXT5']) {
    let block = texture(4, 4).subarray(0, 144)
    block.writeUInt32LE(4, 80)
    block.write(type, 84)
    block.fill(0, 128)
    block[128] = 255
    block.writeUInt16LE(0xf800, 136)
    assert.deepEqual([...decode(block, 'test.dds').data.slice(0, 4)], [255, 0, 0, 255])
  }
})
