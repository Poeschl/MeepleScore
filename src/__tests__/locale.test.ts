import { describe, expect, it } from 'vitest'
import { resolveLocale } from '../config/locale'

describe('resolveLocale', () => {
  it('returns German for a German browser language', () => {
    // given
    const browserLanguage = 'de-AT'

    // when
    const locale = resolveLocale(browserLanguage)

    // then
    expect(locale).toBe('de')
  })

  it('returns English for any other browser language', () => {
    // given
    const browserLanguage = 'fr-FR'

    // when
    const locale = resolveLocale(browserLanguage)

    // then
    expect(locale).toBe('en')
  })
})
