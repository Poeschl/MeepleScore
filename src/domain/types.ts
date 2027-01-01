import type { PlayerColor } from './colors'

export type Rotation = 0 | 90 | 180 | 270

export type PointsPerTurn = 10 | 50 | 100

export type WinCondition =
  | { readonly type: 'highest' }
  | { readonly type: 'lowest' }
  | { readonly type: 'firstTo'; readonly target: number }
  | { readonly type: 'none' }

export type MatchState = 'open' | 'finished'

export interface Player {
  readonly id: string
  readonly name: string
}

export interface Participant {
  // Refers to a saved player. The reference may dangle after the player is deleted (FR-03).
  readonly playerId: string
  readonly name: string
  readonly color: PlayerColor
  readonly rotation: Rotation
}

export interface ScoreChange {
  readonly id: string
  readonly playerId: string
  readonly difference: number
  readonly total: number
  readonly timestamp: string
}

export interface Match {
  readonly id: string
  readonly gameName: string
  readonly date: string
  readonly state: MatchState
  readonly winCondition: WinCondition
  readonly startScore: number
  readonly pointsPerTurn: PointsPerTurn
  readonly participants: readonly Participant[]
  readonly scoreChanges: readonly ScoreChange[]
}

export interface AppData {
  readonly players: readonly Player[]
  readonly matches: readonly Match[]
}
