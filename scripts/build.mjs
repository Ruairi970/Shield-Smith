import './credits.mjs'
import { build } from 'esbuild'
import fs from 'node:fs'
import { prepare } from './art.mjs'
import { examples, project } from '../src/model.mjs'
fs.mkdirSync('dist', { recursive: true })
prepare()
for (const d of examples().slice(0, 3)) {
  let dest = 'examples/' + d.name + '.shieldsmith'
  if (!fs.existsSync(dest)) fs.writeFileSync(dest, project(d))
}
const opt = { bundle: true, minify: true, write: false, target: 'chrome128', legalComments: 'none' }
const bundle = async (entry, opts = {}) =>
  (await build({ ...opt, entryPoints: [entry], ...opts })).outputFiles[0].text
fs.writeFileSync('generated/worker.txt', await bundle('src/load-worker.mjs'))
const js = await bundle('src/App.jsx', {
  define: { 'process.env.NODE_ENV': '"production"' },
  loader: { '.txt': 'text' },
})
const css = await bundle('src/styles.css', { loader: { '.woff2': 'dataurl' } })
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; worker-src blob:; font-src data:; img-src data: blob:; base-uri 'none'; form-action 'none'"><title>ShieldSmith · Coat of Arms Editor</title><style>${css}</style></head><body><div id="root"></div><script>${js.replace(/<\/script/gi, '<\\/script')}</script></body></html>`
fs.writeFileSync('dist/index.html', html)
