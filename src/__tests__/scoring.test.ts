import { describe, expect, it } from 'vitest'
import {
  angleOf,
  continueRotation,
  moveRingDrag,
  nextRotation,
  pendingPoints,
  shortestAngleDelta,
  startRingDrag,
  stepRingDrag,
  totalOf,
  winnerIds,
} from '../domain/scoring'
import type { Match, Participant, WinCondition } from '../domain/types'

const PLAYER_A = 'player-a'
const PLAYER_B = 'player-b'
const PLAYER_C = 'player-c'

function participant(playerId: string): Participant {
  return { playerId, name: playerId, color: 'red', rotation: 0 }
}

function matchWith(
  winCondition: WinCondition,
  changes: ReadonlyArray<{ playerId: string; difference: number }>,
  startScore = 0,
): Match {
  return {
    id: 'match-1',
    gameName: 'Game',
    date: '2027-01-01T18:00:00.000Z',
    state: 'open',
    winCondition,
    startScore,
    pointsPerTurn: 10,
    participants: [participant(PLAYER_A), participant(PLAYER_B), participant(PLAYER_C)],
    scoreChanges: changes.map((change, index) => ({
      id: 'change-' + String(index),
      playerId: change.playerId,
      difference: change.difference,
      total: 0,
      timestamp: '2027-01-01T18:00:00.000Z',
    })),
  }
}

describe('totalOf', () => {
  it('adds the start score and all differences of a player', () => {
    // given
    const match = matchWith({ type: 'highest' }, [
      { playerId: PLAYER_A, difference: 5 },
      { playerId: PLAYER_A, difference: -2 },
    ], 10)

    // when
    const total = totalOf(match, PLAYER_A)

    // then
    expect(total).toBe(13)
  })

  it('keeps negative totals', () => {
    // given
    const match = matchWith({ type: 'highest' }, [{ playerId: PLAYER_B, difference: -7 }])

    // when
    const total = totalOf(match, PLAYER_B)

    // then
    expect(total).toBe(-7)
  })
})

describe('winnerIds', () => {
  it('highlights no player without score changes', () => {
    // given
    const match = matchWith({ type: 'highest' }, [])

    // when
    const winners = winnerIds(match)

    // then
    expect([...winners]).toEqual([])
  })

  it('highlights the highest total for the highest condition', () => {
    // given
    const match = matchWith({ type: 'highest' }, [
      { playerId: PLAYER_A, difference: 3 },
      { playerId: PLAYER_B, difference: 8 },
    ])

    // when
    const winners = winnerIds(match)

    // then
    expect([...winners]).toEqual([PLAYER_B])
  })

  it('highlights the lowest total for the lowest condition', () => {
    // given
    const match = matchWith({ type: 'lowest' }, [
      { playerId: PLAYER_A, difference: 3 },
      { playerId: PLAYER_B, difference: 8 },
    ])

    // when
    const winners = winnerIds(match)

    // then
    expect([...winners]).toEqual([PLAYER_C])
  })

  it('highlights every tied player', () => {
    // given
    const match = matchWith({ type: 'highest' }, [
      { playerId: PLAYER_A, difference: 4 },
      { playerId: PLAYER_B, difference: 4 },
    ])

    // when
    const winners = winnerIds(match)

    // then
    expect([...winners].sort()).toEqual([PLAYER_A, PLAYER_B])
  })

  it('highlights the highest total once a first-to target above the start score is reached', () => {
    // given
    const match = matchWith({ type: 'firstTo', target: 20 }, [
      { playerId: PLAYER_B, difference: 20 },
      { playerId: PLAYER_A, difference: 5 },
    ])

    // when
    const winners = winnerIds(match)

    // then
    expect([...winners]).toEqual([PLAYER_B])
  })

  it('highlights no player before a first-to target above the start score is reached', () => {
    // given
    const match = matchWith({ type: 'firstTo', target: 20 }, [{ playerId: PLAYER_B, difference: 19 }])

    // when
    const winners = winnerIds(match)

    // then
    expect([...winners]).toEqual([])
  })

  it('highlights the lowest total once a first-to target below the start score is reached', () => {
    // given
    const match = matchWith({ type: 'firstTo', target: -5 }, [{ playerId: PLAYER_C, difference: -12 }], 0)

    // when
    const winners = winnerIds(match)

    // then
    expect([...winners]).toEqual([PLAYER_C])
  })

  it('highlights no player for the none condition', () => {
    // given
    const match = matchWith({ type: 'none' }, [{ playerId: PLAYER_A, difference: 9 }])

    // when
    const winners = winnerIds(match)

    // then
    expect([...winners]).toEqual([])
  })
})

