import test from 'node:test'
import assert from 'node:assert/strict'
import { merge } from '../src/catalog.mjs'
import { roll, usable } from '../src/houses.mjs'
import { fit, selectArms } from '../src/composition.mjs'
import { contrast } from '../src/livery.mjs'
import { localDesigner } from '../src/suggest.mjs'
import { bounds, design, keyOf, project, unpack } from '../src/model.mjs'
import { readScript, serialize, validate } from '../src/script.mjs'

function suggest(text, options = {}, db = merge(), parent = design()) {
  const q = localDesigner.interpret(text, parent, db, options)
  return localDesigner.generate(q, db, options)
}

test('Every house is an editable project with a distinct stable game script', () => {
  const db = merge()
  assert.equal(roll.length, 12)
  const scripts = new Set()
  for (const d of roll) {
    assert.ok(usable(d, db))
    assert.deepEqual(validate(d, db.catalog).errors, [])
    const text = serialize(d)
    assert.equal(serialize(unpack(project(d)).design), text)
    assert.equal(serialize(readScript(text)), text)
    scripts.add(text)
  }
  assert.equal(scripts.size, roll.length)
  assert.ok(!usable(roll[0], db, new Set(['colored:ce_wolf_passant'])))
  db.catalog.delete('colored:ce_per_fess_indented')
  assert.ok(!usable(roll[1], db))
  assert.ok(usable(roll[2], db))
})

test('Placement centres asymmetric artwork after rotation and reflection', () => {
  const db = merge(),
    a = db.catalog.get('colored:ce_bear_rampant')
  for (const angle of [0, 39, 90, 120, 240]) {
    for (const flip of [true, false]) {
      const layer = fit(a, 0.38, 0.42, 0.33, ['#123456'], flip, angle)
      const box = bounds(layer, db.catalog)
      assert.ok(Math.abs(box.x - 0.38) < 1e-6)
      assert.ok(Math.abs(box.y - 0.42) < 1e-6)
    }
  }
})

test('Distinct styles rank different structures and sets can be browsed without repeats', () => {
  const text = 'A silver ship and star on a navy field'
  const firsts = new Set()
  for (const style of ['sigil', 'ornate', 'minimal', 'classic']) {
    const { pool, candidates } = suggest(text, { style })
    assert.equal(candidates.length, 4)
    assert.equal(new Set(candidates.map((c) => c.key)).size, 4)
    const keys = candidates.map((c) => c.key)
    const next = selectArms(pool.filter((c) => !keys.includes(c.key)))
    if (style !== 'minimal') assert.ok(next.length)
    else assert.ok(candidates.every((c) => c.design.layers.length === 2))
    assert.ok(next.every((c) => !keys.includes(c.key)))
    firsts.add(keys[0])
  }
  assert.equal(firsts.size, 4)
})

test('A requested composition survives parsing and counterchanged halves stay aligned and editable', () => {
  const first = suggest('A red dragon on black')
  const best = first.candidates[0]
  assert.ok(contrast(best.focus.ink, best.focus.field) > 2.6)
  assert.ok(best.adjusted)
  const previous = { ...first.request, focus: best.focus }
  const one = suggest('Use a chevron', { previous }, merge(), best.design)
  assert.deepEqual(one.warnings, [])
  assert.equal(one.candidates[0].key, 'chevron')
  const split = suggest('A counterchanged stag on green and ivory').candidates[0]
  assert.equal(split.key, 'counter')
  const [a, b] = split.design.layers
  assert.ok(a.group && a.group === b.group)
  assert.deepEqual([a.x, a.y, a.w, a.h], [b.x, b.y, b.w, b.h])
  assert.deepEqual(
    readScript(serialize(split.design)).layers.map((l) => l.mask),
    [[1], [2]],
  )
  assert.deepEqual([a.colors[0], b.colors[0]], split.design.bg.colors.slice().reverse())
})

test('A circular arrangement uses three figures and a crescent frames the requested animal', () => {
  const wheel = suggest('A wheel of three red dragons on black')
  assert.deepEqual(wheel.request.motifs, ['dragon'])
  assert.equal(wheel.candidates[0].key, 'wheel')
  assert.deepEqual(
    wheel.candidates[0].design.layers.filter((l) => l.file === 'ce_dragon.dds').map((l) => l.angle),
    [0, 120, 240],
  )
  assert.deepEqual(suggest('A golden wheel').request.motifs, ['wheel'])
  const moon = suggest('A silver falcon and crescent')
  assert.equal(moon.candidates[0].key, 'cradle')
  assert.equal(moon.candidates[0].design.layers.length, 2)
})

test('Unavailable geometry suppresses dependent layouts without losing available subjects', () => {
  const db = merge(),
    failed = new Set(['colored:ce_ordinary_chevron_5', 'colored:ce_circle_mask'])
  db.catalog.delete('colored:ce_per_fess_indented')
  const { pool, candidates } = suggest('A ship on the waves beneath a bright star', { failed }, db)
  assert.equal(candidates.length, 4)
  for (const { key, design: d } of pool) {
    assert.ok(!['chevron', 'tide', 'sunburst', 'seal', 'eclipse'].includes(key))
    assert.ok(d.layers.every((l) => !failed.has(keyOf(l)) && db.catalog.has(keyOf(l))))
    assert.ok(d.layers.some((l) => l.file.includes('ship')))
    assert.ok(d.layers.some((l) => l.file.includes('star')))
  }
})
