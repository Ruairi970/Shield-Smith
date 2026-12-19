import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { createRequire } from 'node:module'
import { parse, value } from '../src/script.mjs'
import { relative, record, norm } from '../src/catalog.mjs'
const require = createRequire(import.meta.url),
  zip = require('yauzl')
const { join, resolve, basename, dirname } = path
const text = (f) => {
  try {
    return fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, '')
  } catch {
    return ''
  }
}
const list = (f) => {
  try {
    return fs.readdirSync(f, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))
  } catch {
    return []
  }
}
const info = (f) => {
  try {
    return fs.statSync(f)
  } catch {
    return null
  }
}
const exists = (f) => !!info(f)
const unquote = (s) => s?.replaceAll('\\\\', '\\')
const hash = (s) => createHash('sha256').update(s).digest('hex')
export function steamPaths(steam) {
  return [
    steam,
    ...Array.from(
      text(join(steam, 'steamapps', 'libraryfolders.vdf')).matchAll(/"path"\s+"([^"]+)"/gi),
      (m) => unquote(m[1]),
    ),
  ]
}
function registry() {
  if (process.platform !== 'win32') return
  try {
    return execFileSync('reg.exe', ['query', 'HKCU\\Software\\Valve\\Steam', '/v', 'SteamPath'], {
      encoding: 'utf8',
      windowsHide: true,
      timeout: 2500,
    })
      .match(/REG_SZ\s+(.+)/)?.[1]
      .trim()
  } catch {}
}
function descriptor(s) {
  try {
    const b = parse(s)
    const get = (k) => unquote(value(b.find((e) => e.k === k)))
    return {
      name: get('name'),
      remote: get('remote_file_id'),
      target: get('path') || get('archive'),
      replace: b
        .filter((e) => e.k === 'replace_path')
        .map(value)
        .filter(Boolean),
      dependencies:
        b
          .find((e) => e.k === 'dependencies')
          ?.v?.map(value)
          .filter(Boolean) || [],
    }
  } catch {
    return {}
  }
}
export function discover({ docs, steam, chosen = [], log = () => {} }) {
  const content = join(docs, 'Paradox Interactive', 'Crusader Kings III')
  const roots = [
    ...new Set(
      [
        steam,
        process.env.SteamPath,
        registry(),
        ...['ProgramFiles(x86)', 'ProgramFiles'].map(
          (k) => process.env[k] && join(process.env[k], 'Steam'),
        ),
        ...'CDEFGHIJKLMNOPQRSTUVWXYZ'
          .split('')
          .map((d) => process.platform === 'win32' && d + ':/SteamLibrary'),
      ]
        .filter(Boolean)
        .flatMap(steamPaths)
        .map((p) => resolve(p)),
    ),
  ]
  const game = chosen
    .flatMap((p) => [join(p, 'game'), p])
    .concat(roots.map((p) => join(p, 'steamapps/common/Crusader Kings III/game')))
    .find((p) => exists(join(p, 'gfx/coat_of_arms')) && !exists(join(p, 'descriptor.mod')))
  if (game && basename(game).toLowerCase() === 'game') roots.push(resolve(game, '../../../..'))
  let enabled = [],
    playset = ''
  try {
    const list = JSON.parse(text(join(content, 'dlc_load.json'))).enabled_mods
    if (Array.isArray(list)) enabled = list.filter((v) => typeof v === 'string')
  } catch {}
  const dbpath = join(content, 'launcher-v2.sqlite')
  if (exists(dbpath)) {
    let db
    try {
      const { DatabaseSync } = require('node:sqlite')
      db = new DatabaseSync(dbpath, { readOnly: true, enableExtensions: false })
      db.exec('PRAGMA query_only=ON; PRAGMA trusted_schema=OFF;')
      const active = db.prepare('SELECT id,name FROM playsets WHERE isActive = 1').all()
      if (active.length === 1) {
        const mods = db
          .prepare(
            'SELECT m.gameRegistryId AS ref FROM playsets_mods pm JOIN mods m ON pm.modId=m.id WHERE pm.playsetId=? AND pm.enabled=1 ORDER BY pm.position',
          )
          .all(active[0].id)
        if (mods.every((m) => typeof m.ref === 'string')) {
          enabled = mods.map((m) => m.ref)
          playset = active[0].name
        }
      }
    } catch (e) {
      log('Using dlc_load.json. ' + e.message)
    } finally {
      db?.close()
    }
  }
  const sources = [],
    seen = new Set()
  function add(dir, meta = {}, ref = '') {
    if (!dir || !exists(dir)) return
    const key = norm(resolve(dir))
    if (seen.has(key)) return
    seen.add(key)
    const local = descriptor(text(join(dir, 'descriptor.mod')))
    const data = { ...local, ...meta }
    if (local.replace?.length && !meta.replace?.length) data.replace = local.replace
    if (local.dependencies?.length && !meta.dependencies?.length) data.dependencies = local.dependencies
    const order = enabled.findIndex(
      (p) => norm(p) === norm(ref) || (data.remote && p.includes('ugc_' + data.remote + '.mod')),
    )
    sources.push({
      ...data,
      id: hash(key),
      name: data.name || basename(dir),
      root: dir,
      enabled: !!(data.base || data.dlc || order >= 0),
      order,
    })
  }
  if (game) {
    add(game, { name: 'Base game', base: true })
    const dlc = join(game, 'dlc')
    for (const item of list(dlc)) {
      const dir = join(dlc, item.name)
      if (item.isDirectory()) add(dir, { dlc: true })
      else if (item.name.endsWith('.zip')) add(dir, { dlc: true })
    }
  }
  for (const entry of list(join(content, 'mod')).filter((e) => e.name.endsWith('.mod'))) {
    const meta = descriptor(text(join(content, 'mod', entry.name)))
    if (meta.target) add(resolve(content, meta.target), meta, 'mod/' + entry.name)
  }
  for (const dir of [
    ...roots.map((r) => join(r, 'steamapps/workshop/content/1158310')),
    join(content, 'mod'),
  ]) {
    for (const item of list(dir))
      if (item.isDirectory() || item.name.endsWith('.zip')) {
        const root = join(dir, item.name)
        add(root, descriptor(text(join(root, 'descriptor.mod'))), 'mod/ugc_' + item.name + '.mod')
      }
  }
  for (const p of chosen) if (p !== game && join(p, 'game') !== game) add(p)
  sources.sort((a, b) => (a.base ? -3 : a.dlc ? -2 : a.order) - (b.base ? -3 : b.dlc ? -2 : b.order))
  return { sources, playset }
}
function archive(file, callback) {
  return new Promise((ok, fail) =>
    zip.open(file, { lazyEntries: true, autoClose: true }, (err, z) => {
      if (err) return fail(err)
      z.on('error', fail)
        .on('end', ok)
        .on('entry', (e) => {
          if (e.uncompressedSize > 48e6 || !relative(e.fileName)) return z.readEntry()
          const read = () =>
            new Promise((done, reject) =>
              z.openReadStream(e, (err, s) => {
                if (err) return reject(err)
                const chunks = []
                s.on('data', (b) => chunks.push(b))
                  .on('error', reject)
                  .on('end', () => done(Buffer.concat(chunks)))
              }),
            )
          Promise.resolve(callback(e, read)).then(() => z.readEntry(), fail)
        })
      z.readEntry()
    }),
  )
}
export async function index(opts, progress = () => {}, tokens = new Map()) {
  const log = opts.log || (() => {}),
    { sources, playset } = discover(opts)
  let old = {}
  try {
    old = JSON.parse(text(opts.cache))
  } catch {}
  const cache = {}
  for (const src of sources) {
    const files = []
    async function add(file, rel, entry, read) {
      const p = relative(rel)
      if (!p) return
      const stat = info(file)
      if (!stat || (!entry && stat.size > 48e6)) return
      const stamp = hash([file, p, stat.size, stat.mtimeMs, entry?.crc32].join('|'))
      try {
        const rec =
          old[stamp] || record(p, /\.(txt|ya?ml)$/.test(p) ? (await read()).toString('utf8') : '')
        if (!Object.keys(rec).length) return
        cache[stamp] = rec
        if (rec.asset) tokens.set(stamp, { file, entry: entry?.fileName })
        files.push({ p, ...rec, token: stamp, stamp })
      } catch (e) {
        log(file + ' ' + p + ' ' + e.message)
      }
    }
    async function walk(dir, rel = '') {
      for (const e of list(dir)) {
        const f = join(dir, e.name),
          r = rel + '/' + e.name
        if (e.isSymbolicLink()) continue
        if (e.isDirectory()) {
          if (!rel && !/^(common|gfx|locali[zs]ation)$/i.test(e.name)) continue
          if (rel === '/gfx' && !['coat_of_arms', 'interface'].includes(e.name)) continue
          if (rel === '/gfx/interface' && e.name !== 'coat_of_arms') continue
          if (rel === '/common' && !['coat_of_arms', 'named_colors'].includes(e.name)) continue
          if (rel === '/localization' && e.name !== 'english') continue
          await walk(f, r)
        } else if (!rel && e.name.endsWith('.zip')) await scanZip(f)
        else await add(f, r, null, () => fs.readFileSync(f))
      }
    }
    async function scanZip(f) {
      try {
        await archive(f, (e, read) => add(f, e.fileName, e, read))
      } catch (e) {
        log(f + ' ' + e.message)
      }
    }
    if (src.root.endsWith('.zip')) await scanZip(src.root)
    else await walk(src.root)
    src.files = files
    delete src.root
    delete src.target
    progress(src)
  }
  if (opts.cache)
    try {
      fs.writeFileSync(opts.cache + '.new', JSON.stringify(cache))
      fs.renameSync(opts.cache + '.new', opts.cache)
    } catch (e) {
      log(e.message)
    }
  return { sources, playset, tokens }
}
export async function texture(tokens, id) {
  const t = tokens.get(id)
  if (!t) throw Error('Unknown asset')
  if (!t.entry) {
    if (info(t.file)?.size > 48e6) throw Error('Texture too large')
    return fs.promises.readFile(t.file)
  }
  let result
  await archive(t.file, async (e, read) => {
    if (e.fileName === t.entry) result = await read()
  })
  return result
}
