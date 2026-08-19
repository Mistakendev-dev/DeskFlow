export type LaunchItemStatus =
  | 'pending'
  | 'waiting_delay'
  | 'launching'
  | 'waiting_window'
  | 'positioning'
  | 'success'
  | 'failed'
  | 'skipped'

export interface LaunchItemProgress {
  itemId: string
  kind: 'app' | 'website'
  name: string
  status: LaunchItemStatus
  message?: string
}

export interface LaunchProgressEvent {
  workspaceId: string
  runId: string
  items: LaunchItemProgress[]
  done: boolean
  startedAt: number
}

export interface LaunchResultSummary {
  workspaceId: string
  runId: string
  succeeded: number
  failed: number
  skipped: number
  total: number
  monitorWarnings: string[]
}
