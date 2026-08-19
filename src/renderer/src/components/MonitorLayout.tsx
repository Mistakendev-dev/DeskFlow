import type { MonitorInfo } from '@shared/types/monitor'

interface MonitorLayoutProps {
  monitors: MonitorInfo[]
  selectedIndex?: number
  onSelect?: (index: number) => void
  maxWidth?: number
  maxHeight?: number
}

export function MonitorLayout({ monitors, selectedIndex, onSelect, maxWidth = 560, maxHeight = 160 }: MonitorLayoutProps) {
  if (monitors.length === 0) {
    return <div className="text-xs text-zinc-500 py-6 text-center">No monitors detected.</div>
  }

  const minX = Math.min(...monitors.map((m) => m.x))
  const minY = Math.min(...monitors.map((m) => m.y))
  const maxX = Math.max(...monitors.map((m) => m.x + m.width))
  const maxY = Math.max(...monitors.map((m) => m.y + m.height))
  const totalW = maxX - minX || 1
  const totalH = maxY - minY || 1
  const scale = Math.min(maxWidth / totalW, maxHeight / totalH)

  return (
    <div className="bg-base-900 rounded-xl border border-white/[0.06] p-4 overflow-x-auto">
      <div className="relative mx-auto" style={{ width: totalW * scale, height: totalH * scale }}>
        {monitors.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => onSelect?.(m.index)}
            disabled={!onSelect}
            className={`absolute flex flex-col items-center justify-center rounded-lg border text-[11px] transition-colors ${
              selectedIndex === m.index
                ? 'bg-accent-500/20 border-accent-400 text-accent-300'
                : 'bg-base-800 border-white/[0.08] text-zinc-400 hover:border-white/20'
            } ${!onSelect ? 'cursor-default' : ''}`}
            style={{
              left: (m.x - minX) * scale,
              top: (m.y - minY) * scale,
              width: Math.max(m.width * scale, 60),
              height: Math.max(m.height * scale, 40)
            }}
          >
            <span className="font-medium">
              {m.label}
              {m.isPrimary ? ' · Primary' : ''}
            </span>
            <span className="text-zinc-500">
              {m.width}×{m.height}
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}
