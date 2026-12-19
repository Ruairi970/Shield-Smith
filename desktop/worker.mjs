import { index, texture } from './discover.mjs'
import { parentPort as port, workerData } from 'node:worker_threads'
import fs from 'node:fs'
const log = (msg) => {
  try {
    fs.appendFileSync(workerData.log, new Date().toISOString() + ' ' + msg + '\n')
  } catch {}
}
try {
  const tokens = new Map()
  port.on('message', async ({ id, seq }) => {
    try {
      port.postMessage({ seq, bytes: await texture(tokens, id) })
    } catch (e) {
      log(e.message)
      port.postMessage({ seq })
    }
  })
  const db = await index({ ...workerData, log }, (source) => port.postMessage({ source }), tokens)
  port.postMessage({ done: true, playset: db.playset })
} catch (e) {
  log(e.stack)
  port.postMessage({ error: true })
}
