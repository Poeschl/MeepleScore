import type { Database } from '../config/database'
import type { AppData, Match, Player } from '../domain/types'

export interface DataChanges {
  readonly putPlayers?: readonly Player[]
  readonly deletePlayerIds?: readonly string[]
  readonly putMatches?: readonly Match[]
  readonly deleteMatchIds?: readonly string[]
}

export interface Repository {
  load(): Promise<AppData>
  // One transaction: either all changes are saved or none is (NFR-11).
  commit(changes: DataChanges): Promise<void>
  replaceAll(data: AppData): Promise<void>
}

export function createRepository(openDatabase: Promise<Database>): Repository {
  return {
    async load() {
      const database = await openDatabase
      const [players, matches] = await Promise.all([database.getAll('players'), database.getAll('matches')])
      return { players, matches }
    },

    async commit(changes) {
      const database = await openDatabase
      const transaction = database.transaction(['players', 'matches'], 'readwrite')
      const players = transaction.objectStore('players')
      const matches = transaction.objectStore('matches')
      for (const player of changes.putPlayers ?? []) {
        void players.put(player)
      }
      for (const id of changes.deletePlayerIds ?? []) {
        void players.delete(id)
      }
      for (const match of changes.putMatches ?? []) {
        void matches.put(match)
      }
      for (const id of changes.deleteMatchIds ?? []) {
        void matches.delete(id)
      }
      await transaction.done
    },

    async replaceAll(data) {
      const database = await openDatabase
      const transaction = database.transaction(['players', 'matches'], 'readwrite')
      const players = transaction.objectStore('players')
      const matches = transaction.objectStore('matches')
      void players.clear()
      void matches.clear()
      for (const player of data.players) {
        void players.put(player)
      }
      for (const match of data.matches) {
        void matches.put(match)
      }
      await transaction.done
    },
  }
}
