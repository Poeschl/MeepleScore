export type Locale = 'de' | 'en'

export function resolveLocale(browserLanguage: string): Locale {
  return browserLanguage.toLowerCase().startsWith('de') ? 'de' : 'en'
}

// A language the user selected wins over the browser language (FR-27).
export function resolveInitialLocale(stored: Locale | undefined, browserLanguage: string): Locale {
  return stored ?? resolveLocale(browserLanguage)
}
