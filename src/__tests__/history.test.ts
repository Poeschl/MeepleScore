import { describe, expect, it } from 'vitest'
import { filterMatches, newestMatchOfGame, sortNewestFirst, uniqueGameNames } from '../domain/history'
import type { Match } from '../domain/types'

function matchWith(id: string, gameName: string, date: string, playerNames: string[]): Match {
  return {
    id,
    gameName,
    date,
    state: 'finished',
    winCondition: { type: 'none' },
    startScore: 0,
    pointsPerTurn: 10,
    participants: playerNames.map((name) => ({ playerId: name, name, color: '#000000', rotation: 0 })),
    scoreChanges: [],
  }
}

const CATAN_OLD = matchWith('old', 'Catan', '2027-01-01T18:00:00.000Z', ['Anna', 'Ben'])
const CATAN_NEW = matchWith('new', 'catan', '2027-01-05T18:00:00.000Z', ['Clara'])
const AZUL = matchWith('azul', 'Azul', '2027-01-03T18:00:00.000Z', ['Anna'])

describe('sortNewestFirst', () => {
  it('puts the newest match first', () => {
    // given
    const matches = [CATAN_OLD, AZUL, CATAN_NEW]

    // when
    const sorted = sortNewestFirst(matches)

    // then
    expect(sorted.map((match) => match.id)).toEqual(['new', 'azul', 'old'])
  })
})

describe('filterMatches', () => {
  it('keeps only matches of the selected game', () => {
    // given
    const matches = [CATAN_OLD, AZUL, CATAN_NEW]

    // when
    const filtered = filterMatches(matches, { gameName: 'Catan' })

    // then
    expect(filtered.map((match) => match.id)).toEqual(['old', 'new'])
  })

  it('finds matches by a player name', () => {
    // given
    const matches = [CATAN_OLD, AZUL, CATAN_NEW]

    // when
    const filtered = filterMatches(matches, { playerName: 'ANNA' })

    // then
    expect(filtered.map((match) => match.id)).toEqual(['old', 'azul'])
  })

  it('applies both filters together', () => {
    // given
    const matches = [CATAN_OLD, AZUL, CATAN_NEW]

    // when
    const filtered = filterMatches(matches, { gameName: 'Catan', playerName: 'Anna' })

    // then
    expect(filtered.map((match) => match.id)).toEqual(['old'])
  })
})

describe('uniqueGameNames', () => {
  it('lists a game once ignoring letter case', () => {
    // given
    const matches = [CATAN_OLD, AZUL, CATAN_NEW]

    // when
    const names = uniqueGameNames(matches)

    // then
    expect(names).toEqual(['Azul', 'Catan'])
  })
})

describe('newestMatchOfGame', () => {
  it('returns the newest match of a known game', () => {
    // given
    const matches = [CATAN_OLD, AZUL, CATAN_NEW]

    // when
    const match = newestMatchOfGame(matches, 'CATAN')

    // then
    expect(match?.id).toBe('new')
  })
})
