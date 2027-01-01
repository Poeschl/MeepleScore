import { describe, expect, it } from 'vitest'
import { parseImportFile, serializeExport } from '../domain/transfer'
import type { AppData, Match } from '../domain/types'
import { ValidationError } from '../domain/validation'

const NOW = new Date('2027-01-01T18:00:00.000Z')

const OPEN_MATCH: Match = {
  id: 'match-1',
  gameName: 'Catan',
  date: '2027-01-01T18:00:00.000Z',
  state: 'open',
  winCondition: { type: 'firstTo', target: 10 },
  startScore: 0,
  pointsPerTurn: 50,
  participants: [{ playerId: 'player-anna', name: 'Anna', color: 'red', rotation: 0 }],
  scoreChanges: [
    {
      id: 'change-1',
      playerId: 'player-anna',
      difference: 12,
      total: 12,
      timestamp: '2027-01-01T18:05:00.000Z',
    },
  ],
}

const DATA: AppData = {
  players: [{ id: 'player-anna', name: 'Anna' }],
  matches: [OPEN_MATCH],
}

function fileWith(overrides: Record<string, unknown>): string {
  return JSON.stringify({ ...JSON.parse(serializeExport(DATA, NOW)), ...overrides })
}

function errorCodeOf(text: string): string | undefined {
  try {
    parseImportFile(text)
  } catch (error) {
    return error instanceof ValidationError ? error.code : 'other'
  }
  return undefined
}

describe('serializeExport', () => {
  it('writes a format version', () => {
    // given
    const text = serializeExport(DATA, NOW)

    // when
    const file: unknown = JSON.parse(text)

    // then
    expect(file).toMatchObject({ formatVersion: 1 })
  })

  it('writes the settings and score changes of each match', () => {
    // given
    const text = serializeExport(DATA, NOW)

    // when
    const file = JSON.parse(text) as { matches: Match[] }

    // then
    expect(file.matches[0]).toMatchObject({ pointsPerTurn: 50, scoreChanges: OPEN_MATCH.scoreChanges })
  })

  it('leaves out the total rotations of the device', () => {
    // given
    const text = serializeExport(DATA, NOW)

    // when
    const includesRotation = text.includes('rotation')

    // then
    expect(includesRotation).toBe(false)
  })
})

describe('parseImportFile', () => {
  it('restores the players and matches of an export', () => {
    // given
    const text = serializeExport(DATA, NOW)

    // when
    const data = parseImportFile(text)

    // then
    expect(data).toEqual(DATA)
  })

  it('rejects text that is not JSON', () => {
    // given
    const text = '{ not json'

    // when
    const code = errorCodeOf(text)

    // then
    expect(code).toBe('invalidImportFile')
  })

  it('rejects a newer format version', () => {
    // given
    const text = fileWith({ formatVersion: 2 })

    // when
    const code = errorCodeOf(text)

    // then
    expect(code).toBe('unsupportedFormatVersion')
  })

  it('rejects two saved players whose names differ only in letter case and spaces', () => {
    // given
    const text = fileWith({
      players: [
        { id: 'a', name: 'Anna' },
        { id: 'b', name: ' anna ' },
      ],
    })

    // when
    const code = errorCodeOf(text)

    // then
    expect(code).toBe('duplicateSavedPlayer')
  })

  it('rejects a file with more than one open match', () => {
    // given
    const text = fileWith({ matches: [OPEN_MATCH, { ...OPEN_MATCH, id: 'match-2' }] })

    // when
    const code = errorCodeOf(text)

    // then
    expect(code).toBe('multipleOpenMatches')
  })

  it('rejects an unknown win condition', () => {
    // given
    const text = fileWith({ matches: [{ ...OPEN_MATCH, winCondition: { type: 'rounds' } }] })

    // when
    const code = errorCodeOf(text)

    // then
    expect(code).toBe('invalidImportFile')
  })

  it('rejects a score change with a decimal difference', () => {
    // given
    const text = fileWith({
      matches: [{ ...OPEN_MATCH, scoreChanges: [{ ...OPEN_MATCH.scoreChanges[0], difference: 1.5 }] }],
    })

    // when
    const code = errorCodeOf(text)

    // then
    expect(code).toBe('invalidImportFile')
  })

  it('rejects a score change whose total does not follow from the changes before it', () => {
    // given
    const text = fileWith({
      matches: [{ ...OPEN_MATCH, scoreChanges: [{ ...OPEN_MATCH.scoreChanges[0], total: 99 }] }],
    })

    // when
    const code = errorCodeOf(text)

    // then
    expect(code).toBe('invalidImportFile')
  })

  it('rejects a score change of a player who is not in the match', () => {
    // given
    const text = fileWith({
      matches: [{ ...OPEN_MATCH, scoreChanges: [{ ...OPEN_MATCH.scoreChanges[0], playerId: 'other' }] }],
    })

    // when
    const code = errorCodeOf(text)

    // then
    expect(code).toBe('invalidImportFile')
  })

  it('rejects two matches with the same id', () => {
    // given
    const finished = { ...OPEN_MATCH, state: 'finished' }
    const text = fileWith({ matches: [finished, finished] })

    // when
    const code = errorCodeOf(text)

    // then
    expect(code).toBe('invalidImportFile')
  })

  it('keeps the name of a deleted player in a match', () => {
    // given
    const text = fileWith({ players: [] })

    // when
    const data = parseImportFile(text)

    // then
    expect(data.matches[0].participants[0].name).toBe('Anna')
  })
})
