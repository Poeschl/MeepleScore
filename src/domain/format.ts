// The handle of the score ring shows the first letter of the name (FR-12).
export function initialOf(name: string): string {
  return Array.from(name.trim())[0].toUpperCase()
}

export function formatSigned(value: number): string {
  return value > 0 ? '+' + String(value) : String(value)
}

// The value of a datetime-local input in the device time zone, for example 2027-01-01T18:30.
export function toDateTimeLocal(iso: string): string {
  const date = new Date(iso)
  const pad = (value: number): string => String(value).padStart(2, '0')
  const day = [date.getFullYear(), pad(date.getMonth() + 1), pad(date.getDate())].join('-')
  return day + 'T' + pad(date.getHours()) + ':' + pad(date.getMinutes())
}

// Invalid input stays as text, so that the domain rules report it (FR-11).
export function fromDateTimeLocal(value: string): string {
  const time = new Date(value).getTime()
  return Number.isNaN(time) ? value : new Date(time).toISOString()
}
