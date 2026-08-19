import { useState } from 'react'
import { Modal } from './Modal'
import { Button } from './Button'
import { useWorkspaceStore } from '../stores/useWorkspaceStore'
import type { Workspace } from '@shared/types/workspace'

interface NewWorkspaceModalProps {
  open: boolean
  mode: 'blank' | 'snapshot'
  onClose: () => void
  onCreated: (workspace: Workspace) => void
}

export function NewWorkspaceModal({ open, mode, onClose, onCreated }: NewWorkspaceModalProps) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const create = useWorkspaceStore((s) => s.create)
  const saveCurrentDesktop = useWorkspaceStore((s) => s.saveCurrentDesktop)

  async function handleSubmit(): Promise<void> {
    if (!name.trim()) return
    setSubmitting(true)
    try {
      const workspace = mode === 'snapshot' ? await saveCurrentDesktop(name, description) : await create(name, description)
      setName('')
      setDescription('')
      onCreated(workspace)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={mode === 'snapshot' ? 'Save Current Desktop' : 'Create Workspace'}
      description={
        mode === 'snapshot'
          ? "DeskFlow will snapshot every visible app window right now — its position, monitor, and size."
          : 'Give your workspace a name to get started.'
      }
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleSubmit} disabled={!name.trim() || submitting}>
            {submitting ? 'Creating…' : mode === 'snapshot' ? 'Capture Desktop' : 'Create'}
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <div>
          <label className="text-xs font-medium text-zinc-400">Name</label>
          <input
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Gaming, Coding, Streaming…"
            className="mt-1.5 w-full h-10 px-3 rounded-lg bg-base-900 border border-white/[0.08] text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-accent-400/50"
          />
        </div>
        <div>
          <label className="text-xs font-medium text-zinc-400">Description</label>
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Optional"
            className="mt-1.5 w-full h-10 px-3 rounded-lg bg-base-900 border border-white/[0.08] text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-accent-400/50"
          />
        </div>
      </div>
    </Modal>
  )
}
