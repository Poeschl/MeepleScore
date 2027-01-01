// The fill color of dots and score ring handles. The order is the order of the automatic assignment (FR-08).
export const PLAYER_COLOR_FILLS = {
  red: '#e53935',
  blue: '#1e6fe0',
  green: '#2e9e44',
  yellow: '#fdd835',
  purple: '#8e44ec',
  orange: '#fb8c00',
  turquoise: '#1abc9c',
  pink: '#f06fb0',
  brown: '#8d5a3b',
  gray: '#8a939c',
  navy: '#1f3a93',
  lime: '#a4d037',
  sky: '#4fc3f7',
  wine: '#8b1538',
  olive: '#7d7a1f',
  sand: '#d7b98e',
} as const

export type PlayerColor = keyof typeof PLAYER_COLOR_FILLS

export const PLAYER_COLORS = Object.keys(PLAYER_COLOR_FILLS) as readonly PlayerColor[]

// WCAG 2.2 level AA for normal text (NFR-10).
const MIN_CONTRAST = 4.5
const MIX_STEP = 0.05

type Rgb = readonly [number, number, number]

const BLACK: Rgb = [0, 0, 0]
const WHITE: Rgb = [255, 255, 255]

export function isPlayerColor(value: string): value is PlayerColor {
  return Object.hasOwn(PLAYER_COLOR_FILLS, value)
}

export function nextFreeColor(usedColors: readonly PlayerColor[]): PlayerColor {
  return PLAYER_COLORS.find((color) => !usedColors.includes(color)) ?? PLAYER_COLORS[0]
}

export function contrastRatio(first: string, second: string): number {
  return contrast(parseHex(first), parseHex(second))
}

// Moves a color toward black or white until it is readable as text on the background.
export function readableOn(color: string, background: string): string {
  const source = parseHex(color)
  const backgroundRgb = parseHex(background)
  const target = contrast(BLACK, backgroundRgb) > contrast(WHITE, backgroundRgb) ? BLACK : WHITE
  for (let share = 0; share < 1; share += MIX_STEP) {
    const mixed = mix(source, target, share)
    if (contrast(mixed, backgroundRgb) >= MIN_CONTRAST) {
      return toHex(mixed)
    }
  }
  return toHex(target)
}

// Black or white, whichever is easier to read on the color.
export function textOn(color: string): string {
  const background = parseHex(color)
  return toHex(contrast(BLACK, background) > contrast(WHITE, background) ? BLACK : WHITE)
}

function parseHex(hex: string): Rgb {
  const value = Number.parseInt(hex.slice(1), 16)
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255]
}

function toHex(color: Rgb): string {
  return '#' + color.map((channel) => channel.toString(16).padStart(2, '0')).join('')
}

function mix(source: Rgb, target: Rgb, share: number): Rgb {
  const channel = (index: 0 | 1 | 2) => Math.round(source[index] + (target[index] - source[index]) * share)
  return [channel(0), channel(1), channel(2)]
}

function contrast(first: Rgb, second: Rgb): number {
  const firstLuminance = luminance(first)
  const secondLuminance = luminance(second)
  return (Math.max(firstLuminance, secondLuminance) + 0.05) / (Math.min(firstLuminance, secondLuminance) + 0.05)
}

function luminance(color: Rgb): number {
  const [red, green, blue] = color.map((channel) => {
    const value = channel / 255
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue
}
