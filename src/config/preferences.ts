import type { Locale } from './locale'

export type ThemePreference = 'light' | 'dark' | 'system'
export type ResolvedTheme = 'light' | 'dark'

export interface PreferenceStorage {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

const LOCALE_KEY = 'meeplescore.locale'
const THEME_KEY = 'meeplescore.theme'

export function readStoredLocale(storage: PreferenceStorage): Locale | undefined {
  const value = storage.getItem(LOCALE_KEY)
  return value === 'de' || value === 'en' ? value : undefined
}

export function writeStoredLocale(storage: PreferenceStorage, locale: Locale): void {
  storage.setItem(LOCALE_KEY, locale)
}

// The theme of the device is used until the user selects one (FR-28).
export function readStoredTheme(storage: PreferenceStorage): ThemePreference {
  const value = storage.getItem(THEME_KEY)
  return value === 'light' || value === 'dark' ? value : 'system'
}

export function writeStoredTheme(storage: PreferenceStorage, theme: ThemePreference): void {
  storage.setItem(THEME_KEY, theme)
}

export function resolveTheme(preference: ThemePreference, systemPrefersDark: boolean): ResolvedTheme {
  if (preference === 'system') {
    return systemPrefersDark ? 'dark' : 'light'
  }
  return preference
}

export function createPreferenceStorage(): PreferenceStorage {
  try {
    const storage = window.localStorage
    storage.getItem(LOCALE_KEY)
    return storage
  } catch {
    // Some browsers block local storage. The preference then lasts for this visit only.
    const values = new Map<string, string>()
    return {
      getItem: (key) => values.get(key) ?? null,
      setItem: (key, value) => {
        values.set(key, value)
      },
    }
  }
}
