import type { WebsiteLaunchConfig } from '@shared/types/workspace'
import { Button } from './Button'

interface WebsiteCardProps {
  config: WebsiteLaunchConfig
  monitorAvailable: boolean
  onEdit: () => void
  onRemove: () => void
}

export function WebsiteCard({ config, monitorAvailable, onEdit, onRemove }: WebsiteCardProps) {
  return (
    <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-base-850 border border-white/[0.05] hover:border-white/[0.1] transition-colors">
      <div className="w-9 h-9 rounded-lg bg-base-800 flex items-center justify-center text-sm text-zinc-400 shrink-0">
        🌐
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-sm font-medium text-zinc-100 truncate">{config.name || config.url}</div>
        <div className="text-xs text-zinc-500 truncate">{config.url}</div>
        <div className="flex flex-wrap gap-1.5 mt-1.5">
          <Badge>{config.browser === 'default' ? 'Default browser' : config.browser}</Badge>
          <Badge>{monitorAvailable ? `Monitor ${config.monitorIndex + 1}` : `Monitor ${config.monitorIndex + 1} unavailable`}</Badge>
          {config.delaySeconds > 0 && <Badge>{config.delaySeconds}s delay</Badge>}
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
