import { describe, expect, it } from 'vitest'
import { isLicenseKeyFormatValid, normalizeLicenseKey } from '@shared/utilities/licenseKey'

describe('license key format', () => {
  it('accepts a well-formed key', () => {
    expect(isLicenseKeyFormatValid('DESKFLOW-123456789012')).toBe(true)
  })

  it('is case- and whitespace-insensitive', () => {
    expect(isLicenseKeyFormatValid('  deskflow-123456789012  ')).toBe(true)
  })

  it('rejects the wrong digit count', () => {
    expect(isLicenseKeyFormatValid('DESKFLOW-12345')).toBe(false)
  })

  it('rejects a missing prefix', () => {
    expect(isLicenseKeyFormatValid('123456789012')).toBe(false)
  })

  it('normalizes to uppercase, trimmed', () => {
    expect(normalizeLicenseKey('  deskflow-123456789012 ')).toBe('DESKFLOW-123456789012')
  })
})
