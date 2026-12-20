import test from 'node:test'
import assert from 'node:assert/strict'
import { merge } from '../src/catalog.mjs'
import { roll } from '../src/houses.mjs'
import { brief, deterministic } from '../src/create.mjs'
import { branchMarks } from '../src/cadency.mjs'
import { localDesigner } from '../src/suggest.mjs'
import { visible } from '../src/intent.mjs'
import { readScript, serialize, validate } from '../src/script.mjs'
import { design } from '../src/model.mjs'

const db = merge()
function generate(text, opts = {}, parent = design()) {
  const req = localDesigner.interpret(text, parent, db, opts)
  return localDesigner.generate(req, db, opts)
}
function checked(text, opts) {
  const result = generate(text, opts)
  assert.ok(result.candidates.length, text)
  for (const item of result.candidates) roundTrip(item.design)
  return result
}
function roundTrip(d) {
  assert.deepEqual(validate(d, db.catalog, db.colors).errors, [])
  const code = serialize(d)
  assert.equal(serialize(readScript(code)), code)
}

test('A family name, duty, homeland or saying can suggest distinct original arms', () => {
  const result = checked('House Bellwater, keepers of the river crossing')
  const first = result.candidates[0]
  assert.equal(first.design.name, 'House Bellwater')
  assert.equal(first.key, 'House name/tide')
  assert.equal(first.design.layers.at(-1).file, 'ce_bell.dds')
  const crossing = result.candidates.find((c) => c.title === 'A crossing')
  assert.deepEqual(crossing.brief.motifs, ['ship', 'star'])
  assert.ok(result.candidates.some((c) => c.title === 'Homeland'))
  assert.equal(new Set(result.candidates.map((c) => c.code)).size, result.candidates.length)
  const next = generate(
    'One ship under three stars on navy',
    { previous: { ...crossing.brief, focus: crossing.focus } },
    crossing.design,
  )
  assert.ok(next.candidates.length)
  assert.deepEqual(next.request.motifs, ['ship', 'star'])
  assert.equal(next.candidates[0].design.name, 'House Bellwater')
  const other = checked('House Gullhaven, keepers of the river crossing')
  assert.notEqual(other.candidates[0].code, first.code)
  const motto = checked('House Ironbell. Our words are “We wake the sleeping”.')
  assert.ok(
    motto.candidates.some((c) => c.title === 'The summons' && c.brief.motifs.includes('crescent')),
  )
  const woods = checked('House Thornvale, sworn to guard the old forest')
  assert.ok(
    woods.candidates.some(
      (c) => c.title === 'The vow' && c.brief.assets.includes('colored:ce_sword_simple'),
    ),
  )
})

test('Available artwork, player exclusions and explicit symbols outrank a pun on a house name', () => {
  for (const result of [
    checked('House Bellwater, no bells, keepers of the river crossing'),
    checked('House Bellwater, keepers of the river crossing', { failed: new Set(['colored:ce_bell']) }),
    checked('House Bellwater, one black stag on gold'),
  ])
    assert.ok(result.pool.every((c) => !c.design.layers.some((l) => l.file === 'ce_bell.dds')))
  assert.ok(!generate('A house whose people survived the siege').request.house)
  assert.ok(!generate('House Bellwater on pale gold').request.geometry)
})

test('Number and relative position are enforced for every returned group', () => {
  for (const c of checked('One wolf under three stars on blue').pool) {
    const [wolf] = visible(c.roles, 0)
    assert.equal(visible(c.roles, 0).length, 1)
    const stars = visible(c.roles, 1)
    assert.equal(stars.length, 3)
    assert.ok(stars.every((s) => s.box.y < wolf.box.y))
  }
  for (const c of checked('Three silver stars above a black wolf on gold').pool) {
    assert.ok(visible(c.roles, 1).every((s) => s.colour === '#E4E9ED'))
    assert.equal(visible(c.roles, 0)[0].colour, '#1C1D26')
    assert.equal(c.design.bg.colors[0], '#F1BE57')
  }
  assert.ok(!checked('A silver ship above the waves and a guiding star').request.relation.vertical)
  for (const n of [1, 2, 3, 4, 5, 6])
    for (const c of checked(n + ' silver wolves on blue').pool) {
      const wolves = visible(c.roles, 0)
      assert.equal(wolves.length, n)
      assert.ok(wolves.every((r) => r.colour === '#E4E9ED'))
    }
  const halves = checked('One counterchanged stag on green and ivory').candidates[0]
  assert.equal(halves.key, 'counter')
  assert.equal(halves.roles.length, 2)
  assert.equal(visible(halves.roles, 0).length, 1)
})

