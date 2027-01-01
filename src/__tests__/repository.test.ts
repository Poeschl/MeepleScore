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
    participants: [{ playerId: ANNA.id, name: ANNA.name, color: 'red', rotation: 0 }],
    scoreChanges: [],
  }
}

let database: Database

beforeEach(async () => {
  database = await openDatabase('test-' + crypto.randomUUID())
})

afterEach(() => {
  database.close()
})

describe('repository', () => {
  it('loads the players and matches that were committed', async () => {
    // given
    const repository = createRepository(Promise.resolve(database))
    await repository.commit({ putPlayers: [ANNA, BEN], putMatches: [matchWith('match-1', 'Catan')] })

    // when
    const data = await repository.load()

    // then
    expect(data.players).toEqual([ANNA, BEN])
    expect(data.matches.map((match) => match.gameName)).toEqual(['Catan'])
  })

  it('removes deleted players and matches', async () => {
    // given
    const repository = createRepository(Promise.resolve(database))
    await repository.commit({ putPlayers: [ANNA, BEN], putMatches: [matchWith('match-1', 'Catan')] })

    // when
    await repository.commit({ deletePlayerIds: [BEN.id], deleteMatchIds: ['match-1'] })

    // then
    const data = await repository.load()
    expect(data).toEqual({ players: [ANNA], matches: [] })
  })

  it('replaces all stored data', async () => {
    // given
    const repository = createRepository(Promise.resolve(database))
    await repository.commit({ putPlayers: [ANNA], putMatches: [matchWith('match-1', 'Old')] })

    // when
    await repository.replaceAll({ players: [BEN], matches: [matchWith('match-2', 'New')] })

    // then
    const data = await repository.load()
    expect(data.players).toEqual([BEN])
    expect(data.matches.map((match) => match.id)).toEqual(['match-2'])
  })

  it('keeps the stored data when the replacement cannot be stored', async () => {
    // given
    const repository = createRepository(Promise.resolve(database))
    await repository.commit({ putPlayers: [ANNA], putMatches: [matchWith('match-1', 'Catan')] })
    const proxied = new Proxy(BEN, {})

    // when
    const replacement = repository.replaceAll({ players: [proxied], matches: [] })

    // then
    await expect(replacement).rejects.toThrow()
    expect(await repository.load()).toEqual({ players: [ANNA], matches: [matchWith('match-1', 'Catan')] })
  })

  it('saves no part of a commit that cannot be stored', async () => {
    // given
    const repository = createRepository(Promise.resolve(database))
    const proxied = new Proxy(matchWith('match-1', 'Catan'), {})

    // when
    const commit = repository.commit({ putPlayers: [ANNA], putMatches: [proxied] })

    // then
    await expect(commit).rejects.toThrow()
    expect(await repository.load()).toEqual({ players: [], matches: [] })
  })
})
