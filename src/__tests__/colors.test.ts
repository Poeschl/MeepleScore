import { describe, expect, it } from 'vitest'
import { THEME_BACKGROUNDS } from '../config/player-colors'
import {
  PLAYER_COLORS,
  PLAYER_COLOR_FILLS,
  contrastRatio,
  isPlayerColor,
  nextFreeColor,
  readableOn,
  textOn,
  type PlayerColor,
} from '../domain/colors'
import { MAX_PLAYERS_PER_MATCH } from '../domain/validation'

describe('nextFreeColor', () => {
  it('returns the first color that is not used yet', () => {
    // given
    const used = [PLAYER_COLORS[0], PLAYER_COLORS[2]]

    // when
    const color = nextFreeColor(used)

    // then
    expect(color).toBe(PLAYER_COLORS[1])
  })

  it('returns a different color for each of 16 players', () => {
    // given
    const used: PlayerColor[] = []

    // when
    for (let index = 0; index < MAX_PLAYERS_PER_MATCH; index++) {
      used.push(nextFreeColor(used))
    }

    // then
    expect(new Set(used).size).toBe(MAX_PLAYERS_PER_MATCH)
  })
})

describe('isPlayerColor', () => {
  it('rejects a name that only exists on the object prototype', () => {
    // given
    const name = 'toString'

    // when
    const valid = isPlayerColor(name)

    // then
    expect(valid).toBe(false)
  })
})

describe('readable colors', () => {
  it.each(PLAYER_COLORS)('keeps %s readable as text in the light theme', (color) => {
    // given
    const background = THEME_BACKGROUNDS.light

    // when
    const text = readableOn(PLAYER_COLOR_FILLS[color], background)

    // then
    expect(contrastRatio(text, background)).toBeGreaterThanOrEqual(4.5)
  })

  it.each(PLAYER_COLORS)('keeps %s readable as text in the dark theme', (color) => {
    // given
    const background = THEME_BACKGROUNDS.dark

    // when
    const text = readableOn(PLAYER_COLOR_FILLS[color], background)

    // then
    expect(contrastRatio(text, background)).toBeGreaterThanOrEqual(4.5)
  })

  it.each(PLAYER_COLORS)('keeps the initials readable on a %s handle', (color) => {
    // given
    const fill = PLAYER_COLOR_FILLS[color]

    // when
    const text = textOn(fill)

    // then
    expect(contrastRatio(text, fill)).toBeGreaterThanOrEqual(4.5)
  })
})
