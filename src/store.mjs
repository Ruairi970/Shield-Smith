import { each, examples } from './model.mjs'
export const get = (k, def) => {
  try {
    const data = JSON.parse(localStorage.getItem('smith.' + k))
    if (data?.format === 'image-table') {
      for (const project of data.rows)
        for (const entry of [project, ...project.versions])
          each(entry.d, (l) => {
            if (l.icon?.pngIndex !== undefined) {
              l.icon.png = data.images[l.icon.pngIndex]
              delete l.icon.pngIndex
            }
          })
      return data.rows
    }
    return data ?? def
  } catch {
    return def
  }
}
export const put = (k, v) => localStorage.setItem('smith.' + k, JSON.stringify(v))
export function recover() {
  const current = get('current', null),
    docs = get('projects', [])
  return current?.layers ? current : docs[0]?.d || examples()[0]
}
// Share identical embedded images across local undo snapshots. Downloaded
// projects remain self-contained, independent of this storage format.
function saveRows(rows) {
  const images = [],
    indices = new Map()
  const json = JSON.stringify(rows, (key, value) => {
    if (key !== 'icon' || !value?.png) return value
    const { png, ...fields } = value
    if (!indices.has(png)) {
      indices.set(png, images.length)
      images.push(png)
    }
    return { ...fields, pngIndex: indices.get(png) }
  })
  localStorage.setItem(
    'smith.projects',
    images.length
      ? '{"format":"image-table","rows":' + json + ',"images":' + JSON.stringify(images) + '}'
      : json,
  )
}
export function save(d, thumb) {
  const old = get('projects', []),
    last = old.find((r) => r.d.id === d.id),
    when = Date.now()
  let versions = last?.versions || []
  if (last && JSON.stringify(last.d) !== JSON.stringify(d))
    versions = [{ d: last.d, when: last.when }, ...versions].slice(0, 10)
  const recent = [
    { d, when, thumb: thumb || last?.thumb, versions },
    ...old.filter((r) => r.d.id !== d.id),
  ].slice(0, 20)
  put('current', d)
  try {
    saveRows(recent)
  } catch {
    saveRows(recent.map((r) => ({ ...r, versions: r.versions.slice(0, 2) })).slice(0, 8))
  }
}
export class History {
  constructor(d) {
    this.current = d
    this.past = []
    this.future = []
  }
  commit(d, before = this.current) {
    if (before === d) return
    this.past.push(before)
    if (this.past.length > 140) this.past.shift()
    this.future = []
    this.current = d
  }
  move(redo = false) {
    const from = redo ? this.future : this.past,
      to = redo ? this.past : this.future
    if (from.length) {
      to.push(this.current)
      this.current = from.pop()
    }
    return this.current
  }
}
let db
export async function thumbnail(key, value) {
  try {
    db ??= await new Promise((ok, fail) => {
      let r = indexedDB.open('ShieldSmith.library', 1)
      r.onupgradeneeded = () => r.result.createObjectStore('tiles')
      r.onsuccess = () => ok(r.result)
      r.onerror = fail
    })
    const store = db.transaction('tiles', value ? 'readwrite' : 'readonly').objectStore('tiles')
    if (value) {
      store.put(value, key)
      return
    }
    return await new Promise((ok, fail) => {
      let r = store.get(key)
      r.onsuccess = () => ok(r.result)
      r.onerror = fail
    })
  } catch {}
}
