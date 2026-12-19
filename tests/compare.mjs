import fs from 'node:fs'
import { PNG } from 'pngjs'
import assert from 'node:assert/strict'
const [a, b] = process.argv.slice(2).map((file) => PNG.sync.read(fs.readFileSync(file)))
assert.ok(a && b, 'Supply two aligned PNGs')
assert.ok(a.width === b.width && a.height === b.height, 'Use identical dimensions')
let total = 0,
  max = 0,
  squares = 0,
  n = 0
for (let i = 0; i < a.data.length; i += 4) {
  if (a.data[i + 3] < 128 || b.data[i + 3] < 128) continue
  for (let j = 0; j < 3; j++) {
    const delta = Math.abs(a.data[i + j] - b.data[i + j])
    max = Math.max(max, delta)
    total += delta
    squares += delta * delta
    n++
  }
}
assert.ok(n, 'No overlapping nontransparent pixels')
console.log({
  width: a.width,
  height: a.height,
  comparedPixels: n / 3,
  meanAbsoluteError: total / n,
  rootMeanSquareError: Math.sqrt(squares / n),
  maximum: max,
})
