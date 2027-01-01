import { describe, expect, it } from 'vitest'
import { targetOf, winConditionFrom } from '../domain/win-condition'
import { ValidationError } from '../domain/validation'

describe('winConditionFrom', () => {
  it('reads the target for first-to conditions', () => {
    // given
    const kind = 'firstTo'

    // when
    const condition = winConditionFrom(kind, '-20')

    // then
    expect(condition).toEqual({ type: 'firstTo', target: -20 })
  })

  it('ignores the target for the highest-points condition', () => {
    // given
    const kind = 'highest'

    // when
    const condition = winConditionFrom(kind, 'not a number')

    // then
    expect(condition).toEqual({ type: 'highest' })
  })

  it('rejects a first-to target that is not an integer', () => {
    // given
    const kind = 'firstTo'

    // when
    const attempt = () => winConditionFrom(kind, '1.5')

    // then
    expect(attempt).toThrow(ValidationError)
  })
})

describe('targetOf', () => {
  it('returns the target of a first-to condition as text', () => {
    // given
    const condition = { type: 'firstTo', target: 30 } as const

    // when
    const target = targetOf(condition)

    // then
    expect(target).toBe('30')
  })
})
