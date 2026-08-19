import { useEffect, useState } from 'react'
import { useWorkspaceStore } from '../stores/useWorkspaceStore'
import { useNavStore } from '../stores/useNavStore'
import { useLaunchStore } from '../stores/useLaunchStore'
import { WorkspaceCard } from '../components/WorkspaceCard'
import { EmptyState } from '../components/EmptyState'
import { Button } from '../components/Button'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { NewWorkspaceModal } from '../components/NewWorkspaceModal'
import type { Workspace } from '@shared/types/workspace'

export function WorkspacesPage() {
  const { workspaces, loading, load, launch, remove, duplicate } = useWorkspaceStore()
  const openEditor = useNavStore((s) => s.openWorkspaceEditor)
  const activeWorkspaceId = useLaunchStore((s) => s.activeWorkspaceId)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [modalMode, setModalMode] = useState<'blank' | 'snapshot' | null>(null)

  useEffect(() => {
    load()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  function handleCreated(workspace: Workspace): void {
    setModalMode(null)
    openEditor(workspace.id)
  }

  return (
    <div className="p-8 space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-zinc-100">Workspaces</h1>
          <p className="text-sm text-zinc-500 mt-1">Every saved desktop setup, ready to launch.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => setModalMode('snapshot')}>
            Save Current Desktop
          </Button>
          <Button variant="primary" onClick={() => setModalMode('blank')}>
            New Workspace
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="skeleton h-40" />
          ))}
        </div>
      ) : workspaces.length === 0 ? (
        <EmptyState
          icon="📁"
          title="No workspaces yet."
          description="Create your first workspace and launch your entire desktop with one click."
          action={
            <Button variant="primary" onClick={() => setModalMode('blank')}>
              Create Workspace
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-3 gap-4">
          {workspaces.map((workspace) => (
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

      <NewWorkspaceModal
        open={modalMode !== null}
        mode={modalMode ?? 'blank'}
        onClose={() => setModalMode(null)}
        onCreated={handleCreated}
      />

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
    </div>
  )
}
