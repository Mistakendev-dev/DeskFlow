export interface LicenseStatus {
  activated: boolean
  key: string | null
  activatedAt: number | null
  machineId: string
}

export type LicenseActivationError = 'invalid_format' | 'invalid_key' | 'unknown_error'

export interface LicenseActivationResult {
  success: boolean
  status: LicenseStatus
  error?: LicenseActivationError
  message?: string
}
