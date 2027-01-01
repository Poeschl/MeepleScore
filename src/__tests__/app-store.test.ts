import { describe, expect, it } from 'vitest'
import type { RuleContext } from '../domain/matches'
import type { AppData } from '../domain/types'
import { createAppStore } from '../services/app-store'
import type { DataChanges, Repository } from '../services/repository'

const NOW = new Date('2027-01-01T18:00:00.000Z')

function contextFactory(): () => RuleContext {
  let counter = 0
  return () => ({
    now: NOW,
    createId: () => {
      counter += 1
      return 'id-' + String(counter)
    },
  })
}

function memoryRepository(options: { failCommits?: boolean } = {}): Repository & { readonly commits: DataChanges[] } {
  const commits: DataChanges[] = []
  return {
    commits,
    load: () => Promise.resolve({ players: [], matches: [] }),
    commit(changes) {
      if (options.failCommits) {
        return Promise.reject(new Error('quota exceeded'))
      }
      commits.push(changes)
      return Promise.resolve()
    },
    replaceAll: () => Promise.resolve(),
  }
}

function createStore(repository: Repository) {
  return createAppStore({ repository, createContext: contextFactory() })
}

function matchIds(data: AppData): string[] {
  return data.matches.map((match) => match.id)
}

describe('app store', () => {
  it('selects an existing player without writing a duplicate', async () => {
    // given
    const repository = memoryRepository()
    const store = createStore(repository)
    await store.addPlayer('Anna')

    // when
    const again = await store.addPlayer('anna')

    // then
    expect(store.data.value.players).toEqual([again])
  })

  it('writes the new match and the finished previous match in one commit', async () => {
    // given
    const repository = memoryRepository()
    const store = createStore(repository)
    const anna = await store.addPlayer('Anna')
    const ben = await store.addPlayer('Ben')
    const settings = {
      gameName: 'Catan',
      participants: [anna, ben].map((player) => ({ playerId: player.id, name: player.name, color: 'red' as const })),
      startScore: 0,
      winCondition: { type: 'highest' } as const,
      pointsPerTurn: 10,
    }
    await store.createMatch(settings)

    // when
    await store.createMatch({ ...settings, gameName: 'Azul' })

    // then
    const last = repository.commits.at(-1)
    expect(last?.putMatches?.map((match) => match.state)).toEqual(['finished', 'open'])
  })

  it('keeps the previous data when a write fails (NFR-11)', async () => {
    // given
    const store = createStore(memoryRepository({ failCommits: true }))

    // when
    const attempt = store.addPlayer('Anna')

    // then
    await expect(attempt).rejects.toThrow('quota exceeded')
    expect(store.data.value.players).toEqual([])
  })

  it('keeps all matches unchanged when a player is deleted (FR-03)', async () => {
    // given
    const store = createStore(memoryRepository())
    const anna = await store.addPlayer('Anna')
    await store.createMatch({
      gameName: 'Catan',
      participants: [{ playerId: anna.id, name: anna.name, color: 'red' }],
      startScore: 0,
      winCondition: { type: 'none' },
      pointsPerTurn: 10,
    })
    const before = store.data.value.matches

    // when
    await store.deletePlayer(anna.id)

    // then
    expect(store.data.value.matches).toEqual(before)
  })

  it('applies two score changes that are started at the same time', async () => {
    // given
    const store = createStore(memoryRepository())
    const anna = await store.addPlayer('Anna')
    await store.createMatch({
      gameName: 'Catan',
      participants: [{ playerId: anna.id, name: anna.name, color: 'red' }],
      startScore: 0,
      winCondition: { type: 'none' },
      pointsPerTurn: 10,
    })
    const matchId = matchIds(store.data.value)[0] ?? ''

    // when
    await Promise.all([
      store.addDifference(matchId, anna.id, 3),
      store.addDifference(matchId, anna.id, 4),
    ])

    // then
    expect(store.data.value.matches[0]?.scoreChanges).toHaveLength(2)
  })

  it('writes only the reopened and the finished match', async () => {
    // given
    const repository = memoryRepository()
    const store = createStore(repository)
    const anna = await store.addPlayer('Anna')
    const participants = [{ playerId: anna.id, name: anna.name, color: 'red' as const }]
    const settings = { participants, startScore: 0, winCondition: { type: 'none' } as const, pointsPerTurn: 10 as const }
    await store.createMatch({ ...settings, gameName: 'First' })
    await store.createMatch({ ...settings, gameName: 'Second' })
    const firstId = store.data.value.matches.find((match) => match.gameName === 'First')?.id ?? ''

    // when
    await store.reopenMatch(firstId)

    // then
    expect(repository.commits.at(-1)?.putMatches?.map((match) => match.id)).toHaveLength(2)
  })
})
