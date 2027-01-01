<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import { faPenToSquare, faPlus, faTrash } from '@fortawesome/free-solid-svg-icons'
import ConfirmDialog from '../components/ConfirmDialog.vue'
import MatchSettingsDialog from '../components/MatchSettingsDialog.vue'
import { playerText } from '../config/player-colors'
import { totalOf, winnerIds } from '../domain/scoring'
import { filterMatches, sortNewestFirst, uniqueGameNames, uniquePlayerNames } from '../domain/history'
import type { Match } from '../domain/types'
import { appStore, errorMessageKey } from '../services/app-state'
import { navigate } from '../services/navigation'

const { t, locale } = useI18n()

const gameFilter = ref('')
const playerFilter = ref('')
const pendingDelete = ref<Match | null>(null)
const editedMatch = ref<Match | null>(null)
const errorKey = ref<string | undefined>(undefined)

const matches = computed(() => appStore.data.value.matches)
const gameNames = computed(() => uniqueGameNames(matches.value))
const playerNames = computed(() => uniquePlayerNames(matches.value))
const visibleMatches = computed(() =>
  filterMatches(sortNewestFirst(matches.value), {
    gameName: gameFilter.value || undefined,
    playerName: playerFilter.value || undefined,
  }),
)
const filtersActive = computed(() => gameFilter.value !== '' || playerFilter.value !== '')

function formatDate(value: string): string {
  return new Date(value).toLocaleString(locale.value, { dateStyle: 'medium', timeStyle: 'short' })
}

function clearFilters(): void {
  gameFilter.value = ''
  playerFilter.value = ''
}

async function confirmDelete(): Promise<void> {
  const match = pendingDelete.value
  pendingDelete.value = null
  if (!match) {
    return
  }
  try {
    await appStore.deleteMatch(match.id)
  } catch (error) {
    errorKey.value = errorMessageKey(error)
  }
}
</script>

<template>
  <section>
    <div class="is-flex is-flex-wrap-wrap is-justify-content-space-between is-align-items-center mb-4">
      <h2 class="title is-4 mb-0">
        {{ t('history.title') }}
      </h2>
      <button
        type="button"
        class="button is-primary"
        @click="navigate({ name: 'setup' })"
      >
        <FontAwesomeIcon
          :icon="faPlus"
          class="mr-2"
        />
        {{ t('history.newMatch') }}
      </button>
    </div>

    <div class="columns is-mobile is-multiline is-vcentered">
      <div class="column is-half-mobile is-one-third-tablet">
        <div class="field">
          <label
            class="label"
            for="history-game"
          >{{ t('history.filterGame') }}</label>
          <div class="select is-fullwidth">
            <select
              id="history-game"
              v-model="gameFilter"
            >
              <option value="">
                {{ t('history.allGames') }}
              </option>
              <option
                v-for="name in gameNames"
                :key="name"
                :value="name"
              >
                {{ name }}
              </option>
            </select>
          </div>
        </div>
      </div>
      <div class="column is-half-mobile is-one-third-tablet">
        <div class="field">
          <label
            class="label"
            for="history-player"
          >{{ t('history.filterPlayer') }}</label>
          <div class="select is-fullwidth">
            <select
              id="history-player"
              v-model="playerFilter"
            >
              <option value="">
                {{ t('history.allPlayers') }}
              </option>
              <option
                v-for="name in playerNames"
                :key="name"
                :value="name"
              >
                {{ name }}
              </option>
            </select>
          </div>
        </div>
      </div>
      <div
        v-if="filtersActive"
        class="column is-full"
      >
        <button
          type="button"
          class="button is-small"
          @click="clearFilters"
        >
          {{ t('history.clearFilters') }}
        </button>
      </div>
    </div>

    <p
      v-if="errorKey"
      class="notification is-danger"
    >
      {{ t(errorKey) }}
    </p>

    <p
      v-if="matches.length === 0"
      class="has-text-grey"
    >
      {{ t('history.empty') }}
    </p>
    <div
      v-else-if="visibleMatches.length === 0"
      class="notification is-light"
    >
      <p class="mb-3">
        {{ t('history.noResult') }}
      </p>
      <button
        type="button"
        class="button"
        @click="clearFilters"
      >
        {{ t('history.clearFilters') }}
      </button>
    </div>

    <article
      v-for="match in visibleMatches"
      :key="match.id"
      class="box"
    >
      <div class="is-flex is-justify-content-space-between is-align-items-flex-start">
        <div>
          <p class="has-text-weight-semibold is-size-5">
            {{ match.gameName }}
          </p>
          <p class="is-size-7 has-text-grey">
            {{ formatDate(match.date) }}
          </p>
        </div>
        <span
          class="tag"
          :class="match.state === 'open' ? 'is-warning' : 'is-success is-light'"
        >
          {{ match.state === 'open' ? t('history.open') : t('history.finished') }}
        </span>
      </div>

      <p class="is-size-7 has-text-grey mt-3 mb-1">
        {{ t('history.players') }}
      </p>
      <ul>
        <li
          v-for="participant in match.participants"
          :key="participant.playerId"
          :style="{ color: playerText(participant.color) }"
          :class="{ 'has-text-weight-bold': winnerIds(match).has(participant.playerId) }"
        >
          {{ participant.name }}: {{ totalOf(match, participant.playerId) }}
          <span
            v-if="winnerIds(match).has(participant.playerId)"
            class="tag is-small is-info is-light ml-2"
          >{{ t('history.winner') }}</span>
        </li>
      </ul>

      <div class="buttons mt-4">
        <button
          type="button"
          class="button is-link"
          @click="navigate({ name: 'match', matchId: match.id })"
        >
          {{ t('history.openMatch') }}
        </button>
        <button
          v-if="match.state === 'open'"
          type="button"
          class="button"
          :aria-label="t('match.edit')"
          :title="t('match.edit')"
          @click="editedMatch = match"
        >
          <FontAwesomeIcon :icon="faPenToSquare" />
        </button>
        <button
          type="button"
          class="button is-danger is-light"
          :aria-label="t('common.delete')"
          :title="t('common.delete')"
          @click="pendingDelete = match"
        >
          <FontAwesomeIcon :icon="faTrash" />
        </button>
      </div>
    </article>

    <MatchSettingsDialog
      v-if="editedMatch"
      :match="editedMatch"
      @close="editedMatch = null"
    />
    <ConfirmDialog
      v-if="pendingDelete"
      :title="t('history.deleteTitle')"
      :text="t('history.deleteText')"
      :confirm-label="t('common.delete')"
      danger
      @confirm="confirmDelete"
      @cancel="pendingDelete = null"
    />
  </section>
</template>
