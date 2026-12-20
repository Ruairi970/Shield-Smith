import { zipSync, strToU8 } from 'fflate'
import { project } from './model.mjs'

// The book holds independent snapshots. Clearing the autosave history or
// editing a working copy must not change the arms kept in the book.
export async function snapshots(action = 'list', value) {
  const db = await new Promise((resolve, reject) => {
    const request = indexedDB.open('ShieldSmith.armorial', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('houses', { keyPath: 'id' })
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction('houses', action === 'list' ? 'readonly' : 'readwrite')
      const store = tx.objectStore('houses')
      if (action === 'save') store.put(value)
      if (action === 'remove') store.delete(value)
      const all = store.getAll()
      tx.oncomplete = () => resolve(all.result.sort((a, b) => b.when - a.when))
      tx.onabort = () => reject(tx.error)
    })
  } finally {
    db.close()
  }
}

const sayings = [
  [/bell/, ['Let the sleepers hear us', 'We sound the warning', 'The last bell is ours']],
  [/wolf|hound/, ['No trail alone', 'One voice in winter', 'The pack remembers']],
  [/dragon|fire|flame/, ['Embers remember', 'From ash we rise', 'The sky shall burn']],
  [/lion|leopard/, ['The hills answer us', 'Our watch is unbroken', 'Bold before kings']],
  [
    /anchor|ship|wave|fish|shell/,
    ['We bring them home', 'By tide and timber', 'The deep knows our names'],
  ],
  [/castle|tower|wall|key/, ['The gate holds', 'Until the last stone', 'We keep the way']],
  [/tree|rose|leaf|flower/, ['From roots unbroken', 'We outlast the axe', 'Even in winter we grow']],
  [/stag|hart|bear/, ['The wilds are ours', 'Keep to the old paths', 'Beneath the boughs we stand']],
  [
    /falcon|eagle|swan|raven|bird/,
    ['Above the storm', 'Our eyes never close', 'The wind bears witness'],
  ],
  [/sword|axe|spear|blade/, ['Sworn in steel', 'The edge remembers', 'Our oath holds fast']],
  [/star|moon|sun|crescent/, ['We chart the dark', 'Beyond the longest night', 'Our light endures']],
]
export function houseWords(design) {
  const figures = []
  function collect(d, scale = 1) {
    for (const l of d.layers) {
      if (l.hidden) continue
      const area = Math.abs(l.w * l.h) * scale
      if (l.sub) collect(l.sub, area)
      else figures.push({ area, name: l.icon?.name || l.file })
    }
  }
  collect(design)
  const found = new Set()
  for (const f of figures.sort((a, b) => b.area - a.area)) {
    const match = sayings.find(([regex]) => regex.test(f.name.toLowerCase()))
    if (match) found.add(match[1])
  }
  const groups = [...found]
  const options = [0, 1, 2].flatMap((i) => groups.map((list) => list[i]))
  return [...options, 'Our word endures', 'The land remembers', 'Together we stand'].slice(0, 3)
}
export function quotedMotto(text) {
  return text
    .match(
      /\b(?:our words|house words|words|motto)\s*(?:are|is)?\s*[:,-]?\s*["“‘']([^"”\r\n]{1,100}?)["”’'](?=\s|[.,!?]|$)/i,
    )?.[1]
    ?.trim()
}
export function projectBundle(houses, shape) {
  const files = {}
  houses.forEach((d, i) => {
    const name = d.name.replace(/[\u0000-\u001F<>:"/\\|?*]/g, '_').slice(0, 80)
    files[String(i + 1).padStart(2, '0') + ' - ' + name + '.shieldsmith'] = strToU8(
      project(d, { shape }),
    )
  })
  return new Blob([zipSync(files, { level: 4 })], { type: 'application/zip' })
}
