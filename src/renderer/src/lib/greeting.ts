export function timeOfDayGreeting(date = new Date()): string {
  const hour = date.getHours()
  if (hour < 5) return 'Good night'
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

export function timeOfDayIcon(date = new Date()): string {
  const hour = date.getHours()
  if (hour < 5) return '\u{1F319}'
  if (hour < 18) return '\u{2600}\u{FE0F}'
  return '\u{1F307}'
}
