import { PLAYER_COLORS, PLAYER_COLOR_FILLS, readableOn, textOn, type PlayerColor } from '../domain/colors'
import type { ResolvedTheme } from './preferences'

// The Bulma page background of each theme.
export const THEME_BACKGROUNDS: Record<ResolvedTheme, string> = { light: '#ffffff', dark: '#14161a' }

// Publishes the player colors as CSS variables, so a theme change needs no component update.
export function applyPlayerColors(theme: ResolvedTheme, style: CSSStyleDeclaration): void {
  for (const color of PLAYER_COLORS) {
    const fill = PLAYER_COLOR_FILLS[color]
    style.setProperty('--player-' + color, fill)
    style.setProperty('--player-' + color + '-text', readableOn(fill, THEME_BACKGROUNDS[theme]))
    style.setProperty('--player-' + color + '-on', textOn(fill))
  }
}

export function playerFill(color: PlayerColor): string {
  return 'var(--player-' + color + ')'
}

export function playerText(color: PlayerColor): string {
  return 'var(--player-' + color + '-text)'
}

export function playerOnFill(color: PlayerColor): string {
  return 'var(--player-' + color + '-on)'
}
