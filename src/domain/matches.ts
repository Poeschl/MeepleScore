import type { PlayerColor } from './colors'
import { nextRotation, totalOf } from './scoring'
import type { Match, Player, ScoreChange, WinCondition } from './types'
import {
  ValidationError,
  nameKey,
  parseInteger,
  validateGameName,
  validatePlayerCount,
  validatePlayerName,
  validatePointsPerTurn,
  validateWinCondition,
} from './validation'

export interface RuleContext {
  readonly now: Date
  readonly createId: () => string
}

export interface PlayerSelection {
  readonly playerId: string
  readonly name: string
  readonly color: PlayerColor
}

export interface NewMatchInput {
  readonly gameName: string
  readonly participants: readonly PlayerSelection[]
  readonly startScore: string | number
  readonly winCondition: WinCondition
  readonly pointsPerTurn: number
}

export interface MatchSettingsInput {
  readonly gameName?: string
  readonly date?: string
  readonly winCondition?: WinCondition
  readonly pointsPerTurn?: number
}

export interface AddedPlayer {
  readonly players: readonly Player[]
  readonly player: Player
}

// Names are unique ignoring letter case. An existing name selects the saved player (FR-01).
export function addSavedPlayer(players: readonly Player[], rawName: string, context: RuleContext): AddedPlayer {
  const name = validatePlayerName(rawName)
  const key = nameKey(name)
  const existing = players.find((player) => nameKey(player.name) === key)
  if (existing) {
    return { players, player: existing }
  }
  const player: Player = { id: context.createId(), name }
  return { players: [...players, player], player }
}

// Existing matches keep their own copy of the player name, so they never change (FR-03).
export function removeSavedPlayer(players: readonly Player[], playerId: string): Player[] {
  return players.filter((player) => player.id !== playerId)
}

export function findOpenMatch(matches: readonly Match[]): Match | undefined {
  return matches.find((match) => match.state === 'open')
}

export function findMatch(matches: readonly Match[], matchId: string): Match {
  const match = matches.find((candidate) => candidate.id === matchId)
  if (!match) {
    throw new ValidationError('matchNotFound')
  }
  return match
}

// Creating a match finishes the open match. The UI asks for confirmation first (FR-05).
export function createMatch(matches: readonly Match[], input: NewMatchInput, context: RuleContext): Match[] {
  const gameName = validateGameName(input.gameName)
  validatePlayerCount(input.participants.length)
  const playerIds = new Set(input.participants.map((participant) => participant.playerId))
  if (playerIds.size !== input.participants.length) {
    throw new ValidationError('duplicatePlayer')
  }
  const startScore = parseInteger(input.startScore)
  const match: Match = {
    id: context.createId(),
    gameName,
    date: context.now.toISOString(),
    state: 'open',
    winCondition: validateWinCondition(input.winCondition, startScore),
    startScore,
    pointsPerTurn: validatePointsPerTurn(input.pointsPerTurn),
    participants: input.participants.map((participant) => ({
      playerId: participant.playerId,
      name: participant.name,
      color: participant.color,
      rotation: 0,
    })),
    scoreChanges: [],
  }
  return [...matches.map((existing) => finishMatch(existing)), match]
}

export function updateMatchSettings(match: Match, changes: MatchSettingsInput): Match {
  requireOpen(match)
  return {
    ...match,
    gameName: changes.gameName === undefined ? match.gameName : validateGameName(changes.gameName),
    date: changes.date === undefined ? match.date : validateDate(changes.date),
    winCondition:
      changes.winCondition === undefined
        ? match.winCondition
        : validateWinCondition(changes.winCondition, match.startScore),
    pointsPerTurn:
      changes.pointsPerTurn === undefined
        ? match.pointsPerTurn
        : validatePointsPerTurn(changes.pointsPerTurn),
  }
}

export function addDifference(match: Match, playerId: string, difference: number, context: RuleContext): Match {
  requireOpen(match)
  requireParticipant(match, playerId)
  if (!Number.isSafeInteger(difference)) {
    throw new ValidationError('notAnInteger')
  }
  if (difference === 0) {
    return match
  }
  const change: ScoreChange = {
    id: context.createId(),
    playerId,
    difference,
    total: totalOf(match, playerId) + difference,
    timestamp: context.now.toISOString(),
  }
  return { ...match, scoreChanges: [...match.scoreChanges, change] }
}

// Number field input: the new total becomes one signed difference (FR-13).
export function setTotal(match: Match, playerId: string, rawTotal: string | number, context: RuleContext): Match {
  const target = parseInteger(rawTotal)
  return addDifference(match, playerId, target - totalOf(match, playerId), context)
}

export function undoLastChange(match: Match): Match {
  requireOpen(match)
  if (match.scoreChanges.length === 0) {
    return match
  }
  return { ...match, scoreChanges: match.scoreChanges.slice(0, -1) }
}

// A finished match shows its saved rotations and accepts no change (FR-14).
export function rotateParticipant(match: Match, playerId: string): Match {
  requireOpen(match)
  requireParticipant(match, playerId)
  return {
    ...match,
    participants: match.participants.map((participant) =>
      participant.playerId === playerId
        ? { ...participant, rotation: nextRotation(participant.rotation) }
        : participant,
    ),
  }
}

export function finishMatch(match: Match): Match {
  return match.state === 'finished' ? match : { ...match, state: 'finished' }
}

// Reopening finishes the currently open match, so at most one match stays open (FR-20).
export function reopenMatch(matches: readonly Match[], matchId: string): Match[] {
  findMatch(matches, matchId)
  return matches.map((match) => {
    if (match.id === matchId) {
      return { ...match, state: 'open' }
    }
    return finishMatch(match)
  })
}

export function deleteMatch(matches: readonly Match[], matchId: string): Match[] {
  findMatch(matches, matchId)
  return matches.filter((match) => match.id !== matchId)
}

export interface RematchDraft {
  readonly input: NewMatchInput
  readonly skippedNames: readonly string[]
}

// A rematch keeps the settings and the players that still exist (FR-21).
export function rematchDraft(match: Match, players: readonly Player[]): RematchDraft {
  const existing = new Set(players.map((player) => player.id))
  const kept = match.participants.filter((participant) => existing.has(participant.playerId))
  const skipped = match.participants.filter((participant) => !existing.has(participant.playerId))
  return {
    input: {
      gameName: match.gameName,
      participants: kept.map((participant) => ({
        playerId: participant.playerId,
        name: participant.name,
        color: participant.color,
      })),
      startScore: match.startScore,
      winCondition: match.winCondition,
      pointsPerTurn: match.pointsPerTurn,
    },
    skippedNames: skipped.map((participant) => participant.name),
  }
}

function requireOpen(match: Match): void {
  if (match.state !== 'open') {
    throw new ValidationError('matchNotOpen')
  }
}

function requireParticipant(match: Match, playerId: string): void {
  if (!match.participants.some((participant) => participant.playerId === playerId)) {
    throw new ValidationError('playerNotFound')
  }
}

function validateDate(value: string): string {
  const time = Date.parse(value)
  if (Number.isNaN(time)) {
    throw new ValidationError('invalidDate')
  }
  return new Date(time).toISOString()
}
