import { describe, expect, it } from 'vitest'
import { deepMerge } from '@shared/utilities/deepMerge'

describe('deepMerge', () => {
  it('merges nested objects without touching untouched siblings', () => {
    const base = { general: { a: true, b: false }, appearance: { theme: 'dark' } }
    const result = deepMerge(base, { general: { b: true } })
    expect(result).toEqual({ general: { a: true, b: true }, appearance: { theme: 'dark' } })
  })

  it('replaces arrays wholesale instead of merging elements', () => {
    const base = { hotkeys: [{ id: '1' }] }
    const result = deepMerge(base, { hotkeys: [{ id: '2' }, { id: '3' }] })
    expect(result.hotkeys).toEqual([{ id: '2' }, { id: '3' }])
  })

  it('leaves the base untouched when the patch is empty', () => {
    const base = { a: 1, b: { c: 2 } }
    expect(deepMerge(base, {})).toEqual(base)
  })
})
