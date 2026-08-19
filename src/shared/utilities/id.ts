export function generateId(prefix?: string): string {
  const random = Math.random().toString(36).slice(2, 10)
  const time = Date.now().toString(36)
  const id = `${time}${random}`
  return prefix ? `${prefix}_${id}` : id
}
