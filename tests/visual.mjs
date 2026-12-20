import assert from 'node:assert/strict'
import { join } from 'node:path'
import { PNG } from 'pngjs'
import { put, texture, gameFiles } from './fixtures.mjs'

const fixture = `test={
  pattern=pattern_test.dds
  color1=rgb { 20 40 60 }
  color2=rgb { 100 100 160 }
  textured_emblem={texture=te_test.dds instance={ depth=1 }}
  colored_emblem={texture=ce_paint.dds mask={ 2 } color1=rgb { 0 127 255 }
    instance={position={ 0.5 0.5 } scale={ 1 0.28 }}}
}`
// These expectations are independent of the renderer. Full and partial
// paint, shading at the extremes, a field mask and a feathered frame.
const checks = [
  [0.04, 0.15, [0, 0, 0, 0]],
  [0.18, 0.15, [16, 32, 48, 255]],
  [0.375, 0.15, [52, 44, 46, 255]],
  [0.625, 0.15, [120, 80, 84, 255]],
  [0.81, 0.85, [211, 131, 91, 255]],
  [0.625, 0.5, [1, 128, 255, 255]],
  [0.375, 0.5, [65, 55, 57, 255]],
  [0.94, 0.5, [1, 128, 255, 128]],
]
function check(img) {
  for (const [x, y, expected] of checks) {
    const i = (Math.floor(img.width * x) + Math.floor(img.height * y) * img.width) * 4
    const got = img.data.subarray(i, i + 4)
    assert.ok(
      got.every((v, j) => Math.abs(expected[j] - v) <= 2),
      `At ${x}, ${y} expected ${expected} got ${[...got]}`,
    )
  }
}
export async function testVisual({ p, clean, css, click, btn, download, wait, shot, paste, root }) {
  const game = join(root, 'preview', 'game')
  gameFiles(game)
  put(
    game,
    'gfx/coat_of_arms/patterns/pattern_test.dds',
    texture(32, 32, (x) => [255, x < 16 ? 0 : 255, 0, 0]),
  )
  put(
    game,
    'gfx/coat_of_arms/textured_emblems/te_test.dds',
    texture(32, 32, () => [200, 100, 50, 128]),
  )
  put(
    game,
    'gfx/coat_of_arms/colored_emblems/ce_paint.dds',
    texture(32, 32, () => [0, 0, 128, 255]),
  )
  put(
    game,
    'gfx/coat_of_arms/coa_mask_texture.dds',
    texture(32, 32, (x, y) => [255, [0, 64, 128, 255][x >> 3], y < 10 ? 0 : y > 21 ? 255 : 128, 0]),
  )
  put(
    game,
    'gfx/interface/coat_of_arms/frames/dynasty_mask.dds',
    texture(32, 32, (x) => [0, 0, 0, x < 4 ? 0 : x >= 28 ? 128 : 255]),
  )
  await clean()
  await click('Game')
  await btn('Starter art · Link CK3').waitFor()
  await shot('Game-preview')
  await click('Preview at icon sizes')
  assert.deepEqual(
    await css('.sizes canvas').evaluateAll((nodes) => nodes.map((n) => n.width)),
    [24, 48, 96],
  )
  await click('Close icon sizes')
  const original = await css('.canvas').evaluate((c) => c.toDataURL())
  await click('Compare with CK3')
  const image = css('input[aria-label="CK3 screenshot"]')
  await image.setInputFiles({ name: 'bad.png', mimeType: 'image/png', buffer: Buffer.from('bad') })
  await css('dialog [role=alert]').waitFor()
  const aligned = await css('.proofSquare canvas').evaluate((c) => c.toDataURL())
  await image.setInputFiles({
    name: 'fixture.png',
    mimeType: 'image/png',
    buffer: Buffer.from(aligned.split(',')[1], 'base64'),
  })
  await css('.referenceClip img').waitFor()
  const rect = await css('.divider').boundingBox()
  await p.mouse.move(rect.x + rect.width / 2, rect.y + 60)
  await p.mouse.down()
  await p.mouse.move(rect.x + 80, rect.y + 60, { steps: 4 })
  await p.mouse.up()
  assert.ok(Number(await p.getByLabel('Comparison split').inputValue()) > 55)
  await click('Zoom screenshot in')
  assert.equal(await css('.alignTools span').innerText(), '115%')
  await css('.proofSquare').press('ArrowRight')
  assert.notEqual(await css('.referenceClip img').evaluate((n) => n.style.left), '50%')
  await click('Reset alignment')
  assert.equal(await p.getByLabel('Comparison split').inputValue(), '50')
  await click('Differences')
  assert.match(await css('.meanError').innerText(), / 0\.0 \/ 255/)
  await click('Zoom screenshot in')
  await p.waitForFunction(() => !document.querySelector('.meanError').textContent.includes(' 0.0 / 255'))
  await shot('Difference-map')
  await click('Split view')
  await shot('Comparison')
  await click('Close')
  assert.equal(await css('.canvas').evaluate((c) => c.toDataURL()), original)
  await click('Compare with CK3')
  assert.equal(await css('.referenceClip img').count(), 0)
  await click('Close')
  await clean()
  await click('Game content')
  await css('input[webkitdirectory]').setInputFiles(game)
  await p.getByText(/Game folder connected/).waitFor()
  await click('Done')
  await paste(fixture)
  await btn('Game assets').waitFor()
  assert.equal(await btn('Game').getAttribute('aria-pressed'), 'true')
  assert.equal(await p.getByLabel('Preview shape').inputValue(), 'shape:dynasty_mask')
  await wait(350)
  const canvas = css('.canvas')
  const pixels = async () =>
    PNG.sync.read(Buffer.from((await canvas.evaluate((c) => c.toDataURL())).split(',')[1], 'base64'))
  check(await pixels())
  await click('House colours')
  check(
    PNG.sync.read(
      Buffer.from(
        (await css('.dyePreview > canvas').evaluate((c) => c.toDataURL())).split(',')[1],
        'base64',
      ),
    ),
  )
  await click('Close')
  const bounds = await canvas.boundingBox()
  for (const x of [0.06, 0.18, 0.625]) {
    await p.mouse.click(bounds.x + x * bounds.width, bounds.y + 0.5 * bounds.height)
    assert.equal(await css('.selection').count(), x === 0.625 ? 1 : 0)
  }
  await click('Use in CK3')
  await p.getByLabel('PNG resolution').selectOption('256')
  const exported = PNG.sync.read(await download('Game preview PNG'))
  assert.equal(exported.width, 256)
  check(exported)
  const script = await download('Save CK3 file')
  await click('Close')
  await click('Shield')
  assert.equal(await p.getByLabel('Preview shape').inputValue(), 'Heater')
  await click('Flat')
  const flat = await pixels()
  assert.equal(flat.data[3], 255)
  await click('Use in CK3')
  assert.deepEqual(await download('Save CK3 file'), script)
  await click('Close')
  await click('Game')
  await paste(script.toString())
  check(await pixels())
  console.log(
    'Game cloth, pattern alpha, frame clipping, hit tests, export pixels, split comparison and CK3 round trip passed',
  )
}
