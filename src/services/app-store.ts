import { shallowRef, type ShallowRef } from 'vue'
import {
  addDifference,
  addSavedPlayer,
  createMatch,
  deleteMatch,
  findMatch,
  finishMatch,
  removeSavedPlayer,
  reopenMatch,
  rotateParticipant,
  setTotal,
  undoLastChange,
  updateMatchSettings,
  type MatchSettingsInput,
  type NewMatchInput,
  type RuleContext,
} from '../domain/matches'
import type { AppData, Match, Player } from '../domain/types'
import type { DataChanges, Repository } from './repository'

export interface StoreDependencies {
  readonly repository: Repository
  readonly createContext: () => RuleContext
}

export interface AppStore {
  readonly data: ShallowRef<AppData>
  load(): Promise<void>
  replaceAll(data: AppData): Promise<void>
  addPlayer(name: string): Promise<Player>
  deletePlayer(playerId: string): Promise<void>
  createMatch(input: NewMatchInput): Promise<void>
  updateMatchSettings(matchId: string, changes: MatchSettingsInput): Promise<void>
  addDifference(matchId: string, playerId: string, difference: number): Promise<void>
  setTotal(matchId: string, playerId: string, total: string | number): Promise<void>
  undoLastChange(matchId: string): Promise<void>
  rotateParticipant(matchId: string, playerId: string): Promise<void>
  finishMatch(matchId: string): Promise<void>
  reopenMatch(matchId: string): Promise<void>
  deleteMatch(matchId: string): Promise<void>
}

interface Mutation<T> {
  readonly next: AppData
  readonly changes: DataChanges
  readonly result: T
}

// A failed write rejects the action and keeps the previous data, so no unsaved change is shown (NFR-11).
export function createAppStore(dependencies: StoreDependencies): AppStore {
  const { repository, createContext } = dependencies
  const data = shallowRef<AppData>({ players: [], matches: [] })
  let queue: Promise<unknown> = Promise.resolve()

  function serialize<T>(task: () => Promise<T>): Promise<T> {
    const run = queue.then(task)
    queue = run.catch(() => undefined)
    return run
  }

  function mutate<T>(build: (current: AppData, context: RuleContext) => Mutation<T>): Promise<T> {
    return serialize(async () => {
      const mutation = build(data.value, createContext())
      await repository.commit(mutation.changes)
      data.value = mutation.next
      return mutation.result
    })
  }

  function mutateMatch(
    matchId: string,
    change: (match: Match, context: RuleContext) => Match,
  ): Promise<void> {
    return mutate((current, context) => {
      const match = findMatch(current.matches, matchId)
      const updated = change(match, context)
      return withMatches(current, current.matches.map((candidate) => (candidate.id === matchId ? updated : candidate)), undefined)
    })
  }

  return {
    data,

    async load() {
      await serialize(async () => {
        data.value = await repository.load()
      })
    },

    replaceAll(next) {
      return serialize(async () => {
        await repository.replaceAll(next)
        data.value = next
      })
    },

    addPlayer(name) {
      return mutate((current, context) => {
        const added = addSavedPlayer(current.players, name, context)
        const isNew = !current.players.includes(added.player)
        return {
          next: { players: added.players, matches: current.matches },
          changes: isNew ? { putPlayers: [added.player] } : {},
          result: added.player,
        }
      })
    },

    deletePlayer(playerId) {
      return mutate((current) => ({
        next: { players: removeSavedPlayer(current.players, playerId), matches: current.matches },
        changes: { deletePlayerIds: [playerId] },
        result: undefined,
      }))
    },

    createMatch(input) {
      return mutate((current, context) =>
        withMatches(current, createMatch(current.matches, input, context), undefined),
      )
    },

    updateMatchSettings(matchId, changes) {
      return mutateMatch(matchId, (match) => updateMatchSettings(match, changes))
    },

    addDifference(matchId, playerId, difference) {
      return mutateMatch(matchId, (match, context) => addDifference(match, playerId, difference, context))
    },

    setTotal(matchId, playerId, total) {
      return mutateMatch(matchId, (match, context) => setTotal(match, playerId, total, context))
    },

    undoLastChange(matchId) {
      return mutateMatch(matchId, (match) => undoLastChange(match))
    },

    rotateParticipant(matchId, playerId) {
      return mutateMatch(matchId, (match) => rotateParticipant(match, playerId))
    },

    finishMatch(matchId) {
      return mutateMatch(matchId, (match) => finishMatch(match))
    },

    reopenMatch(matchId) {
      return mutate((current) => withMatches(current, reopenMatch(current.matches, matchId), undefined))
    },

    deleteMatch(matchId) {
      return mutate((current) => withMatches(current, deleteMatch(current.matches, matchId), undefined))
    },
  }
}

// Rules keep untouched matches as the same object, so only new or changed objects are written.
function withMatches<T>(current: AppData, matches: readonly Match[], result: T): Mutation<T> {
  const putMatches = matches.filter((match) => !current.matches.includes(match))
  const deleteMatchIds = current.matches
    .filter((match) => !matches.some((candidate) => candidate.id === match.id))
    .map((match) => match.id)
  return {
    next: { players: current.players, matches: [...matches] },
    changes: { putMatches, deleteMatchIds },
    result,
  }
}
