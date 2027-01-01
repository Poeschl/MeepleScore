<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, useTemplateRef } from 'vue'
import { useI18n } from 'vue-i18n'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import { faCheck, faChevronDown } from '@fortawesome/free-solid-svg-icons'
import { playerFill } from '../config/player-colors'
import { PLAYER_COLORS, type PlayerColor } from '../domain/colors'

defineProps<{
  label: string
  // Names of the players who have a color. Choosing such a color swaps the two colors.
  owners: Partial<Record<PlayerColor, string>>
}>()

const color = defineModel<PlayerColor>({ required: true })

const { t } = useI18n()

const open = ref(false)
const root = useTemplateRef<HTMLElement>('root')
const trigger = useTemplateRef<HTMLButtonElement>('trigger')

function options(): HTMLElement[] {
  return [...(root.value?.querySelectorAll<HTMLElement>('[role="option"]') ?? [])]
}

async function show(): Promise<void> {
  open.value = true
  await nextTick()
  options()[PLAYER_COLORS.indexOf(color.value)].focus()
}

function close(): void {
  open.value = false
  trigger.value?.focus()
}

function choose(next: PlayerColor): void {
  color.value = next
  close()
}

function moveFocus(step: number): void {
  const items = options()
  const index = items.findIndex((item) => item === document.activeElement)
  items[(index + step + items.length) % items.length].focus()
}

function closeOnOutsidePointer(event: PointerEvent): void {
  if (open.value && event.target instanceof Node && !root.value?.contains(event.target)) {
    open.value = false
  }
}

onMounted(() => {
  document.addEventListener('pointerdown', closeOnOutsidePointer)
})
onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', closeOnOutsidePointer)
})
</script>

<template>
  <div
    ref="root"
    class="color-picker"
  >
    <button
      ref="trigger"
      type="button"
      class="button color-picker-trigger"
      aria-haspopup="listbox"
      :aria-expanded="open"
      :aria-label="label + ': ' + t('colors.' + color)"
      @click="open ? close() : show()"
    >
      <span
        class="color-dot"
        :style="{ background: playerFill(color) }"
      />
      <span>{{ t('colors.' + color) }}</span>
      <FontAwesomeIcon
        :icon="faChevronDown"
        size="xs"
      />
    </button>
    <ul
      v-if="open"
      class="color-picker-menu"
      role="listbox"
      :aria-label="label"
      @keydown.down.prevent="moveFocus(1)"
      @keydown.up.prevent="moveFocus(-1)"
      @keydown.esc.prevent="close"
      @keydown.tab="open = false"
    >
      <li
        v-for="option in PLAYER_COLORS"
        :key="option"
        class="color-picker-option"
        role="option"
        tabindex="-1"
        :aria-selected="option === color"
        @click="choose(option)"
        @keydown.enter.prevent="choose(option)"
        @keydown.space.prevent="choose(option)"
      >
        <span
          class="color-dot"
          :style="{ background: playerFill(option) }"
        />
        <span>{{ t('colors.' + option) }}</span>
        <FontAwesomeIcon
          v-if="option === color"
          :icon="faCheck"
          class="color-picker-note"
        />
        <span
          v-else-if="owners[option]"
          class="color-picker-note"
        >{{ owners[option] }}</span>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.color-dot {
  flex-shrink: 0;
  width: 1.1rem;
  height: 1.1rem;
  border: 1px solid var(--bulma-border);
  border-radius: 50%;
}

.color-picker {
  position: relative;
}

.color-picker-trigger {
  gap: 0.5rem;
  justify-content: flex-start;
  width: 9.5rem;
}

.color-picker-trigger > :last-child {
  margin-left: auto;
}

.color-picker-menu {
  position: absolute;
  z-index: 20;
  top: calc(100% + 4px);
  left: 0;
  width: 15rem;
  max-height: 18rem;
  overflow-y: auto;
  border: 1px solid var(--bulma-border);
  border-radius: var(--bulma-radius);
  background: var(--bulma-scheme-main);
  box-shadow: var(--bulma-shadow);
}

.color-picker-option {
  display: flex;
  gap: 0.75rem;
  align-items: center;
  min-height: 44px;
  padding: 0 0.75rem;
  cursor: pointer;
}

.color-picker-option:hover,
.color-picker-option:focus {
  outline: none;
  background: var(--bulma-background);
}

.color-picker-option:focus-visible {
  box-shadow: inset 0 0 0 2px var(--bulma-link);
}

.color-picker-note {
  overflow: hidden;
  margin-left: auto;
  color: var(--bulma-text-weak);
  font-size: 0.85rem;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
