import { describe, expect, it } from 'vitest'
import { formatSigned, fromDateTimeLocal, initialOf, toDateTimeLocal } from '../domain/format'

describe('initialOf', () => {
  it('returns the first letter of the name in upper case', () => {
    // given
    const name = ' anna maria'

    // when
    const initial = initialOf(name)

    // then
    expect(initial).toBe('A')
  })
})
describe('datetime-local conversion', () => {
  it('converts a stored match date to the input value and back', () => {
    // given
    const stored = new Date(2027, 0, 1, 18, 30).toISOString()

    // when
    const roundTrip = fromDateTimeLocal(toDateTimeLocal(stored))

    // then
    expect(roundTrip).toBe(stored)
  })

  it('keeps invalid input so that the rules can report it', () => {
    // given
    const value = 'not a date'

    // when
    const result = fromDateTimeLocal(value)

    // then
    expect(result).toBe('not a date')
  })
})

describe('formatSigned', () => {
  it('shows a plus sign for a positive difference', () => {
    // given
    const value = 5

    // when
    const text = formatSigned(value)

    // then
    expect(text).toBe('+5')
  })

  it('shows zero without a sign', () => {
    // given
    const value = 0

    // when
    const text = formatSigned(value)

    // then
    expect(text).toBe('0')
  })
})
