import { screen } from 'electron'
import type { MonitorInfo } from '@shared/types/monitor'

export function listMonitors(): MonitorInfo[] {
  const displays = screen.getAllDisplays()
  const primaryId = screen.getPrimaryDisplay().id
  return displays.map((display, index) => ({
    index,
    id: String(display.id),
    label: `Monitor ${index + 1}`,
    isPrimary: display.id === primaryId,
    x: display.bounds.x,
    y: display.bounds.y,
    width: display.bounds.width,
    height: display.bounds.height,
    workAreaX: display.workArea.x,
    workAreaY: display.workArea.y,
    workAreaWidth: display.workArea.width,
    workAreaHeight: display.workArea.height,
    scaleFactor: display.scaleFactor
  }))
}

export function findMonitorContainingPoint(x: number, y: number): MonitorInfo | null {
  const monitors = listMonitors()
  return (
    monitors.find((m) => x >= m.x && x < m.x + m.width && y >= m.y && y < m.y + m.height) ??
    null
  )
}

export function getMonitorByIndex(index: number): MonitorInfo | null {
  const monitors = listMonitors()
  return monitors[index] ?? null
}

export function getPrimaryMonitor(): MonitorInfo {
  const monitors = listMonitors()
  return monitors.find((m) => m.isPrimary) ?? monitors[0]
}
