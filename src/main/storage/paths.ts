import { app } from 'electron'
import { join } from 'node:path'

export function configDir(): string {
  return join(app.getPath('userData'), 'DeskFlowData')
}

export function workspacesFilePath(): string {
  return join(configDir(), 'workspaces.json')
}

export function settingsFilePath(): string {
  return join(configDir(), 'settings.json')
}

export function activationFilePath(): string {
  return join(configDir(), 'activation.dat')
}
