import { describe, expect, it } from 'vitest'
import {
  addDifference,
  addSavedPlayer,
  createMatch,
  deleteMatch,
  findOpenMatch,
  rematchDraft,
  removeSavedPlayer,
  reopenMatch,
  rotateParticipant,
  setTotal,
  undoLastChange,
  updateMatchSettings,
  type NewMatchInput,
  type RuleContext,
} from '../domain/matches'
import { totalOf } from '../domain/scoring'
import type { Match, Player } from '../domain/types'
import { ValidationError } from '../domain/validation'

const NOW = new Date('2027-01-01T18:00:00.000Z')

function contextWithIds(): RuleContext {
  let counter = 0
  return {
    now: NOW,
    createId: () => {
      counter += 1
      return 'id-' + String(counter)
    },
  }
}

const ANNA: Player = { id: 'player-anna', name: 'Anna' }
const BEN: Player = { id: 'player-ben', name: 'Ben' }

function input(overrides: Partial<NewMatchInput> = {}): NewMatchInput {
  return {
    gameName: 'Catan',
    participants: [
      { playerId: ANNA.id, name: ANNA.name, color: 'red' },
      { playerId: BEN.id, name: BEN.name, color: 'blue' },
    ],
    startScore: 0,
    winCondition: { type: 'highest' },
    pointsPerTurn: 10,
    ...overrides,
  }
}

function createOne(overrides: Partial<NewMatchInput> = {}): Match {
  const match = createMatch([], input(overrides), contextWithIds()).at(0)
  if (!match) {
    throw new Error('match was not created')
  }
  return match
}

function errorCodeOf(action: () => unknown): string | undefined {
  try {
    action()
  } catch (error) {
    return error instanceof ValidationError ? error.code : 'other'
  }
  return undefined
}

describe('addSavedPlayer', () => {
  it('selects the existing player when the name differs only in letter case', () => {
    // given
    const players = [ANNA]

    // when
    const result = addSavedPlayer(players, 'anna', contextWithIds())

    // then
    expect(result.player).toBe(ANNA)
  })

  it('creates no duplicate for an existing name', () => {
    // given
    const players = [ANNA]

    // when
    const result = addSavedPlayer(players, 'ANNA', contextWithIds())

    // then
    expect(result.players).toHaveLength(1)
  })

  it('saves a new name as a new player', () => {
    // given
    const players = [ANNA]

    // when
    const result = addSavedPlayer(players, 'Clara', contextWithIds())

    // then
    expect(result.players.map((player) => player.name)).toEqual(['Anna', 'Clara'])
  })
})

describe('removeSavedPlayer', () => {
  it('removes the player from the saved players', () => {
    // given
    const players = [ANNA, BEN]

    // when
    const remaining = removeSavedPlayer(players, ANNA.id)

    // then
    expect(remaining).toEqual([BEN])
  })

  it('keeps the player name in existing matches', () => {
    // given
    const match = createOne()

    // when
    removeSavedPlayer([ANNA, BEN], ANNA.id)

    // then
    expect(match.participants[0]?.name).toBe('Anna')
  })
})

describe('createMatch', () => {
  it('opens the new match with the current date', () => {
    // given
    const matches: Match[] = []

    // when
    const created = createMatch(matches, input(), contextWithIds())

    // then
    expect(created[0]?.date).toBe(NOW.toISOString())
  })

  it('finishes the open match when a new match is created', () => {
    // given
    const open = createOne({ gameName: 'Old game' })

    // when
    const matches = createMatch([open], input({ gameName: 'New game' }), contextWithIds())

    // then
    expect(matches[0]?.state).toBe('finished')
  })

  it('opens the newly created match', () => {
    // given
    const open = createOne({ gameName: 'Old game' })

    // when
    const matches = createMatch([open], input({ gameName: 'New game' }), contextWithIds())

    // then
    expect(findOpenMatch(matches)?.gameName).toBe('New game')
  })

  it('starts all totals at the start score', () => {
    // given
    const matchInput = input({ startScore: 50 })

    // when
    const match = createMatch([], matchInput, contextWithIds()).at(0)

    // then
    expect(match && totalOf(match, ANNA.id)).toBe(50)
  })

  it('rejects an empty game name', () => {
    // given
    const matchInput = input({ gameName: '  ' })

    // when
    const code = errorCodeOf(() => createMatch([], matchInput, contextWithIds()))

    // then
    expect(code).toBe('emptyGameName')
  })

  it('rejects a match without players', () => {
    // given
    const matchInput = input({ participants: [] })

    // when
    const code = errorCodeOf(() => createMatch([], matchInput, contextWithIds()))

    // then
    expect(code).toBe('noPlayers')
  })

  it('rejects the same player twice', () => {
    // given
    const selection = { playerId: ANNA.id, name: ANNA.name, color: 'red' as const }
    const matchInput = input({ participants: [selection, selection] })

    // when
    const code = errorCodeOf(() => createMatch([], matchInput, contextWithIds()))

    // then
    expect(code).toBe('duplicatePlayer')
  })

  it('rejects a start score that is not an integer', () => {
    // given
    const matchInput = input({ startScore: '2.5' })

    // when
    const code = errorCodeOf(() => createMatch([], matchInput, contextWithIds()))

    // then
    expect(code).toBe('notAnInteger')
  })

  it('rejects a first-to target equal to the start score', () => {
    // given
    const matchInput = input({ startScore: 10, winCondition: { type: 'firstTo', target: 10 } })

    // when
    const code = errorCodeOf(() => createMatch([], matchInput, contextWithIds()))

    // then
    expect(code).toBe('invalidWinTarget')
  })

  it('keeps the open match when validation fails', () => {
    // given
    const existing = createOne()
    const matchInput = input({ gameName: '' })

    // when
    errorCodeOf(() => createMatch([existing], matchInput, contextWithIds()))

    // then
    expect(existing.state).toBe('open')
  })
})

