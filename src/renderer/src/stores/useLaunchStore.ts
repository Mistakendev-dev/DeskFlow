import { create } from 'zustand'
import type { LaunchProgressEvent } from '@shared/types/launch'

interface LaunchState {
  runs: Record<string, LaunchProgressEvent>
  activeWorkspaceId: string | null
  setProgress: (event: LaunchProgressEvent) => void
  dismiss: (workspaceId: string) => void
}

export const useLaunchStore = create<LaunchState>((set, get) => ({
  runs: {},
  activeWorkspaceId: null,
  setProgress: (event) =>
    set((state) => ({
      runs: { ...state.runs, [event.workspaceId]: event },
      activeWorkspaceId: event.done
        ? state.activeWorkspaceId === event.workspaceId
          ? null
          : state.activeWorkspaceId
        : event.workspaceId
    })),
  dismiss: (workspaceId) =>
    set((state) => {
      const runs = { ...state.runs }
      delete runs[workspaceId]
      return {
        runs,
        activeWorkspaceId: state.activeWorkspaceId === workspaceId ? null : state.activeWorkspaceId
      }
    })
}))