describe('angleOf and shortestAngleDelta', () => {
  it('reports a clockwise quarter turn as a positive angle on screen', () => {
    // given
    const fromTop = angleOf(0, -1)

    // when
    const delta = shortestAngleDelta(fromTop, angleOf(1, 0))

    // then
    expect(delta).toBeCloseTo(Math.PI / 2)
  })

  it('crosses the ±π boundary along the shorter way', () => {
    // given
    const almostFullTurn = Math.PI - 0.1

    // when
    const delta = shortestAngleDelta(almostFullTurn, -almostFullTurn)

    // then
    expect(delta).toBeCloseTo(0.2)
  })
})

describe('pendingPoints', () => {
  it('counts one point per ten of a full clockwise turn with 10 points per turn', () => {
    // given
    const quarterTurn = { lastAngle: 0, accumulatedAngle: Math.PI / 2 }

    // when
    const points = pendingPoints(quarterTurn, 10)

    // then
    expect(points).toBe(2)
  })

  it('counts points for a drag of two full turns', () => {
    // given
    const drag = { lastAngle: 0, accumulatedAngle: 4 * Math.PI }

    // when
    const points = pendingPoints(drag, 50)

    // then
    expect(points).toBe(100)
  })

  it('counts a full turn that is made of many small steps', () => {
    // given
    const steps = 360
    let drag = startRingDrag(0)

    // when
    for (let step = 1; step <= steps; step++) {
      const angle = (step / steps) * 2 * Math.PI
      drag = moveRingDrag(drag, angleOf(Math.cos(angle), Math.sin(angle)))
    }

    // then
    expect(pendingPoints(drag, 10)).toBe(10)
  })

  it('returns negative points for a counter-clockwise turn', () => {
    // given
    const drag = { lastAngle: 0, accumulatedAngle: -2 * Math.PI }

    // when
    const points = pendingPoints(drag, 100)

    // then
    expect(points).toBe(-100)
  })

  it('returns zero for no movement without a negative zero', () => {
    // given
    const drag = startRingDrag(1)

    // when
    const points = pendingPoints(drag, 10)

    // then
    expect(Object.is(points, 0)).toBe(true)
  })
})

describe('moveRingDrag', () => {
  it('keeps accumulating when the pointer passes the ±π boundary', () => {
    // given
    const start = startRingDrag(Math.PI - 0.1)

    // when
    const moved = moveRingDrag(start, -Math.PI + 0.1)

    // then
    expect(moved.accumulatedAngle).toBeCloseTo(0.2)
  })
})

describe('nextRotation', () => {
  it('turns 270 degrees back to 0 degrees', () => {
    // given
    const rotation = 270

    // when
    const next = nextRotation(rotation)

    // then
    expect(next).toBe(0)
  })

  it('turns 0 degrees to 90 degrees', () => {
    // given
    const rotation = 0

    // when
    const next = nextRotation(rotation)

    // then
    expect(next).toBe(90)
  })
})

describe('continueRotation', () => {
  it('turns clockwise from 270 degrees to 0 degrees', () => {
    // given
    const shown = 270

    // when
    const next = continueRotation(shown, 0)

    // then
    expect(next).toBe(360)
  })

  it('keeps the angle when the rotation does not change', () => {
    // given
    const shown = 450

    // when
    const next = continueRotation(shown, 90)

    // then
    expect(next).toBe(450)
  })
})

describe('stepRingDrag', () => {
  it('adds exactly one point per step over more than a full turn', () => {
    // given
    let drag = startRingDrag(0)

    // when
    for (let step = 0; step < 13; step++) {
      drag = stepRingDrag(drag, 1, 10)
    }

    // then
    expect(pendingPoints(drag, 10)).toBe(13)
  })

  it('counts below zero with negative steps', () => {
    // given
    const drag = startRingDrag(0)

    // when
    const stepped = stepRingDrag(drag, -1, 100)

    // then
    expect(pendingPoints(stepped, 100)).toBe(-1)
  })
})
