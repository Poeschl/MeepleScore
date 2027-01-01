<script setup lang="ts">
import { ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import { faCrown, faPen } from '@fortawesome/free-solid-svg-icons'
import { playerFill, playerText } from '../config/player-colors'
import { continueRotation } from '../domain/scoring'
import type { Participant } from '../domain/types'

const props = defineProps<{
  participant: Participant
  total: number
  winner: boolean
  dimmed: boolean
  editable: boolean
}>()

const emit = defineEmits<{
  rotate: []
  edit: []
}>()

const { t } = useI18n()

// Only grows, so that the step from 270 to 0 degrees also animates clockwise.
const shownDegrees = ref<number>(props.participant.rotation)
watch(
  () => props.participant.rotation,
  (rotation) => {
    shownDegrees.value = continueRotation(shownDegrees.value, rotation)
  },
)
</script>

<template>
  <div
    class="player-total"
    :class="{ 'is-winner': winner, 'is-dimmed': dimmed }"
    :style="{ color: playerText(participant.color), borderColor: playerFill(participant.color) }"
  >
    <div
      class="player-total-face"
      :style="{ transform: 'rotate(' + shownDegrees + 'deg)' }"
    >
      <button
        type="button"
        class="player-total-rotate"
        :disabled="!editable"
        :title="participant.name"
        :aria-label="t('match.rotateTotal', { name: participant.name, total })"
        @click="emit('rotate')"
      >
        <span class="player-total-name">
          <FontAwesomeIcon
            v-if="winner"
            :icon="faCrown"
            :title="t('match.winner')"
          />
          <span class="player-total-label">{{ participant.name }}</span>
        </span>
        <span
          class="player-total-value"
          :style="{ '--characters': Math.max(String(total).length, 3) }"
        >{{ total }}</span>
      </button>
      <button
        v-if="editable"
        type="button"
        class="player-total-edit"
        :aria-label="t('match.editTotal', { name: participant.name })"
        :title="t('match.editTotal', { name: participant.name })"
        @click="emit('edit')"
      >
        <FontAwesomeIcon :icon="faPen" />
      </button>
    </div>
  </div>
</template>

<style scoped>
.player-total {
  justify-self: center;
  width: 100%;
  max-width: 9rem;
  aspect-ratio: 1;
  container-type: inline-size;
  border: 3px solid;
  border-radius: 50%;
  transition: opacity 0.15s;
}

.player-total.is-winner {
  box-shadow: 0 0 0 3px currentcolor;
}

.player-total.is-dimmed {
  opacity: 0.35;
}

.player-total-face {
  position: relative;
  width: 100%;
  height: 100%;
  transition: transform 0.35s ease;
}

@media (prefers-reduced-motion: reduce) {
  .player-total-face {
    transition: none;
  }
}

.player-total-rotate,
.player-total-edit {
  border: 0;
  background: none;
  cursor: pointer;
  font-family: inherit;
}

.player-total-rotate {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 12cqi 0 0;
  border-radius: 50%;
  color: inherit;
}

.player-total-rotate:disabled {
  cursor: default;
}

.player-total-rotate:focus-visible,
.player-total-edit:focus-visible {
  outline: 2px solid var(--bulma-link);
  outline-offset: -2px;
}

.player-total-name {
  display: flex;
  gap: 0.2rem;
  align-items: center;
  justify-content: center;
  max-width: 72cqi;
  font-size: clamp(0.75rem, 12cqi, 1rem);
  font-weight: 600;
  line-height: 1.2;
}

.player-total-label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.player-total-value {
  /* Long totals shrink until they fit into the circle. */
  font-size: min(30cqi, calc(130cqi / var(--characters)));
  font-variant-numeric: tabular-nums;
  font-weight: 700;
  line-height: 1.1;
}

/* A 44 px target (NFR-05) below the center, so that a tap on the circle center rotates. It may reach below small circles. */
.player-total-edit {
  position: absolute;
  top: 60cqi;
  left: 50%;
  width: 44px;
  height: 44px;
  border-radius: 50%;
  color: var(--bulma-text-weak);
  transform: translateX(-50%);
}

.player-total-edit:hover {
  color: var(--bulma-text-strong);
}
</style>
