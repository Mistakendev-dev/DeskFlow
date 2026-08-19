export type AppTheme = 'dark' | 'light' | 'system'

export interface GeneralSettings {
  startWithWindows: boolean
  minimizeToTray: boolean
  closeToTray: boolean
  launchLastWorkspaceOnStartup: boolean
}

export interface AppearanceSettings {
  theme: AppTheme
}

export interface LaunchingSettings {
  defaultLaunchDelaySeconds: number
  windowDetectionTimeoutSeconds: number
  retryFailedApplications: boolean
  maxRetries: number
}

export interface NotificationSettings {
  workspaceLaunched: boolean
  applicationFailed: boolean
  monitorUnavailable: boolean
}

export interface HotkeyBinding {
  id: string
  accelerator: string
  workspaceId: string
  enabled: boolean
}

export interface AppSettings {
  general: GeneralSettings
  appearance: AppearanceSettings
  launching: LaunchingSettings
  notifications: NotificationSettings
  hotkeys: HotkeyBinding[]
  lastLaunchedWorkspaceId: string | null
  onboardingCompleted: boolean
}

export const DEFAULT_SETTINGS: AppSettings = {
  general: {
    startWithWindows: false,
    minimizeToTray: true,
    closeToTray: true,
    launchLastWorkspaceOnStartup: false
  },
  appearance: {
    theme: 'dark'
  },
  launching: {
    defaultLaunchDelaySeconds: 2,
    windowDetectionTimeoutSeconds: 10,
    retryFailedApplications: true,
    maxRetries: 1
  },
  notifications: {
    workspaceLaunched: true,
    applicationFailed: true,
    monitorUnavailable: true
  },
  hotkeys: [],
  lastLaunchedWorkspaceId: null,
  onboardingCompleted: false
}
