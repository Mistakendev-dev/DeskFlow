import { create } from 'zustand'

export type Page = 'dashboard' | 'workspaces' | 'workspace-editor' | 'applications' | 'settings'

interface NavState {
  page: Page
  editingWorkspaceId: string | null
  navigate: (page: Page) => void
  openWorkspaceEditor: (workspaceId: string | null) => void
}

export const useNavStore = create<NavState>((set) => ({
  page: 'dashboard',
  editingWorkspaceId: null,
  navigate: (page) => set({ page }),
  openWorkspaceEditor: (workspaceId) => set({ page: 'workspace-editor', editingWorkspaceId: workspaceId })
}))
