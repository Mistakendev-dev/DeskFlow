import { app } from 'electron'
import { generateId } from '@shared/utilities/id'
import type { DetectedApplication } from '@shared/types/application'
import { listTopLevelWindows } from '../native/windowManager'
import { scanStartMenuShortcuts } from '../native/startMenuScanner'
import { logger } from '../logging/logger'

const iconCache = new Map<string, string | undefined>()

export async function getIconDataUrl(executablePath: string): Promise<string | undefined> {
  if (iconCache.has(executablePath)) return iconCache.get(executablePath)
  try {
    const image = await app.getFileIcon(executablePath, { size: 'normal' })
    const dataUrl = image.isEmpty() ? undefined : image.toDataURL()
    iconCache.set(executablePath, dataUrl)
    return dataUrl
  } catch (err) {
    logger.warn(`Failed to read icon for ${executablePath}: ${(err as Error).message}`)
    iconCache.set(executablePath, undefined)
    return undefined
  }
}

export async function listRunningApplications(): Promise<DetectedApplication[]> {
  const windows = await listTopLevelWindows()
  const byPath = new Map<string, DetectedApplication>()

  for (const win of windows) {
    if (!win.exePath) continue
    const key = win.exePath.toLowerCase()
    if (byPath.has(key)) continue
    byPath.set(key, {
      id: generateId('app'),
      name: win.exeName ?? win.title,
      executablePath: win.exePath,
      isRunning: true,
      pid: win.pid,
      windowTitle: win.title
    })
  }

  const results = Array.from(byPath.values())
  await Promise.all(
    results.map(async (appEntry) => {
      appEntry.iconDataUrl = await getIconDataUrl(appEntry.executablePath)
    })
  )
  return results
}

export async function listInstalledApplications(): Promise<DetectedApplication[]> {
  const shortcuts = await scanStartMenuShortcuts()
  const running = await listRunningApplications()
  const runningPaths = new Set(running.map((r) => r.executablePath.toLowerCase()))

  const results: DetectedApplication[] = shortcuts.map((shortcut) => ({
    id: generateId('app'),
    name: shortcut.name,
    executablePath: shortcut.targetPath,
    isRunning: runningPaths.has(shortcut.targetPath.toLowerCase())
  }))

  await Promise.all(
    results.map(async (appEntry) => {
      appEntry.iconDataUrl = await getIconDataUrl(appEntry.executablePath)
    })
  )

  results.sort((a, b) => a.name.localeCompare(b.name))
  return results
}
