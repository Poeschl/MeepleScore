<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { playerText } from '../config/player-colors'
import { formatSigned } from '../domain/format'
import type { Match } from '../domain/types'
import BaseDialog from './BaseDialog.vue'

const props = defineProps<{ match: Match }>()

const emit = defineEmits<{ close: [] }>()

const { t, locale } = useI18n()

const entries = computed(() => {
  const players = new Map(props.match.participants.map((participant) => [participant.playerId, participant]))
  return props.match.scoreChanges
    .map((change) => ({ change, player: players.get(change.playerId) }))
    .reverse()
})

function formatTime(timestamp: string): string {
  return new Date(timestamp).toLocaleString(locale.value, { dateStyle: 'short', timeStyle: 'medium' })
}
</script>

<template>
  <BaseDialog
    :title="t('match.changes')"
    @close="emit('close')"
  >
    <p v-if="entries.length === 0">
      {{ t('match.noChanges') }}
    </p>
    <ol
      v-else
      class="change-list"
    >
      <li
        v-for="{ change, player } in entries"
        :key="change.id"
        class="change"
      >
        <span
          class="change-player"
          :style="player && { color: playerText(player.color) }"
        >{{ player?.name }}</span>
        <span class="change-points">{{ formatSigned(change.difference) }}</span>
        <span class="change-time">{{ formatTime(change.timestamp) }}</span>
        <span class="change-total">{{ t('match.newTotal', { total: change.total }) }}</span>
      </li>
    </ol>
    <template #actions>
      <button
        type="button"
        class="button"
        @click="emit('close')"
      >
        {{ t('common.close') }}
      </button>
    </template>
  </BaseDialog>
</template>

<style scoped>
.change-list {
  list-style: none;
}

.change {
  display: grid;
  grid-template-columns: 1fr auto;
  column-gap: 1rem;
  padding: 0.5rem 0;
  border-bottom: 1px solid var(--bulma-border-weak);
}

.change-player {
  font-weight: 600;
  overflow-wrap: anywhere;
}

.change-points {
  font-variant-numeric: tabular-nums;
  font-weight: 700;
  text-align: right;
}

.change-time,
.change-total {
  color: var(--bulma-text-weak);
  font-size: 0.85rem;
}

.change-total {
  text-align: right;
}
</style>
