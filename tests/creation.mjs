import { PNG } from 'pngjs'
import { unzipSync } from 'fflate'
import assert from 'node:assert/strict'
import { decode } from '../src/texture.mjs'
import { unpack } from '../src/model.mjs'
import { readScript } from '../src/script.mjs'

export async function testImport({ p, clean, css, shot, btn, click, file, download, wait }) {
  await clean()
  await file('New design')
  await click('Import image')
  const input = css('dialog input[type=file]')
  await input.setInputFiles({ name: 'bad.png', mimeType: 'image/png', buffer: Buffer.from('bad') })
  await p.getByRole('alert').waitFor()
  assert.ok(await btn('Add icon to shield').isDisabled())
  const art = new PNG({ width: 128, height: 64 })
  for (let y = 0; y < 64; y++)
    for (let x = 0; x < 128; x++) {
      const r = Math.hypot(x - 64, y - 32)
      art.data.set(
        r > 30
          ? [0, 0, 0, 0]
          : r > 22
            ? [240, 213, 151, 255]
            : Math.abs(x - 64) + Math.abs(y - 32) < 14
              ? [233, 247, 244, 255]
              : [48, 131, 138, 255],
        4 * (y * 128 + x),
      )
    }
  const item = { name: 'Signet.png', mimeType: 'image/png', buffer: PNG.sync.write(art) }
  await input.setInputFiles(item)
  await css('.iconProof canvas').waitFor()
  await p.getByLabel('Grid detail').selectOption('48')
  await p.getByLabel('Image colours').selectOption('3')
  await wait(250)
  await shot('Image')
  await click('Add icon to shield')
  await click('Use in CK3')
  const blocks = readScript((await download('Save CK3 file')).toString())
  assert.ok(blocks.layers.length > 4)
  assert.ok(blocks.layers.every((l) => l.file === 'ce_block_02.dds'))
  await click('Close')
  await file('New design')
  await click('Import image')
  await input.setInputFiles(item)
  await click('Full colour · Mod')
  await css('.iconProof canvas').waitFor()
  await wait(250)
  await shot('Texture')
  await click('Add icon to shield')
  await wait(650)
  await p.reload()
  await click('Use in CK3')
  assert.ok(await btn('Copy to CK3').isDisabled())
  assert.ok((await p.getByLabel('CK3 version').boundingBox()).width > 100)
  await p.getByLabel('CK3 version').fill('1.20.1.2')
  const pack = unzipSync(await download('Download mod'))
  const path = Object.keys(pack).find((k) => k.endsWith('.dds'))
  assert.match(path, /\/gfx\/coat_of_arms\/textured_emblems\/te_shieldsmith_[a-f0-9]{16}\.dds$/)
  const texture = decode(pack[path], path)
  assert.equal(texture.data[3], 0)
  const center = (128 * 256 + 128) * 4
  assert.deepEqual([...texture.data.slice(center, center + 4)], [233, 247, 244, 255])
  await shot('IconPack')
  await css('.pack input[type=checkbox]').check()
  const d = readScript((await download('Save CK3 file')).toString())
  assert.equal(d.layers[0].file, path.split('/').pop())
  assert.equal(d.layers[0].kind, 'textured')
  const saved = unpack((await download('Save editable project')).toString()).design
  assert.ok(saved.layers[0].icon.png.startsWith('data:image/png'))
  await click('Close')
  await file('New design')
  await click('Import image')
  await input.setInputFiles({
    name: 'Jewel.svg',
    mimeType: 'image/svg+xml',
    buffer: Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><circle cx="64" cy="64" r="60" fill="red"/><rect x="40" y="40" width="48" height="48" fill="blue"/></svg>',
    ),
  })
  await click('Tintable · Mod')
  await p.getByLabel('Designer colours').selectOption('2')
  await wait(250)
  await shot('DesignerIcon')
  await click('Add icon to shield')
  await click('Use in CK3')
  await p.getByLabel('CK3 version').fill('1.20.*')
  const mod = unzipSync(await download('Download mod'))
  const defs = Object.keys(mod).find((k) => k.endsWith('.txt'))
  const asset = Object.keys(mod).find((k) => k.endsWith('.dds'))
  assert.match(asset, /colored_emblems\/ce_shieldsmith_/)
  assert.ok(
    Buffer.from(mod[defs])
      .toString()
      .includes(asset.split('/').pop() + ' = { colors = 2 category = manmade }'),
  )
  assert.equal(decode(mod[asset], asset).data[center + 2], 148)
  await css('.pack input[type=checkbox]').check()
  const tintable = readScript((await download('Save CK3 file')).toString())
  assert.equal(tintable.layers[0].colors.length, 2)
  assert.equal(tintable.layers[0].file, asset.split('/').pop())
  await click('Close')
  console.log('Verified image import, block export, portable project, reload and local mod DDS')
}

