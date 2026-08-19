import { Menu, app } from 'electron'
import { registerIpcHandlers } from './ipc/handlers'
import { createMainWindow, getMainWindow, showAndFocusMainWindow } from './windows/mainWindow'
import { createTray } from './tray/trayService'
import { applyHotkeys, releaseHotkeys } from './hotkeys/hotkeyService'
import { getSettings } from './storage/settingsRepo'
import { launchWorkspaceById } from './launch/launchOrchestrator'
import { setQuitting } from './state/appState'
import { logger } from './logging/logger'

const gotLock = app.requestSingleInstanceLock()

if (!gotLock) {
  app.quit()
} else {
  app.on('second-instance', () => {
    showAndFocusMainWindow()
  })

  app.whenReady().then(async () => {
    Menu.setApplicationMenu(null)
    registerIpcHandlers()
    createMainWindow()
    await createTray()

    const settings = await getSettings()
    applyHotkeys(settings)
    app.setLoginItemSettings({ openAtLogin: settings.general.startWithWindows })

    if (settings.general.launchLastWorkspaceOnStartup && settings.lastLaunchedWorkspaceId) {
      launchWorkspaceById(settings.lastLaunchedWorkspaceId).catch((err: Error) => {
        logger.error(`Startup workspace launch failed: ${err.message}`)
      })
    }
  })

  app.on('window-all-closed', () => {
    // DeskFlow keeps running from the tray; only "Exit" in the tray menu quits.
  })

  app.on('activate', () => {
    if (!getMainWindow()) createMainWindow()
    else showAndFocusMainWindow()
  })

  app.on('before-quit', () => {
    setQuitting(true)
    releaseHotkeys()
  })
}
