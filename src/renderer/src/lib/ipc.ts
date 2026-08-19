import { IPC, IPC_EVENTS } from '@shared/types/ipc'
import type { Workspace } from '@shared/types/workspace'
import type { DeepPartial } from '@shared/utilities/deepMerge'
import type { AppSettings, HotkeyBinding } from '@shared/types/settings'

const call = window.deskflow.invoke

export const api = {
  workspaces: {
    list: () => call(IPC.workspacesList),
    get: (id: string) => call(IPC.workspacesGet, { id }),
    create: (name: string, description?: string) => call(IPC.workspacesCreate, { name, description }),
    update: (workspace: Workspace) => call(IPC.workspacesUpdate, { workspace }),
    remove: (id: string) => call(IPC.workspacesDelete, { id }),
    duplicate: (id: string) => call(IPC.workspacesDuplicate, { id }),
    saveCurrentDesktop: (name: string, description?: string) =>
      call(IPC.workspacesSaveCurrentDesktop, { name, description }),
    launch: (id: string) => call(IPC.workspacesLaunch, { id })
  },
  apps: {
    listInstalled: () => call(IPC.appsListInstalled),
    listRunning: () => call(IPC.appsListRunning),
    browseForExe: () => call(IPC.appsBrowseForExe),
    capturePosition: (request: { executablePath?: string; pid?: number }) =>
      call(IPC.appsCapturePosition, request),
    locate: () => call(IPC.appsLocate)
  },
  monitors: {
    list: () => call(IPC.monitorsList)
  },
  settings: {
    get: () => call(IPC.settingsGet),
    update: (patch: DeepPartial<AppSettings>) => call(IPC.settingsUpdate, { patch }),
    export: () => call(IPC.settingsExport),
    import: () => call(IPC.settingsImport),
    reset: () => call(IPC.settingsReset)
  },
  license: {
    getStatus: () => call(IPC.licenseGetStatus),
    activate: (key: string) => call(IPC.licenseActivate, { key }),
    deactivate: () => call(IPC.licenseDeactivate)
  },
  hotkeys: {
    list: () => call(IPC.hotkeysList),
    set: (binding: HotkeyBinding) => call(IPC.hotkeysSet, { binding }),
    remove: (id: string) => call(IPC.hotkeysRemove, { id })
  },
  system: {
    openExternal: (url: string) => call(IPC.systemOpenExternal, { url }),
    showItemInFolder: (path: string) => call(IPC.systemShowItemInFolder, { path }),
    getInfo: () => call(IPC.systemGetInfo)
  },
  appWindow: {
    minimize: () => call(IPC.appWindowMinimize),
    close: () => call(IPC.appWindowClose)
  }
}

export function onLaunchProgress(listener: (payload: unknown) => void): () => void {
  return window.deskflow.on(IPC_EVENTS.launchProgress, listener)
}

export function onNavigate(listener: (page: unknown) => void): () => void {
  return window.deskflow.on(IPC_EVENTS.navigate, listener)
}
