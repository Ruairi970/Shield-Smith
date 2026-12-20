import test from 'node:test'
import assert from 'node:assert/strict'
import { decode, tint } from '../src/texture.mjs'
import { merge, record } from '../src/catalog.mjs'
import { previewFor, previewDetails, clothKey, differenceMap } from '../src/preview.mjs'

test('TGA supports all four origins, run and raw packets, and nonopaque alpha', () => {
  const pixels = [
    [255, 0, 0, 8],
    [0, 255, 0, 16],
    [0, 0, 255, 32],
    [255, 255, 255, 64],
  ]
  for (const flags of [0, 16, 32, 48]) {
    const header = new Uint8Array(18)
    header[2] = 2
    header[12] = header[14] = 2
    header[16] = 32
    header[17] = flags | 8
    const order = [0, 1, 2, 3].map((i) => i ^ (flags & 16 ? 1 : 0) ^ (flags & 32 ? 0 : 2))
    const bytes = order.flatMap((i) => {
      const [r, g, b, a] = pixels[i]
      return [b, g, r, a]
    })
    assert.deepEqual([...decode([...header, ...bytes], 'ARMS.TGA').data], pixels.flat())
  }
  const h = new Uint8Array(18)
  h[2] = 10
  h[12] = 4
  h[14] = 1
  h[16] = 24
  const payload = [...h, 129, 3, 2, 1, 1, 6, 5, 4, 9, 8, 7]
  assert.deepEqual(
    [...decode(payload, 'rle.tga').data],
    [1, 2, 3, 255, 1, 2, 3, 255, 4, 5, 6, 255, 7, 8, 9, 255],
  )
  assert.throws(() => decode(payload.slice(0, -1), 'bad.tga'), /packet/)
  assert.throws(() => decode([...h, 132, 0, 0, 0], 'overflow.tga'), /packet/)
})
test('Pattern weights survive zero alpha and masks isolate each field', () => {
  const raw = Uint8Array.from([255, 0, 0, 0, 255, 255, 0, 0, 255, 255, 255, 0, 0, 0, 0, 0])
  const inks = [
    [10, 20, 30],
    [45, 60, 22],
    [255, 80, 40],
  ]
  assert.deepEqual(
    [...tint(raw, 'pattern', inks).data],
    [10, 20, 30, 255, 45, 60, 22, 255, 255, 80, 40, 255, 128, 128, 128, 255],
  )
  for (const mask of [[1], [2], [3], [1, 3]]) {
    const a = tint(raw, 'pattern', inks, mask).data.filter((_, i) => i % 4 === 3)
    assert.deepEqual(
      [...a],
      [1, 2, 3, 4].map((i) => (mask.includes(i) ? 255 : 0)),
    )
  }
})
test('Game preview chooses the linked dynasty mask unless explicitly changed', () => {
  const files = [
    'gfx/interface/coat_of_arms/frames/dynasty_mask.dds',
    'gfx/coat_of_arms/coa_mask_texture.dds',
  ].map((p) => ({ p, ...record(p, '') }))
  const db = merge([{ base: true, name: 'Base game', files }])
  const view = { shape: 'Round' }
  assert.deepEqual(previewFor(view, merge()), { game: false, flat: false, shape: 'Round' })
  assert.deepEqual(previewFor(view, db), { game: true, flat: false, shape: 'shape:dynasty_mask' })
  assert.equal(previewFor({ ...view, gameShape: 'Iberian' }, db).shape, 'Iberian')
  assert.equal(previewFor({ ...view, game: false }, db).shape, 'Round')
  assert.equal(previewFor({ ...view, flat: true }, db).game, false)
  assert.equal(previewFor({ game: true, gameShape: 'shape:missing' }, merge()).shape, 'Heater')
  const failed = new Set([clothKey, 'shape:dynasty_mask'])
  assert.match(previewDetails(db, failed, 'shape:dynasty_mask').label, /Built-in shape · No cloth/)
})

test('Difference map compares only overlapping opaque artwork', () => {
  const a = Uint8ClampedArray.from([10, 20, 30, 255, 0, 0, 0, 127, 5, 5, 5, 255])
  const b = Uint8ClampedArray.from([10, 26, 39, 255, 255, 255, 255, 255, 0, 0, 0, 0])
  const { mean, map } = differenceMap(a, b)
  assert.equal(mean, 5)
  assert.equal(map[3], 255)
  assert.equal(map[7], 0)
  assert.equal(map[11], 0)
  assert.equal(differenceMap(a, a).mean, 0)
  assert.equal(differenceMap(a, new Uint8Array(a.length)).mean, null)
})
