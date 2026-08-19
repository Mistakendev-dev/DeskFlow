import { describe, expect, it } from 'vitest'
import { splitArgs } from '@shared/utilities/splitArgs'

describe('splitArgs', () => {
  it('splits plain space-separated arguments', () => {
    expect(splitArgs('--fullscreen --lang en')).toEqual(['--fullscreen', '--lang', 'en'])
  })

  it('keeps double-quoted sections together', () => {
    expect(splitArgs('--profile "My Profile" --flag')).toEqual(['--profile', 'My Profile', '--flag'])
  })

  it('returns an empty array for blank input', () => {
    expect(splitArgs('   ')).toEqual([])
    expect(splitArgs('')).toEqual([])
  })
})
