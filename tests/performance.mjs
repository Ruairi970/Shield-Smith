import { chromium } from 'playwright-core'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { gameFiles, put, texture } from './fixtures.mjs'
const root = mkdtempSync(join(tmpdir(), 'smith-perf-'))
const game = join(root, 'game')
gameFiles(game)
put(
  game,
  'gfx/coat_of_arms/coa_mask_texture.dds',
  texture(256, 256, (x, y) => [251, x, 128 + (y % 40), 255]),
)
const server = spawn(process.execPath, ['scripts/serve.mjs'], { env: { ...process.env, PORT: '3458' } })
let browser
try {
  await once(server.stdout, 'data')
  browser = await chromium.launch({ executablePath: process.env.CHROME_BIN || '/usr/bin/chromium' })
  const p = await browser.newPage({ viewport: { width: 1366, height: 768 } })
  await p.goto('http://localhost:3458')
  await p.locator('.canvas').waitFor()
  await p.waitForTimeout(1000)

  for (const view of ['Shield', 'Game', 'Flat', 'Game with cloth']) {
    if (view === 'Game with cloth') {
      await p.locator('input[webkitdirectory]').setInputFiles(game)
      await p.getByRole('button', { name: 'Game', exact: true }).click()
      await p.getByRole('button', { name: 'Built-in shape', exact: true }).waitFor()
      await p.waitForTimeout(500)
    } else await p.getByRole('button', { name: view, exact: true }).click()
    const times = await p.evaluate(async () => {
      const slider = document.querySelector('[aria-label="Rotation slider"]')
      slider.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 1 }))
      const samples = []
      for (let i = 0; i < 32; i++) {
        const t = await new Promise((r) => requestAnimationFrame(r))
        const button = document.querySelector('[aria-label="Rotation slider"]')
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set
        setter.call(button, String(i))
        button.dispatchEvent(new Event('input', { bubbles: true }))
        samples.push(t)
      }
      slider.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 1 }))
      return samples
    })
    const fps = ((times.length - 3) * 1000) / (times.at(-1) - times[2])
    console.log(view, 'synthetic rotation updates per second', fps.toFixed(1))
  }
} finally {
  await browser?.close()
  server.kill()
  rmSync(root, { recursive: true, force: true })
}
