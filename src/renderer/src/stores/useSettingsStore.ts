import { create } from 'zustand'
import type { AppSettings } from '@shared/types/settings'
import type { DeepPartial } from '@shared/utilities/deepMerge'
import { api } from '../lib/ipc'
import { toast } from './useToastStore'

interface SettingsState {
  settings: AppSettings | null
  loading: boolean
  load: () => Promise<void>
  update: (patch: DeepPartial<AppSettings>) => Promise<void>
  reset: () => Promise<void>
  exportConfig: () => Promise<void>
  importConfig: () => Promise<void>
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  settings: null,
  loading: false,
  load: async () => {
    set({ loading: true })
    const settings = await api.settings.get()
    set({ settings, loading: false })
  },
  update: async (patch) => {
    const settings = await api.settings.update(patch)
    set({ settings })
  },
  reset: async () => {
    const settings = await api.settings.reset()
    set({ settings })
    toast('success', 'Settings reset to defaults.')
  },
  exportConfig: async () => {
    const result = await api.settings.export()
    if (!result.canceled) toast('success', `Configuration exported to ${result.filePath}.`)
  },
  importConfig: async () => {
    try {
      const result = await api.settings.import()
      if (result.canceled) return
      if (result.settings) set({ settings: result.settings })
      toast('success', 'Configuration imported.')
    } catch (err) {
      toast('error', (err as Error).message)
    }
  }
}))
