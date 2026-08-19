import { useEffect, useState } from 'react'
import { useNavStore, type Page } from '../stores/useNavStore'
import { api } from '../lib/ipc'
import type { SystemInfo } from '@shared/types/ipc'

const NAV_ITEMS: Array<{ page: Page; label: string; icon: string }> = [
  { page: 'dashboard', label: 'Dashboard', icon: '⌂' },
  { page: 'workspaces', label: 'Workspaces', icon: '▦' },
  { page: 'applications', label: 'Applications', icon: '⌘' },
  { page: 'settings', label: 'Settings', icon: '⚙' }
]

export function Sidebar() {
  const page = useNavStore((s) => s.page)
  const navigate = useNavStore((s) => s.navigate)
  const [info, setInfo] = useState<SystemInfo | null>(null)

  useEffect(() => {
    api.system.getInfo().then(setInfo).catch(() => {})
  }, [])

  return (
    <aside className="w-56 shrink-0 bg-base-900 border-r border-white/[0.05] flex flex-col">
      <nav className="flex-1 px-3 py-4 space-y-1">
        {NAV_ITEMS.map((item) => {
          const active = page === item.page || (item.page === 'workspaces' && page === 'workspace-editor')
          return (
            <button
              key={item.page}
              onClick={() => navigate(item.page)}
              className={`w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-150 ${
                active
                  ? 'bg-accent-500/15 text-accent-400'
                  : 'text-zinc-400 hover:bg-white/[0.05] hover:text-zinc-200'
              }`}
            >
              <span className="text-base w-4 text-center">{item.icon}</span>
              {item.label}
            </button>
          )
        })}
      </nav>

      <div className="px-3 py-3 border-t border-white/[0.05]">
        <button
          onClick={() => navigate('settings')}
          className="w-full flex items-center gap-2.5 rounded-lg px-2.5 py-2 hover:bg-white/[0.05] transition-colors"
        >
          <div className="w-7 h-7 rounded-full bg-gradient-to-br from-accent-400 to-accent-600 flex items-center justify-center text-[11px] font-semibold text-white shrink-0">
            {(info?.username ?? '?').slice(0, 1).toUpperCase()}
          </div>
          <div className="flex-1 text-left overflow-hidden">
            <div className="text-xs font-medium text-zinc-200 truncate">{info?.username ?? 'Loading…'}</div>
            <div className="text-[10px] text-zinc-500">DeskFlow v{info?.version ?? '0.1.0'}</div>
          </div>
          <span className="text-zinc-500 text-sm">{'⚙'}</span>
        </button>
      </div>
    </aside>
  )
}
