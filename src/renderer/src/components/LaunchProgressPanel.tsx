import { useLaunchStore } from '../stores/useLaunchStore'
import { useWorkspaceStore } from '../stores/useWorkspaceStore'
import type { LaunchItemStatus } from '@shared/types/launch'

const STATUS_ICON: Record<LaunchItemStatus, string> = {
  pending: '○',
  waiting_delay: '○',
  launching: '⏳',
  waiting_window: '⏳',
  positioning: '⏳',
  success: '✓',
  failed: '✕',
  skipped: '⊘'
}

const STATUS_COLOR: Record<LaunchItemStatus, string> = {
  pending: 'text-zinc-600',
  waiting_delay: 'text-zinc-500',
  launching: 'text-accent-400',
  waiting_window: 'text-accent-400',
  positioning: 'text-accent-400',
  success: 'text-emerald-400',
  failed: 'text-red-400',
  skipped: 'text-zinc-600'
}

const STATUS_LABEL: Record<LaunchItemStatus, string> = {
  pending: 'Queued',
  waiting_delay: 'Waiting',
  launching: 'Launching…',
  waiting_window: 'Waiting for window…',
  positioning: 'Positioning…',
  success: 'Done',
  failed: 'Failed',
  skipped: 'Skipped'
}

export function LaunchProgressPanel() {
  const runs = useLaunchStore((s) => s.runs)
  const dismiss = useLaunchStore((s) => s.dismiss)
  const workspaces = useWorkspaceStore((s) => s.workspaces)

  const activeRuns = Object.values(runs)
  if (activeRuns.length === 0) return null

  return (
    <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 flex flex-col gap-3 items-center pointer-events-none">
      {activeRuns.map((run) => {
        const workspace = workspaces.find((w) => w.id === run.workspaceId)
        return (
          <div
            key={run.runId}
            className="pointer-events-auto w-96 panel px-5 py-4 animate-slide-up"
          >
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-sm font-semibold text-zinc-100">
                {run.done ? 'Launched' : 'Launching'} {workspace?.name ?? 'workspace'}…
              </h4>
              {run.done && (
                <button
                  onClick={() => dismiss(run.workspaceId)}
                  className="text-zinc-500 hover:text-zinc-300 text-sm leading-none"
                  aria-label="Dismiss"
                >
                  &times;
                </button>
              )}
            </div>
            <div className="space-y-1.5 max-h-48 overflow-y-auto">
              {run.items.map((item) => (
                <div key={item.itemId} className="flex items-center gap-2 text-xs">
                  <span className={`w-4 text-center ${STATUS_COLOR[item.status]}`}>{STATUS_ICON[item.status]}</span>
                  <span className="flex-1 text-zinc-300 truncate">{item.name}</span>
                  <span className={`shrink-0 ${STATUS_COLOR[item.status]}`}>
                    {item.message ?? STATUS_LABEL[item.status]}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )
      })}
    </div>
  )
}
