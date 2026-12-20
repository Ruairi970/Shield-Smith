import { checkIcon, rectangles } from './icons.mjs'
import { uid, clean, keyOf, named, stockMap, clamp } from './model.mjs'
// Keep ordered tokens for lists, duplicate keys, tagged colours and unknown fields.
export function parse(input) {
  if (typeof input !== 'string' || input.length > 32e6) throw Error('size')
  const tokens =
    input.match(/"(?:\\.|[^"\\])*"|#[^\n\r]*|[{}="]|[^\s#{}="]+/g)?.filter((t) => !t.startsWith('#')) ||
    []
  let i = 0
  function block(level) {
    if (level > 64) throw Error('deep')
    const entries = []
    while (i < tokens.length && tokens[i] !== '}') {
      let k = null,
        t = null,
        v = tokens[i++]
      if (tokens[i] === '=') {
        k = v
        i++
        v = tokens[i++]
      }
      if (!v || v === '=' || v === '}' || k === '{' || k === '=' || v === '"' || k === '"')
        throw Error('value')
      if (k && tokens[i] === '{' && v !== '{') {
        t = v
        v = tokens[i++]
      }
      if (v === '{') v = block(level + 1)
      entries.push({ k, t, v })
    }
    if (level && tokens[i++] !== '}') throw Error('brace')
    return entries
  }
  const entries = block(0)
  if (i !== tokens.length || !entries.length) throw Error('syntax')
  return entries
}
export const writeNode = (e) =>
  (e.k ? e.k + ' = ' : '') +
  (e.t ? e.t + ' ' : '') +
  (Array.isArray(e.v) ? '{ ' + e.v.map(writeNode).join(' ') + ' }' : e.v)
