import fs from 'node:fs'
import path from 'node:path'
import { createHash } from 'node:crypto'
import extract from 'extract-zip'
import { Resvg } from '@resvg/resvg-js'
import { Data, Resource, NtExecutable, NtExecutableResource } from 'resedit'
import yazl from 'yazl'
import { pipeline } from 'node:stream/promises'
import sums from 'electron/checksums.json' with { type: 'json' }
import pkg from '../package.json' with { type: 'json' }
const release = path.resolve('release')
fs.mkdirSync(release, { recursive: true })
const name = 'electron-v' + pkg.devDependencies.electron + '-win32-x64.zip'
const winzip = process.env.ELECTRON_WIN_ZIP || path.join(release, name)
if (!fs.existsSync(winzip)) {
  const response = await fetch(
    'https://github.com/electron/electron/releases/download/v' +
      pkg.devDependencies.electron +
      '/' +
      name,
  )
  if (!response.ok) throw Error('Download failed. Place ' + name + ' in release/ and retry.')
  await pipeline(response.body, fs.createWriteStream(winzip))
}
if (createHash('sha256').update(fs.readFileSync(winzip)).digest('hex') !== sums[name])
  throw Error('Electron archive checksum does not match the pinned release.')
const folder = fs.mkdtempSync(path.join(release, 'Windows-'))
await extract(winzip, { dir: folder })
const exe = NtExecutable.from(fs.readFileSync(path.join(folder, 'electron.exe')), { ignoreCert: true })
const resource = NtExecutableResource.from(exe)
const icon = `<svg viewBox="0 0 40 44" width="256" height="256" xmlns="http://www.w3.org/2000/svg"><path d="M3 5 Q12 6 20 2 Q28 6 37 5 L36 21 Q35 33 20 41 Q5 33 4 21Z" fill="#1b1e24" stroke="#e6be75" stroke-width="2.6"/><path d="M7 9L16 11L20 6L24 11L33 9L29 19H11ZM11 21H29L27 24H22V34L20 36L18 34V24H13Z" fill="#e6be75"/></svg>`
const imgs = [16, 24, 32, 48, 64, 128, 256].map((size) =>
  Data.RawIconItem.from(
    new Resvg(icon, { fitTo: { mode: 'width', value: size } }).render().asPng(),
    size,
    size,
    32,
  ),
)
const ico = new Data.IconFile()
ico.icons = imgs.map((data) => ({ data, planes: 1, bitCount: 32 }))
fs.writeFileSync(path.join(folder, 'ShieldSmith.ico'), Buffer.from(ico.generate()))
const groups = Resource.IconGroupEntry.fromEntries(resource.entries)
Resource.IconGroupEntry.replaceIconsForResource(
  resource.entries,
  groups[0]?.id || 1,
  groups[0]?.lang || 1033,
  imgs,
)
const version = pkg.version.match(/^(\d+)\.(\d+)\.(\d+)(?:-preview\.(\d+))?$/)
if (!version) throw Error('Unsupported Windows release version')
const [major, minor, patch, revision] = version.slice(1).map((n) => Number(n || 0))
for (const v of Resource.VersionInfo.fromEntries(resource.entries)) {
  v.setFileVersion(major, minor, patch, revision, 1033)
  v.setProductVersion(major, minor, patch, revision, 1033)
  v.setStringValues(
    { lang: 1033, codepage: 1200 },
    {
      FileDescription: 'ShieldSmith coat of arms editor',
      ProductName: 'ShieldSmith',
      ProductVersion: pkg.version,
      InternalName: 'ShieldSmith',
      OriginalFilename: 'ShieldSmith.exe',
      CompanyName: 'ShieldSmith',
    },
  )
  v.outputToResourceEntries(resource.entries)
}
resource.outputResource(exe)
fs.writeFileSync(path.join(folder, 'ShieldSmith.exe'), Buffer.from(exe.generate()))
const target = path.join(folder, 'resources/app')
fs.mkdirSync(target, { recursive: true })
const copy = (src, dst = src, base = target) => fs.cpSync(src, path.join(base, dst), { recursive: true })
for (const dir of ['desktop', 'dist', 'node_modules/yauzl', 'node_modules/pend']) copy(dir)
for (const f of ['model.mjs', 'icons.mjs', 'stock.json', 'script.mjs', 'catalog.mjs']) copy('src/' + f)
fs.writeFileSync(
  path.join(target, 'package.json'),
  JSON.stringify({
    name: pkg.name,
    version: pkg.version,
    main: pkg.main,
    type: 'module',
    productName: pkg.productName,
  }),
)
for (const f of ['docs', 'examples', 'README.md']) if (fs.existsSync(f)) copy(f, f, folder)
const zip = new yazl.ZipFile()
for (const file of fs.readdirSync(folder, { recursive: true })) {
  if (['electron.exe', 'resources/default_app.asar'].includes(file.replaceAll('\\', '/'))) continue
  const full = path.join(folder, file)
  if (fs.statSync(full).isFile())
    zip.addFile(full, 'ShieldSmith/' + file.replaceAll('\\', '/'), { compressionLevel: 6 })
}
zip.end()
const dest = path.join(release, 'ShieldSmith-Windows-x64.zip')
await pipeline(zip.outputStream, fs.createWriteStream(dest))
console.log('Portable build written to ' + dest)
