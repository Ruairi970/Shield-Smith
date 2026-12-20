import { _electron as electron } from 'playwright-core'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { gameFiles, put, texture } from './fixtures.mjs'
const base = fs.mkdtempSync(path.join(os.tmpdir(), 'smith-test-'))
const steam = path.join(base, 'Steam')
const game = path.join(steam, 'steamapps/common/Crusader Kings III/game')
gameFiles(game)
put(
  game,
  'gfx/coat_of_arms/coa_mask_texture.dds',
  texture(32, 32, () => [247, 160, 128, 0]),
)
put(
  game,
  'gfx/interface/coat_of_arms/frames/dynasty_mask.dds',
  texture(32, 32, (x) => [0, 0, 0, x < 8 ? 0 : 255]),
)
const workshop = path.join(steam, 'steamapps/workshop/content/1158310/12121')
put(workshop, 'descriptor.mod', 'name="Sample Heraldry"')
put(workshop, 'gfx/coat_of_arms/colored_emblems/ce_silver_owl.dds', texture())
const args = process.env.TEST_X11 ? ['--no-sandbox', '--disable-gpu'] : []
const app = await electron.launch({
  executablePath: process.env.ELECTRON_BIN,
  args: [
    ...args,
    '--user-data-dir=' + path.join(base, 'config'),
    ...(process.env.TEST_INSTALLED ? [] : [process.env.APP_FOLDER || '.']),
  ],
  env: { ...process.env, SteamPath: steam },
  timeout: 45000,
})
try {
  const p = await app.firstWindow()
  p.setDefaultTimeout(30000)
  p.on('pageerror', console.error)
  await p.locator('.canvas').waitFor()
  await p.getByRole('button', { name: 'Game content', exact: true }).waitFor()
  assert.equal(await p.title(), 'ShieldSmith · Coat of Arms Editor')
  assert.ok(await p.evaluate(() => !!window.desktop))
  if (process.env.TEST_INSTALLED) {
    assert.equal(await app.evaluate(({ app }) => app.isPackaged), true)
    assert.equal(
      await app.evaluate(({ app }) => app.getVersion()),
      JSON.parse(fs.readFileSync('package.json')).version,
    )
    console.log('Installed Windows build loaded', await app.evaluate(({ app }) => app.getVersion()))
  }
  await p.getByRole('button', { name: 'Game assets', exact: true }).waitFor()
  await p.waitForFunction(() => {
    const c = document.querySelector('.canvas')
    const alpha = (f) =>
      c.getContext('2d').getImageData(Math.floor(c.width * f), Math.floor(c.height / 2), 1, 1).data[3]
    return alpha(0.2) === 0 && alpha(0.3) === 255
  })
  assert.equal(await p.getByLabel('Preview shape').inputValue(), 'shape:dynasty_mask')
  console.log('Game preview with synthetic cloth and dynasty outline passed')
  await p.getByRole('button', { name: 'Roll of arms', exact: true }).click()
  await p.getByLabel('House words', { exact: true }).fill('The hills answer us')
  await p.getByRole('button', { name: 'Save details', exact: true }).click()
  await p.getByText('Use in CK3', { exact: true }).click()
  await p.getByText('Copy to CK3', { exact: true }).click()
  const value = await app.evaluate(({ clipboard }) => clipboard.readText())
  assert.ok(value.includes('ce_lion_rampant.dds'))
  assert.ok(!value.includes('The hills answer us'))
  console.log('Offline Electron app and native CK3 clipboard passed')
  await p.getByRole('button', { name: 'Close', exact: true }).click()
  await p.getByRole('button', { name: 'Game content', exact: true }).click()
  await p.getByText(/Game folder connected/).waitFor()
  await p.getByLabel('Content profile', { exact: true }).selectOption('all')
  await p.getByText('Done', { exact: true }).click()
  await p.getByRole('button', { name: 'Silver Owl' }).click()
  await p.getByText('Use in CK3', { exact: true }).click()
  await p.getByText(/1 asset from Sample Heraldry/).waitFor()
  await p.getByText('Copy to CK3', { exact: true }).click()
  assert.ok((await app.evaluate(({ clipboard }) => clipboard.readText())).includes('ce_silver_owl.dds'))
  console.log('Electron game and Workshop scan, DDS loading and modded clipboard passed')
} catch (e) {
  console.error((await (await app.firstWindow()).locator('body').innerText()).slice(-1450))
  throw e
} finally {
  await app.close()
  fs.rmSync(base, { recursive: true, force: true })
}
