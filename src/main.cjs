const { app, BrowserWindow, ipcMain, dialog, screen } = require('electron')
const path = require('node:path')
const fs = require('node:fs')
app.setName('Vibe Water')
const demo = process.argv.includes('--demo')
let win, db, timer
if (!app.requestSingleInstanceLock()) app.quit()
else
  app.whenReady().then(async () => {
    const { store, watcher } = await import('./store.js')
    const start = Date.now()
    if (!demo) {
      const dir = path.join(require('node:os').homedir(), '.vibe-water')
      fs.mkdirSync(dir, { recursive: true, mode: 0o700 })
      db = store(path.join(dir, 'usage.sqlite'))
      const poll = watcher(db)
      poll()
      let errors = 0
      timer = setInterval(() => {
        errors += poll().errors
      }, 1800)
      ipcMain.handle('stats', () => ({
        session: db.rows(start),
        today: db.rows(new Date().setHours(0, 0, 0, 0)),
        lifetime: db.rows(0),
        errors,
      }))
    }
    const { x, y, width } = screen.getPrimaryDisplay().workArea
    win = new BrowserWindow({
      width: 424,
      height: 554,
      x: x + width - 444,
      y: y + 22,
      frame: false,
      resizable: false,
      alwaysOnTop: true,
      show: false,
      backgroundColor: '#101224',
      webPreferences: {
        preload: path.join(__dirname, 'preload.cjs'),
        sandbox: true,
        contextIsolation: true,
        nodeIntegration: false,
      },
    })
    win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
    win.webContents.on('will-navigate', (e) => e.preventDefault())
    ipcMain.on('action', (_, a) => {
      if (a === 'quit') app.quit()
      if (a === 'min') win.minimize()
      if (a === 'compact' || a === 'expand')
        win.setSize(424, a === 'compact' ? 246 : 554)
    })
    ipcMain.handle('save', async (_, url) => {
      if (
        typeof url !== 'string' ||
        !url.startsWith('data:image/png;base64,') ||
        url.length > 5000000
      )
        return
      const { filePath } = await dialog.showSaveDialog(win, {
        defaultPath: 'vibe-water.png',
        filters: [{ name: 'PNG', extensions: ['png'] }],
      })
      if (filePath && filePath.toLowerCase().endsWith('.png'))
        fs.writeFileSync(filePath, Buffer.from(url.split(',')[1], 'base64'))
    })
    await win.loadFile(path.join(__dirname, 'index.html'), {
      query: { demo: demo ? '1' : '0' },
    })
    win.showInactive()
  })
app.on('second-instance', () => {
  win?.restore()
  win?.focus()
})
app.on('window-all-closed', () => app.quit())
app.on('will-quit', () => {
  clearInterval(timer)
  db?.close()
})
