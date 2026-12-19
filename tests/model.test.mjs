import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  parse,
  definitions,
  serialize,
  readScript,
  fromBlock,
  resolve,
  validate,
} from '../src/script.mjs'
import { examples, design, stockMap, starter, match, keyOf, unpack, project } from '../src/model.mjs'
import { arrange, arrangements, combine, divisions, deterministic, brief } from '../src/create.mjs'
import { History } from '../src/store.mjs'
import { merge } from '../src/catalog.mjs'
const fixture = `# One family, two designs
house_first = {
 pattern = "pattern_vertical_split_01.dds"
 color1 = blue color2 = hsv360 { 120 100 100 } color5 = hex { ffaaccff }
 extra = { t = "a # b" t = 9 { z = 3 } }
 colored_emblem = {
  texture = "ce_eagle.dds" color1 = color2 color2 = rgb { 15 40 50 }
  mask = { 1 2 }
  instance = { position = { .2 .5 } scale = { -.3 .4 } rotation = 25 depth = 2 }
  instance = { position = { .75 .7 } unknown = yes }
 }
 colored_emblem = { texture = ce_swan.dds color1 = yellow }
 textured_emblem = { texture = "te_custom.dds" instance = { scale = { 1 -1 } } }
}
house_second={ parent="house_first" color1=green }
house_third={parent=house_first colored_emblem={texture=ce_star_05.dds}}
`
const round = (d) => readScript(serialize(d))
test('Simple design and commented repeated, masked, coloured and textured instances', () => {
  const first = readScript(fixture)
  assert.equal(first.layers.length, 4)
  assert.equal(first.layers[0].w, -0.3)
  assert.equal(first.layers[0].angle, 25)
  assert.deepEqual(first.layers[0].mask, [1, 2])
  assert.equal(first.layers[3].kind, 'textured')
  assert.equal(round(first).layers.at(-1).h, -1)
  assert.deepEqual(round(first).extra, first.extra)
  assert.deepEqual(round(first).layers[1].ix, ['unknown = yes'])
  assert.equal(serialize(round(first)), serialize(first))
  assert.equal(round(design()).bg.colors[0], 'rgb { 25 57 105 }')
})
test('Parents fall back per field and replace the complete emblem list', () => {
  const child = readScript(fixture, 'house_second')
  assert.equal(child.layers.length, 4)
  assert.equal(child.bg.colors[0], 'green')
  assert.equal(child.bg.colors[1], 'hsv360 { 120 100 100 }')
  assert.equal(readScript(fixture, 'house_third').layers.length, 1)
  assert.throws(() => readScript('a={parent=b} b={parent=a}'))
})
test('Subs and repeated root instances retain offsets and remain editable', () => {
  const d = readScript(
    fixture +
      'quarter={sub={parent=house_second instance={scale={.5 .5} offset={0 0}} instance={scale={.5 .5} offset={.5 .5}}}}',
    'quarter',
  )
  assert.equal(d.layers[0].sub.layers.length, 4)
  assert.equal(d.layers[1].x, 0.75)
  assert.equal(serialize(round(d)), serialize(d))
  const root = readScript(
    'a={pattern=pattern_solid.dds instance={offset={0 0}} instance={offset={0 .5}}}',
  )
  assert.equal(root.layers.length, 2)
})
test('Custom colours, slot references and unsupported names', () => {
  assert.equal(resolve('color2', {}, ['red', 'rgb { 11 0 255 }']), '#0B00FF')
  assert.equal(resolve('hsv { 0.5 1 1 }'), '#00FFFF')
  assert.equal(resolve('hsv360 { 240 100 100 }'), '#0000FF')
  assert.equal(resolve('hex { a3ddef00 }'), '#a3ddef')
  assert.equal(resolve('unknown'), null)
  assert.equal(resolve('rgb { 0 0 400 }'), null)
})
test('Malformed input and incompatible projects are rejected', () => {
  for (const s of [
    '',
    'x={',
    'x={a=}',
    'x={pattern="unterminated}',
    '}',
    'x={color1=red}',
    'b={pattern=p colored_emblem={texture=a instance={scale={foo 3}}}}',
  ])
    assert.throws(() => readScript(s))
  assert.throws(() => unpack('{"app":"ShieldSmith","version":98}'))
})
test('Portable project and examples preserve edit state', () => {
  for (const d of examples()) {
    d.layers[0].locked = true
    d.layers[0].hidden = true
    d.layers[0].group = 'g'
    assert.deepEqual(unpack(project(d)).design, d)
    const out = serialize(d)
    assert.doesNotMatch(out, /locked|hidden|group/)
    assert.equal(round(d).layers.length, d.layers.length - 1)
  }
})
test('Missing textures, dependencies, wrong sources, unrecognised colours, masks and invalid transforms stop export', () => {
  const d = examples()[0],
    check = () => validate(d, stockMap).errors.length
  assert.equal(check(), 0)
  d.layers[0].source = 'Lost mod'
  assert.ok(check())
  d.layers[0].source = 'Base game'
  d.layers[0].w = 0
  assert.ok(check())
  d.layers[0].w = 1
  d.layers[0].mask = [3]
  assert.ok(check())
  d.layers[0].mask = []
  d.bg.colors[0] = 'plum'
  assert.ok(check())
  const x = readScript(fixture)
  assert.ok(validate(x, stockMap).errors.some((s) => s.includes('Custom')))
  assert.equal(validate(readScript('a={parent=missing}'), stockMap).errors.length, 1)
})
test('Deterministic cadets lock individual elements and validate real references', () => {
  const parent = examples()[0]
  parent.layers[0].locked = true
  const data = deterministic.generate(brief(parent), merge())
  assert.ok(data.length >= 4)
  for (const c of data) {
    assert.equal(validate(c.design, stockMap).errors.length, 0)
    assert.deepEqual(c.design.layers[0], parent.layers[0])
  }
})
test('All arrangements and divisions round-trip', () => {
  for (const name of arrangements) {
    const d = examples()[0]
    d.layers = arrange(d.layers[3], name)
    assert.ok(d.layers.length > 1)
    assert.equal(serialize(round(d)), serialize(d))
  }
  for (const mode of divisions) {
    let d = combine(examples()[0], examples()[1], mode)
    assert.equal(validate(d, stockMap).errors.length, 0)
    assert.equal(serialize(round(d)), serialize(d))
  }
})
test('Search expands synonyms and respects tags', () => {
  for (const s of ['night', 'direwolf', 'blade', 'castle', 'dragon'])
    assert.ok(starter.some((a) => match(a, s)))
  assert.ok(match(starter[0], 'personal', 'personal'))
})
test('Undo, redo and divergent history', () => {
  const [a, b, c] = examples(),
    h = new History(a)
  h.commit(b)
  assert.equal(h.move(), a)
  assert.equal(h.move(true), b)
  h.move()
  h.commit(c)
  assert.equal(h.move(true), c)
})
