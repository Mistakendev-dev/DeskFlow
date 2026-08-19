import { Notification } from 'electron'
import { IPC_EVENTS } from '@shared/types/ipc'
import type { LaunchResultSummary } from '@shared/types/launch'
import { getWorkspace, markLaunched } from '../storage/workspaceRepo'
import { getSettings, updateSettings } from '../storage/settingsRepo'
import { runWorkspaceLaunch } from './launchEngine'
import { getMainWindow } from '../windows/mainWindow'
import { logger } from '../logging/logger'

export async function launchWorkspaceById(id: string): Promise<LaunchResultSummary | null> {
  const workspace = await getWorkspace(id)
  if (!workspace) {
    logger.warn(`Attempted to launch missing workspace ${id}`)
    return null
  }

  const settings = await getSettings()

  const summary = await runWorkspaceLaunch(workspace, settings, (event) => {
    getMainWindow()?.webContents.send(IPC_EVENTS.launchProgress, event)
  })

  await markLaunched(id)
  await updateSettings({ lastLaunchedWorkspaceId: id })

  if (Notification.isSupported()) {
    if (summary.failed > 0 && settings.notifications.applicationFailed) {
      new Notification({
        title: 'DeskFlow',
        body: `${workspace.name}: ${summary.failed} application${summary.failed === 1 ? '' : 's'} failed to launch.`
      }).show()
    } else if (summary.failed === 0 && settings.notifications.workspaceLaunched) {
      new Notification({
        title: 'DeskFlow',
        body: `${workspace.name} workspace launched successfully.`
      }).show()
    }

    if (summary.monitorWarnings.length > 0 && settings.notifications.monitorUnavailable) {
      new Notification({
        title: 'DeskFlow',
        body: summary.monitorWarnings[0]
      }).show()
    }
  }

  return summary
}
