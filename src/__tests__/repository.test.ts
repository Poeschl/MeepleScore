import 'fake-indexeddb/auto'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { openDatabase, type Database } from '../config/database'
import type { Match, Player } from '../domain/types'
import { createRepository } from '../services/repository'

const ANNA: Player = { id: 'player-anna', name: 'Anna' }
const BEN: Player = { id: 'player-ben', name: 'Ben' }

function matchWith(id: string, gameName: string): Match {
  return {
    id,
    gameName,
    date: '2027-01-01T18:00:00.000Z',
    state: 'open',
    winCondition: { type: 'highest' },
    startScore: 0,
    pointsPerTurn: 10,
    participants: [{ playerId: ANNA.id, name: ANNA.name, color: '#c62828', rotation: 0 }],
    scoreChanges: [],
  }
}

let database: Database
let databaseName: string

beforeEach(async () => {
  databaseName = 'test-' + crypto.randomUUID()
  database = await openDatabase(databaseName)
})

afterEach(() => {
  database.close()
})

describe('repository', () => {
  it('loads the players and matches that were committed', async () => {
    // given
    const repository = createRepository(database)
    await repository.commit({ putPlayers: [ANNA, BEN], putMatches: [matchWith('match-1', 'Catan')] })

    // when
    const data = await repository.load()

    // then
    expect(data.players).toEqual([ANNA, BEN])
    expect(data.matches.map((match) => match.gameName)).toEqual(['Catan'])
  })

  it('removes deleted players and matches', async () => {
    // given
    const repository = createRepository(database)
    await repository.commit({ putPlayers: [ANNA, BEN], putMatches: [matchWith('match-1', 'Catan')] })

    // when
    await repository.commit({ deletePlayerIds: [BEN.id], deleteMatchIds: ['match-1'] })

    // then
    const data = await repository.load()
    expect(data).toEqual({ players: [ANNA], matches: [] })
  })

  it('replaces all stored data', async () => {
    // given
    const repository = createRepository(database)
    await repository.commit({ putPlayers: [ANNA], putMatches: [matchWith('match-1', 'Old')] })

    // when
    await repository.replaceAll({ players: [BEN], matches: [matchWith('match-2', 'New')] })

    // then
    const data = await repository.load()
    expect(data.players).toEqual([BEN])
    expect(data.matches.map((match) => match.id)).toEqual(['match-2'])
  })
})
