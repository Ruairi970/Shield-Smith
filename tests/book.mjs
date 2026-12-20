import assert from 'node:assert/strict'
import { PNG } from 'pngjs'
import { unzipSync, strFromU8 } from 'fflate'
import { unpack } from '../src/model.mjs'

export async function testBook({ p, clean, css, shot, btn, click, download, wait }) {
  await clean()
  const checkWidth = async () => {
    const dialog = css('dialog')
    assert.ok(
      await dialog.evaluate((node) => node.scrollWidth <= node.clientWidth + 1),
      'Clipped action in dialog',
    )
  }
  const settled = async () => {
    await p.waitForFunction(() => document.querySelector('.sheetArt canvas')?.width > 300)
    await wait(700)
  }
  const saved = async () => {
    await click('Use in CK3')
    const d = unpack((await download('Save editable project')).toString()).design
    await click('Close')
    return d
  }
  const initial = await saved()
  await click('House colours')
  await click('Wildwood')
  await wait(550)
  await checkWidth()
  await shot('Colours')
  await click('Apply colours')
  const green = await saved()
  assert.notDeepEqual(green.bg.colors, initial.bg.colors)
  assert.notDeepEqual(green.layers.at(-1).colors, initial.layers.at(-1).colors)
  await click('Undo (Ctrl+Z)')
  assert.deepEqual(await saved(), initial)
  await click('Redo (Ctrl+Y)')
  await click('House colours')
  await p.getByLabel('Keep backgrounds').check()
  await click('Embers')
  await click('Cancel')
  assert.deepEqual(await saved(), green)
  await click('Roll of arms')
  await click('The hills answer us')
  await settled()
  await checkWidth()
  await shot('House-card')
  const card = PNG.sync.read(await download('Download card PNG'))
  assert.deepEqual([card.width, card.height], [1650, 1970])
  await click('Save to collection')
  await btn('Remove House Valemont from collection').waitFor()
  await p.getByLabel('Choose houses').selectOption('Starter houses')
  for (const name of ['Moonholt', 'Saltspire', 'Gildmere', 'Thornvale', 'Emberfall'])
    await click('Include House ' + name + ' · Starter house')
  await p.getByLabel('Roll title').fill('Wardens of the March')
  await p.getByLabel('Paper', { exact: true }).selectOption('Midnight')
  await p.waitForFunction(() => document.querySelector('.sheetArt canvas')?.width === 1180)
  await wait(1100)
  await checkWidth()
  await shot('Armorial')
  const roll = PNG.sync.read(await download('Download roll PNG'))
  assert.deepEqual([roll.width, roll.height], [2560, 2062])
  const projects = Object.values(unzipSync(await download('Editable projects ZIP'))).map(
    (data) => unpack(strFromU8(data)).design,
  )
  assert.equal(projects.length, 6)
  assert.equal(projects[0].motto, 'The hills answer us')
  assert.equal(projects[1].name, 'House Moonholt')
  assert.ok(projects.every((d) => d.motto))
  await click('Close')
  await click('Use in CK3')
  assert.ok(!(await download('Save CK3 file')).toString().includes('The hills answer us'))
  await p.getByLabel('PNG resolution').selectOption('256')
  assert.equal(PNG.sync.read(await download('Transparent PNG')).width, 256)
  assert.equal(PNG.sync.read(await download('Shield preview PNG')).width, 256)
  await click('Close')
  await clean()
  await click('Roll of arms')
  await click('Collection')
  const remove = 'Remove House Valemont from collection'
  await click(remove)
  await click('Undo removal of House Valemont')
  await click('Open copy of House Valemont')
  const copy = await saved()
  assert.equal(copy.motto, 'The hills answer us')
  assert.deepEqual(copy.layers, green.layers)
  assert.notEqual(copy.id, green.id)
  await click('Roll of arms')
  await click('Collection')
  await click(remove)
  await btn('Undo removal of House Valemont').waitFor()
  await click('Close')
  console.log(
    'Palette undo, named arms, local collection, removal recovery and PNG / project bundle export passed',
  )
  await clean()
  const layers = css('.layer>button:first-child')
  await layers.nth(0).click()
  await layers.nth(1).click({ modifiers: ['Shift'] })
  await p.keyboard.press('Control+g')
  await layers.nth(2).click()
  await layers.nth(3).click({ modifiers: ['Shift'] })
  await p.keyboard.press('Control+g')
  await p.keyboard.press('Control+a')
  assert.equal(await css('.layer.selected').count(), 4)
  await p.keyboard.press('Control+d')
  const grouped = await saved()
  assert.equal(grouped.layers.length, 8)
  assert.equal(new Set(grouped.layers.map((l) => l.group)).size, 4)
  assert.ok(grouped.layers.every((l) => l.group))
  console.log('Selecting and duplicating multiple independent groups passed')
}
