const { app, BrowserWindow, dialog, ipcMain } = require('electron')
const fs = require('node:fs/promises')
const path = require('node:path')

let mainWindow = null

async function readTextFile(filePath) {
  return fs.readFile(filePath, 'utf8')
}

function registerDocumentHandlers() {
  ipcMain.handle('document:open', async () => {
    const result = await dialog.showOpenDialog(mainWindow, {
      title: '打开小说章节',
      properties: ['openFile'],
      filters: [
        { name: '文本文件', extensions: ['txt', 'md'] },
        { name: '所有文件', extensions: ['*'] },
      ],
    })
    if (result.canceled || result.filePaths.length === 0) return null

    const filePath = result.filePaths[0]
    return {
      filePath,
      fileName: path.basename(filePath),
      content: await readTextFile(filePath),
    }
  })

  ipcMain.handle('document:save', async (_event, payload) => {
    if (!payload.filePath) return null
    await fs.writeFile(payload.filePath, payload.content, 'utf8')
    return { filePath: payload.filePath, fileName: path.basename(payload.filePath) }
  })

  ipcMain.handle('document:save-as', async (_event, payload) => {
    const result = await dialog.showSaveDialog(mainWindow, {
      title: '保存小说章节',
      defaultPath: payload.fileName || '未命名章节.txt',
      filters: [{ name: '文本文件', extensions: ['txt'] }],
    })
    if (result.canceled || !result.filePath) return null

    await fs.writeFile(result.filePath, payload.content, 'utf8')
    return { filePath: result.filePath, fileName: path.basename(result.filePath) }
  })

  ipcMain.handle('style:import-samples', async () => {
    const result = await dialog.showOpenDialog(mainWindow, {
      title: '导入你的真人旧稿',
      properties: ['openFile', 'multiSelections'],
      filters: [{ name: '文本文件', extensions: ['txt', 'md'] }],
    })
    if (result.canceled || result.filePaths.length === 0) return []

    return Promise.all(
      result.filePaths.map(async (filePath) => ({
        fileName: path.basename(filePath),
        content: await readTextFile(filePath),
      }))
    )
  })
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1480,
    height: 940,
    minWidth: 1120,
    minHeight: 720,
    backgroundColor: '#f4f2ed',
    titleBarStyle: 'hidden',
    titleBarOverlay: {
      color: '#eeece6',
      symbolColor: '#353632',
      height: 42,
    },
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  })

  if (process.env.NODE_ENV === 'development') {
    void mainWindow.loadURL('http://127.0.0.1:5188')
  } else {
    void mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'))
  }
}

app.whenReady().then(() => {
  registerDocumentHandlers()
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
