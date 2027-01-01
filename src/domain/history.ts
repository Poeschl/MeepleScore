import { nameKey } from './validation'
import type { Match } from './types'

export interface HistoryFilter {
  readonly gameName?: string
  readonly playerName?: string
}

// Newest first by match date (FR-22).
export function sortNewestFirst(matches: readonly Match[]): Match[] {
  return [...matches].sort((first, second) => Date.parse(second.date) - Date.parse(first.date))
}

// Game filter is exact, player filter also matches players that were deleted (FR-24).
export function filterMatches(matches: readonly Match[], filter: HistoryFilter): Match[] {
  const game = filter.gameName === undefined ? undefined : nameKey(filter.gameName)
  const player = filter.playerName === undefined ? undefined : nameKey(filter.playerName)
  return matches.filter((match) => {
    if (game !== undefined && nameKey(match.gameName) !== game) {
      return false
    }
    if (player !== undefined && !match.participants.some((participant) => nameKey(participant.name) === player)) {
      return false
    }
    return true
  })
}

// Each game name once, the first spelling wins.
export function uniqueGameNames(matches: readonly Match[]): string[] {
  return uniqueBy(matches.map((match) => match.gameName))
}

export function uniquePlayerNames(matches: readonly Match[]): string[] {
  return uniqueBy(matches.flatMap((match) => match.participants.map((participant) => participant.name)))
}

// The newest match of a game provides the settings for a known game (FR-10).
export function newestMatchOfGame(matches: readonly Match[], gameName: string): Match | undefined {
  const key = nameKey(gameName)
  return sortNewestFirst(matches).find((match) => nameKey(match.gameName) === key)
}

function uniqueBy(names: readonly string[]): string[] {
  const seen = new Map<string, string>()
  for (const name of names) {
    const key = nameKey(name)
    if (!seen.has(key)) {
      seen.set(key, name)
    }
  }
  return [...seen.values()].sort((first, second) => first.localeCompare(second))
}
