import type { MonitorInfo } from '@shared/types/monitor'
import type { WindowMode } from '@shared/types/workspace'
import type { PositionWindowTarget } from '../native/windowManager'

export interface ResolvedTarget {
  target: PositionWindowTarget
  monitorFallback: boolean
}

/** Maps a workspace item's saved (monitor-relative) position onto the monitors actually
 * connected right now, falling back to the primary monitor if the saved one is missing. */
export function resolveTarget(
  monitors: MonitorInfo[],
  monitorIndex: number,
  position: { x: number; y: number },
  size: { width: number; height: number },
  windowMode: WindowMode
): ResolvedTarget {
  const monitor = monitors[monitorIndex] ?? monitors.find((m) => m.isPrimary) ?? monitors[0]
  const monitorFallback = monitors[monitorIndex] === undefined

  if (!monitor) {
    return {
      target: { x: position.x, y: position.y, width: size.width, height: size.height, windowMode },
      monitorFallback: true
    }
  }

  return {
    target: {
      x: monitor.workAreaX + position.x,
      y: monitor.workAreaY + position.y,
      width: size.width,
      height: size.height,
      windowMode
    },
    monitorFallback
  }
}
