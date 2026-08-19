import { describe, expect, it } from 'vitest'
import { resolveTarget } from '@main/launch/resolveTarget'
import type { MonitorInfo } from '@shared/types/monitor'

function monitor(overrides: Partial<MonitorInfo>): MonitorInfo {
  return {
    index: 0,
    id: '1',
    label: 'Monitor 1',
    isPrimary: true,
    x: 0,
    y: 0,
    width: 1920,
    height: 1080,
    workAreaX: 0,
    workAreaY: 0,
    workAreaWidth: 1920,
    workAreaHeight: 1040,
    scaleFactor: 1,
    ...overrides
  }
}

describe('resolveTarget', () => {
  it('places the window relative to the requested monitor origin', () => {
    const monitors = [monitor({ index: 0 }), monitor({ index: 1, id: '2', x: 1920, workAreaX: 1920, isPrimary: false })]
    const { target, monitorFallback } = resolveTarget(monitors, 1, { x: 100, y: 50 }, { width: 800, height: 600 }, 'normal')
    expect(monitorFallback).toBe(false)
    expect(target).toEqual({ x: 2020, y: 50, width: 800, height: 600, windowMode: 'normal' })
  })

  it('falls back to the primary monitor when the requested one is missing', () => {
    const monitors = [monitor({ index: 0, isPrimary: true })]
    const { target, monitorFallback } = resolveTarget(monitors, 2, { x: 10, y: 10 }, { width: 400, height: 300 }, 'maximized')
    expect(monitorFallback).toBe(true)
    expect(target.x).toBe(10)
    expect(target.y).toBe(10)
  })
})
