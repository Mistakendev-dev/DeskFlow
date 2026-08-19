import type { CapturePositionRequest, CapturePositionResult } from '@shared/types/ipc'
import type { WindowMode } from '@shared/types/workspace'
import { listTopLevelWindows } from '../native/windowManager'
import { getPrimaryMonitor, listMonitors } from '../native/monitorService'

function windowModeOf(win: { isMinimized: boolean; isMaximized: boolean }): WindowMode {
  if (win.isMinimized) return 'minimized'
  if (win.isMaximized) return 'maximized'
  return 'normal'
}

function monitorIndexForPoint(x: number, y: number): number {
  const monitors = listMonitors()
  const found = monitors.find((m) => x >= m.x && x < m.x + m.width && y >= m.y && y < m.y + m.height)
  return found ? found.index : getPrimaryMonitor().index
}

export async function captureWindowPosition(request: CapturePositionRequest): Promise<CapturePositionResult> {
  const windows = await listTopLevelWindows()
  const match = windows.find((w) => {
    if (request.pid !== undefined && w.pid === request.pid) return true
    if (
      request.executablePath &&
      w.exePath &&
      w.exePath.toLowerCase() === request.executablePath.toLowerCase()
    ) {
      return true
    }
    return false
  })

  if (!match) {
    return {
      found: false,
      monitorIndex: 0,
      windowMode: 'normal',
      position: { x: 0, y: 0 },
      size: { width: 1024, height: 768 }
    }
  }

  const monitorIndex = monitorIndexForPoint(match.x, match.y)
  const monitors = listMonitors()
  const monitor = monitors[monitorIndex] ?? getPrimaryMonitor()

  return {
    found: true,
    monitorIndex,
    windowMode: windowModeOf(match),
    position: { x: match.x - monitor.workAreaX, y: match.y - monitor.workAreaY },
    size: { width: match.width, height: match.height }
  }
}
