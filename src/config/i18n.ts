import { createI18n } from 'vue-i18n'
import de from '../locales/de'
import en from '../locales/en'
import { resolveInitialLocale, type Locale } from './locale'
import { createPreferenceStorage, readStoredLocale, writeStoredLocale } from './preferences'

const preferences = createPreferenceStorage()
const initialLocale = resolveInitialLocale(readStoredLocale(preferences), navigator.language)

export const i18n = createI18n({
  legacy: false,
  locale: initialLocale,
  fallbackLocale: 'en',
  messages: { de, en },
})

function showLocale(locale: Locale): void {
  i18n.global.locale.value = locale
  document.documentElement.lang = locale
}

// The browser language is not stored, so a later change of the browser language still applies (FR-27).
showLocale(initialLocale)

export function selectLocale(locale: Locale): void {
  showLocale(locale)
  writeStoredLocale(preferences, locale)
}
