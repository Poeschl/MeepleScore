import { describe, expect, it } from 'vitest'
import { resolveInitialLocale } from '../config/locale'
import {
  readStoredLocale,
  readStoredTheme,
  resolveTheme,
  writeStoredLocale,
  type PreferenceStorage,
} from '../config/preferences'

function memoryStorage(): PreferenceStorage {
  const values = new Map<string, string>()
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => {
      values.set(key, value)
    },
  }
}

describe('resolveInitialLocale', () => {
  it('uses the selected language before the browser language', () => {
    // given
    const stored = 'en'

    // when
    const locale = resolveInitialLocale(stored, 'de-DE')

    // then
    expect(locale).toBe('en')
  })

  it('uses the browser language without a selected language', () => {
    // given
    const stored = undefined

    // when
    const locale = resolveInitialLocale(stored, 'de-CH')

    // then
    expect(locale).toBe('de')
  })
})

describe('locale storage', () => {
  it('returns the language that was written last', () => {
    // given
    const storage = memoryStorage()
    writeStoredLocale(storage, 'de')

    // when
    const locale = readStoredLocale(storage)

    // then
    expect(locale).toBe('de')
  })

  it('ignores an unknown stored value', () => {
    // given
    const storage = memoryStorage()
    storage.setItem('meeplescore.locale', 'fr')

    // when
    const locale = readStoredLocale(storage)

    // then
    expect(locale).toBeUndefined()
  })
})

describe('theme storage', () => {
  it('uses the theme of the device without a stored preference', () => {
    // given
    const storage = memoryStorage()

    // when
    const theme = readStoredTheme(storage)

    // then
    expect(theme).toBe('system')
  })

  it('returns a stored dark theme', () => {
    // given
    const storage = memoryStorage()
    storage.setItem('meeplescore.theme', 'dark')

    // when
    const theme = readStoredTheme(storage)

    // then
    expect(theme).toBe('dark')
  })
})

describe('resolveTheme', () => {
  it('follows a dark device theme for the system preference', () => {
    // given
    const preference = 'system'

    // when
    const theme = resolveTheme(preference, true)

    // then
    expect(theme).toBe('dark')
  })

  it('ignores the device theme for a selected light theme', () => {
    // given
    const preference = 'light'

    // when
    const theme = resolveTheme(preference, true)

    // then
    expect(theme).toBe('light')
  })
})
