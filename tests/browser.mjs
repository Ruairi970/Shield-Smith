import { testVisual } from './visual.mjs'
import { testBook } from './book.mjs'
import { testImport, testStory } from './creation.mjs'
import { chromium } from 'playwright-core'
import { PNG } from 'pngjs'
import { once } from 'node:events'
import { spawn } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { gameFiles, put, texture } from './fixtures.mjs'
import { readScript } from '../src/script.mjs'
import { unpack } from '../src/model.mjs'
const out = 'test-results',
  root = fs.mkdtempSync(join(tmpdir(), 'shieldsmith-'))
fs.mkdirSync(out, { recursive: true })
const server = spawn(process.execPath, ['scripts/serve.mjs'], { env: { ...process.env, PORT: '3456' } })
let browser,
  p,
  errors = []
try {
  await once(server.stdout, 'data')
  const installed =
    process.env.CHROME_BIN ||
    [
      '/usr/bin/chromium',
      'C:/Program Files/Google/Chrome/Application/chrome.exe',
      'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    ].find((f) => fs.existsSync(f))
  browser = await chromium.launch({ executablePath: installed })
  const context = await browser.newContext({
    viewport: { width: 1366, height: 768 },
    permissions: ['clipboard-read', 'clipboard-write'],
  })
  p = await context.newPage()
  p.setDefaultTimeout(15000)
  p.setDefaultNavigationTimeout(35000)
  p.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e)
  })
  p.on('console', (m) => {
    if (m.type() === 'error') console.error(m.text().slice(0, 200))
  })
  const wait = (ms) => p.waitForTimeout(ms),
    css = (s) => p.locator(s)
  const btn = (name) => p.getByRole('button', { name, exact: true }),
    click = (name) => btn(name).first().click()
  const key = (k) => p.keyboard.press(k)
  await p.addInitScript(() => {
    if (!location.search) return
    localStorage.clear()
    history.replaceState(null, '', '/')
  })
  const clean = async () => {
    await p.goto('http://localhost:3456/?fresh')
    await css('.canvas').waitFor()
    await wait(700)
  }
  const shot = (name) => p.screenshot({ path: out + '/' + name + '.png' })
  const file = async (name) => {
    await click('File')
    await click(name)
  }
  const count = () => css('.layer').count()
  const download = async (name) => {
    const [result] = await Promise.all([p.waitForEvent('download', { timeout: 20000 }), click(name)])

    return fs.readFileSync(await result.path())
  }
  const pixels = () => css('.canvas').evaluate((c) => c.toDataURL())
  const pick = async (name) => {
    await css('.search input').fill(name)
    await css('.tile>button:first-child').first().click()
  }
  const data = async () => {
    await wait(560)
    return p.evaluate(() => JSON.parse(localStorage.getItem('smith.current')))
  }
  const paste = async (text) => {
    await file('Paste from CK3')
    await css('textarea').fill(text)
    await click('Open design')
    await wait(350)
  }
  const review = async () => {
    const v = await p.evaluate(() => ({
      cut: document.body.scrollWidth > innerWidth,
      canvas: document.querySelector('.canvas').getBoundingClientRect().width,
      layerScroll:
        document.querySelector('.layer-scroll').scrollHeight -
        document.querySelector('.layer-scroll').clientHeight,
    }))
    assert.ok(!v.cut && v.canvas > 300)
    return v
  }
  const flows = { p, clean, css, shot, btn, click, file, download, wait }
  await testVisual({ ...flows, paste, root })
  await testBook(flows)
  await testStory(flows)
  await testImport(flows)
  await clean()
  for (const [width, height] of [
    [1366, 768],
    [1920, 1080],
    [2560, 1440],
    [3840, 2160],
    [1440, 900],
  ]) {
    await p.setViewportSize({ width, height })
    await wait(360)
    console.log(width, height, await review())
    if (width === 1440 || width === 1366) await shot('Editor-' + width)
  }
  const reference = await css('.canvas').evaluate((c) => {
    let d = document.createElement('canvas')
    d.width = d.height = 256
    d.getContext('2d').drawImage(c, 0, 0, 256, 256)
    return d.toDataURL()
  })
  const bytes = Buffer.from(reference.split(',')[1], 'base64')
  if (process.env.UPDATE_GOLDEN === '1') fs.writeFileSync('tests/reference.png', bytes)
  const gold = PNG.sync.read(fs.readFileSync('tests/reference.png')),
    rendered = PNG.sync.read(bytes)
  const mae = gold.data.reduce((s, n, i) => s + Math.abs(n - rendered.data[i]), 0) / gold.data.length
  assert.ok(mae < 3, 'Preview drift ' + mae)
  console.log('Preview vs fixture reference MAE', mae)
  await click('Flat')
  const before = await pixels()
  await click('Use in CK3')
  await shot('Export')
  await click('Copy to CK3')
  const raw = await p.evaluate(() => navigator.clipboard.readText())
  assert.equal(readScript(raw).layers.length, 4)
  const exported = await download('Save CK3 file')
  assert.equal(exported.toString(), raw)
  const project = unpack((await download('Save editable project')).toString())
  assert.equal(project.design.layers.length, 4)
  const png = PNG.sync.read(await download('Transparent PNG'))
  assert.equal(png.width, 2048)
  assert.equal(png.data[3], 0)
  assert.equal(PNG.sync.read(await download('Shield preview PNG')).width, 2048)
  await click('Close')
  await paste(raw)
  assert.ok(before === (await pixels()), 'flat art after importing export')
  console.log('Clipboard, CK3 file, project, transparent and shield PNG, exact flat round-trip passed')
  await click('Shield')
  await click('Flip horizontally')
  await click('More options')
  await click('Area 1')
  assert.deepEqual((await data()).layers.at(-1).mask, [1])
  await click('Primary colour')
  await shot('Picker')
  await click('#FAF4DF')
  assert.equal((await data()).layers.at(-1).colors[0], '#FAF4DF')
  const n = await count()
  await key('Control+d')
  assert.equal(await count(), n + 1)
  await key('Control+a')
  await key('Delete')
  assert.equal(await count(), 1)
  await key('Control+z')
  assert.equal(await count(), n + 1)
  console.log('Mask, flip, recolour, duplicate, multi-delete and undo passed')
  await file('New design')
  await click('Backgrounds')
  await click('Horizontal split')
  await click('Symbols')
  await pick('dragon')
  await click('Primary colour')
  await click('#417D9E')
  assert.equal((await data()).layers.at(-1).colors[0], '#417D9E')
  await click('Arrange & mirror')
  await p.getByLabel('Arrangement', { exact: true }).selectOption('Face inward')
  await shot('Arrange')
  await click('Apply arrangement')
  const l = (await data()).layers
  assert.equal(l.length, 2)
  assert.equal(l[0].w, -l[1].w)
  await key('Control+g')
  const grouped = await data()
  assert.ok(grouped.layers[0].group === grouped.layers[1].group && grouped.layers[0].group)
  await key('Control+c')
  await key('Control+v')
  assert.equal(await count(), 5)
  await key('Control+z')
  await key('Control+z')
  console.log('First design, dragon search, colour, symmetry, group, copy/paste passed')
  await click('Designs')
  await shot('Designs')
  await click('House Hawthorne')
  await click('Cadet branch')
  await shot('Branches')
  await css('.branches button').first().click()
  assert.ok((await data()).name.includes('Northern silver'))
  await click('Combine')
  await p.getByLabel('Division', { exact: true }).selectOption('Alternating quarters')
  await click('Create combined design')
  assert.equal(await count(), 4)
  await click('Edit section')
  await click('Backgrounds')
  await click('Vertical split')
  await click('Return to design')
  assert.equal((await data()).layers.at(-1).sub.bg.file, 'pattern_vertical_split_01.dds')
  await p.reload()
  await wait(500)
  assert.equal(await count(), 4)
  console.log('House, cadet, quartering, section editing, autosave and reload passed')
  await clean()
  const box = await css('.canvas').boundingBox()
  const drag = async (x, y, dx, dy) => {
    await p.mouse.move(x, y)
    await p.mouse.down()
    await p.mouse.move(x + dx, y + dy, { steps: 7 })
    await p.mouse.up()
    await wait(100)
  }
  const x = box.x + box.width * 0.5,
    y = box.y + box.height * 0.39
  const old = (await data()).layers.at(-1)
  await drag(x, y, 70, 25)
  assert.ok((await data()).layers.at(-1).x > old.x + 0.07)
  await key('Control+z')
  assert.equal((await data()).layers.at(-1).x, old.x)
  await p.mouse.click(x, y)
  const corner = await css('.selection .br').boundingBox()
  await drag(corner.x + 5, corner.y + 5, -35, -35)
  assert.ok((await data()).layers.at(-1).w < old.w)
  const rotate = await css('.selection .rotate').boundingBox()
  await drag(rotate.x + 11, rotate.y + 11, 68, 35)
  assert.ok((await data()).layers.at(-1).angle !== 0)
  await key('ArrowUp')
  await click('Zoom in')
  await click('Show grid')
  await click('Fit to window')
  console.log('Canvas drag, one undo, resize, rotation, nudge, zoom, grid passed')
  await clean()
  const mod = join(root, 'Wyrms')
  put(mod, 'gfx/coat_of_arms/colored_emblems/ce_green_wyvern.dds', texture(64, 64))
  const game = join(root, 'game')
  gameFiles(game)
  await click('Game content')
  const upload = async (dir) => {
    await css('input[webkitdirectory]').setInputFiles(dir)
    await wait(450)
  }
  await upload(game)
  await upload(mod)
  await shot('Content')
  await click('Done')
  await pick('green wyvern')
  await wait(400)
  assert.equal((await data()).layers.at(-1).source, 'Wyrms')
  await click('Use in CK3')
  assert.equal(await btn('Copy to CK3').isEnabled(), true)
  const modproject = await download('Save editable project')
  await click('Close')
  await p.reload()
  await wait(350)
  await css('input[accept]').setInputFiles({
    name: 'test.shieldsmith',
    mimeType: 'text/plain',
    buffer: modproject,
  })
  await click('Use in CK3')
  assert.equal(await btn('Copy to CK3').isEnabled(), false)
  assert.ok((await css('dialog').innerText()).includes('Wyrms'))
  await click('Find replacements')
  await pick('eagle')
  await click('Use in CK3')
  await btn('Copy to CK3').waitFor()
  assert.ok(await btn('Copy to CK3').isEnabled())
  console.log('Game fixtures, modded symbol, missing mod on reopen and replacement passed')
  await click('Close')
  await click('Game content')
  await upload(game)
  await click('Done')
  const fixture =
    'custom={pattern=pattern_vertical_split_01.dds color1=rgb { 18 20 40 } color2=rgb { 81 90 101 } colored_emblem={texture=ce_lion_rampant.dds color1=rgb { 200 20 0 } color2=rgb { 20 220 60 } color3=rgb { 0 0 255 } mask={1} instance={scale={-1 1} rotation=0}}}'
  await paste(fixture)
  await click('Flat')
  await wait(500)
  const samples = () =>
    css('.canvas').evaluate((c) =>
      [
        [0.25, 0.25],
        [0.75, 0.25],
        [0.25, 0.75],
      ].map(([x, y]) =>
        Array.from(c.getContext('2d').getImageData(c.width * x, c.height * y, 1, 1).data),
      ),
    )
  const expected = await samples()
  assert.deepEqual(expected[0], [1, 1, 255, 255])
  assert.deepEqual(expected[1], [81, 90, 101, 255])
  assert.deepEqual(expected[2], [1, 1, 255, 255])
  await click('Use in CK3')
  const copy = await download('Save CK3 file')
  await click('Close')
  await paste(copy.toString())
  assert.deepEqual(await samples(), expected)
  console.log('Mirroring, mask and DDS sample colours match expected pixels after reimport')
  await p.setViewportSize({ width: 390, height: 844 })
  await click('Open library')
  await click('Collapse library')
  await click('Open properties')
  await click('Collapse properties')
  await shot('Compact')
  assert.deepEqual(errors, [])
  console.log('Browser checks passed')
} catch (e) {
  if (p) {
    await p.screenshot({ path: out + '/failure.png' })
    console.error((await p.locator('body').innerText()).slice(0, 1500))
  }
  throw e
} finally {
  await browser?.close()
  server.kill()
  fs.rmSync(root, { force: true, recursive: true })
}
