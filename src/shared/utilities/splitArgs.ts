/** Splits a launch-arguments string into argv tokens, respecting "quoted sections". */
export function splitArgs(input: string): string[] {
  const trimmed = input.trim()
  if (!trimmed) return []
  const tokens: string[] = []
  const regex = /"([^"]*)"|'([^']*)'|(\S+)/g
  let match: RegExpExecArray | null
  while ((match = regex.exec(trimmed)) !== null) {
    tokens.push(match[1] ?? match[2] ?? match[3])
  }
  return tokens
}
