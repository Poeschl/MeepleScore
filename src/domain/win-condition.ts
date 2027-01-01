import type { WinCondition } from './types'
import { parseInteger } from './validation'

export type WinKind = WinCondition['type']

// Builds the condition from form fields. The target is only read for "First to x points".
export function winConditionFrom(kind: WinKind, target: string): WinCondition {
  switch (kind) {
    case 'firstTo':
      return { type: 'firstTo', target: parseInteger(target) }
    case 'highest':
      return { type: 'highest' }
    case 'lowest':
      return { type: 'lowest' }
    case 'none':
      return { type: 'none' }
  }
}

export function targetOf(condition: WinCondition): string {
  return condition.type === 'firstTo' ? String(condition.target) : '0'
}
