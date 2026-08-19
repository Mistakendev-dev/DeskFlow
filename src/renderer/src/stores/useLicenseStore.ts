import { create } from 'zustand'
import type { LicenseStatus } from '@shared/types/license'
import { api } from '../lib/ipc'

interface LicenseState {
  status: LicenseStatus | null
  loading: boolean
  load: () => Promise<LicenseStatus>
  activate: (key: string) => Promise<{ success: boolean; message?: string }>
  deactivate: () => Promise<void>
}

export const useLicenseStore = create<LicenseState>((set) => ({
  status: null,
  loading: true,
  load: async () => {
    set({ loading: true })
    const status = await api.license.getStatus()
    set({ status, loading: false })
    return status
  },
  activate: async (key) => {
    const result = await api.license.activate(key)
    set({ status: result.status })
    return { success: result.success, message: result.message }
  },
  deactivate: async () => {
    const status = await api.license.deactivate()
    set({ status })
  }
}))
