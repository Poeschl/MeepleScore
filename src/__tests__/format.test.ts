import { describe, expect, it } from 'vitest'
import { formatSigned, initialsOf } from '../domain/format'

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
