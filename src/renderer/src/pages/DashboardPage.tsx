import { useEffect, useState } from 'react'
import { useWorkspaceStore } from '../stores/useWorkspaceStore'
import { useNavStore } from '../stores/useNavStore'
import { useLaunchStore } from '../stores/useLaunchStore'
import { WorkspaceCard } from '../components/WorkspaceCard'
import { StatCard } from '../components/StatCard'
import { EmptyState } from '../components/EmptyState'
import { Button } from '../components/Button'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { NewWorkspaceModal } from '../components/NewWorkspaceModal'
import { timeOfDayGreeting, timeOfDayIcon } from '../lib/greeting'
import { formatRelativeTime } from '../lib/format'
import { api } from '../lib/ipc'
import { AuroraBackground } from '../components/AuroraBackground'
import type { Workspace } from '@shared/types/workspace'

export function DashboardPage() {
  const { workspaces, load, launch, remove, duplicate } = useWorkspaceStore()
  const navigate = useNavStore((s) => s.navigate)
  const openEditor = useNavStore((s) => s.openWorkspaceEditor)
  const activeWorkspaceId = useLaunchStore((s) => s.activeWorkspaceId)
  const [monitorCount, setMonitorCount] = useState<number | null>(null)
  const [runningCount, setRunningCount] = useState<number | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [createModalOpen, setCreateModalOpen] = useState(false)

  useEffect(() => {
    load()
    api.monitors.list().then((m) => setMonitorCount(m.length))
    api.apps.listRunning().then((apps) => setRunningCount(apps.length))
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const quickLaunch = workspaces.slice(0, 6)
  const recent = [...workspaces]
    .filter((w) => w.lastLaunched)
    .sort((a, b) => (b.lastLaunched ?? 0) - (a.lastLaunched ?? 0))
    .slice(0, 4)

  return (
    <div className="animate-fade-in">
      <div className="relative overflow-hidden border-b border-white/[0.05]">
        <AuroraBackground variant="hero" />
        <div className="relative px-8 pt-10 pb-8 space-y-8">
          <div>
            <h1 className="text-3xl font-semibold text-zinc-100 tracking-tight flex items-center gap-3">
              {timeOfDayGreeting()}
              <span className="text-2xl">{timeOfDayIcon()}</span>
            </h1>
            <p className="text-sm text-zinc-500 mt-1.5">Launch your perfect workspace.</p>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <StatCard label="Monitors" value={monitorCount ?? '—'} icon="🖥" />
            <StatCard label="Running Apps" value={runningCount ?? '—'} icon="▣" />
            <StatCard label="Saved Workspaces" value={workspaces.length} icon="📁" />
          </div>
        </div>
      </div>

      <div className="p-8 space-y-8">
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-zinc-300">Quick Launch</h2>
          {workspaces.length > 0 && (
            <button onClick={() => navigate('workspaces')} className="text-xs text-accent-400 hover:text-accent-300">
              View all →
            </button>
          )}
        </div>

        {quickLaunch.length === 0 ? (
          <EmptyState
            icon="📁"
            title="No workspaces yet."
            description="Create your first workspace and launch your entire desktop with one click."
            action={
              <Button variant="primary" onClick={() => setCreateModalOpen(true)}>
                Create Workspace
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-3 gap-4">
            {quickLaunch.map((workspace) => (
              <WorkspaceCard
                key={workspace.id}
                workspace={workspace}
                launching={activeWorkspaceId === workspace.id}
                onLaunch={() => launch(workspace.id)}
                onEdit={() => openEditor(workspace.id)}
                onDuplicate={() => duplicate(workspace.id)}
                onDelete={() => setConfirmDeleteId(workspace.id)}
              />
            ))}
          </div>
        )}
      </section>

      {recent.length > 0 && (
        <section>
          <h2 className="text-sm font-semibold text-zinc-300 mb-4">Recent Workspaces</h2>
          <div className="panel divide-y divide-white/[0.05]">
            {recent.map((workspace) => (
              <button
                key={workspace.id}
                onClick={() => openEditor(workspace.id)}
                className="w-full flex items-center gap-3 px-5 py-3 hover:bg-white/[0.03] transition-colors text-left"
              >
                <span className="text-lg">{workspace.icon}</span>
                <span className="flex-1 text-sm text-zinc-200">{workspace.name}</span>
                <span className="text-xs text-zinc-500">{formatRelativeTime(workspace.lastLaunched)}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      <ConfirmDialog
        open={confirmDeleteId !== null}
        title="Delete workspace?"
        description="This can't be undone. The workspace and its saved layout will be permanently removed."
        confirmLabel="Delete"
        onCancel={() => setConfirmDeleteId(null)}
        onConfirm={() => {
          if (confirmDeleteId) remove(confirmDeleteId)
          setConfirmDeleteId(null)
        }}
      />

      <NewWorkspaceModal
        open={createModalOpen}
        mode="blank"
        onClose={() => setCreateModalOpen(false)}
        onCreated={(workspace: Workspace) => {
          setCreateModalOpen(false)
          openEditor(workspace.id)
        }}
      />
      </div>
    </div>
  )
}
