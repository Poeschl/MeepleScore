import { describe, expect, it } from 'vitest'
import { formatSigned, fromDateTimeLocal, initialsOf, toDateTimeLocal } from '../domain/format'

describe('initialsOf', () => {
  it('uses the first letters of the first two words', () => {
    // given
    const name = 'anna maria schmidt'

    // when
    const initials = initialsOf(name)

    // then
    expect(initials).toBe('AM')
  })

  it('uses the first two letters of a single word', () => {
    // given
    const name = 'Ben'

    // when
    const initials = initialsOf(name)

    // then
    expect(initials).toBe('BE')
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
