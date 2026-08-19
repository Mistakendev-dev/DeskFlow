const MODIFIERS = new Set(['Ctrl', 'Alt', 'Shift', 'Super'])

const RESERVED = new Set([
  'Alt+Tab',
  'Alt+F4',
  'Alt+Escape',
  'Ctrl+Alt+Delete',
  'Ctrl+Shift+Escape',
  'Ctrl+Escape',
  'Super+L',
  'Super+D',
  'Super+Tab',
  'Super+E',
  'Super+R',
  'Super+I',
  'Ctrl+Alt+Tab'
])

const VALID_KEY = /^[A-Z0-9]$|^F([1-9]|1[0-9]|2[0-4])$|^(Up|Down|Left|Right|Space|Tab|Escape|Home|End|PageUp|PageDown|Insert|Delete)$/

export function normalizeAccelerator(raw: string): string {
  const parts = raw
    .split('+')
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => {
      const lower = p.toLowerCase()
      if (lower === 'ctrl' || lower === 'control') return 'Ctrl'
      if (lower === 'alt') return 'Alt'
      if (lower === 'shift') return 'Shift'
      if (lower === 'cmd' || lower === 'super' || lower === 'win' || lower === 'meta') return 'Super'
      if (p.length === 1) return p.toUpperCase()
      return p.charAt(0).toUpperCase() + p.slice(1).toLowerCase()
    })
  const modifierOrder = ['Ctrl', 'Alt', 'Shift', 'Super']
  const modifiers = modifierOrder.filter((m) => parts.includes(m))
  const keys = parts.filter((p) => !MODIFIERS.has(p))
  return [...modifiers, ...keys].join('+')
}

export interface AcceleratorValidation {
  valid: boolean
  reason?: string
}

export function validateAccelerator(raw: string): AcceleratorValidation {
  if (!raw || !raw.trim()) return { valid: false, reason: 'Enter a shortcut.' }
  const normalized = normalizeAccelerator(raw)
  const parts = normalized.split('+')
  const modifiers = parts.filter((p) => MODIFIERS.has(p))
  const keys = parts.filter((p) => !MODIFIERS.has(p))

  if (keys.length !== 1) {
    return { valid: false, reason: 'Include exactly one non-modifier key.' }
  }
  if (modifiers.length < 2) {
    return { valid: false, reason: 'Use at least two modifiers (e.g. Ctrl+Alt) to avoid conflicts.' }
  }
  if (!VALID_KEY.test(keys[0])) {
    return { valid: false, reason: `Unsupported key "${keys[0]}".` }
  }
  if (RESERVED.has(normalized)) {
    return { valid: false, reason: 'That combination is reserved by Windows.' }
  }
  return { valid: true }
}
