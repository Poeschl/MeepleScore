import { shallowRef, type ShallowRef } from 'vue'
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
  document.documentElement.dataset.theme = resolveTheme(themePreference.value, systemDark.matches)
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
