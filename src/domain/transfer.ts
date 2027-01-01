import { isPlayerColor, type PlayerColor } from './colors'
import type { AppData, Match, MatchState, Participant, Player, ScoreChange, WinCondition } from './types'
import {
  ValidationError,
  isPointsPerTurn,
  nameKey,
  parseInteger,
  validateGameName,
  validatePlayerCount,
  validatePlayerName,
  validateWinCondition,
  type ValidationCode,
} from './validation'

export const EXPORT_FORMAT_VERSION = 1

const FILE_ERRORS: readonly ValidationCode[] = [
  'unsupportedFormatVersion',
  'duplicateSavedPlayer',
  'multipleOpenMatches',
]

// Rotations are a setting of this device, so the export leaves them out (FR-25).
export interface ExportedParticipant {
  readonly playerId: string
  readonly name: string
  readonly color: PlayerColor
}

export interface ExportedMatch extends Omit<Match, 'participants'> {
  readonly participants: readonly ExportedParticipant[]
}

export interface ExportFile {
  readonly formatVersion: number
  readonly exportedAt: string
  readonly players: readonly Player[]
  readonly matches: readonly ExportedMatch[]
}

export function createExportFile(data: AppData, now: Date): ExportFile {
  return {
    formatVersion: EXPORT_FORMAT_VERSION,
    exportedAt: now.toISOString(),
    players: data.players,
    matches: data.matches.map((match) => ({
      ...match,
      participants: match.participants.map((participant) => ({
        playerId: participant.playerId,
        name: participant.name,
        color: participant.color,
      })),
    })),
  }
}

export function serializeExport(data: AppData, now: Date): string {
  return JSON.stringify(createExportFile(data, now), null, 2)
}

// Replaces nothing: it returns the complete data of a valid file, or throws a ValidationError (FR-26).
export function parseImportFile(text: string): AppData {
  try {
    return readFile(text)
  } catch (error) {
    // The form messages for single fields do not help the user with a file.
    if (error instanceof ValidationError && FILE_ERRORS.includes(error.code)) {
      throw error
    }
    throw new ValidationError('invalidImportFile')
  }
}

function readFile(text: string): AppData {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    throw new ValidationError('invalidImportFile')
  }
  const file = asRecord(raw)
  const version = file.formatVersion
  if (typeof version !== 'number' || !Number.isSafeInteger(version)) {
    throw new ValidationError('invalidImportFile')
  }
  // Older formats do not exist yet. Add a conversion here when the format changes.
  if (version !== EXPORT_FORMAT_VERSION) {
    throw new ValidationError('unsupportedFormatVersion')
  }

  const players = readArray(file, 'players').map(readPlayer)
  assertUniquePlayerNames(players)
  assertUnique(players.map((player) => player.id))
  const matches = readArray(file, 'matches').map(readMatch)
  if (matches.filter((match) => match.state === 'open').length > 1) {
    throw new ValidationError('multipleOpenMatches')
  }
  assertUnique(matches.map((match) => match.id))
  return { players, matches }
}

function assertUnique(ids: readonly string[]): void {
  if (new Set(ids).size !== ids.length) {
    throw new ValidationError('invalidImportFile')
  }
}

// Each change must belong to a player of the match, and its total must follow from the changes before it.
function assertConsistentChanges(match: Match): void {
  const totals = new Map(match.participants.map((participant) => [participant.playerId, match.startScore]))
  for (const change of match.scoreChanges) {
    const previous = totals.get(change.playerId)
    if (previous === undefined || previous + change.difference !== change.total) {
      throw new ValidationError('invalidImportFile')
    }
    totals.set(change.playerId, change.total)
  }
}

function assertUniquePlayerNames(players: readonly Player[]): void {
  const keys = new Set(players.map((player) => nameKey(player.name)))
  if (keys.size !== players.length) {
    throw new ValidationError('duplicateSavedPlayer')
  }
}

function readPlayer(value: unknown): Player {
  const record = asRecord(value)
  return { id: readString(record, 'id'), name: validatePlayerName(readString(record, 'name')) }
}

function readState(value: string): MatchState {
  if (value === 'open' || value === 'finished') {
    return value
  }
  throw new ValidationError('invalidImportFile')
}

function readMatch(value: unknown): Match {
  const record = asRecord(value)
  const state = readState(readString(record, 'state'))
  const startScore = parseInteger(readNumber(record, 'startScore'))
  const pointsPerTurn = readNumber(record, 'pointsPerTurn')
  if (!isPointsPerTurn(pointsPerTurn)) {
    throw new ValidationError('invalidPointsPerTurn')
  }
  const participants = readArray(record, 'participants').map(readParticipant)
  validatePlayerCount(participants.length)
  assertUnique(participants.map((participant) => participant.playerId))

  const match: Match = {
    id: readString(record, 'id'),
    gameName: validateGameName(readString(record, 'gameName')),
    date: readIsoDate(record, 'date'),
    state,
    winCondition: validateWinCondition(readWinCondition(record.winCondition), startScore),
    startScore,
    pointsPerTurn,
    participants,
    scoreChanges: readArray(record, 'scoreChanges').map(readScoreChange),
  }
  assertUnique(match.scoreChanges.map((change) => change.id))
  assertConsistentChanges(match)
  return match
}

function readParticipant(value: unknown): Participant {
  const record = asRecord(value)
  const color = readString(record, 'color')
  if (!isPlayerColor(color)) {
    throw new ValidationError('invalidImportFile')
  }
  return {
    playerId: readString(record, 'playerId'),
    name: validatePlayerName(readString(record, 'name')),
    color,
    // Rotation is not part of the file (FR-25), so imported participants start unrotated.
    rotation: 0,
  }
}

function readScoreChange(value: unknown): ScoreChange {
  const record = asRecord(value)
  return {
    id: readString(record, 'id'),
    playerId: readString(record, 'playerId'),
    difference: parseInteger(readNumber(record, 'difference')),
    total: parseInteger(readNumber(record, 'total')),
    timestamp: readIsoDate(record, 'timestamp'),
  }
}

function readWinCondition(value: unknown): WinCondition {
  const record = asRecord(value)
  switch (readString(record, 'type')) {
    case 'highest':
      return { type: 'highest' }
    case 'lowest':
      return { type: 'lowest' }
    case 'none':
      return { type: 'none' }
    case 'firstTo':
      return { type: 'firstTo', target: parseInteger(readNumber(record, 'target')) }
    default:
      throw new ValidationError('invalidImportFile')
  }
}

function readIsoDate(record: Record<string, unknown>, key: string): string {
  const time = Date.parse(readString(record, key))
  if (Number.isNaN(time)) {
    throw new ValidationError('invalidDate')
  }
  return new Date(time).toISOString()
}

function asRecord(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new ValidationError('invalidImportFile')
  }
  return value as Record<string, unknown>
}

function readString(record: Record<string, unknown>, key: string): string {
  const value = record[key]
  if (typeof value !== 'string') {
    throw new ValidationError('invalidImportFile')
  }
  return value
}

function readNumber(record: Record<string, unknown>, key: string): number {
  const value = record[key]
  if (typeof value !== 'number') {
    throw new ValidationError('invalidImportFile')
  }
  return value
}

function readArray(record: Record<string, unknown>, key: string): unknown[] {
  const value = record[key]
  if (!Array.isArray(value)) {
    throw new ValidationError('invalidImportFile')
  }
  return value
}
