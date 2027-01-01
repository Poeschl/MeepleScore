// Initials of the first two words, or the first two letters of a single word (FR-12).
export function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/)
  const letters =
    words.length > 1 ? words.slice(0, 2).map((word) => Array.from(word)[0]) : Array.from(words[0]).slice(0, 2)
  return letters.join('').toUpperCase()
}

export function formatSigned(value: number): string {
  return value > 0 ? '+' + String(value) : String(value)
}
