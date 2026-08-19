import type { Workspace } from './workspace'
import type { DetectedApplication } from './application'
import type { MonitorInfo } from './monitor'
import type { AppSettings, HotkeyBinding } from './settings'
import type { LicenseActivationResult, LicenseStatus } from './license'
import type { LaunchResultSummary } from './launch'
import type { DeepPartial } from '../utilities/deepMerge'

export const IPC = {
  workspacesList: 'workspaces:list',
  workspacesGet: 'workspaces:get',
  workspacesCreate: 'workspaces:create',
  workspacesUpdate: 'workspaces:update',
  workspacesDelete: 'workspaces:delete',
  workspacesDuplicate: 'workspaces:duplicate',
  workspacesSaveCurrentDesktop: 'workspaces:saveCurrentDesktop',
  workspacesLaunch: 'workspaces:launch',

  appsListInstalled: 'apps:listInstalled',
  appsListRunning: 'apps:listRunning',
  appsBrowseForExe: 'apps:browseForExe',
  appsCapturePosition: 'apps:capturePosition',
  appsLocate: 'apps:locate',

  monitorsList: 'monitors:list',

  settingsGet: 'settings:get',
  settingsUpdate: 'settings:update',
  settingsExport: 'settings:export',
  settingsImport: 'settings:import',
  settingsReset: 'settings:reset',

  licenseGetStatus: 'license:getStatus',
  licenseActivate: 'license:activate',
  licenseDeactivate: 'license:deactivate',

  hotkeysList: 'hotkeys:list',
  hotkeysSet: 'hotkeys:set',
  hotkeysRemove: 'hotkeys:remove',

  systemOpenExternal: 'system:openExternal',
  systemShowItemInFolder: 'system:showItemInFolder',
  systemGetInfo: 'system:getInfo',

  appWindowMinimize: 'appwindow:minimize',
  appWindowClose: 'appwindow:close'
} as const

export type IpcChannel = (typeof IPC)[keyof typeof IPC]

export const IPC_EVENTS = {
  launchProgress: 'event:launchProgress',
  navigate: 'event:navigate'
} as const

export type IpcEventChannel = (typeof IPC_EVENTS)[keyof typeof IPC_EVENTS]

export interface CapturePositionRequest {
  executablePath?: string
  pid?: number
}

export interface CapturePositionResult {
  found: boolean
  monitorIndex: number
  windowMode: 'normal' | 'maximized' | 'minimized'
  position: { x: number; y: number }
  size: { width: number; height: number }
}

export interface SystemInfo {
  version: string
  username: string
  platform: string
}

export interface IpcRequestMap {
  [IPC.workspacesList]: void
  [IPC.workspacesGet]: { id: string }
  [IPC.workspacesCreate]: { name: string; description?: string }
  [IPC.workspacesUpdate]: { workspace: Workspace }
  [IPC.workspacesDelete]: { id: string }
  [IPC.workspacesDuplicate]: { id: string }
  [IPC.workspacesSaveCurrentDesktop]: { name: string; description?: string }
  [IPC.workspacesLaunch]: { id: string }

  [IPC.appsListInstalled]: void
  [IPC.appsListRunning]: void
  [IPC.appsBrowseForExe]: void
  [IPC.appsCapturePosition]: CapturePositionRequest
  [IPC.appsLocate]: void

  [IPC.monitorsList]: void

  [IPC.settingsGet]: void
  [IPC.settingsUpdate]: { patch: DeepPartial<AppSettings> }
  [IPC.settingsExport]: void
  [IPC.settingsImport]: void
  [IPC.settingsReset]: void

  [IPC.licenseGetStatus]: void
  [IPC.licenseActivate]: { key: string }
  [IPC.licenseDeactivate]: void

  [IPC.hotkeysList]: void
  [IPC.hotkeysSet]: { binding: HotkeyBinding }
  [IPC.hotkeysRemove]: { id: string }

  [IPC.systemOpenExternal]: { url: string }
  [IPC.systemShowItemInFolder]: { path: string }
  [IPC.systemGetInfo]: void

  [IPC.appWindowMinimize]: void
  [IPC.appWindowClose]: void
}

export interface IpcResponseMap {
  [IPC.workspacesList]: Workspace[]
  [IPC.workspacesGet]: Workspace | null
  [IPC.workspacesCreate]: Workspace
  [IPC.workspacesUpdate]: Workspace
  [IPC.workspacesDelete]: boolean
  [IPC.workspacesDuplicate]: Workspace
  [IPC.workspacesSaveCurrentDesktop]: Workspace
  [IPC.workspacesLaunch]: LaunchResultSummary

  [IPC.appsListInstalled]: DetectedApplication[]
  [IPC.appsListRunning]: DetectedApplication[]
  [IPC.appsBrowseForExe]: DetectedApplication | null
  [IPC.appsCapturePosition]: CapturePositionResult
  [IPC.appsLocate]: string | null

  [IPC.monitorsList]: MonitorInfo[]

  [IPC.settingsGet]: AppSettings
  [IPC.settingsUpdate]: AppSettings
  [IPC.settingsExport]: { canceled: boolean; filePath?: string }
  [IPC.settingsImport]: { canceled: boolean; settings?: AppSettings }
  [IPC.settingsReset]: AppSettings

  [IPC.licenseGetStatus]: LicenseStatus
  [IPC.licenseActivate]: LicenseActivationResult
  [IPC.licenseDeactivate]: LicenseStatus

  [IPC.hotkeysList]: HotkeyBinding[]
  [IPC.hotkeysSet]: HotkeyBinding[]
  [IPC.hotkeysRemove]: HotkeyBinding[]

  [IPC.systemOpenExternal]: boolean
  [IPC.systemShowItemInFolder]: boolean
  [IPC.systemGetInfo]: SystemInfo

  [IPC.appWindowMinimize]: void
  [IPC.appWindowClose]: void
}
