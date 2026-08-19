import { Menu, Tray, app, nativeImage } from 'electron'
import { join } from 'node:path'
import { listWorkspaces } from '../storage/workspaceRepo'
import { launchWorkspaceById } from '../launch/launchOrchestrator'
import { getMainWindow, showAndFocusMainWindow } from '../windows/mainWindow'
import { setQuitting } from '../state/appState'
import { IPC_EVENTS } from '@shared/types/ipc'
import { logger } from '../logging/logger'

let tray: Tray | null = null

function loadTrayIcon() {
  const candidatePath = join(__dirname, '../../build/icon.ico')
  const image = nativeImage.createFromPath(candidatePath)
  if (!image.isEmpty()) return image
  return nativeImage.createEmpty()
}

function navigateTo(page: string): void {
  showAndFocusMainWindow()
  getMainWindow()?.webContents.send(IPC_EVENTS.navigate, page)
}

export async function createTray(): Promise<Tray> {
  tray = new Tray(loadTrayIcon())
  tray.setToolTip('DeskFlow')
  tray.on('click', () => showAndFocusMainWindow())
  await refreshTrayMenu()
  return tray
}

export async function refreshTrayMenu(): Promise<void> {
  if (!tray) return
  const workspaces = await listWorkspaces()

  const launchItems = workspaces.slice(0, 10).map((workspace) => ({
    label: `Launch ${workspace.name}`,
    click: () => {
      launchWorkspaceById(workspace.id).catch((err: Error) =>
        logger.error(`Tray launch of ${workspace.name} failed: ${err.message}`)
      )
    }
  }))

  const menu = Menu.buildFromTemplate([
    { label: 'DeskFlow', enabled: false },
    { type: 'separator' },
    ...(launchItems.length > 0 ? launchItems : [{ label: 'No workspaces yet', enabled: false }]),
    { type: 'separator' },
    { label: 'Open DeskFlow', click: () => showAndFocusMainWindow() },
    { label: 'Settings', click: () => navigateTo('settings') },
    { type: 'separator' },
    {
      label: 'Exit',
      click: () => {
        setQuitting(true)
        app.quit()
      }
    }
  ])

  tray.setContextMenu(menu)
}

export function getTray(): Tray | null {
  return tray
}
