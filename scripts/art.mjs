import { Resvg } from '@resvg/resvg-js'
import fs from 'node:fs'
import stock from '../src/stock.json' with { type: 'json' }
export function prepare() {
  fs.mkdirSync('generated', { recursive: true })
  let data = {},
    credit = [
      '# Starter illustration credits',
      '',
      'Heraldic illustrations via https://github.com/Azgaar/Armoria/tree/master/static/charges. Cropped, recoloured and shaded for use as preview stand-ins. Adaptations retain each original licence. WappenWiki illustrations are for non-commercial use only. See art/ for the original metadata. Neither these drawings nor their renders are supplied by Paradox.',
      '',
    ]
  for (const [name, file, _, slots] of stock) {
    const src = fs.readFileSync('art/' + name + '.svg', 'utf8')
    credit.push(
      '* ' + name + ' — ' + (src.match(/<metadata[^>]*>/)?.[0] || '').slice(9, -2).replaceAll('"', ''),
    )
    if (
      fs.existsSync('generated/' + name + '.png') &&
      fs.statSync('generated/' + name + '.png').mtimeMs >
        Math.max(fs.statSync('scripts/art.mjs').mtimeMs, fs.statSync('art/' + name + '.svg').mtimeMs)
    ) {
      data[name] = 'data:image/png;base64,' + fs.readFileSync('generated/' + name + '.png', 'base64')
      continue
    }
    const xml = src
      .replace('50 50 200 200', '0 0 300 300')
      .replaceAll('#d7374a', '#000080')
      .replaceAll('#000"', '#00001b"')
      .replaceAll(/#(?:fff|f6f6f6|f2f2f2|f2bc51)"/gi, '#0000e0"')
      .replace(
        '</svg>',
        '<style>.secondary{fill:' +
          (slots > 1 ? '#00ff80' : '#000080') +
          '}.tertiary{fill:' +
          (slots === 3 ? '#ff0080' : slots > 1 ? '#00ff80' : '#000080') +
          '}.pseudostroke{fill:#00001b}</style></svg>',
      )
    let img = new Resvg(xml, { fitTo: { mode: 'width', value: 900 } }).render(),
      raw = img.pixels
    let x0 = 900,
      y0 = 900,
      x1 = 0,
      y1 = 0
    for (let i = 0; i < raw.length; i += 4)
      if (raw[i + 3] > 4) {
        let x = (i / 4) % 900,
          y = Math.floor(i / 3600)
        x0 = Math.min(x0, x)
        x1 = Math.max(x1, x)
        y0 = Math.min(y0, y)
        y1 = Math.max(y1, y)
      }
    const vb = [x0 - 1, y0 - 1, x1 - x0 + 3, y1 - y0 + 3].map((n) => n / 3).join(' ')
    img = new Resvg(xml.replace('0 0 300 300', vb), {
      fitTo: {
        mode: x1 - x0 > y1 - y0 ? 'width' : 'height',
        value: name === 'lionRampant' ? 1024 : 512,
      },
    }).render()
    const buf = img.asPng()
    fs.writeFileSync('generated/' + name + '.png', buf)
    data[name] = 'data:image/png;base64,' + buf.toString('base64')
  }
  fs.writeFileSync('generated/art.json', JSON.stringify(data))
  fs.writeFileSync('docs/Illustrations.md', credit.join('\n'))
}
