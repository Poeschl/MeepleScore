import type { PointsPerTurn, WinCondition } from './types'

export const PLAYER_NAME_MAX_LENGTH = 30
export const GAME_NAME_MAX_LENGTH = 60
export const MAX_PLAYERS_PER_MATCH = 16
export const POINTS_PER_TURN_OPTIONS: readonly PointsPerTurn[] = [10, 50, 100]

export const PLAYER_COLORS: readonly string[] = [
  '#c62828',
  '#1565c0',
  '#2e7d32',
  '#ef6c00',
  '#6a1b9a',
  '#00838f',
  '#ad1457',
  '#4e342e',
  '#283593',
  '#558b2f',
  '#5d4037',
  '#37474f',
  '#d84315',
  '#00695c',
  '#8e24aa',
  '#827717',
]

export type ValidationCode =
  | 'emptyPlayerName'
  | 'playerNameTooLong'
  | 'emptyGameName'
  | 'gameNameTooLong'
  | 'notAnInteger'
  | 'noPlayers'
  | 'tooManyPlayers'
  | 'duplicatePlayer'
  | 'invalidWinTarget'
  | 'invalidPointsPerTurn'
  | 'invalidDate'
  | 'invalidImportFile'
  | 'unsupportedFormatVersion'
  | 'duplicateSavedPlayer'
  | 'multipleOpenMatches'
  | 'matchNotFound'
  | 'matchNotOpen'
  | 'playerNotFound'

export class ValidationError extends Error {
  readonly code: ValidationCode

  constructor(code: ValidationCode) {
    super(code)
    this.name = 'ValidationError'
    this.code = code
  }
}

// Player names are unique ignoring letter case and surrounding spaces (FR-01).
export function nameKey(name: string): string {
  return name.trim().toLowerCase()
}

export function validatePlayerName(raw: string): string {
  const name = raw.trim()
  if (name.length === 0) {
    throw new ValidationError('emptyPlayerName')
  }
  if (name.length > PLAYER_NAME_MAX_LENGTH) {
    throw new ValidationError('playerNameTooLong')
  }
  return name
}

export function validateGameName(raw: string): string {
  const name = raw.trim()
  if (name.length === 0) {
    throw new ValidationError('emptyGameName')
  }
  if (name.length > GAME_NAME_MAX_LENGTH) {
    throw new ValidationError('gameNameTooLong')
  }
  return name
}

const INTEGER_PATTERN = /^-?\d+$/

// Accepts integers only, as typed text or as numbers (FR-06, FR-07, FR-13).
export function parseInteger(value: string | number): number {
  if (typeof value === 'number') {
    if (!Number.isSafeInteger(value)) {
      throw new ValidationError('notAnInteger')
    }
    return value
  }
  const trimmed = value.trim()
  if (!INTEGER_PATTERN.test(trimmed)) {
    throw new ValidationError('notAnInteger')
  }
  const parsed = Number(trimmed)
  if (!Number.isSafeInteger(parsed)) {
    throw new ValidationError('notAnInteger')
  }
  return parsed
}

export function isPointsPerTurn(value: number): value is PointsPerTurn {
  return POINTS_PER_TURN_OPTIONS.some((option) => option === value)
}

export function validatePointsPerTurn(value: number): PointsPerTurn {
  if (!isPointsPerTurn(value)) {
    throw new ValidationError('invalidPointsPerTurn')
  }
  return value
}

// "First to x points" needs a target that differs from the start score (FR-07).
export function validateWinCondition(condition: WinCondition, startScore: number): WinCondition {
  if (condition.type !== 'firstTo') {
    return condition
  }
  const target = parseInteger(condition.target)
  if (target === startScore) {
    throw new ValidationError('invalidWinTarget')
  }
  return { type: 'firstTo', target }
}

export function validatePlayerCount(count: number): void {
  if (count < 1) {
    throw new ValidationError('noPlayers')
  }
  if (count > MAX_PLAYERS_PER_MATCH) {
    throw new ValidationError('tooManyPlayers')
  }
}

export function nextFreeColor(usedColors: readonly string[]): string {
  return (
    PLAYER_COLORS.find((color) => !usedColors.includes(color)) ??
    PLAYER_COLORS[usedColors.length % PLAYER_COLORS.length]
  )
}
