import { createI18n } from 'vue-i18n'
import de from '../locales/de'
import en from '../locales/en'
import { resolveLocale } from './locale'

const locale = resolveLocale(navigator.language)

document.documentElement.lang = locale

export const i18n = createI18n({
  legacy: false,
  locale,
  fallbackLocale: 'en',
  messages: { de, en },
})
