import { globalShortcut } from 'electron'
import type { AppSettings } from '@shared/types/settings'
import { launchWorkspaceById } from '../launch/launchOrchestrator'
import { logger } from '../logging/logger'

export function applyHotkeys(settings: AppSettings): void {
  globalShortcut.unregisterAll()

  for (const binding of settings.hotkeys) {
    if (!binding.enabled) continue
    try {
      const registered = globalShortcut.register(binding.accelerator, () => {
        launchWorkspaceById(binding.workspaceId).catch((err: Error) =>
          logger.error(`Hotkey ${binding.accelerator} launch failed: ${err.message}`)
        )
      })
      if (!registered) {
        logger.warn(`Could not register hotkey ${binding.accelerator} — likely already in use.`)
      }
    } catch (err) {
      logger.warn(`Invalid hotkey ${binding.accelerator}: ${(err as Error).message}`)
    }
  }
}

export function releaseHotkeys(): void {
  globalShortcut.unregisterAll()
}