test('Pose, row, column and inward or outward facing pairs constrain placement', () => {
  const walk = checked('A gold lion passant on crimson')
  assert.ok(walk.warnings.some((m) => m.includes('Passant Guardant')))
  assert.notDeepEqual(walk.request.assets, checked('A gold lion rampant on crimson').request.assets)
  for (const [word, axis] of [
    ['row', 'y'],
    ['column', 'x'],
  ]) {
    for (const c of checked('Three red bells in a ' + word + ' on white').pool) {
      const bells = visible(c.roles, 0)
      assert.equal(bells.length, 3)
      assert.ok(bells.every((b) => Math.abs(b.box[axis] - bells[0].box[axis]) < 0.025))
    }
  }
  for (const [words, flip] of [
    ['facing each other', true],
    ['back to back', false],
  ]) {
    for (const c of checked('Two silver wolves ' + words + ' on blue').pool) {
      const pair = visible(c.roles, 0).sort((a, b) => a.box.x - b.box.x)
      assert.deepEqual(
        pair.map((r) => r.flip),
        [flip, !flip],
      )
    }
  }
})

test('A geometric field can stand alone, change colour and round-trip as regular layers', () => {
  const first = checked('A gold chevron on blue')
  const d = first.candidates[0].design
  assert.deepEqual(d.bg.colors, ['#215597'])
  assert.deepEqual(
    d.layers.map((l) => l.file),
    ['ce_ordinary_chevron_5.dds'],
  )
  assert.deepEqual(d.layers[0].colors, ['#F1BE57'])
  const red = checked('Make the chevron red', { previous: first.request }).candidates[0].design
  assert.deepEqual(red.bg.colors, d.bg.colors)
  assert.equal(red.layers[0].colors[0], '#982337')
  assert.equal(checked('A field of silver with a red bend').candidates[0].key, 'ordinary_bend_dexter_5')
  assert.equal(checked('A bare blue and gold field divided diagonally').candidates[0].key, 'per_bend')
  assert.equal(checked('Per pale').candidates[0].design.layers.length, 0)
  assert.ok(!generate('No chevron on blue').request.geometry)
  assert.equal(
    generate('A gold chevron on blue', { failed: new Set(['colored:ce_ordinary_chevron_5']) }).pool
      .length,
    0,
  )
})

test('Pinning named inks retains a deliberately dark red dragon on black', () => {
  const text = 'A red dragon on black'
  assert.ok(checked(text).candidates[0].adjusted)
  for (const item of checked(text, { exactColours: true }).pool) {
    assert.ok(!item.adjusted)
    assert.equal(item.design.bg.colors[0], '#1C1D26')
    assert.ok(visible(item.roles, 0).every((r) => r.colour === '#982337'))
  }
})

test('All twelve houses retain their original shapes and separate inks when recoloured', () => {
  const colors = (d) => [...new Set([d.bg, ...d.layers].flatMap((l) => l.colors))]
  for (const original of roll) {
    const before = structuredClone(original)
    const results = deterministic.generate(brief(original), db)
    assert.equal(results.length, 6, original.name)
    for (const { design: d, marks } of results) {
      roundTrip(d)
      if (marks.length) continue
      assert.equal(colors(d).length, colors(original).length, original.name)
      const positions = (d) => d.layers.map((l) => [l.file, l.x, l.y, l.w, l.h, l.angle, l.mask])
      assert.deepEqual(positions(d), positions(original))
    }
    assert.deepEqual(original, before)
  }
})

test('Choose a mark from available symbols without changing locked or hidden layers', () => {
  const parent = structuredClone(roll[0])
  parent.layers[0].hidden = true
  parent.layers[1].locked = true
  const mark = 'colored:ce_heart'
  const items = deterministic.generate(brief(parent, { mark, lockBackground: true }), db)
  assert.deepEqual(
    items.map((c) => c.marks.length),
    [2, 3, 1],
  )
  for (const { design: d, marks } of items) {
    assert.deepEqual(d.bg, parent.bg)
    assert.deepEqual(d.layers.slice(0, 2), parent.layers.slice(0, 2))
    assert.ok(d.layers.filter((l) => marks.includes(l.id)).every((l) => l.file === 'ce_heart.dds'))
  }
  assert.ok(!branchMarks(db, new Set([mark])).some((a) => a.id === mark))
})

test('A locked figure counts toward the request and cannot silently replace a pair', () => {
  const parent = structuredClone(roll[0])
  parent.layers[1].locked = true
  const impossible = generate('Two wolves under three stars', {}, parent)
  assert.equal(impossible.pool.length, 0)
  assert.ok(impossible.warnings.some((t) => t.includes('locked')))
  const ok = generate('One wolf under three stars', {}, parent)
  assert.ok(ok.candidates.length)
  for (const item of ok.pool) assert.deepEqual(item.design.layers.at(-1), parent.layers[1])
})

test('Crowded branches reserve a contrasting band only when the block asset is available', () => {
  const parent = roll.find((d) => d.name === 'House Silverflight')
  const branch = (failed) =>
    deterministic.generate(brief(parent), db, { failed }).find((c) => c.marks.length === 2)
  const withBand = branch(new Set())
  assert.equal(withBand.design.layers.filter((l) => l.file === 'ce_block_02.dds').length, 2)
  const without = branch(new Set(['colored:ce_block_02']))
  assert.ok(without.design.layers.every((l) => l.file !== 'ce_block_02.dds'))
  roundTrip(without.design)
})
