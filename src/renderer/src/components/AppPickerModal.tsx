import { useEffect, useMemo, useState } from 'react'
import type { DetectedApplication } from '@shared/types/application'
import { Modal } from './Modal'
import { Button } from './Button'
import { api } from '../lib/ipc'

interface AppPickerModalProps {
  open: boolean
  onClose: () => void
  onPick: (app: DetectedApplication) => void
}

type Tab = 'installed' | 'running'

export function AppPickerModal({ open, onClose, onPick }: AppPickerModalProps) {
  const [tab, setTab] = useState<Tab>('installed')
  const [query, setQuery] = useState('')
  const [installed, setInstalled] = useState<DetectedApplication[]>([])
  const [running, setRunning] = useState<DetectedApplication[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!open) return
    setLoading(true)
    Promise.all([api.apps.listInstalled(), api.apps.listRunning()])
      .then(([i, r]) => {
        setInstalled(i)
        setRunning(r)
      })
      .finally(() => setLoading(false))
  }, [open])

  const list = tab === 'installed' ? installed : running
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return list
    return list.filter((a) => a.name.toLowerCase().includes(q))
  }, [list, query])

  async function handleBrowse(): Promise<void> {
    const result = await api.apps.browseForExe()
    if (result) onPick(result)
  }

  return (
    <Modal open={open} onClose={onClose} title="Add Application" width="lg">
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <div className="flex bg-base-900 rounded-lg p-1 border border-white/[0.06]">
            <TabButton active={tab === 'installed'} onClick={() => setTab('installed')}>
              Installed
            </TabButton>
            <TabButton active={tab === 'running'} onClick={() => setTab('running')}>
              Running
            </TabButton>
          </div>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search…"
            className="input flex-1"
          />
          <Button variant="secondary" onClick={handleBrowse}>
            Browse for .exe
          </Button>
        </div>

        <div className="max-h-80 overflow-y-auto space-y-1">
          {loading ? (
            Array.from({ length: 5 }).map((_, i) => <div key={i} className="skeleton h-11" />)
          ) : filtered.length === 0 ? (
            <p className="text-sm text-zinc-500 text-center py-8">No applications found.</p>
          ) : (
            filtered.map((app) => (
              <button
                key={app.executablePath}
                onClick={() => onPick(app)}
                className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-white/[0.06] transition-colors text-left"
              >
                {app.iconDataUrl ? (
                  <img src={app.iconDataUrl} alt="" className="w-7 h-7 rounded-md shrink-0" />
                ) : (
                  <div className="w-7 h-7 rounded-md bg-base-800 shrink-0" />
                )}
                <div className="min-w-0 flex-1">
                  <div className="text-sm text-zinc-200 truncate">{app.name}</div>
                  <div className="text-[11px] text-zinc-500 truncate">{app.executablePath}</div>
                </div>
                {app.isRunning && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shrink-0">
                    Running
                  </span>
                )}
              </button>
            ))
          )}
        </div>
      </div>
    </Modal>
  )
}

function TabButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
        active ? 'bg-accent-500 text-white' : 'text-zinc-400 hover:text-zinc-200'
      }`}
    >
      {children}
    </button>
  )
}