export async function testStory({ p, clean, css, shot, btn, click, file, download, wait }) {
  await clean()
  await click('Describe your house')
  assert.equal(await css('.styleChooser button').count(), 4)
  await click('Ornate')
  assert.equal(await btn('Ornate').getAttribute('aria-pressed'), 'true')
  await click('House sigil')
  await click('Northern explorer')
  await shot('Story')
  await click('Suggest designs')
  await css('.choice').first().waitFor()
  await wait(550)
  assert.equal(await css('.choice').count(), 4)
  await shot('Proposals')
  const names = () => css('.choice b').allTextContents()
  const initial = await names()
  await css('.choice').nth(1).click()
  await click('More designs')
  await p.getByText('Set 2', { exact: true }).waitFor()
  const next = await names()
  assert.ok(next.length && next.every((name) => !initial.includes(name)))
  await click('Previous')
  await p.getByText('Set 1', { exact: true }).waitFor()
  assert.deepEqual(await names(), initial)
  assert.equal(await css('.choice').nth(1).getAttribute('aria-pressed'), 'true')
  await p
    .getByLabel('Refine the selected design')
    .fill('Remove the star and make it more minimalist on a red field')
  await click('Refine')
  await btn('Undo refinement').waitFor()
  await wait(450)
  await shot('Revision')
  await click('Use this design')
  await click('Use in CK3')
  await btn('Copy to CK3').waitFor()
  const saved = unpack((await download('Save editable project')).toString()).design
  assert.equal(saved.layers.length, 1)
  assert.equal(saved.layers[0].file, 'ce_dragon.dds')
  assert.equal(saved.bg.colors[0], '#982337')
  await click('Close')
  await click('Describe your house')
  await p.getByLabel('House description').fill('A phoenix')
  await click('Suggest designs')
  await p.getByRole('alert').waitFor()
  assert.match(await p.getByRole('alert').innerText(), /phoenix/)
  await click('Close')
  await click('Designs')
  await click('Browse house sigils')
  await btn('House Moonholt').waitFor()
  await wait(450)
  await shot('Gallery')
  await css('.search input').fill('Wolf')
  await click('House Moonholt')
  await click('Use in CK3')
  const moon = readScript((await download('Save CK3 file')).toString())
  assert.deepEqual(
    moon.layers.map((l) => l.file),
    ['ce_circle_mask.dds', 'ce_wolf_passant.dds', 'ce_star_06.dds'],
  )
  await click('Close')
  await click('Describe your house')
  await p.getByLabel('House description').fill('The third son of House Moonholt')
  await click('Create a branch of House Moonholt')
  await btn('Third line').waitFor()
  await wait(550)
  await shot('Lineage')
  await p.getByLabel('Branch mark', { exact: true }).selectOption({ label: 'Heart' })
  await click('Third line')
  await click('Use in CK3')
  const branch = readScript((await download('Save CK3 file')).toString())
  assert.equal(branch.layers.filter((l) => l.file === 'ce_heart.dds').length, 3)
  assert.ok(branch.layers.some((l) => l.file === 'ce_wolf_passant.dds'))
  await click('Close')
  await click('Describe your house')
  await click('Bellwater')
  await click('Suggest designs')
  await btn('House name').waitFor()
  await wait(550)
  await shot('Legends')
  await click('A crossing')
  await p.getByLabel('Refine the selected design').fill('One ship below three stars on navy')
  await click('Refine')
  await btn('Undo refinement').waitFor()
  await click('Use this design')
  await click('Use in CK3')
  const crossing = readScript((await download('Save CK3 file')).toString())
  assert.equal(crossing.layers.filter((l) => l.file.includes('ship')).length, 1)
  assert.equal(crossing.layers.filter((l) => l.file.includes('star')).length, 3)
  assert.ok(!crossing.layers.some((l) => l.file.includes('bell')))
  await click('Close')
  await click('Describe your house')
  await p.getByLabel('House description').fill('A red dragon on black')
  await p.getByLabel('Keep named colours').check()
  await click('Suggest designs')
  await css('.choice').first().waitFor()
  await click('Use this design')
  await click('Use in CK3')
  const dragon = unpack((await download('Save editable project')).toString()).design
  assert.equal(dragon.layers.find((l) => l.file === 'ce_dragon.dds').colors[0], '#982337')
  await click('Close')
  await wait(1200)
  await click('Describe your house')
  await p.getByLabel('House description').fill('A red dragon on black')
  await p.getByLabel('Keep named colours').check()
  await click('Suggest designs')
  await p.getByText(/in recent projects. A different field/).waitFor()
  await click('Close')
  console.log('Verified map comparison with a recent project')
  console.log(
    'Verified parent and branch marks, named house, selected story refinement and preserved inks',
  )
  console.log(
    'Verified design styles, browsing, revision, missing motif feedback, gallery and editable export',
  )
}
