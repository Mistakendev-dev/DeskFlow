import { useEffect, useMemo, useState } from 'react'
import { generateId } from '@shared/utilities/id'
import type { AppLaunchConfig, WebsiteLaunchConfig, Workspace } from '@shared/types/workspace'
import type { MonitorInfo } from '@shared/types/monitor'
import type { DetectedApplication } from '@shared/types/application'
import { useNavStore } from '../stores/useNavStore'
import { useWorkspaceStore } from '../stores/useWorkspaceStore'
import { useLaunchStore } from '../stores/useLaunchStore'
import { api } from '../lib/ipc'
import { toast } from '../stores/useToastStore'
import { Button } from '../components/Button'
import { MonitorLayout } from '../components/MonitorLayout'
import { AppConfigCard } from '../components/AppConfigCard'
import { WebsiteCard } from '../components/WebsiteCard'
import { AppPickerModal } from '../components/AppPickerModal'
import { AppConfigEditModal } from '../components/AppConfigEditModal'
import { WebsiteEditorModal } from '../components/WebsiteEditorModal'
import { EmptyState } from '../components/EmptyState'
import { ConfirmDialog } from '../components/ConfirmDialog'

const ICON_PRESETS = ['🎮', '🎓', '💻', '📡', '🎬', '💼', '🎵', '🖥', '📁', '🛠', '🎨', '📚']

function newWebsiteDraft(order: number): WebsiteLaunchConfig {
  return {
    id: generateId('lw'),
    name: '',
    url: '',
    browser: 'default',
    monitorIndex: 0,
    windowMode: 'normal',
    position: { x: 0, y: 0 },
    size: { width: 1280, height: 800 },
    delaySeconds: 0,
    order
  }
}

