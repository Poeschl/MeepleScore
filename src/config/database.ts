import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type { Match, Player } from '../domain/types'

export const DATABASE_NAME = 'meeplescore'
const DATABASE_VERSION = 2

export interface MeepleScoreDatabase extends DBSchema {
  players: {
    key: string
    value: Player
  }
  matches: {
    key: string
    value: Match
  }
}

export type Database = IDBPDatabase<MeepleScoreDatabase>

export function openDatabase(name: string = DATABASE_NAME): Promise<Database> {
  return openDB<MeepleScoreDatabase>(name, DATABASE_VERSION, {
    upgrade(database) {
      if (!database.objectStoreNames.contains('players')) {
        database.createObjectStore('players', { keyPath: 'id' })
      }
      if (!database.objectStoreNames.contains('matches')) {
        database.createObjectStore('matches', { keyPath: 'id' })
      }
    },
  })
}
