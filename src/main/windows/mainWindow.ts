import { BrowserWindow, app, shell } from 'electron'
import { join } from 'node:path'
import { isDev } from '../util/env'
import { isQuitting, setQuitting } from '../state/appState'
import { getSettings } from '../storage/settingsRepo'

let mainWindow: BrowserWindow | null = null

export function getMainWindow(): BrowserWindow | null {
  return mainWindow
}

export function createMainWindow(): BrowserWindow {
  const win = new BrowserWindow({
    width: 1320,
    height: 840,
    minWidth: 1000,
    minHeight: 640,
    show: false,
    icon: join(__dirname, '../../build/icon.ico'),
    frame: false,
    titleBarStyle: 'hidden',
    titleBarOverlay: { color: '#0c0c0f', symbolColor: '#c9cad1', height: 40 },
    backgroundColor: '#0a0a0c',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  })

  win.on('ready-to-show', () => win.show())

  win.webContents.setWindowOpenHandler(({ url }) => {
    void shell.openExternal(url)
    return { action: 'deny' }
  })

  win.on('close', (event) => {
    if (isQuitting()) return
    event.preventDefault()
    void getSettings().then((settings) => {
      if (settings.general.closeToTray) {
        win.hide()
      } else {
        setQuitting(true)
        app.quit()
      }
    })
  })

  win.on('closed', () => {
    mainWindow = null
  })

  if (isDev && process.env.ELECTRON_RENDERER_URL) {
    void win.loadURL(process.env.ELECTRON_RENDERER_URL)
  } else {
    void win.loadFile(join(__dirname, '../renderer/index.html'))
  }

  mainWindow = win
  return win
}

export function showAndFocusMainWindow(): void {
  const win = mainWindow ?? createMainWindow()
  if (win.isMinimized()) win.restore()
  win.show()
  win.focus()
}
