<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import {
  faArrowLeft,
  faClockRotateLeft,
  faFlagCheckered,
  faPenToSquare,
  faRepeat,
  faRotateLeft,
  faTrash,
  faUpRightFromSquare,
} from '@fortawesome/free-solid-svg-icons'
import ChangeListDialog from '../components/ChangeListDialog.vue'
import ConfirmDialog from '../components/ConfirmDialog.vue'
import MatchSettingsDialog from '../components/MatchSettingsDialog.vue'
import PlayerTotal from '../components/PlayerTotal.vue'
import ScoreRing from '../components/ScoreRing.vue'
import TotalDialog from '../components/TotalDialog.vue'
import { findOpenMatch } from '../domain/matches'
import { totalsOf, winnerIds } from '../domain/scoring'
import { appStore, errorMessageKey } from '../services/app-state'
import { navigate } from '../services/navigation'
import { useWakeLock } from '../services/wake-lock'

const props = defineProps<{ matchId: string }>()

const { t } = useI18n()

type Action = 'finish' | 'reopen' | 'delete'

const activePlayerId = ref<string | null>(null)
const editedPlayerId = ref<string | null>(null)
const changesOpen = ref(false)
const settingsOpen = ref(false)
const pendingAction = ref<Action | null>(null)
const errorKey = ref<string | undefined>(undefined)

const matches = computed(() => appStore.data.value.matches)
const match = computed(() => matches.value.find((candidate) => candidate.id === props.matchId))
const isOpen = computed(() => match.value?.state === 'open')
const totals = computed<ReadonlyMap<string, number>>(() => (match.value ? totalsOf(match.value) : new Map()))
const winners = computed<ReadonlySet<string>>(() => (match.value ? winnerIds(match.value) : new Set()))
const editedPlayer = computed(() =>
  match.value?.participants.find((participant) => participant.playerId === editedPlayerId.value),
)
// An open match elsewhere is finished when this one is reopened (FR-20).
const otherOpenMatch = computed(() => {
  const open = findOpenMatch(matches.value)
  return open && open.id !== props.matchId ? open : undefined
})
// Up to four totals per row, so that eight totals and the ring fit on a small phone (FR-14).
const columns = computed(() => {
  const count = match.value?.participants.length ?? 1
  if (count <= 3) {
    return count
  }
  return count === 4 ? 2 : Math.min(4, Math.ceil(count / 2))
})

useWakeLock(() => isOpen.value)

async function run(action: () => Promise<void>): Promise<void> {
  errorKey.value = undefined
  try {
    await action()
  } catch (error) {
    errorKey.value = errorMessageKey(error)
  }
}

const dialogTitle = computed(() => {
  switch (pendingAction.value) {
    case 'finish':
      return t('match.finishTitle')
    case 'reopen':
      return otherOpenMatch.value ? t('match.reopenReplaceTitle') : t('match.reopenTitle')
    case 'delete':
      return t('match.deleteTitle')
    case null:
      return ''
  }
})

const dialogText = computed(() => {
  switch (pendingAction.value) {
    case 'finish':
      return t('match.finishText')
    case 'reopen':
      return otherOpenMatch.value ? t('match.reopenReplaceText') : t('match.reopenText')
    case 'delete':
      return t('match.deleteText')
    case null:
      return ''
  }
})

// Finishing, reopening and deleting always ask first (FR-20, FR-23).
async function confirmAction(): Promise<void> {
  const action = pendingAction.value
  pendingAction.value = null
  if (action === 'finish') {
    await run(() => appStore.finishMatch(props.matchId))
  } else if (action === 'reopen') {
    await run(() => appStore.reopenMatch(props.matchId))
  } else if (action === 'delete') {
    await run(async () => {
      await appStore.deleteMatch(props.matchId)
      navigate({ name: 'history' })
    })
  }
}
</script>

