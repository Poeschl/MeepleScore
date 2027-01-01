<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { playerText } from '../config/player-colors'
import { totalOf, winnerIds } from '../domain/scoring'
import { appStore } from '../services/app-state'
import { navigate } from '../services/navigation'

const props = defineProps<{ matchId: string }>()

const { t, locale } = useI18n()

const match = computed(() => appStore.data.value.matches.find((candidate) => candidate.id === props.matchId))
const winners = computed(() => (match.value ? winnerIds(match.value) : new Set<string>()))

function formatDate(value: string): string {
  return new Date(value).toLocaleString(locale.value, { dateStyle: 'medium', timeStyle: 'short' })
}
</script>

<template>
  <section>
    <button
      type="button"
      class="button is-small mb-4"
      @click="navigate({ name: 'history' })"
    >
      {{ t('nav.back') }}
    </button>

    <p
      v-if="!match"
      class="notification is-danger"
    >
      {{ t('match.notFound') }}
    </p>

    <template v-else>
      <div class="is-flex is-justify-content-space-between is-align-items-flex-start mb-4">
        <div>
          <h2 class="title is-4 mb-1">
            {{ match.gameName }}
          </h2>
          <p class="is-size-7 has-text-grey">
            {{ formatDate(match.date) }}
          </p>
        </div>
        <span
          class="tag"
          :class="match.state === 'open' ? 'is-warning' : 'is-success is-light'"
        >
          {{ match.state === 'open' ? t('match.open') : t('match.finished') }}
        </span>
      </div>

      <div class="columns is-mobile is-multiline">
        <div
          v-for="participant in match.participants"
          :key="participant.playerId"
          class="column is-half-mobile is-one-third-tablet"
        >
          <div
            class="box has-text-centered"
            :class="{ 'has-background-info-light': winners.has(participant.playerId) }"
          >
            <p
              class="has-text-weight-semibold"
              :style="{ color: playerText(participant.color) }"
            >
              {{ participant.name }}
            </p>
            <p
              class="title is-2"
              :style="{ color: playerText(participant.color) }"
            >
              {{ totalOf(match, participant.playerId) }}
            </p>
            <p
              v-if="winners.has(participant.playerId)"
              class="tag is-info is-light"
            >
              {{ t('match.winnerHighlight') }}
            </p>
          </div>
        </div>
      </div>
    </template>
  </section>
</template>
