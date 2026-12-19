import { parse, value, writeNode, definitions } from './script.mjs'
import { keyOf, clean, classify, starter, named } from './model.mjs'
export const norm = (s) =>
  s
    .replaceAll('\\', '/')
    .replace(/^\/+|\/+$/g, '')
    .toLowerCase()
export function relative(file) {
  const m = norm(file).match(
    /(?:^|\/)((?:gfx\/(?:coat_of_arms|interface\/coat_of_arms\/frames)|common\/(?:named_colors|coat_of_arms\/coat_of_arms)|locali[sz]ation\/english)\/.+)$/,
  )
  if (!m) return
  const p = m[1]
  if (p.startsWith('local') && !/\.ya?ml$/.test(p)) return
  if (p.startsWith('gfx') && !/\.(dds|png|tga|txt)$/.test(p)) return
  if (p.startsWith('common') && !p.endsWith('.txt')) return
  return p
}
export function record(p, txt) {
  if (p.endsWith('.yml') || p.endsWith('.yaml')) {
    const labels = {}
    for (const m of txt.matchAll(/^\s*([\w.-]+):\d*\s+"([^"]+)"/gm))
      if (/^(?:[ekdcb]_|dynn_|house_|coa_)/i.test(m[1])) labels[m[1]] = m[2]
    return { labels }
  }
  if (p.startsWith('common/named')) {
    const root = parse(txt),
      colors = {}
    for (const node of root[0].k === 'colors' ? root[0].v : root)
      if (node.k) colors[node.k.replaceAll('"', '')] = writeNode({ ...node, k: null })
    return { colors }
  }
  if (p.startsWith('common/')) return { defs: [...definitions(txt)] }
  if (p.endsWith('.txt')) {
    const meta = {}
    for (const node of parse(txt))
      if (node.k && Array.isArray(node.v)) {
        const file = node.k.replaceAll('"', '').toLowerCase()
        const get = (k) => value(node.v.find((e) => e.k === k))
        meta[file] = {
          slots: [1, 2, 3].includes(+get('colors')) ? +get('colors') : undefined,
          category: get('category')?.replaceAll('_', ' '),
        }
      }
    return { meta }
  }
  const kind = p.includes('/patterns/')
    ? 'pattern'
    : p.includes('/colored_emblems/')
      ? 'colored'
      : p.includes('/textured_emblems/')
        ? 'textured'
        : p.includes('/frames/') && p.includes('mask')
          ? 'shape'
          : p.endsWith('coa_mask_texture.dds')
            ? 'cloth'
            : null
  if (!kind) return {}
  const file = p.split('/').pop(),
    id = keyOf({ kind, file })
  return {
    asset: {
      id,
      kind,
      file,
      name: clean(file),
      category: kind === 'pattern' ? 'Patterns' : classify(file),
      slots: kind === 'textured' ? 0 : undefined,
    },
  }
}
export function merge(sources = [], profile = 'current', chosen = []) {
  const included = sources.filter(
    (s) =>
      s.base ||
      profile === 'all' ||
      (profile === 'current' && s.enabled) ||
      (profile === 'custom' && (chosen.includes(s.id) || s.dlc)),
  )
  const paths = new Map(),
    colors = { ...named },
    defs = new Map(),
    meta = {},
    labels = {},
    origins = new Map(),
    messages = []
  for (const source of included) {
    for (const dep of source.dependencies || [])
      if (!included.some((s) => s.name === dep)) messages.push(source.name + ' requires ' + dep + '.')
    for (const dir of source.replace || [])
      for (const key of paths.keys()) if (key.startsWith(norm(dir) + '/')) paths.delete(key)
    for (const f of source.files || []) {
      paths.delete(f.p)
      paths.set(f.p, { ...f, source: source.name })
    }
  }
  for (const f of paths.values()) {
    Object.assign(colors, f.colors)
    Object.assign(meta, f.meta)
    Object.assign(labels, f.labels)
    for (const [key, b] of f.defs || []) {
      defs.set(key, b)
      origins.set(key, f.source)
    }
  }
  const local = sources.some((s) => s.base && s.files.length),
    catalog = new Map()
  if (!local) for (const a of starter) catalog.set(a.id, a)
  for (const f of paths.values())
    if (f.asset) {
      const a = f.asset,
        m = meta[a.file] || {}
      catalog.set(a.id, {
        ...a,
        token: f.token,
        stamp: f.stamp,
        source: f.source,
        category: m.category ? clean(m.category) : a.category,
        slots: a.kind === 'textured' ? 0 : m.slots || a.slots,
      })
    }
  const designs = [...defs.keys()].map((key) => ({
    name: labels[key] || clean(key),
    id: 'design:' + key,
    key,
    source: origins.get(key),
    category: 'Designs',
    kind: 'design',
  }))
  return { catalog, colors, defs, designs, local, messages }
}
