import { describe, expect, it } from 'vitest'
import {
  MAX_PLAYERS_PER_MATCH,
  PLAYER_COLORS,
  ValidationError,
  nameKey,
  nextFreeColor,
  parseInteger,
  validateGameName,
  validatePlayerCount,
  validatePlayerName,
  validatePointsPerTurn,
  validateWinCondition,
} from '../domain/validation'

function errorCodeOf(action: () => unknown): string | undefined {
  try {
    action()
  } catch (error) {
    return error instanceof ValidationError ? error.code : 'other'
  }
  return undefined
}

describe('validatePlayerName', () => {
  it('trims spaces at the start and the end', () => {
    // given
    const raw = '  Anna  '

    // when
    const name = validatePlayerName(raw)

    // then
    expect(name).toBe('Anna')
  })

  it('rejects an empty name after trimming', () => {
    // given
    const raw = '   '

    // when
    const code = errorCodeOf(() => {
      validatePlayerName(raw)
    })

    // then
    expect(code).toBe('emptyPlayerName')
  })

  it('accepts a name with 30 characters', () => {
    // given
    const raw = 'a'.repeat(30)

    // when
    const name = validatePlayerName(raw)

    // then
    expect(name).toHaveLength(30)
  })

  it('rejects a name with 31 characters', () => {
    // given
    const raw = 'a'.repeat(31)

    // when
    const code = errorCodeOf(() => {
      validatePlayerName(raw)
    })

    // then
    expect(code).toBe('playerNameTooLong')
  })
})

describe('nameKey', () => {
  it('treats names that differ only in letter case as equal', () => {
    // given
    const first = 'Anna'
    const second = '  ANNA '

    // when
    const equal = nameKey(first) === nameKey(second)

    // then
    expect(equal).toBe(true)
  })
})

describe('validateGameName', () => {
  it('accepts a game name with 60 characters', () => {
    // given
    const raw = 'g'.repeat(60)

    // when
    const name = validateGameName(raw)

    // then
    expect(name).toHaveLength(60)
  })

  it('rejects a game name with 61 characters', () => {
    // given
    const raw = 'g'.repeat(61)

    // when
    const code = errorCodeOf(() => {
      validateGameName(raw)
    })

    // then
    expect(code).toBe('gameNameTooLong')
  })

  it('rejects an empty game name', () => {
    // given
    const raw = ''

    // when
    const code = errorCodeOf(() => validateGameName(raw))

    // then
    expect(code).toBe('emptyGameName')
  })
})

describe('parseInteger', () => {
  it('accepts a negative integer typed as text', () => {
    // given
    const raw = '-42'

    // when
    const value = parseInteger(raw)

    // then
    expect(value).toBe(-42)
  })

  it('accepts zero', () => {
    // given
    const raw = '0'

    // when
    const value = parseInteger(raw)

    // then
    expect(value).toBe(0)
  })

  it('rejects a decimal number', () => {
    // given
    const raw = '3.5'

    // when
    const code = errorCodeOf(() => parseInteger(raw))

    // then
    expect(code).toBe('notAnInteger')
  })

  it('rejects text that is not a number', () => {
    // given
    const raw = '12abc'

    // when
    const code = errorCodeOf(() => parseInteger(raw))

    // then
    expect(code).toBe('notAnInteger')
  })

  it('rejects a non-integer number', () => {
    // given
    const raw = 1.5

    // when
    const code = errorCodeOf(() => parseInteger(raw))

    // then
    expect(code).toBe('notAnInteger')
  })
})

describe('validatePointsPerTurn', () => {
  it('accepts 50 points per turn', () => {
    // given
    const raw = 50

    // when
    const value = validatePointsPerTurn(raw)

    // then
    expect(value).toBe(50)
  })

  it('rejects a value outside the offered options', () => {
    // given
    const raw = 20

    // when
    const code = errorCodeOf(() => validatePointsPerTurn(raw))

    // then
    expect(code).toBe('invalidPointsPerTurn')
  })
})

describe('validateWinCondition', () => {
  it('keeps a highest-points condition unchanged', () => {
    // given
    const condition = { type: 'highest' } as const

    // when
    const result = validateWinCondition(condition, 0)

    // then
    expect(result).toEqual({ type: 'highest' })
  })

  it('accepts a first-to target below the start score', () => {
    // given
    const condition = { type: 'firstTo', target: -20 } as const

    // when
    const result = validateWinCondition(condition, 0)

    // then
    expect(result).toEqual({ type: 'firstTo', target: -20 })
  })

  it('rejects a first-to target equal to the start score', () => {
    // given
    const condition = { type: 'firstTo', target: 10 } as const

    // when
    const code = errorCodeOf(() => validateWinCondition(condition, 10))

    // then
    expect(code).toBe('invalidWinTarget')
  })
})

describe('validatePlayerCount', () => {
  it('accepts a single player for a solo game', () => {
    // given
    const count = 1

    // when
    const code = errorCodeOf(() => {
      validatePlayerCount(count)
    })

    // then
    expect(code).toBeUndefined()
  })

  it('rejects a match without players', () => {
    // given
    const count = 0

    // when
    const code = errorCodeOf(() => {
      validatePlayerCount(count)
    })

    // then
    expect(code).toBe('noPlayers')
  })

  it('rejects more players than the maximum', () => {
    // given
    const count = MAX_PLAYERS_PER_MATCH + 1

    // when
    const code = errorCodeOf(() => {
      validatePlayerCount(count)
    })

    // then
    expect(code).toBe('tooManyPlayers')
  })
})

describe('nextFreeColor', () => {
  it('returns the first palette color that is not used yet', () => {
    // given
    const used = [PLAYER_COLORS[0] ?? '', PLAYER_COLORS[1] ?? '']

    // when
    const color = nextFreeColor(used)

    // then
    expect(color).toBe(PLAYER_COLORS[2])
  })

  it('returns a different color for each of 16 players', () => {
    // given
    const used: string[] = []

    // when
    for (let index = 0; index < MAX_PLAYERS_PER_MATCH; index++) {
      used.push(nextFreeColor(used))
    }

    // then
    expect(new Set(used).size).toBe(MAX_PLAYERS_PER_MATCH)
  })
})
