import { openDB, type IDBPDatabase } from 'idb'

const DATABASE_NAME = 'meeplescore'
const DATABASE_VERSION = 1

export function openDatabase(): Promise<IDBPDatabase> {
  return openDB(DATABASE_NAME, DATABASE_VERSION, {
    upgrade() {
      // Object stores for players and matches are added with the data model.
    },
  })
}
