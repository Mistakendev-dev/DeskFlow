import { create } from 'zustand'
import type { Workspace } from '@shared/types/workspace'
import { api } from '../lib/ipc'
import { toast } from './useToastStore'

interface WorkspaceState {
  workspaces: Workspace[]
  loading: boolean
  load: () => Promise<void>
  create: (name: string, description?: string) => Promise<Workspace>
  update: (workspace: Workspace) => Promise<Workspace>
  remove: (id: string) => Promise<void>
  duplicate: (id: string) => Promise<void>
  saveCurrentDesktop: (name: string, description?: string) => Promise<Workspace>
  launch: (id: string) => Promise<void>
}

export const useWorkspaceStore = create<WorkspaceState>((set, get) => ({
  workspaces: [],
  loading: false,
  load: async () => {
    set({ loading: true })
    const workspaces = await api.workspaces.list()
    set({ workspaces, loading: false })
  },
  create: async (name, description) => {
    const workspace = await api.workspaces.create(name, description)
    set({ workspaces: [workspace, ...get().workspaces] })
    return workspace
  },
  update: async (workspace) => {
    const updated = await api.workspaces.update(workspace)
    set({ workspaces: get().workspaces.map((w) => (w.id === updated.id ? updated : w)) })
    return updated
  },
  remove: async (id) => {
    await api.workspaces.remove(id)
    set({ workspaces: get().workspaces.filter((w) => w.id !== id) })
    toast('success', 'Workspace deleted.')
  },
  duplicate: async (id) => {
    const copy = await api.workspaces.duplicate(id)
    set({ workspaces: [copy, ...get().workspaces] })
    toast('success', `Duplicated as "${copy.name}".`)
  },
  saveCurrentDesktop: async (name, description) => {
    const workspace = await api.workspaces.saveCurrentDesktop(name, description)
    set({ workspaces: [workspace, ...get().workspaces] })
    return workspace
  },
  launch: async (id) => {
    try {
      const summary = await api.workspaces.launch(id)
      const workspace = get().workspaces.find((w) => w.id === id)
      set({ workspaces: get().workspaces.map((w) => (w.id === id ? { ...w, lastLaunched: Date.now() } : w)) })
      if (summary.failed > 0) {
        toast('error', `${workspace?.name ?? 'Workspace'}: ${summary.failed} app(s) failed to launch.`)
      } else {
        toast('success', `${workspace?.name ?? 'Workspace'} launched.`)
      }
    } catch (err) {
      toast('error', (err as Error).message)
    }
  }
}))