export function WorkspaceEditorPage() {
  const editingWorkspaceId = useNavStore((s) => s.editingWorkspaceId)
  const navigate = useNavStore((s) => s.navigate)
  const { update, launch } = useWorkspaceStore()
  const activeWorkspaceId = useLaunchStore((s) => s.activeWorkspaceId)

  const [original, setOriginal] = useState<Workspace | null>(null)
  const [draft, setDraft] = useState<Workspace | null>(null)
  const [monitors, setMonitors] = useState<MonitorInfo[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [iconPickerOpen, setIconPickerOpen] = useState(false)
  const [appPickerOpen, setAppPickerOpen] = useState(false)
  const [editingApp, setEditingApp] = useState<AppLaunchConfig | null>(null)
  const [editingWebsite, setEditingWebsite] = useState<WebsiteLaunchConfig | null>(null)
  const [confirmBack, setConfirmBack] = useState(false)
  const [confirmRemoveApp, setConfirmRemoveApp] = useState<string | null>(null)

  useEffect(() => {
    if (!editingWorkspaceId) return
    setLoading(true)
    Promise.all([api.workspaces.get(editingWorkspaceId), api.monitors.list()]).then(([workspace, monitorList]) => {
      setOriginal(workspace)
      setDraft(workspace)
      setMonitors(monitorList)
      setLoading(false)
    })
  }, [editingWorkspaceId])

  const dirty = useMemo(() => JSON.stringify(draft) !== JSON.stringify(original), [draft, original])

  const missingMonitorIndexes = useMemo(() => {
    if (!draft) return []
    const used = new Set<number>()
    for (const a of draft.applications) if (a.monitorIndex >= monitors.length) used.add(a.monitorIndex)
    for (const w of draft.websites) if (w.monitorIndex >= monitors.length) used.add(w.monitorIndex)
    return Array.from(used).sort()
  }, [draft, monitors])

  if (!editingWorkspaceId) {
    return (
      <div className="p-8">
        <EmptyState icon="📁" title="No workspace selected" description="Pick a workspace to edit from the Workspaces page." />
      </div>
    )
  }

  if (loading || !draft) {
    return (
      <div className="p-8 space-y-4">
        <div className="skeleton h-12 w-1/3" />
        <div className="skeleton h-40" />
        <div className="skeleton h-40" />
      </div>
    )
  }

  function goBack(): void {
    if (dirty) {
      setConfirmBack(true)
      return
    }
    navigate('workspaces')
  }

  async function handleSave(): Promise<Workspace> {
    setSaving(true)
    try {
      const saved = await update(draft!)
      setOriginal(saved)
      setDraft(saved)
      toast('success', 'Workspace saved.')
      return saved
    } finally {
      setSaving(false)
    }
  }

  async function handleLaunch(): Promise<void> {
    if (dirty) await handleSave()
    launch(editingWorkspaceId!)
  }

  function moveAllToPrimary(): void {
    setDraft((d) => {
      if (!d) return d
      return {
        ...d,
        applications: d.applications.map((a) => (a.monitorIndex >= monitors.length ? { ...a, monitorIndex: 0 } : a)),
        websites: d.websites.map((w) => (w.monitorIndex >= monitors.length ? { ...w, monitorIndex: 0 } : w))
      }
    })
  }

  function handlePickApp(app: DetectedApplication): void {
    setAppPickerOpen(false)
    setDraft((d) => {
      if (!d) return d
      const order = d.applications.length + d.websites.length
      const config: AppLaunchConfig = {
        id: generateId('la'),
        name: app.name,
        executablePath: app.executablePath,
        iconDataUrl: app.iconDataUrl,
        monitorIndex: 0,
        windowMode: 'normal',
        position: { x: 0, y: 0 },
        size: { width: 1280, height: 800 },
        launchArgs: '',
        delaySeconds: order === 0 ? 0 : 2,
        order
      }
      return { ...d, applications: [...d.applications, config] }
    })
  }

  function updateApp(config: AppLaunchConfig): void {
    setEditingApp(null)
    setDraft((d) => (d ? { ...d, applications: d.applications.map((a) => (a.id === config.id ? config : a)) } : d))
  }

  function removeApp(id: string): void {
    setDraft((d) => (d ? { ...d, applications: d.applications.filter((a) => a.id !== id) } : d))
    setConfirmRemoveApp(null)
  }

  function moveApp(id: string, direction: -1 | 1): void {
    setDraft((d) => {
      if (!d) return d
      const apps = [...d.applications].sort((a, b) => a.order - b.order)
      const index = apps.findIndex((a) => a.id === id)
      const target = index + direction
      if (target < 0 || target >= apps.length) return d
      ;[apps[index], apps[target]] = [apps[target], apps[index]]
      apps.forEach((a, i) => (a.order = i))
      return { ...d, applications: apps }
    })
  }

  function updateWebsite(config: WebsiteLaunchConfig): void {
    setEditingWebsite(null)
    setDraft((d) => {
      if (!d) return d
      const exists = d.websites.some((w) => w.id === config.id)
      return {
        ...d,
        websites: exists ? d.websites.map((w) => (w.id === config.id ? config : w)) : [...d.websites, config]
      }
    })
  }

  function removeWebsite(id: string): void {
    setDraft((d) => (d ? { ...d, websites: d.websites.filter((w) => w.id !== id) } : d))
  }

  const sortedApps = [...draft.applications].sort((a, b) => a.order - b.order)

  return (
    <div className="animate-fade-in">
      <div className="sticky top-0 z-10 bg-base-950/90 backdrop-blur-sm border-b border-white/[0.05] px-8 py-5">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <div className="relative">
              <button
                onClick={() => setIconPickerOpen((v) => !v)}
                className="w-12 h-12 rounded-xl bg-base-800 border border-white/[0.06] flex items-center justify-center text-2xl hover:border-white/20 transition-colors"
              >
                {draft.icon}
              </button>
              {iconPickerOpen && (
                <div className="absolute left-0 top-14 z-20 panel p-2 grid grid-cols-4 gap-1 w-40 animate-scale-in">
                  {ICON_PRESETS.map((icon) => (
                    <button
                      key={icon}
                      onClick={() => {
                        setDraft({ ...draft, icon })
                        setIconPickerOpen(false)
                      }}
                      className="w-8 h-8 rounded-lg hover:bg-white/[0.08] flex items-center justify-center text-lg"
                    >
                      {icon}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="min-w-0">
              <input
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                className="text-lg font-semibold bg-transparent text-zinc-100 focus:outline-none border-b border-transparent focus:border-accent-400/50 w-full"
              />
              <input
                value={draft.description}
                onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                placeholder="Add a description…"
                className="text-sm bg-transparent text-zinc-500 focus:outline-none focus:text-zinc-300 mt-0.5 w-full"
              />
            </div>
          </div>

          <div className="flex gap-2 shrink-0">
            <Button variant="ghost" onClick={goBack}>
              Back
            </Button>
            <Button variant="secondary" onClick={handleSave} disabled={!dirty || saving}>
              {saving ? 'Saving…' : 'Save'}
            </Button>
            <Button variant="primary" onClick={handleLaunch} disabled={activeWorkspaceId === editingWorkspaceId}>
              {activeWorkspaceId === editingWorkspaceId ? 'Launching…' : 'Launch'}
            </Button>
          </div>
        </div>
      </div>

      <div className="p-8 space-y-8 max-w-4xl">
        {missingMonitorIndexes.length > 0 && (
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 flex items-center justify-between gap-4">
            <p className="text-sm text-amber-300">
              Monitor{missingMonitorIndexes.length > 1 ? 's' : ''} {missingMonitorIndexes.map((i) => i + 1).join(', ')} unavailable.
            </p>
            <Button variant="secondary" size="sm" onClick={moveAllToPrimary}>
              Move to primary monitor
            </Button>
          </div>
        )}

        <section>
          <h2 className="text-xs font-semibold uppercase tracking-wide text-zinc-500 mb-3">Monitors</h2>
          <MonitorLayout monitors={monitors} />
        </section>

        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
              Applications ({sortedApps.length})
            </h2>
            <Button variant="secondary" size="sm" onClick={() => setAppPickerOpen(true)}>
              + Add Application
            </Button>
          </div>
          {sortedApps.length === 0 ? (
            <EmptyState icon="⌘" title="No applications yet" description="Add the apps this workspace should open." />
          ) : (
            <div className="space-y-2">
              {sortedApps.map((config, i) => (
                <AppConfigCard
                  key={config.id}
                  config={config}
                  monitorAvailable={config.monitorIndex < monitors.length}
                  onEdit={() => setEditingApp(config)}
                  onRemove={() => setConfirmRemoveApp(config.id)}
                  onMoveUp={() => moveApp(config.id, -1)}
                  onMoveDown={() => moveApp(config.id, 1)}
                  isFirst={i === 0}
                  isLast={i === sortedApps.length - 1}
                />
              ))}
            </div>
          )}
        </section>

        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
              Websites ({draft.websites.length})
            </h2>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setEditingWebsite(newWebsiteDraft(draft.applications.length + draft.websites.length))}
            >
              + Add Website
            </Button>
          </div>
          {draft.websites.length === 0 ? (
            <EmptyState icon="🌐" title="No websites yet" description="Add pages this workspace should open in your browser." />
          ) : (
            <div className="space-y-2">
              {draft.websites.map((config) => (
                <WebsiteCard
                  key={config.id}
                  config={config}
                  monitorAvailable={config.monitorIndex < monitors.length}
                  onEdit={() => setEditingWebsite(config)}
                  onRemove={() => removeWebsite(config.id)}
                />
              ))}
            </div>
          )}
        </section>
      </div>

      <AppPickerModal open={appPickerOpen} onClose={() => setAppPickerOpen(false)} onPick={handlePickApp} />
      <AppConfigEditModal config={editingApp} monitors={monitors} onClose={() => setEditingApp(null)} onSave={updateApp} />
      <WebsiteEditorModal
        config={editingWebsite}
        monitors={monitors}
        onClose={() => setEditingWebsite(null)}
        onSave={updateWebsite}
      />

      <ConfirmDialog
        open={confirmBack}
        title="Discard unsaved changes?"
        description="You have unsaved edits to this workspace. Leaving now will discard them."
        confirmLabel="Discard"
        onCancel={() => setConfirmBack(false)}
        onConfirm={() => {
          setConfirmBack(false)
          navigate('workspaces')
        }}
      />

      <ConfirmDialog
        open={confirmRemoveApp !== null}
        title="Remove application?"
        description="This will remove it from the workspace. You can add it back later."
        confirmLabel="Remove"
        onCancel={() => setConfirmRemoveApp(null)}
        onConfirm={() => confirmRemoveApp && removeApp(confirmRemoveApp)}
      />
    </div>
  )
}
