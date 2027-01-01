import { shallowRef, type ShallowRef } from 'vue'
import { applyPlayerColors } from './player-colors'
import {
  createPreferenceStorage,
  readStoredTheme,
  resolveTheme,
  writeStoredTheme,
  type ThemePreference,
} from './preferences'

const preferences = createPreferenceStorage()
const systemDark = window.matchMedia('(prefers-color-scheme: dark)')
export const themePreference: ShallowRef<ThemePreference> = shallowRef(readStoredTheme(preferences))

function applyTheme(): void {
  const theme = resolveTheme(themePreference.value, systemDark.matches)
  document.documentElement.dataset.theme = theme
  applyPlayerColors(theme, document.documentElement.style)
}

export function setThemePreference(theme: ThemePreference): void {
  themePreference.value = theme
  writeStoredTheme(preferences, theme)
  applyTheme()
}

export function startTheme(): void {
  applyTheme()
  // Follows a change of the device theme while the preference is "system".
  systemDark.addEventListener('change', applyTheme)
}
