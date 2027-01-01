export type Locale = 'de' | 'en'

export function resolveLocale(browserLanguage: string): Locale {
  return browserLanguage.toLowerCase().startsWith('de') ? 'de' : 'en'
}
