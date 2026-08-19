import { useEffect, useRef, useState } from 'react'
import type { Workspace } from '@shared/types/workspace'
import { formatRelativeTime } from '../lib/format'
import { Button } from './Button'

interface WorkspaceCardProps {
  workspace: Workspace
  launching: boolean
  onLaunch: () => void
  onEdit: () => void
  onDuplicate: () => void
  onDelete: () => void
}

export function WorkspaceCard({ workspace, launching, onLaunch, onEdit, onDuplicate, onDelete }: WorkspaceCardProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!menuOpen) return
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false)
    }
    window.addEventListener('mousedown', handler)
    return () => window.removeEventListener('mousedown', handler)
  }, [menuOpen])

  const itemCount = workspace.applications.length + workspace.websites.length

  return (
    <div className="panel p-5 flex flex-col gap-4 transition-transform duration-150 hover:-translate-y-0.5 hover:shadow-glow group">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-base-800 border border-white/[0.06] flex items-center justify-center text-xl shrink-0">
            {workspace.icon}
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-zinc-100 truncate">{workspace.name}</h3>
            <p className="text-xs text-zinc-500 truncate">{workspace.description || 'No description'}</p>
          </div>
        </div>

        <div className="relative" ref={menuRef}>
          <button
            onClick={() => setMenuOpen((v) => !v)}
            className="w-7 h-7 rounded-md flex items-center justify-center text-zinc-500 hover:bg-white/[0.06] hover:text-zinc-200 transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100"
            aria-label="Workspace actions"
          >
            ⋯
          </button>
          {menuOpen && (
            <div className="absolute right-0 top-8 z-20 w-36 panel py-1 animate-scale-in origin-top-right">
              <button
                onClick={() => {
                  setMenuOpen(false)
                  onEdit()
                }}
                className="w-full text-left px-3 py-1.5 text-xs text-zinc-300 hover:bg-white/[0.06]"
              >
                Edit
              </button>
              <button
                onClick={() => {
                  setMenuOpen(false)
                  onDuplicate()
                }}
                className="w-full text-left px-3 py-1.5 text-xs text-zinc-300 hover:bg-white/[0.06]"
              >
                Duplicate
              </button>
              <button
                onClick={() => {
                  setMenuOpen(false)
                  onDelete()
                }}
                className="w-full text-left px-3 py-1.5 text-xs text-red-400 hover:bg-red-500/10"
              >
                Delete
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center gap-3 text-xs text-zinc-500">
        <span>
          {itemCount} application{itemCount === 1 ? '' : 's'}
        </span>
        <span className="w-1 h-1 rounded-full bg-zinc-700" />
        <span>Last launched {formatRelativeTime(workspace.lastLaunched)}</span>
      </div>

      <Button variant="primary" size="md" onClick={onLaunch} disabled={launching} className="w-full">
        {launching ? (
          <span className="flex items-center gap-2">
            <span className="w-3.5 h-3.5 rounded-full border-2 border-white/40 border-t-white animate-spin" />
            Launching…
          </span>
        ) : (
          'Launch'
        )}
      </Button>
    </div>
  )
}
