import type { MonitorInfo } from './monitor'

export type WindowMode = 'normal' | 'maximized' | 'minimized'

export type BrowserChoice = 'default' | 'chrome' | 'edge' | 'firefox'

export interface Rect {
  x: number
  y: number
  width: number
  height: number
}

export interface AppLaunchConfig {
  id: string
  name: string
  executablePath: string
  iconDataUrl?: string
  monitorIndex: number
  windowMode: WindowMode
  position: { x: number; y: number }
  size: { width: number; height: number }
  launchArgs: string
  delaySeconds: number
  order: number
}

export interface WebsiteLaunchConfig {
  id: string
  name: string
  url: string
  browser: BrowserChoice
  monitorIndex: number
  windowMode: WindowMode
  position: { x: number; y: number }
  size: { width: number; height: number }
  delaySeconds: number
  order: number
}

export interface Workspace {
  id: string
  name: string
  description: string
  icon: string
  applications: AppLaunchConfig[]
  websites: WebsiteLaunchConfig[]
  monitorSnapshot: MonitorInfo[]
  createdAt: number
  updatedAt: number
  lastLaunched: number | null
}

export function createEmptyWorkspace(id: string, name: string): Workspace {
  const now = Date.now()
  return {
    id,
    name,
    description: '',
    icon: '\u{1F5A5}',
    applications: [],
    websites: [],
    monitorSnapshot: [],
    createdAt: now,
    updatedAt: now,
    lastLaunched: null
  }
}