<template>
  <section class="match">
    <header class="match-bar">
      <button
        type="button"
        class="button"
        :aria-label="t('match.back')"
        @click="navigate({ name: 'history' })"
      >
        <FontAwesomeIcon :icon="faArrowLeft" />
      </button>
      <h1 class="match-title">
        {{ match?.gameName }}
      </h1>
      <template v-if="match">
        <button
          v-if="isOpen"
          type="button"
          class="button"
          :aria-label="t('match.undo')"
          :title="t('match.undo')"
          :disabled="match.scoreChanges.length === 0"
          @click="run(() => appStore.undoLastChange(matchId))"
        >
          <FontAwesomeIcon :icon="faRotateLeft" />
        </button>
        <button
          type="button"
          class="button"
          :aria-label="t('match.changes')"
          :title="t('match.changes')"
          @click="changesOpen = true"
        >
          <FontAwesomeIcon :icon="faClockRotateLeft" />
        </button>
      </template>
    </header>

    <template v-if="match">
      <div class="match-meta">
        <span
          v-if="!isOpen"
          class="tag is-success is-light"
        >{{ t('match.finished') }}</span>
        <div class="buttons match-actions">
          <template v-if="isOpen">
            <button
              type="button"
              class="button is-small"
              :aria-label="t('match.edit')"
              :title="t('match.edit')"
              @click="settingsOpen = true"
            >
              <FontAwesomeIcon :icon="faPenToSquare" />
            </button>
            <button
              type="button"
              class="button is-small"
              @click="pendingAction = 'finish'"
            >
              <FontAwesomeIcon
                :icon="faFlagCheckered"
                class="mr-2"
              />
              {{ t('match.finish') }}
            </button>
          </template>
          <template v-else>
            <button
              type="button"
              class="button is-small is-link"
              @click="pendingAction = 'reopen'"
            >
              <FontAwesomeIcon
                :icon="faUpRightFromSquare"
                class="mr-2"
              />
              {{ t('match.reopen') }}
            </button>
            <button
              type="button"
              class="button is-small"
              @click="navigate({ name: 'setup', rematchOf: matchId })"
            >
              <FontAwesomeIcon
                :icon="faRepeat"
                class="mr-2"
              />
              {{ t('match.rematch') }}
            </button>
          </template>
          <button
            type="button"
            class="button is-small is-danger is-light"
            :aria-label="t('match.delete')"
            :title="t('match.delete')"
            @click="pendingAction = 'delete'"
          >
            <FontAwesomeIcon :icon="faTrash" />
          </button>
        </div>
      </div>
    </template>

    <p
      v-if="errorKey"
      class="notification is-danger"
      role="alert"
    >
      {{ t(errorKey) }}
    </p>

    <p
      v-if="!match"
      class="notification is-warning"
    >
      {{ t('errors.matchNotFound') }}
    </p>
    <div
      v-else
      class="match-board"
    >
      <div
        class="match-totals"
        :style="{ '--columns': columns }"
      >
        <PlayerTotal
          v-for="participant in match.participants"
          :key="participant.playerId"
          :participant="participant"
          :total="totals.get(participant.playerId) ?? match.startScore"
          :winner="winners.has(participant.playerId)"
          :dimmed="activePlayerId !== null && activePlayerId !== participant.playerId"
          :editable="isOpen"
          @rotate="run(() => appStore.rotateParticipant(matchId, participant.playerId))"
          @edit="editedPlayerId = participant.playerId"
        />
      </div>
      <div
        v-if="isOpen"
        class="match-ring"
      >
        <ScoreRing
          :participants="match.participants"
          :points-per-turn="match.pointsPerTurn"
          @active="activePlayerId = $event"
          @score="(playerId, points) => run(() => appStore.addDifference(matchId, playerId, points))"
        />
      </div>
    </div>

    <TotalDialog
      v-if="editedPlayer"
      :match-id="matchId"
      :player-id="editedPlayer.playerId"
      :player-name="editedPlayer.name"
      :total="totals.get(editedPlayer.playerId) ?? 0"
      @close="editedPlayerId = null"
    />
    <ChangeListDialog
      v-if="match && changesOpen"
      :match="match"
      @close="changesOpen = false"
    />
    <MatchSettingsDialog
      v-if="match && settingsOpen"
      :match="match"
      @close="settingsOpen = false"
    />
    <ConfirmDialog
      v-if="pendingAction"
      :title="dialogTitle"
      :text="dialogText"
      :confirm-label="pendingAction === 'delete' ? t('common.delete') : t('common.confirm')"
      :danger="pendingAction === 'delete'"
      @confirm="confirmAction"
      @cancel="pendingAction = null"
    />
  </section>
</template>

<style scoped>
.match {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  max-width: 75rem;
  min-height: calc(100dvh - 16rem);
  margin: 0 auto;
  padding: 0.5rem;
}

@media (width < 1024px), (pointer: coarse) {
  .match {
    min-height: 100dvh;
  }
}

.match-bar {
  display: flex;
  gap: 0.5rem;
  align-items: center;
}

.match-title {
  flex: 1;
  overflow: hidden;
  color: var(--bulma-text-strong);
  font-size: 1.15rem;
  font-weight: 700;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.match-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  align-items: center;
  justify-content: space-between;
}

.match-actions {
  margin-bottom: 0;
  margin-left: auto;
}

.match-actions .button {
  min-width: 44px;
  margin-bottom: 0;
}

.match .notification {
  margin: 0;
}

.match-board {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 0.5rem;
}

.match-totals {
  display: grid;
  grid-template-columns: repeat(var(--columns), minmax(0, 1fr));
  gap: 0.875rem 0.5rem;
  padding-bottom: 0.5rem;
}

/* The ring takes all free space. At least 300 px, so that 16 handles stay large enough (NFR-05). */
.match-ring {
  display: flex;
  flex: 1 1 300px;
  align-items: center;
  justify-content: center;
  min-height: min(300px, calc(100dvh - 7rem));
  container-type: size;
}

.match-ring > * {
  width: min(100cqw, 100cqh);
  height: min(100cqw, 100cqh);
}

@media (width >= 900px) or ((orientation: landscape) and (width >= 640px)) {
  .match-board {
    flex-direction: row;
    gap: 1.5rem;
  }

  .match-totals {
    flex: 2;
    align-content: center;
  }

  .match-ring {
    flex: 3;
  }
}
</style>
