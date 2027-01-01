import { shallowRef, type ShallowRef } from 'vue'

export type Screen =
  | { readonly name: 'history' }
  | { readonly name: 'match'; readonly matchId: string }
  | { readonly name: 'setup'; readonly rematchOf?: string }
  | { readonly name: 'settings' }

export const screen: ShallowRef<Screen> = shallowRef<Screen>({ name: 'history' })

export function navigate(next: Screen): void {
  screen.value = next
}