export const value = (e) =>
  typeof e?.v === 'string' ? e.v.replace(/^"|"$/g, '').replace(/\\"/g, '"') : undefined
const many = (b, k) => b.filter((e) => e.k === k)
const one = (b, k) => b.findLast((e) => e.k === k)
const str = (b, k) => value(one(b, k))
const number = (b, k, fallback) => {
  let v = one(b, k)
  if (!v) return fallback
  const n = Number(value(v))
  if (!Number.isFinite(n)) throw Error('number')
  return n
}
function vec(b, k, fallback) {
  const e = one(b, k)
  if (!e) return fallback
  if (!Array.isArray(e.v)) throw Error('vector')
  const v = e.v.map((x) => Number(value(x)))
  if (v.some((x) => !Number.isFinite(x)) || (k !== 'mask' && v.length !== 2)) throw Error('vector')
  return v
}
const colourToken = (e) => (e ? writeNode({ ...e, k: null }) : null)
export function colorsOf(b, n) {
  let arr = []
  for (let i = 1; i <= n; i++) if (one(b, 'color' + i)) arr[i - 1] = colourToken(one(b, 'color' + i))
  return Array.from(arr, (c) => c || null)
}
export function hex(nums) {
  return (
    '#' +
    nums
      .map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  )
}
export function resolve(c, table = named, slots = [], depth = 0) {
  if (depth > 6 || !c) return null
  const v = c.replaceAll('"', '').trim()
  if (/^#[\da-f]{6}$/i.test(v)) return v
  if (/^color[1-5]$/.test(v)) return resolve(slots[+v[5] - 1], table, slots, depth + 1)
  if (Object.hasOwn(table, v)) return resolve(table[v], table, slots, depth + 1)
  const m = /^(rgb|hsv|hsv360|hex)\s*\{\s*([^{}]+?)\s*\}$/i.exec(v)
  if (!m) return null
  if (m[1] === 'hex') return /^[\da-f]{6}([\da-f]{2})?$/i.test(m[2]) ? '#' + m[2].slice(0, 6) : null
  let a = m[2].split(/\s+/).map(Number)
  if (a.length !== 3 || !a.every(Number.isFinite)) return null
  if (m[1] === 'rgb') return a.every((x) => x >= 0 && x <= 255) ? hex(a) : null
  let [h, s, l] = a
  if (m[1] === 'hsv360') {
    h /= 360
    s /= 100
    l /= 100
  }
  if ([h, s, l].some((x) => x < 0 || x > 1)) return null
  return hex(
    [5, 3, 1].map((n) => {
      const k = (n + h * 6) % 6
      return 255 * l * (1 - s * Math.max(0, Math.min(k, 4 - k, 1)))
    }),
  )
}
export const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16))
const emblems = ['colored_emblem', 'textured_emblem']
const colourKeys = Array.from({ length: 5 }, (_, i) => 'color' + (i + 1))
function extras(b, keys) {
  return b.filter((e) => !keys.includes(e.k)).map(writeNode)
}
export function definitions(text) {
  const entries = parse(text)
  if (entries.some((e) => ['pattern', 'parent', 'sub', ...emblems].includes(e.k)))
    return new Map([['Imported', entries]])
  return new Map(
    entries
      .filter(
        (e) =>
          e.k &&
          Array.isArray(e.v) &&
          e.v.some((f) => ['pattern', 'parent', 'sub', ...emblems].includes(f.k)),
      )
      .map((e) => [e.k.replaceAll('"', ''), e.v]),
  )
}
function inherit(b, defs, seen = [], implicit) {
  const parent = str(b, 'parent')
  if (parent === 'none') return b
  if (!parent && !implicit) return b
  if (seen.length >= 16 || (parent && seen.includes(parent))) throw Error('loop')
  const raw = parent ? defs.get(parent) : implicit
  if (!raw) return b
  const p = inherit(raw, defs, [...seen, parent])
  const base = p.some((e) => ['pattern', ...emblems, ...colourKeys].includes(e.k))
    ? p
    : many(p, 'sub')[0]?.v || p
  const out = b.filter((e) => !['parent', 'sub'].includes(e.k))
  for (const e of base) {
    if (e.k === 'sub' || e.k === 'instance') continue
    if (emblems.includes(e.k) ? b.some((x) => emblems.includes(x.k)) : one(b, e.k)) continue
    out.push(e)
  }
  const own = many(b, 'sub'),
    inherited = many(p, 'sub')
  if (!own.length && parent) out.push(...inherited)
  else
    own.forEach((s, i) => out.push({ ...s, v: inherit(s.v, defs, [...seen, parent], inherited[i]?.v) }))
  return out
}
export function fromBlock(key, block, defs = new Map(), catalog = stockMap, level = 0) {
  if (level > 6 || !Array.isArray(block)) throw Error('sub')
  const b = inherit(block, defs),
    pattern = str(b, 'pattern')
  const make = (kind, file, colors) => ({
    kind,
    file,
    colors,
    source: catalog.get(keyOf({ kind, file }))?.source,
  })
  const d = {
    id: uid(),
    name: /^coa_rd_dynasty_/.test(key) ? 'Imported dynasty' : clean(key) || key,
    key,
    bg: make('pattern', pattern || 'pattern_solid.dds', colorsOf(b, 5)),
    layers: [],
    extra: extras(b, ['pattern', ...colourKeys, 'instance', ...emblems, 'sub', 'parent']),
  }
  if (str(b, 'parent') && str(b, 'parent') !== 'none') d.parent = str(b, 'parent')
  if (!pattern && !d.bg.colors.length && many(b, 'sub').length && !b.some((e) => emblems.includes(e.k)))
    d.onlySubs = true
  const instances = (block) =>
    many(block, 'instance').length ? many(block, 'instance').map((e) => e.v) : [[]]
  if (!level && one(b, 'instance')) {
    const base = b.filter((e) => e.k !== 'sub')
    return fromBlock(key, [{ k: 'sub', v: base }, ...many(b, 'sub')], defs, catalog, level + 1)
  }
  for (const { k, v } of b) {
    if (![...emblems, 'sub'].includes(k)) continue
    const sub = k === 'sub'
    if (!Array.isArray(v) || (!sub && !str(v, 'texture'))) throw Error('texture')
    for (const inst of instances(v)) {
      const [w, h] = vec(inst, 'scale', [1, 1])
      const [x, y] = sub ? vec(inst, 'offset', [0, 0]) : vec(inst, 'position', [0.5, 0.5])
      const item = sub
        ? {
            kind: 'sub',
            file: '',
            sub: fromBlock(
              str(v, 'parent') || 'Section ' + (d.layers.length + 1),
              v,
              defs,
              catalog,
              level + 1,
            ),
            colors: [],
          }
        : {
            ...make(k.split('_')[0], str(v, 'texture'), colorsOf(v, 3)),
            extra: extras(v, ['texture', 'color1', 'color2', 'color3', 'instance', 'mask']),
          }
      d.layers.push({
        ...item,
        id: uid(),
        x: sub ? x + w / 2 : x,
        y: sub ? y + h / 2 : y,
        w,
        h,
        angle: number(inst, 'rotation', 0),
        mask: sub ? [] : vec(v, 'mask', []),
        depth: number(inst, 'depth', 0),
        ix: extras(inst, ['scale', sub ? 'offset' : 'position', 'rotation', 'depth']),
      })
      if (d.layers.length > 5000) throw Error('count')
    }
  }
  d.layers.sort((a, b) => b.depth - a.depth)
  return d
}
export function readScript(text, key, others = new Map(), catalog = stockMap) {
  const list = definitions(text)
  key = key || list.keys().next().value
  if (!list.has(key)) throw Error('definition')
  return { ...fromBlock(key, list.get(key), new Map([...others, ...list]), catalog), original: text }
}
const num = (n) => Number(n.toFixed(8)).toString()
const pair = (a, b) => '{ ' + num(a) + ' ' + num(b) + ' }'
function printColors(a) {
  return a.flatMap((c, i) =>
    c ? ['color' + (i + 1) + ' = ' + (c.startsWith('#') ? 'rgb { ' + rgb(c).join(' ') + ' }' : c)] : [],
  )
}
const indent = (rows) => rows.map((s) => '    ' + s)
function body(d) {
  const rows = d.onlySubs ? [] : ['pattern = ' + JSON.stringify(d.bg.file), ...printColors(d.bg.colors)]
  rows.push(...(d.extra || []))
  const layers = d.layers.filter((l) => !l.hidden)
  let keep = layers.every((l, i) => Number.isFinite(l.depth) && (!i || l.depth <= layers[i - 1].depth))
  let blocks = 0
  for (const [i, l] of layers.entries()) {
    const depth = num(keep ? l.depth : layers.length - i - 1)
    if (l.icon) checkIcon(l)
    if (l.icon?.tiles) {
      const groups = new Map()
      for (const r of rectangles(l)) {
        if (++blocks > 4000) throw Error('Too many blocks')
        if (!groups.has(r.color)) groups.set(r.color, [])
        groups
          .get(r.color)
          .push(
            'instance = {',
            ...indent([
              'position = ' + pair(r.x, r.y),
              'scale = ' + pair(r.w, r.h),
              ...(r.angle ? ['rotation = ' + num(r.angle)] : []),
              'depth = ' + depth,
            ]),
            '}',
          )
      }
      for (const [color, instances] of groups)
        rows.push(
          'colored_emblem = {',
          ...indent([
            'texture = ' + JSON.stringify(l.file),
            ...printColors([color]),
            ...(l.mask?.length ? ['mask = { ' + l.mask.join(' ') + ' }'] : []),
            ...instances,
          ]),
          '}',
        )
      continue
    }
    const desc = l.sub
      ? body(l.sub)
      : [
          'texture = ' + JSON.stringify(l.file),
          ...printColors(l.colors),
          ...(l.mask?.length ? ['mask = { ' + l.mask.join(' ') + ' }'] : []),
          ...(l.extra || []),
        ]
    const inst = [
      l.sub ? 'offset = ' + pair(l.x - l.w / 2, l.y - l.h / 2) : 'position = ' + pair(l.x, l.y),
      'scale = ' + pair(l.w, l.h),
    ]
    if (l.angle) inst.push('rotation = ' + num(l.angle))
    inst.push('depth = ' + depth, ...(l.ix || []))
    rows.push(
      (l.sub ? 'sub' : l.kind + '_emblem') + ' = {',
      ...indent([...desc, 'instance = {', ...indent(inst), '}']),
      '}',
    )
  }
  return rows
}
export function serialize(d, key = 'coa_rd_dynasty_1') {
  if (!/^[\w.-]+$/.test(key)) throw Error('name')
  return [key + ' = {', ...indent(body(d)), '}'].join('\n') + '\n'
}
export function checkContent(doc, catalog, table = named, failed = new Set(), local = false) {
  const errors = new Set(),
    warnings = new Set(),
    mods = new Map()
  let blocks = 0
  function asset(a, d) {
    if (a.icon?.png) {
      if (failed.has('image:' + a.icon.token)) errors.add('Missing image. Import it again.')
      for (const c of a.colors)
        if (!resolve(c, table, d.bg.colors)) errors.add('Check the colours on your imported icon.')
      return
    }
    if (a.icon?.tiles) {
      for (const _ of rectangles(a)) blocks++
    }
    const match = catalog.get(keyOf(a))
    if (!match || failed.has(keyOf(a)))
      errors.add(
        'Missing ' +
          clean(a.file) +
          (a.source ? ' from ' + a.source : '') +
          '. Locate the content or choose a replacement.',
      )
    else if (
      !match.sample &&
      /\.(dds|tga|png)$/i.test(a.file) &&
      a.file.split(/[\\/]/).pop().toLowerCase() !== match.file.toLowerCase()
    )
      errors.add(
        'The file format of ' + clean(a.file) + ' has changed. Replace it to use the available version.',
      )
    else if (a.source && a.source !== match.source)
      errors.add(
        clean(a.file) +
          ' now comes from ' +
          match.source +
          '. Restore ' +
          a.source +
          ' or replace it to accept this version.',
      )
    else if (match.sample) {
      if (local) errors.add('Could not find ' + clean(a.file) + ' in the selected game content.')
      else
        warnings.add(
          'Using stand-in artwork for base game symbols and patterns. Locate CK3 to check the exact textures.',
        )
    } else if (match.source !== 'Base game') mods.set(match.source, (mods.get(match.source) || 0) + 1)
    for (const c of a.colors)
      if (c && !resolve(c, table, d.bg.colors))
        errors.add('Unknown colour “' + c + '”. Choose a new colour or enable its mod.')
    if (a.extra?.length || a.ix?.length)
      warnings.add('Extra attributes are preserved but may affect the in-game result.')
  }
  function visit(d, level) {
    if (d.parent)
      errors.add('Missing parent design ' + d.parent + '. Load its source and reopen the definition.')
    if (!d.onlySubs) asset(d.bg, d)
    else if (!d.layers.some((l) => !l.hidden)) errors.add('Show a section before exporting.')
    if (d.extra?.length)
      warnings.add('Extra attributes are preserved but may affect the in-game result.')
    for (const l of d.layers) {
      if (l.hidden) {
        warnings.add('Hidden layers are left out of CK3 exports.')
        continue
      }
      if (
        ![l.x, l.y, l.angle, l.w, l.h].every((n) => Number.isFinite(n) && Math.abs(n) < 1e5) ||
        !l.w ||
        !l.h
      )
        errors.add('Check symbol sizes and positions.')
      if (l.mask?.some((i) => ![1, 2, 3].includes(i) || i > (catalog.get(keyOf(d.bg))?.slots || 3)))
        errors.add('A mask refers to an unavailable background area. Update Show on.')
      if (l.sub) {
        warnings.add(
          'The in-game editor may simplify sections. Keep a project copy and check the result after pasting.',
        )
        if (level || l.angle) errors.add('CK3 supports one level of unrotated sections.')
        visit(l.sub, level + 1)
      } else asset(l, d)
    }
  }
  visit(doc, 0)
  if (blocks) {
    warnings.add(
      'Imported artwork uses ' + blocks + ' block instances. Check for gaps and lag after pasting.',
    )
    if (blocks > 4000) errors.add('Over 4,000 blocks. Reduce detail or rotate to a multiple of 90°.')
  }
  for (const [name, n] of mods)
    warnings.add(
      'This design uses ' +
        n +
        ' ' +
        (n === 1 ? 'asset' : 'assets') +
        ' from ' +
        name +
        '. Enable it in CK3.',
    )
  return { errors: [...errors], warnings: [...warnings] }
}
export function validate(doc, ...settings) {
  const result = checkContent(doc, ...settings)
  try {
    const script = serialize(doc)
    if (parse(script).length !== 1) throw Error()
    readScript(script)
  } catch {
    result.errors.push('The design could not be converted. Check the imported definition.')
  }
  return result
}