describe('addDifference', () => {
  it('records the signed difference and the new total', () => {
    // given
    const match = createOne({ startScore: 10 })

    // when
    const changed = addDifference(match, ANNA.id, -4, contextWithIds())

    // then
    expect(changed.scoreChanges[0]).toMatchObject({ playerId: ANNA.id, difference: -4, total: 6 })
  })

  it('keeps the match unchanged for a difference of zero', () => {
    // given
    const match = createOne()

    // when
    const changed = addDifference(match, ANNA.id, 0, contextWithIds())

    // then
    expect(changed).toBe(match)
  })

  it('rejects a score change in a finished match', () => {
    // given
    const finished = { ...createOne(), state: 'finished' as const }

    // when
    const code = errorCodeOf(() => addDifference(finished, ANNA.id, 1, contextWithIds()))

    // then
    expect(code).toBe('matchNotOpen')
  })
})

describe('setTotal', () => {
  it('records the difference to the entered total', () => {
    // given
    const match = createOne({ startScore: 0 })

    // when
    const changed = setTotal(match, BEN.id, '-15', contextWithIds())

    // then
    expect(totalOf(changed, BEN.id)).toBe(-15)
  })

  it('rejects a total that is not an integer', () => {
    // given
    const match = createOne()

    // when
    const code = errorCodeOf(() => setTotal(match, BEN.id, 'abc', contextWithIds()))

    // then
    expect(code).toBe('notAnInteger')
  })
})

describe('undoLastChange', () => {
  it('removes only the newest score change', () => {
    // given
    const first = addDifference(createOne(), ANNA.id, 3, contextWithIds())
    const second = addDifference(first, ANNA.id, 5, contextWithIds())

    // when
    const undone = undoLastChange(second)

    // then
    expect(undone.scoreChanges).toEqual(first.scoreChanges)
  })

  it('keeps the match unchanged without score changes', () => {
    // given
    const match = createOne()

    // when
    const undone = undoLastChange(match)

    // then
    expect(undone).toBe(match)
  })
})

describe('updateMatchSettings', () => {
  it('changes the points per turn of an open match', () => {
    // given
    const match = createOne({ pointsPerTurn: 10 })

    // when
    const updated = updateMatchSettings(match, { pointsPerTurn: 100 })

    // then
    expect(updated.pointsPerTurn).toBe(100)
  })

  it('rejects a change in a finished match', () => {
    // given
    const finished = { ...createOne(), state: 'finished' as const }

    // when
    const code = errorCodeOf(() => updateMatchSettings(finished, { gameName: 'Other' }))

    // then
    expect(code).toBe('matchNotOpen')
  })
})

describe('reopenMatch', () => {
  it('finishes the open match and opens the selected match', () => {
    // given
    const context = contextWithIds()
    const first = createMatch([], input({ gameName: 'First' }), context)[0] ?? createOne()
    const second = createMatch([first], input({ gameName: 'Second' }), context)

    // when
    const reopened = reopenMatch(second, first.id)

    // then
    expect(reopened.map((match) => [match.gameName, match.state])).toEqual([
      ['First', 'open'],
      ['Second', 'finished'],
    ])
  })
})

describe('deleteMatch', () => {
  it('leaves no match open after the open match is deleted', () => {
    // given
    const match = createOne()

    // when
    const remaining = deleteMatch([match], match.id)

    // then
    expect(findOpenMatch(remaining)).toBeUndefined()
  })
})

describe('rotateParticipant', () => {
  it('rotates only the selected player', () => {
    // given
    const match = createOne()

    // when
    const rotated = rotateParticipant(match, ANNA.id)

    // then
    expect(rotated.participants.map((participant) => participant.rotation)).toEqual([90, 0])
  })

  it('rejects a rotation in a finished match', () => {
    // given
    const finished = { ...createOne(), state: 'finished' as const }

    // when
    const code = errorCodeOf(() => rotateParticipant(finished, ANNA.id))

    // then
    expect(code).toBe('matchNotOpen')
  })
})

describe('rematchDraft', () => {
  it('skips players that were deleted and keeps the order of the others', () => {
    // given
    const match = createOne()

    // when
    const draft = rematchDraft(match, [BEN])

    // then
    expect(draft.input.participants.map((participant) => participant.playerId)).toEqual([BEN.id])
  })

  it('reports the names of skipped players', () => {
    // given
    const match = createOne()

    // when
    const draft = rematchDraft(match, [BEN])

    // then
    expect(draft.skippedNames).toEqual(['Anna'])
  })
})
