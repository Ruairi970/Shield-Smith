const { app, ipcMain, BrowserWindow, dialog, clipboard, session } = require('electron')
const fs = require('node:fs'),
  path = require('node:path'),
  { Worker } = require('node:worker_threads')
let win,
  worker,
  seq = 0,
  pending = new Map()
app.setName('ShieldSmith')
const local = (f) => path.join(app.getPath('userData'), f)
function scan() {
  worker?.terminate()
  for (const resolve of pending.values()) resolve()
  pending.clear()
  let chosen = []
  try {
    chosen = JSON.parse(fs.readFileSync(local('folders.json'), 'utf8'))
  } catch {}
  worker = new Worker(path.join(__dirname, 'worker.mjs'), {
    workerData: {
      docs: app.getPath('documents'),
      chosen,
      log: local('index.log'),
      cache: local('index.json'),
    },
  })
  const send = (m) => {
    if (!win.isDestroyed()) win.webContents.send('progress', m)
  }
  worker.on('message', (m) => {
    if (m.seq) {
      pending.get(m.seq)?.(m.bytes)
      pending.delete(m.seq)
    } else send(m)
  })
  worker.on('error', () => send({ error: true }))
}
app.whenReady().then(() => {
  session.defaultSession.setPermissionRequestHandler((_, __, done) => done(false))
  win = new BrowserWindow({
    width: 1480,
    height: 940,
    minWidth: 960,
    minHeight: 650,
    backgroundColor: '#15181d',
    title: 'ShieldSmith',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
    },
  })
  win.removeMenu()
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  win.webContents.on('will-navigate', (e) => e.preventDefault())
  ipcMain.handle('scan', scan)
  ipcMain.handle('choose', async () => {
    const res = await dialog.showOpenDialog(win, {
      title: 'Locate Crusader Kings III or a mod',
      properties: ['openDirectory'],
    })
    if (res.canceled) return false
    let folders = []
    try {
      folders = JSON.parse(fs.readFileSync(local('folders.json'), 'utf8'))
    } catch {}
    fs.writeFileSync(local('folders.json'), JSON.stringify([...new Set([...res.filePaths, ...folders])]))
    return true
  })
  ipcMain.handle(
    'texture',
    (_, id) =>
      new Promise((done) => {
        const n = ++seq
        pending.set(n, done)
        worker.postMessage({ id, seq: n })
        setTimeout(() => {
          if (pending.delete(n)) done()
        }, 30000).unref()
      }),
  )
  ipcMain.handle('copy', (_, s) => clipboard.writeText(s))
  ipcMain.handle('paste', () => clipboard.readText())
  win.loadFile(path.join(__dirname, '../dist/index.html'))
})
app.on('window-all-closed', () => {
  worker?.terminate()
  app.quit()
})
