import type { AppLaunchConfig } from '@shared/types/workspace'
import { Button } from './Button'

interface AppConfigCardProps {
  config: AppLaunchConfig
  monitorAvailable: boolean
  onEdit: () => void
  onRemove: () => void
  onMoveUp: () => void
  onMoveDown: () => void
  isFirst: boolean
  isLast: boolean
}

export function AppConfigCard({
  config,
  monitorAvailable,
  onEdit,
  onRemove,
  onMoveUp,
  onMoveDown,
  isFirst,
  isLast
}: AppConfigCardProps) {
  return (
    <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-base-850 border border-white/[0.05] hover:border-white/[0.1] transition-colors">
      <div className="flex flex-col gap-0.5 shrink-0">
        <button
          onClick={onMoveUp}
          disabled={isFirst}
          className="w-5 h-4 flex items-center justify-center text-zinc-600 hover:text-zinc-300 disabled:opacity-20 disabled:hover:text-zinc-600 text-[10px]"
          aria-label="Move up"
        >
          ▲
        </button>
        <button
          onClick={onMoveDown}
          disabled={isLast}
          className="w-5 h-4 flex items-center justify-center text-zinc-600 hover:text-zinc-300 disabled:opacity-20 disabled:hover:text-zinc-600 text-[10px]"
          aria-label="Move down"
        >
          ▼
        </button>
      </div>

      {config.iconDataUrl ? (
        <img src={config.iconDataUrl} alt="" className="w-9 h-9 rounded-lg shrink-0" />
      ) : (
        <div className="w-9 h-9 rounded-lg bg-base-800 shrink-0" />
      )}

      <div className="min-w-0 flex-1">
        <div className="text-sm font-medium text-zinc-100 truncate">{config.name}</div>
        <div className="text-xs text-zinc-500 truncate">{config.executablePath}</div>
        <div className="flex flex-wrap gap-1.5 mt-1.5">
          <Badge>{monitorAvailable ? `Monitor ${config.monitorIndex + 1}` : `Monitor ${config.monitorIndex + 1} unavailable`}</Badge>
          <Badge>{config.windowMode}</Badge>
          <Badge>
            {config.size.width}×{config.size.height}
          </Badge>
          {config.delaySeconds > 0 && <Badge>{config.delaySeconds}s delay</Badge>}
          {config.launchArgs && <Badge>args</Badge>}
        </div>
      </div>

      <div className="flex gap-1.5 shrink-0">
        <Button variant="ghost" size="sm" onClick={onEdit}>
          Edit
        </Button>
        <Button variant="ghost" size="sm" onClick={onRemove} className="text-red-400 hover:bg-red-500/10">
          Remove
        </Button>
      </div>
    </div>
  )
}

function Badge({ children }: { children: React.ReactNode }) {
  return (
    <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-base-800 text-zinc-400 border border-white/[0.05]">
      {children}
    </span>
  )
}
