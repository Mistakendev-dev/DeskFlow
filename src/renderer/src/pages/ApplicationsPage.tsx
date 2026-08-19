import { useEffect, useMemo, useState } from 'react'
import { generateId } from '@shared/utilities/id'
import type { DetectedApplication } from '@shared/types/application'
import { api } from '../lib/ipc'
import { useWorkspaceStore } from '../stores/useWorkspaceStore'
import { toast } from '../stores/useToastStore'
import { Button } from '../components/Button'
import { Modal } from '../components/Modal'
import { EmptyState } from '../components/EmptyState'

export function ApplicationsPage() {
  const [apps, setApps] = useState<DetectedApplication[]>([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [pickerApp, setPickerApp] = useState<DetectedApplication | null>(null)
  const { workspaces, load: loadWorkspaces, update } = useWorkspaceStore()

  async function refresh(): Promise<void> {
    setLoading(true)
    const [installed, running] = await Promise.all([api.apps.listInstalled(), api.apps.listRunning()])
    const runningPaths = new Set(running.map((r) => r.executablePath.toLowerCase()))
    const merged = [...installed]
    for (const r of running) {
      if (!merged.some((m) => m.executablePath.toLowerCase() === r.executablePath.toLowerCase())) {
        merged.push(r)
      }
    }
    setApps(
      merged
        .map((a) => ({ ...a, isRunning: runningPaths.has(a.executablePath.toLowerCase()) }))
        .sort((a, b) => a.name.localeCompare(b.name))
    )
    setLoading(false)
  }

  useEffect(() => {
    refresh()
    loadWorkspaces()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return apps
    return apps.filter((a) => a.name.toLowerCase().includes(q) || a.executablePath.toLowerCase().includes(q))
  }, [apps, query])

  async function addToWorkspace(workspaceId: string): Promise<void> {
    if (!pickerApp) return
    const workspace = workspaces.find((w) => w.id === workspaceId)
    if (!workspace) return
    const order = workspace.applications.length + workspace.websites.length
    const updated = {
      ...workspace,
      applications: [
        ...workspace.applications,
        {
          id: generateId('la'),
          name: pickerApp.name,
          executablePath: pickerApp.executablePath,
          iconDataUrl: pickerApp.iconDataUrl,
          monitorIndex: 0,
          windowMode: 'normal' as const,
          position: { x: 0, y: 0 },
          size: { width: 1280, height: 800 },
          launchArgs: '',
          delaySeconds: 0,
          order
        }
      ]
    }
    await update(updated)
    toast('success', `Added ${pickerApp.name} to ${workspace.name}.`)
    setPickerApp(null)
  }

  return (
    <div className="p-8 space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-zinc-100">Applications</h1>
          <p className="text-sm text-zinc-500 mt-1">Detected from your Start Menu and currently running apps.</p>
        </div>
        <Button variant="secondary" onClick={refresh} disabled={loading}>
          {loading ? 'Refreshing…' : 'Refresh'}
        </Button>
      </div>

      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search applications…"
        className="w-full max-w-sm h-10 px-3 rounded-lg bg-base-900 border border-white/[0.08] text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-accent-400/50"
      />

      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="skeleton h-14" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState icon="⌘" title="No applications found." description="Try refreshing, or browse for an .exe from a workspace editor." />
      ) : (
        <div className="panel divide-y divide-white/[0.05]">
          {filtered.map((appItem) => (
            <div key={appItem.executablePath} className="flex items-center gap-3 px-5 py-3">
              {appItem.iconDataUrl ? (
                <img src={appItem.iconDataUrl} alt="" className="w-8 h-8 rounded-md shrink-0" />
              ) : (
                <div className="w-8 h-8 rounded-md bg-base-800 shrink-0" />
              )}
              <div className="flex-1 min-w-0">
                <div className="text-sm text-zinc-200 truncate">{appItem.name}</div>
                <div className="text-xs text-zinc-500 truncate">{appItem.executablePath}</div>
              </div>
              {appItem.isRunning && (
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shrink-0">
                  Running
                </span>
              )}
              <Button variant="ghost" size="sm" onClick={() => setPickerApp(appItem)}>
                Add to workspace
              </Button>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={pickerApp !== null}
        onClose={() => setPickerApp(null)}
        title={`Add ${pickerApp?.name ?? ''} to a workspace`}
        width="sm"
      >
        {workspaces.length === 0 ? (
          <p className="text-sm text-zinc-500">Create a workspace first.</p>
        ) : (
          <div className="space-y-1">
            {workspaces.map((w) => (
              <button
                key={w.id}
                onClick={() => addToWorkspace(w.id)}
                className="w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-zinc-200 hover:bg-white/[0.06] transition-colors"
              >
                <span>{w.icon}</span>
                {w.name}
              </button>
            ))}
          </div>
        )}
      </Modal>
    </div>
  )
}
