<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import { faArrowLeft, faClockRotateLeft, faRotateLeft } from '@fortawesome/free-solid-svg-icons'
import ChangeListDialog from '../components/ChangeListDialog.vue'
import PlayerTotal from '../components/PlayerTotal.vue'
import ScoreRing from '../components/ScoreRing.vue'
import TotalDialog from '../components/TotalDialog.vue'
import { totalsOf, winnerIds } from '../domain/scoring'
import { appStore, errorMessageKey } from '../services/app-state'
import { navigate } from '../services/navigation'
import { useWakeLock } from '../services/wake-lock'

const props = defineProps<{ matchId: string }>()

const { t } = useI18n()

const activePlayerId = ref<string | null>(null)
const editedPlayerId = ref<string | null>(null)
const changesOpen = ref(false)
const errorKey = ref<string | undefined>(undefined)

const match = computed(() => appStore.data.value.matches.find((candidate) => candidate.id === props.matchId))
const isOpen = computed(() => match.value?.state === 'open')
const totals = computed<ReadonlyMap<string, number>>(() => (match.value ? totalsOf(match.value) : new Map()))
const winners = computed<ReadonlySet<string>>(() => (match.value ? winnerIds(match.value) : new Set()))
const editedPlayer = computed(() =>
  match.value?.participants.find((participant) => participant.playerId === editedPlayerId.value),
)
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
        <span
          v-if="!isOpen"
          class="tag is-success is-light"
        >{{ t('match.finished') }}</span>
        <button
          v-if="isOpen"
          type="button"
          class="button"
          :disabled="match.scoreChanges.length === 0"
          :aria-label="t('match.undo')"
          :title="t('match.undo')"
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
  </section>
</template>

<style scoped>
.match {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  max-width: 75rem;
  min-height: 100dvh;
  margin: 0 auto;
  padding: 0.5rem;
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
  gap: 0.5rem;
}

.match-ring {
  display: flex;
  flex: 1 0 300px;
  align-items: center;
  justify-content: center;
}

/* The ring takes the free height, at least 300 px, so that its handles stay large enough (NFR-05). */
.match-ring > * {
  width: min(100%, 36rem);
  max-height: max(300px, calc(100dvh - 16rem));
}

@media (width >= 900px) or ((orientation: landscape) and (width >= 640px)) {
  .match-board {
    flex-direction: row;
    gap: 1.5rem;
  }

  .match-totals {
    flex: 1;
    align-content: center;
  }

  .match-ring > * {
    max-height: max(300px, calc(100dvh - 5rem));
  }
}
</style>
