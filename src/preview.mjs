// A project keeps independent presentation and game outlines. An automatic
// choice is resolved again whenever the player changes the active playset.
export const clothKey = 'cloth:coa_mask_texture'
export const paths = {
  Heater: 'M 78 57 Q 500 39 922 57 L 922 348 C 922 661 768 835 500 962 C 232 835 78 661 78 348 Z',
  French: 'M78 55H922V695 Q922 880 660 880 Q530 880 500 965 Q470 880 340 880 Q78 880 78 695Z',
  Iberian: 'M78 55H922V536 A422 422 0 0 1 78 536Z',
  Round: 'M500 48A452 452 0 1 1 499.9 48Z',
  Kite: 'M500 36C920 36 960 230 889 460Q805 735 500 972Q195 735 111 460C40 230 80 36 500 36Z',
}
export const shapes = Object.keys(paths)
const dynasty = 'shape:dynasty_mask'
export function previewFor(view, db) {
  const game = !view.flat && (typeof view.game === 'boolean' ? view.game : db.local)
  const installed = (id) => db.catalog.get(id)?.kind === 'shape'
  const shape = game ? (view.gameShape ?? (installed(dynasty) ? dynasty : view.shape)) : view.shape
  return {
    game,
    shape: shapes.includes(shape) || installed(shape) ? shape : 'Heater',
    flat: !!view.flat,
  }
}

export function previewDetails(db, failed, shape) {
  const mask = db.catalog.get(shape)
  const texture = db.catalog.get(clothKey)
  const frame = mask && !failed.has(shape)
  const cloth = texture && !failed.has(clothKey)
  return {
    frame: frame ? mask.name : (mask ? 'Heater' : shape) + ' · built-in',
    cloth: cloth ? texture.name : 'Unavailable',
    label: !db.local
      ? 'Starter art · Link CK3'
      : !frame && !cloth
        ? 'Built-in shape · No cloth'
        : !frame
          ? 'Built-in shape'
          : !cloth
            ? 'No cloth texture'
            : 'Game assets',
  }
}

// Compare only the overlapping, mostly opaque part of the two images.
// Measure before colouring the map. Measured values are sRGB byte differences.
export function differenceMap(preview, reference) {
  let sum = 0,
    pixels = 0
  const map = new Uint8ClampedArray(preview.length)
  for (let i = 0; i < map.length; i += 4) {
    if (preview[i + 3] < 128 || reference[i + 3] < 128) continue
    const e =
      (Math.abs(preview[i] - reference[i]) +
        Math.abs(preview[i + 1] - reference[i + 1]) +
        Math.abs(preview[i + 2] - reference[i + 2])) /
      3
    sum += e
    pixels++
    // Navy to amber to ivory. Emphasise small differences.
    const t = Math.sqrt(e / 255)
    map[i] = 28 + 305 * t
    map[i + 1] = 35 + 211 * t
    map[i + 2] = 48 + 157 * t * t * t
    map[i + 3] = 255
  }
  return { map, mean: pixels ? sum / pixels : null }
}
