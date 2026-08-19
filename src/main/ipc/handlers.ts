import { BrowserWindow, app, dialog, ipcMain, shell } from 'electron'
import { readFile, writeFile } from 'node:fs/promises'
import * as os from 'node:os'
import { generateId } from '@shared/utilities/id'
import { validateAccelerator } from '@shared/utilities/hotkeys'
import { IPC } from '@shared/types/ipc'
import type { Workspace } from '@shared/types/workspace'
import type { HotkeyBinding } from '@shared/types/settings'
import * as workspaceRepo from '../storage/workspaceRepo'
import * as settingsRepo from '../storage/settingsRepo'
import { listMonitors } from '../native/monitorService'
import { listInstalledApplications, listRunningApplications, getIconDataUrl } from '../apps/appDetectionService'
import { captureWindowPosition } from '../apps/captureService'
import { captureCurrentDesktopApplications } from '../apps/desktopSnapshotService'
import { launchWorkspaceById } from '../launch/launchOrchestrator'
import { getLicenseStatus, activateLicense, deactivateLicense } from '../license/licenseService'
import { applyHotkeys } from '../hotkeys/hotkeyService'
import { refreshTrayMenu } from '../tray/trayService'
import { logger } from '../logging/logger'

function assertString(value: unknown, field: string): asserts value is string {
  if (typeof value !== 'string' || value.length === 0) {
    throw new Error(`Invalid or missing "${field}"`)
  }
}

function windowFor(event: Electron.IpcMainInvokeEvent): BrowserWindow | undefined {
  return BrowserWindow.fromWebContents(event.sender) ?? undefined
}

function openDialog(
  win: BrowserWindow | undefined,
  options: Electron.OpenDialogOptions
): Promise<Electron.OpenDialogReturnValue> {
  return win ? dialog.showOpenDialog(win, options) : dialog.showOpenDialog(options)
}

function saveDialog(
  win: BrowserWindow | undefined,
  options: Electron.SaveDialogOptions
): Promise<Electron.SaveDialogReturnValue> {
  return win ? dialog.showSaveDialog(win, options) : dialog.showSaveDialog(options)
}

