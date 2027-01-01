<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import { faCrown } from '@fortawesome/free-solid-svg-icons'
import { playerText } from '../config/player-colors'
import type { Participant } from '../domain/types'

defineProps<{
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
</script>

<template>
  <div
    class="player-total"
    :class="{ 'is-winner': winner, 'is-dimmed': dimmed }"
    :style="{ color: playerText(participant.color) }"
  >
    <div
      class="player-total-content"
      :class="'is-rotated-' + participant.rotation"
    >
      <button
        type="button"
        class="player-total-button player-total-name"
        :disabled="!editable"
        :title="participant.name"
        :aria-label="t('match.editTotal', { name: participant.name })"
        @click="emit('edit')"
      >
        <FontAwesomeIcon
          v-if="winner"
          :icon="faCrown"
          class="player-total-crown"
          :title="t('match.winner')"
        />
        <span class="player-total-label">{{ participant.name }}</span>
      </button>
      <button
        type="button"
        class="player-total-button player-total-value"
        :style="{ '--characters': String(total).length }"
        :disabled="!editable"
        :aria-label="t('match.rotateTotal', { name: participant.name, total })"
        @click="emit('rotate')"
      >
        {{ total }}
      </button>
    </div>
  </div>
</template>

<style scoped>
/* The cell is a size container, so rotated content can swap its width and height. */
.player-total {
  position: relative;
  height: 92px;
  overflow: hidden;
  container-type: size;
  border: 2px solid var(--bulma-border-weak);
  border-radius: var(--bulma-radius-large);
  transition: opacity 0.15s;
}

.player-total.is-winner {
  border-color: currentcolor;
  box-shadow: inset 0 0 0 1px currentcolor;
}

.player-total.is-dimmed {
  opacity: 0.35;
}

.player-total-content {
  position: absolute;
  top: 50%;
  left: 50%;
  display: flex;
  flex-direction: column;
  width: 100cqw;
  height: 100cqh;
  container-type: inline-size;
  transform: translate(-50%, -50%);
}

.player-total-content.is-rotated-90 {
  width: 100cqh;
  height: 100cqw;
  transform: translate(-50%, -50%) rotate(90deg);
}

.player-total-content.is-rotated-180 {
  transform: translate(-50%, -50%) rotate(180deg);
}

.player-total-content.is-rotated-270 {
  width: 100cqh;
  height: 100cqw;
  transform: translate(-50%, -50%) rotate(270deg);
}

.player-total-button {
  display: flex;
  flex: 1 1 44px;
  align-items: center;
  justify-content: center;
  width: 100%;
  min-height: 44px;
  padding: 0 0.25rem;
  border: 0;
  background: none;
  color: inherit;
  cursor: pointer;
  font-family: inherit;
}

.player-total-button:disabled {
  cursor: default;
}

.player-total-button:focus-visible {
  border-radius: var(--bulma-radius);
  outline: 2px solid var(--bulma-link);
  outline-offset: -3px;
}

.player-total-name {
  gap: 0.25rem;
  font-size: 0.95rem;
  font-weight: 600;
}

.player-total-label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.player-total-crown {
  flex-shrink: 0;
}

.player-total-value {
  /* Long totals shrink until they fit into the cell. */
  font-size: min(2.25rem, calc(150cqi / var(--characters)));
  font-variant-numeric: tabular-nums;
  font-weight: 700;
  line-height: 1;
}
</style>
