import { describe, expect, it } from 'vitest'
import { normalizeAccelerator, validateAccelerator } from '@shared/utilities/hotkeys'

describe('normalizeAccelerator', () => {
  it('normalizes casing and modifier order', () => {
    expect(normalizeAccelerator('ctrl+alt+g')).toBe('Ctrl+Alt+G')
    expect(normalizeAccelerator('alt+ctrl+g')).toBe('Ctrl+Alt+G')
  })
})

describe('validateAccelerator', () => {
  it('accepts a two-modifier shortcut', () => {
    expect(validateAccelerator('Ctrl+Alt+G').valid).toBe(true)
  })

  it('rejects single-modifier shortcuts to avoid clobbering common combos', () => {
    expect(validateAccelerator('Ctrl+C').valid).toBe(false)
  })

  it('rejects shortcuts reserved by Windows', () => {
    expect(validateAccelerator('Alt+Tab').valid).toBe(false)
  })

  it('rejects empty input', () => {
    expect(validateAccelerator('').valid).toBe(false)
  })

  it('rejects a shortcut with no non-modifier key', () => {
    expect(validateAccelerator('Ctrl+Alt').valid).toBe(false)
  })
})