export function registerIpcHandlers(): void {
  ipcMain.handle(IPC.workspacesList, async () => workspaceRepo.listWorkspaces())

  ipcMain.handle(IPC.workspacesGet, async (_e, payload) => {
    assertString(payload?.id, 'id')
    return workspaceRepo.getWorkspace(payload.id)
  })

  ipcMain.handle(IPC.workspacesCreate, async (_e, payload) => {
    assertString(payload?.name, 'name')
    const workspace = await workspaceRepo.createWorkspace(payload.name, payload.description ?? '')
    await refreshTrayMenu()
    return workspace
  })

  ipcMain.handle(IPC.workspacesUpdate, async (_e, payload) => {
    const workspace = payload?.workspace as Workspace
    if (!workspace || typeof workspace.id !== 'string') throw new Error('Invalid workspace payload')
    const updated = await workspaceRepo.updateWorkspace(workspace)
    await refreshTrayMenu()
    return updated
  })

  ipcMain.handle(IPC.workspacesDelete, async (_e, payload) => {
    assertString(payload?.id, 'id')
    const result = await workspaceRepo.deleteWorkspace(payload.id)
    await refreshTrayMenu()
    return result
  })

  ipcMain.handle(IPC.workspacesDuplicate, async (_e, payload) => {
    assertString(payload?.id, 'id')
    const copy = await workspaceRepo.duplicateWorkspace(payload.id)
    if (!copy) throw new Error('Workspace not found')
    await refreshTrayMenu()
    return copy
  })

  ipcMain.handle(IPC.workspacesSaveCurrentDesktop, async (_e, payload) => {
    assertString(payload?.name, 'name')
    const [applications, monitorSnapshot] = await Promise.all([
      captureCurrentDesktopApplications(),
      Promise.resolve(listMonitors())
    ])
    const workspace = await workspaceRepo.createWorkspace(payload.name, payload.description ?? '')
    workspace.applications = applications
    workspace.monitorSnapshot = monitorSnapshot
    const saved = await workspaceRepo.updateWorkspace(workspace)
    await refreshTrayMenu()
    return saved
  })

  ipcMain.handle(IPC.workspacesLaunch, async (_e, payload) => {
    assertString(payload?.id, 'id')
    const summary = await launchWorkspaceById(payload.id)
    if (!summary) throw new Error('Workspace not found')
    return summary
  })

  ipcMain.handle(IPC.appsListInstalled, async () => listInstalledApplications())
  ipcMain.handle(IPC.appsListRunning, async () => listRunningApplications())

  ipcMain.handle(IPC.appsBrowseForExe, async (event) => {
    const win = windowFor(event)
    const result = await openDialog(win, {
      title: 'Choose an application',
      properties: ['openFile'],
      filters: [{ name: 'Applications', extensions: ['exe'] }]
    })
    if (result.canceled || result.filePaths.length === 0) return null
    const executablePath = result.filePaths[0]
    return {
      id: generateId('app'),
      name: executablePath.split('\\').pop()?.replace(/\.exe$/i, '') ?? executablePath,
      executablePath,
      isRunning: false,
      iconDataUrl: await getIconDataUrl(executablePath)
    }
  })

  ipcMain.handle(IPC.appsCapturePosition, async (_e, payload) => {
    return captureWindowPosition(payload ?? {})
  })

  ipcMain.handle(IPC.appsLocate, async (event) => {
    const win = windowFor(event)
    const result = await openDialog(win, {
      title: 'Locate application',
      properties: ['openFile'],
      filters: [{ name: 'Applications', extensions: ['exe'] }]
    })
    if (result.canceled || result.filePaths.length === 0) return null
    return result.filePaths[0]
  })

  ipcMain.handle(IPC.monitorsList, async () => listMonitors())

  ipcMain.handle(IPC.settingsGet, async () => settingsRepo.getSettings())

  ipcMain.handle(IPC.settingsUpdate, async (_e, payload) => {
    const updated = await settingsRepo.updateSettings(payload?.patch ?? {})
    applyHotkeys(updated)
    return updated
  })

  ipcMain.handle(IPC.settingsExport, async (event) => {
    const win = windowFor(event)
    const result = await saveDialog(win, {
      title: 'Export DeskFlow configuration',
      defaultPath: 'deskflow-config.json',
      filters: [{ name: 'JSON', extensions: ['json'] }]
    })
    if (result.canceled || !result.filePath) return { canceled: true }

    const [settings, workspaces] = await Promise.all([settingsRepo.getSettings(), workspaceRepo.listWorkspaces()])
    const bundle = { version: 1, exportedAt: Date.now(), settings, workspaces }
    await writeFile(result.filePath, JSON.stringify(bundle, null, 2), 'utf8')
    return { canceled: false, filePath: result.filePath }
  })

  ipcMain.handle(IPC.settingsImport, async (event) => {
    const win = windowFor(event)
    const result = await openDialog(win, {
      title: 'Import DeskFlow configuration',
      properties: ['openFile'],
      filters: [{ name: 'JSON', extensions: ['json'] }]
    })
    if (result.canceled || result.filePaths.length === 0) return { canceled: true }

    try {
      const raw = await readFile(result.filePaths[0], 'utf8')
      const parsed = JSON.parse(raw)
      if (!parsed || typeof parsed !== 'object') throw new Error('Malformed configuration file')

      if (parsed.settings) {
        await settingsRepo.updateSettings(parsed.settings)
      }
      if (Array.isArray(parsed.workspaces)) {
        await workspaceRepo.replaceAllWorkspaces(parsed.workspaces)
      }
      const settings = await settingsRepo.getSettings()
      applyHotkeys(settings)
      await refreshTrayMenu()
      return { canceled: false, settings }
    } catch (err) {
      logger.error(`Failed to import configuration: ${(err as Error).message}`)
      throw new Error('That file is not a valid DeskFlow configuration export.')
    }
  })

  ipcMain.handle(IPC.settingsReset, async () => {
    const settings = await settingsRepo.resetSettings()
    applyHotkeys(settings)
    return settings
  })

  ipcMain.handle(IPC.licenseGetStatus, async () => getLicenseStatus())
  ipcMain.handle(IPC.licenseActivate, async (_e, payload) => {
    assertString(payload?.key, 'key')
    return activateLicense(payload.key)
  })
  ipcMain.handle(IPC.licenseDeactivate, async () => deactivateLicense())

  ipcMain.handle(IPC.hotkeysList, async () => {
    const settings = await settingsRepo.getSettings()
    return settings.hotkeys
  })

  ipcMain.handle(IPC.hotkeysSet, async (_e, payload) => {
    const binding = payload?.binding as HotkeyBinding
    if (!binding || typeof binding.accelerator !== 'string' || typeof binding.workspaceId !== 'string') {
      throw new Error('Invalid hotkey binding')
    }
    const validation = validateAccelerator(binding.accelerator)
    if (!validation.valid) throw new Error(validation.reason ?? 'Invalid shortcut')

    const settings = await settingsRepo.getSettings()
    const id = binding.id && binding.id.length > 0 ? binding.id : generateId('hk')
    const duplicate = settings.hotkeys.some((h) => h.id !== id && h.accelerator === binding.accelerator && h.enabled)
    if (duplicate) throw new Error('That shortcut is already assigned to another workspace.')

    const existingIndex = settings.hotkeys.findIndex((h) => h.id === id)
    const nextBinding: HotkeyBinding = { ...binding, id }
    const nextHotkeys =
      existingIndex === -1
        ? [...settings.hotkeys, nextBinding]
        : settings.hotkeys.map((h) => (h.id === id ? nextBinding : h))

    const updated = await settingsRepo.updateSettings({ hotkeys: nextHotkeys })
    applyHotkeys(updated)
    return updated.hotkeys
  })

  ipcMain.handle(IPC.hotkeysRemove, async (_e, payload) => {
    assertString(payload?.id, 'id')
    const settings = await settingsRepo.getSettings()
    const nextHotkeys = settings.hotkeys.filter((h) => h.id !== payload.id)
    const updated = await settingsRepo.updateSettings({ hotkeys: nextHotkeys })
    applyHotkeys(updated)
    return updated.hotkeys
  })

  ipcMain.handle(IPC.systemOpenExternal, async (_e, payload) => {
    assertString(payload?.url, 'url')
    if (!/^https?:\/\//i.test(payload.url) && !/^mailto:/i.test(payload.url)) {
      throw new Error('Only http(s) and mailto links can be opened.')
    }
    await shell.openExternal(payload.url)
    return true
  })

  ipcMain.handle(IPC.systemShowItemInFolder, async (_e, payload) => {
    assertString(payload?.path, 'path')
    shell.showItemInFolder(payload.path)
    return true
  })

  ipcMain.handle(IPC.systemGetInfo, async () => {
    return {
      version: app.getVersion(),
      username: os.userInfo().username,
      platform: process.platform
    }
  })

  ipcMain.handle(IPC.appWindowMinimize, async (event) => {
    windowFor(event)?.minimize()
  })

  ipcMain.handle(IPC.appWindowClose, async (event) => {
    windowFor(event)?.close()
  })
}
