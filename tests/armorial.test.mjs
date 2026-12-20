import test from 'node:test'
import assert from 'node:assert/strict'
import { unzipSync, strFromU8 } from 'fflate'
import { roll } from '../src/houses.mjs'
import { duplicate, project, unpack, examples } from '../src/model.mjs'
import { quotedMotto, houseWords, projectBundle } from '../src/armorial.mjs'
import { themes, recolour, projectInks, colourMap, visitEditable } from '../src/colours.mjs'
import { combine } from '../src/create.mjs'
import { serialize, validate, readScript } from '../src/script.mjs'
import { merge } from '../src/catalog.mjs'

const db = merge()
test('The twelve house mottos survive project saves and never enter CK3 clipboard text', () => {
  assert.equal(new Set(roll.map((d) => d.motto)).size, 12)
  for (const d of roll) {
    assert.ok(d.motto)
    assert.equal(unpack(project(d)).design.motto, d.motto)
    assert.equal(serialize(d), serialize({ ...d, motto: undefined }))
  }
  for (const motto of [4, {}, 'a'.repeat(101)])
    assert.throws(() => unpack(project({ ...roll[0], motto })))
})
test('Quoted words are retained and suggestions follow the visible figures', () => {
  assert.equal(
    quotedMotto('House Ironbell. Our words are “We wake the sleeping”.'),
    'We wake the sleeping',
  )
  assert.equal(quotedMotto("Motto: 'The people's sword'"), "The people's sword")
  assert.equal(quotedMotto('A house without words'), undefined)
  const d = duplicate(roll[0])
  assert.equal(houseWords(d)[0], 'No trail alone')
  d.layers[1].hidden = true
  assert.equal(houseWords(d)[0], 'We chart the dark')
  assert.ok(houseWords(combine(roll[0], roll[1], 'Left and right')).includes('The gate holds'))
})
test('A collection archive preserves selection order and independent, safely named projects', async () => {
  const d = duplicate(roll[0], '../path/name')
  const bundle = await projectBundle([d, roll[1], d], 'Round')
  const files = unzipSync(new Uint8Array(await bundle.arrayBuffer()))
  assert.equal(Object.keys(files).length, 3)
  for (const [i, [name, bytes]] of Object.entries(files).entries()) {
    assert.ok(!/[\\/]/.test(name))
    const saved = unpack(strFromU8(bytes))
    assert.equal(saved.view.shape, 'Round')
    assert.deepEqual(saved.design, [d, roll[1], d][i])
  }
})
test('Recolouring swaps inks in one pass and preserves colour references and locks', () => {
  const d = examples()[0]
  d.bg.colors = ['blue', 'red']
  d.layers[0].colors = ['color1']
  d.layers[1].colors = ['#143e66']
  d.layers[2].colors = ['red']
  d.layers[2].locked = true
  const before = structuredClone(d)
  const swapped = recolour(d, { '#143E66': '#722116', '#722116': '#143E66' })
  assert.deepEqual(swapped.bg.colors, ['#722116', '#143E66'])
  assert.deepEqual(swapped.layers[0].colors, ['color1'])
  assert.deepEqual(swapped.layers[1].colors, ['#722116'])
  assert.deepEqual(swapped.layers[2], d.layers[2])
  assert.deepEqual(d, before)
  const untouched = recolour(d, { '#143E66': '#143E66' })
  assert.deepEqual(untouched, d)
})
test('The field option includes nested backgrounds and a locked section is never repainted', () => {
  const d = combine(roll[0], roll[1], 'Left and right')
  d.layers[0].locked = true
  const inks = projectInks(d, db.colors, true)
  const changed = recolour(d, colourMap(inks, themes.Wildwood), db.colors, true)
  assert.deepEqual(changed.layers[0], d.layers[0])
  assert.deepEqual(changed.layers[1].sub.bg, d.layers[1].sub.bg)
  assert.notDeepEqual(changed.layers[1].sub.layers, d.layers[1].sub.layers)
  visitEditable(changed, (l) => {
    l.colors = l.colors.map(() => '#FFCC00')
  })
  assert.deepEqual(changed.layers[0], d.layers[0])
  assert.equal(changed.layers[1].sub.bg.colors[0], '#FFCC00')
})
test('All theme and starter combinations preserve shape, order and script compatibility', () => {
  for (const d of roll)
    for (const palette of Object.values(themes)) {
      const keys = projectInks(d, db.colors)
      const map = colourMap(keys, palette)
      assert.equal(new Set(Object.values(map)).size, keys.length)
      const changed = recolour(d, map, db.colors)
      assert.deepEqual(validate(changed, db.catalog, db.colors).errors, [])
      const withoutInk = ({ colors, ...v }) => v
      assert.deepEqual(changed.layers.map(withoutInk), d.layers.map(withoutInk))
      assert.equal(serialize(readScript(serialize(changed))), serialize(changed))
    }
})
