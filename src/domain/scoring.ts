import type { Match, Rotation, WinCondition } from './types'

const FULL_TURN = 2 * Math.PI

export function totalOf(match: Match, playerId: string): number {
  const changed = match.scoreChanges
    .filter((change) => change.playerId === playerId)
    .reduce((sum, change) => sum + change.difference, 0)
  return match.startScore + changed
}

export function totalsOf(match: Match): ReadonlyMap<string, number> {
  return new Map(match.participants.map((participant) => [participant.playerId, totalOf(match, participant.playerId)]))
}

// Returns the player ids that meet the win condition (FR-17). Ties highlight every tied player.
export function winnerIds(match: Match): ReadonlySet<string> {
  if (match.scoreChanges.length === 0 || match.participants.length === 0) {
    return new Set()
  }
  const totals = totalsOf(match)
  const values = [...totals.values()]
  const highest = Math.max(...values)
  const lowest = Math.min(...values)

  return winnersFor(match.winCondition, match.startScore, totals, highest, lowest)
}

function winnersFor(
  condition: WinCondition,
  startScore: number,
  totals: ReadonlyMap<string, number>,
  highest: number,
  lowest: number,
): ReadonlySet<string> {
  switch (condition.type) {
    case 'highest':
      return idsWithValue(totals, highest)
    case 'lowest':
      return idsWithValue(totals, lowest)
    case 'firstTo':
      if (condition.target > startScore) {
        return highest >= condition.target ? idsWithValue(totals, highest) : new Set()
      }
      return lowest <= condition.target ? idsWithValue(totals, lowest) : new Set()
    case 'none':
      return new Set()
  }
}

function idsWithValue(totals: ReadonlyMap<string, number>, value: number): ReadonlySet<string> {
  return new Set([...totals].filter(([, total]) => total === value).map(([playerId]) => playerId))
}

// Screen coordinates: y grows downwards, so a growing angle means clockwise movement.
export function angleOf(dx: number, dy: number): number {
  return Math.atan2(dy, dx)
}

export function shortestAngleDelta(from: number, to: number): number {
  let delta = to - from
  while (delta > Math.PI) {
    delta -= FULL_TURN
  }
  while (delta <= -Math.PI) {
    delta += FULL_TURN
  }
  return delta
}

export interface RingDrag {
  readonly lastAngle: number
  readonly accumulatedAngle: number
}

export function startRingDrag(angle: number): RingDrag {
  return { lastAngle: angle, accumulatedAngle: 0 }
}

// Keeps counting across more than one full turn (FR-12).
export function moveRingDrag(drag: RingDrag, angle: number): RingDrag {
  return {
    lastAngle: angle,
    accumulatedAngle: drag.accumulatedAngle + shortestAngleDelta(drag.lastAngle, angle),
  }
}

// Whole points in proportion to the angle. Counter-clockwise turns are negative (FR-12).
export function pendingPoints(drag: RingDrag, pointsPerTurn: number): number {
  const exact = (drag.accumulatedAngle / FULL_TURN) * pointsPerTurn
  // Many small steps add up to slightly less than a full turn, which must not lose a point.
  const nearest = Math.round(exact)
  return (Math.abs(exact - nearest) < 1e-6 ? nearest : Math.trunc(exact)) || 0
}

// One key press moves the ring by whole points (FR-12).
export function stepRingDrag(drag: RingDrag, points: number, pointsPerTurn: number): RingDrag {
  const target = pendingPoints(drag, pointsPerTurn) + points
  return { ...drag, accumulatedAngle: (target / pointsPerTurn) * FULL_TURN }
}

export function nextRotation(rotation: Rotation): Rotation {
  switch (rotation) {
    case 0:
      return 90
    case 90:
      return 180
    case 180:
      return 270
    case 270:
      return 0
  }
}

// The shown angle only grows, so an animation never turns backwards.
export function continueRotation(shownDegrees: number, rotation: Rotation): number {
  return shownDegrees + ((rotation - (shownDegrees % 360) + 360) % 360)
}
