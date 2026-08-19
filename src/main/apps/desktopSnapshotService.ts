import { generateId } from '@shared/utilities/id'
import type { AppLaunchConfig } from '@shared/types/workspace'
import { listTopLevelWindows, type NativeWindowInfo } from '../native/windowManager'
import { getPrimaryMonitor, listMonitors } from '../native/monitorService'
import { getIconDataUrl } from './appDetectionService'

function monitorIndexForWindow(win: NativeWindowInfo, monitors: ReturnType<typeof listMonitors>): number {
  const found = monitors.find((m) => win.x >= m.x && win.x < m.x + m.width && win.y >= m.y && win.y < m.y + m.height)
  return found ? found.index : getPrimaryMonitor().index
}

/** Snapshots every visible top-level window into launch configs for "Save Current Desktop". */
export async function captureCurrentDesktopApplications(): Promise<AppLaunchConfig[]> {
  const windows = await listTopLevelWindows()
  const monitors = listMonitors()
  const seen = new Set<string>()
  const configs: AppLaunchConfig[] = []
  let order = 0

  for (const win of windows) {
    if (!win.exePath) continue
    if (win.pid === process.pid) continue
    const key = win.exePath.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)

    const monitorIndex = monitorIndexForWindow(win, monitors)
    const monitor = monitors[monitorIndex] ?? getPrimaryMonitor()

    configs.push({
      id: generateId('la'),
      name: win.exeName ?? win.title,
      executablePath: win.exePath,
      iconDataUrl: await getIconDataUrl(win.exePath),
      monitorIndex,
      windowMode: win.isMinimized ? 'minimized' : win.isMaximized ? 'maximized' : 'normal',
      position: { x: win.x - monitor.workAreaX, y: win.y - monitor.workAreaY },
      size: { width: win.width, height: win.height },
      launchArgs: '',
      delaySeconds: order === 0 ? 0 : Math.min(order, 5),
      order
    })
    order++
  }

  return configs
}
