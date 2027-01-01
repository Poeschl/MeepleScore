import { shallowRef, type ShallowRef } from 'vue'
import { openDatabase } from '../config/database'
import type { RuleContext } from '../domain/matches'
import { ValidationError } from '../domain/validation'
import { createAppStore } from './app-store'
import { createRepository } from './repository'

export function createRuleContext(): RuleContext {
  return { now: new Date(), createId: () => crypto.randomUUID() }
}

export const appStore = createAppStore({
  repository: createRepository(openDatabase()),
  createContext: createRuleContext,
})

// True when the browser refused permanent storage (NFR-08).
export const storageRefused: ShallowRef<boolean> = shallowRef(false)

// Maps a failed action to a translation key. Unknown failures are storage errors (NFR-11).
export function errorMessageKey(error: unknown): string {
  if (error instanceof ValidationError) {
    return 'errors.' + error.code
  }
  return 'errors.generic'
}
