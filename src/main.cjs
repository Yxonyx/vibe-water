const { app, BrowserWindow, ipcMain, dialog, screen } = require('electron')
const path = require('node:path')
const fs = require('node:fs')
app.setName('Vibe Water')
const demo = process.argv.includes('--demo')
let win, db, timer
if (!app.requestSingleInstanceLock()) app.quit()
else
  app.whenReady().then(async () => {
    const { store, watcher, activityTracker } = await import('./store.js')
    const start = Date.now()
    if (!demo) {
      const dir = path.join(require('node:os').homedir(), '.vibe-water')
      fs.mkdirSync(dir, { recursive: true, mode: 0o700 })
      db = store(path.join(dir, 'usage.sqlite'))
      const tracker = activityTracker()
      const poll = watcher(db, undefined, tracker)
      poll()
      let errors = 0
      timer = setInterval(() => {
        errors += poll().errors
      }, 900)
      ipcMain.handle('stats', () => ({
        active: tracker.active(),
        session: db.rows(start),
        today: db.rows(new Date().setHours(0, 0, 0, 0)),
        lifetime: db.rows(0),
        errors,
      }))
    }
    const { x, y, width } = screen.getPrimaryDisplay().workArea
    win = new BrowserWindow({
      width: 264,
      height: 32,
      x: x + width - 284,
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
      if (['idle', 'compact', 'expand'].includes(a)) {
        const b = win.getBounds(),
          area = screen.getDisplayMatching(b).workArea
        const width = a === 'expand' ? 424 : 264,
          height = a === 'expand' ? 554 : a === 'compact' ? 96 : 32
        const x = Math.max(
          area.x,
          Math.min(area.x + area.width - width, b.x + b.width - width),
        )
        const y = Math.max(area.y, Math.min(area.y + area.height - height, b.y))
        win.setBounds({ x, y, width, height })
      }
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
