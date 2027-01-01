<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import { faArrowDown, faArrowUp, faTrash, faXmark } from '@fortawesome/free-solid-svg-icons'
import ColorPicker from '../components/ColorPicker.vue'
import ConfirmDialog from '../components/ConfirmDialog.vue'
import { playerText } from '../config/player-colors'
import { nextFreeColor, type PlayerColor } from '../domain/colors'
import { newestMatchOfGame, uniqueGameNames } from '../domain/history'
import { createMatch, findOpenMatch, rematchDraft, type NewMatchInput, type PlayerSelection } from '../domain/matches'
import type { Player, WinCondition } from '../domain/types'
import { MAX_PLAYERS_PER_MATCH, POINTS_PER_TURN_OPTIONS, parseInteger } from '../domain/validation'
import { appStore, createRuleContext, errorMessageKey, storageRefused } from '../services/app-state'
import { navigate } from '../services/navigation'
import { requestPersistentStorage } from '../services/storage'

const props = defineProps<{ rematchOf?: string }>()

const { t } = useI18n()

const gameName = ref('')
const selected = ref<PlayerSelection[]>([])
const startScore = ref('0')
const winKind = ref<WinCondition['type']>('highest')
const winTarget = ref('0')
const pointsPerTurn = ref(10)
const newPlayerName = ref('')
const skippedNames = ref<string[]>([])
const errorKey = ref<string | undefined>(undefined)
const busy = ref(false)
const replaceDialogOpen = ref(false)
const pendingDeletePlayer = ref<Player | null>(null)
// The input waits here while the user confirms that the open match is finished.
let pendingInput: NewMatchInput | undefined

const players = computed(() => appStore.data.value.players)
const matches = computed(() => appStore.data.value.matches)
const knownGames = computed(() => uniqueGameNames(matches.value))
const colorOwners = computed<Partial<Record<PlayerColor, string>>>(() =>
  Object.fromEntries(selected.value.map((participant) => [participant.color, participant.name])),
)

function isSelected(playerId: string): boolean {
  return selected.value.some((participant) => participant.playerId === playerId)
}

function addToSelection(player: Player): void {
  if (isSelected(player.id)) {
    return
  }
  if (selected.value.length >= MAX_PLAYERS_PER_MATCH) {
    errorKey.value = 'errors.tooManyPlayers'
    return
  }
  const color = nextFreeColor(selected.value.map((participant) => participant.color))
  selected.value = [...selected.value, { playerId: player.id, name: player.name, color }]
}

function removeFromSelection(playerId: string): void {
  selected.value = selected.value.filter((participant) => participant.playerId !== playerId)
}

function onPlayerToggle(player: Player, checked: boolean): void {
  if (checked) {
    addToSelection(player)
  } else {
    removeFromSelection(player.id)
  }
}

// Seating order is the order of the selection, clockwise on the score ring (FR-08).
function moveParticipant(index: number, step: -1 | 1): void {
  const target = index + step
  if (target < 0 || target >= selected.value.length) {
    return
  }
  const next = [...selected.value]
  const [moved] = next.splice(index, 1)
  next.splice(target, 0, moved)
  selected.value = next
}

// Choosing a color that another player has swaps the two colors (FR-08).
function chooseColor(index: number, color: PlayerColor): void {
  const current = selected.value.at(index)
  if (!current || current.color === color) {
    return
  }
  selected.value = selected.value.map((participant, position) => {
    if (position === index) {
      return { ...participant, color }
    }
    if (participant.color === color) {
      return { ...participant, color: current.color }
    }
    return participant
  })
}

async function addNewPlayer(): Promise<void> {
  errorKey.value = undefined
  try {
    const player = await appStore.addPlayer(newPlayerName.value)
    newPlayerName.value = ''
    addToSelection(player)
  } catch (error) {
    errorKey.value = errorMessageKey(error)
  }
}

async function confirmDeletePlayer(): Promise<void> {
  const player = pendingDeletePlayer.value
  pendingDeletePlayer.value = null
  if (!player) {
    return
  }
  try {
    await appStore.deletePlayer(player.id)
    removeFromSelection(player.id)
  } catch (error) {
    errorKey.value = errorMessageKey(error)
  }
}

// A known game fills in its last settings. The players stay as they are (FR-10).
function applyKnownGame(): void {
  const known = newestMatchOfGame(matches.value, gameName.value)
  if (!known) {
    return
  }
  startScore.value = String(known.startScore)
  winKind.value = known.winCondition.type
  if (known.winCondition.type === 'firstTo') {
    winTarget.value = String(known.winCondition.target)
  }
  pointsPerTurn.value = known.pointsPerTurn
}

function buildWinCondition(): WinCondition {
  switch (winKind.value) {
    case 'firstTo':
      return { type: 'firstTo', target: parseInteger(winTarget.value) }
    case 'highest':
      return { type: 'highest' }
    case 'lowest':
      return { type: 'lowest' }
    case 'none':
      return { type: 'none' }
  }
}

function buildInput(): NewMatchInput {
  return {
    gameName: gameName.value,
    participants: selected.value,
    startScore: startScore.value,
    winCondition: buildWinCondition(),
    pointsPerTurn: pointsPerTurn.value,
  }
}

async function save(input: NewMatchInput): Promise<void> {
  busy.value = true
  const isFirstMatch = matches.value.length === 0
  try {
    await appStore.createMatch(input)
    if (isFirstMatch) {
      void protectStorage()
    }
    const open = findOpenMatch(appStore.data.value.matches)
    if (open) {
      navigate({ name: 'match', matchId: open.id })
    }
  } catch (error) {
    errorKey.value = errorMessageKey(error)
  } finally {
    busy.value = false
  }
}

// Runs next to the navigation: the match is already saved, whatever the browser answers (NFR-08).
async function protectStorage(): Promise<void> {
  storageRefused.value = !(await requestPersistentStorage())
}

async function submit(): Promise<void> {
  errorKey.value = undefined
  let input: NewMatchInput
  try {
    input = buildInput()
    // A dry run: the rules validate the input before the user is asked to finish the open match.
    createMatch([], input, createRuleContext())
  } catch (error) {
    errorKey.value = errorMessageKey(error)
    return
  }
  if (findOpenMatch(matches.value)) {
    pendingInput = input
    replaceDialogOpen.value = true
    return
  }
  await save(input)
}

async function confirmReplace(): Promise<void> {
  replaceDialogOpen.value = false
  if (pendingInput) {
    const input = pendingInput
    pendingInput = undefined
    await save(input)
  }
}

// Rematch: the settings and the players of a finished match are filled in (FR-21).
onMounted(() => {
  const source = matches.value.find((match) => match.id === props.rematchOf)
  if (!source) {
    return
  }
  const draft = rematchDraft(source, players.value)
  gameName.value = draft.input.gameName
  selected.value = [...draft.input.participants]
  startScore.value = String(source.startScore)
  winKind.value = source.winCondition.type
  if (source.winCondition.type === 'firstTo') {
    winTarget.value = String(source.winCondition.target)
  }
  pointsPerTurn.value = source.pointsPerTurn
  skippedNames.value = [...draft.skippedNames]
})
</script>

<template>
  <section>
    <h2 class="title is-4">
      {{ t('setup.title') }}
    </h2>

    <div class="field">
      <label
        class="label"
        for="setup-game"
      >{{ t('setup.gameName') }}</label>
      <div class="control">
        <input
          id="setup-game"
          v-model="gameName"
          class="input"
          type="text"
          list="known-games"
          maxlength="60"
          autocomplete="off"
          @change="applyKnownGame"
        >
      </div>
      <datalist id="known-games">
        <option
          v-for="name in knownGames"
          :key="name"
          :value="name"
        />
      </datalist>
      <p class="help">
        {{ t('setup.gameHint') }}
      </p>
    </div>

    <h3 class="subtitle is-5 mt-5">
      {{ t('setup.players') }}
    </h3>
    <p
      v-if="players.length === 0"
      class="has-text-grey mb-3"
    >
      {{ t('setup.noSavedPlayers') }}
    </p>
    <ul
      v-else
      class="mb-3"
      :aria-label="t('setup.savedPlayers')"
    >
      <li
        v-for="player in players"
        :key="player.id"
        class="is-flex is-align-items-center is-justify-content-space-between py-1"
      >
        <label class="checkbox is-flex-grow-1 py-2">
          <input
            type="checkbox"
            :checked="isSelected(player.id)"
            @change="onPlayerToggle(player, ($event.target as HTMLInputElement).checked)"
          >
          <span class="ml-2">{{ player.name }}</span>
        </label>
        <button
          type="button"
          class="button is-ghost"
          :aria-label="t('setup.deletePlayer', { name: player.name })"
          @click="pendingDeletePlayer = player"
        >
          <FontAwesomeIcon :icon="faTrash" />
        </button>
      </li>
    </ul>

    <form
      class="field has-addons"
      @submit.prevent="addNewPlayer"
    >
      <div class="control is-expanded">
        <input
          v-model="newPlayerName"
          class="input"
          type="text"
          maxlength="30"
          :placeholder="t('setup.newPlayer')"
          :aria-label="t('setup.newPlayer')"
        >
      </div>
      <div class="control">
        <button
          type="submit"
          class="button"
        >
          {{ t('setup.addPlayer') }}
        </button>
      </div>
    </form>

    <h3 class="subtitle is-5 mt-5">
      {{ t('setup.selectedPlayers') }}
    </h3>
    <p
      v-if="selected.length === 0"
      class="has-text-grey"
    >
      {{ t('setup.noSelectedPlayers') }}
    </p>
    <ol
      v-else
      class="seats"
    >
      <li
        v-for="(participant, index) in selected"
        :key="participant.playerId"
        class="seat"
      >
        <span class="seat-number">{{ index + 1 }}.</span>
        <span
          class="seat-name has-text-weight-semibold"
          :style="{ color: playerText(participant.color) }"
        >{{ participant.name }}</span>
        <ColorPicker
          class="seat-color"
          :model-value="participant.color"
          :label="t('setup.colorOf', { name: participant.name })"
          :owners="colorOwners"
          @update:model-value="chooseColor(index, $event)"
        />
        <div class="seat-order">
          <button
            type="button"
            class="button"
            :disabled="index === 0"
            :aria-label="t('setup.moveUp', { name: participant.name })"
            @click="moveParticipant(index, -1)"
          >
            <FontAwesomeIcon :icon="faArrowUp" />
          </button>
          <button
            type="button"
            class="button"
            :disabled="index === selected.length - 1"
            :aria-label="t('setup.moveDown', { name: participant.name })"
            @click="moveParticipant(index, 1)"
          >
            <FontAwesomeIcon :icon="faArrowDown" />
          </button>
        </div>
        <button
          type="button"
          class="button is-ghost seat-remove"
          :aria-label="t('setup.deselect', { name: participant.name })"
          @click="removeFromSelection(participant.playerId)"
        >
          <FontAwesomeIcon :icon="faXmark" />
        </button>
      </li>
    </ol>

    <div class="columns is-multiline mt-5">
      <div class="column is-half-tablet">
        <div class="field">
          <label
            class="label"
            for="setup-start-score"
          >{{ t('setup.startScore') }}</label>
          <input
            id="setup-start-score"
            v-model="startScore"
            class="input"
            type="number"
            step="1"
          >
        </div>
      </div>
      <div class="column is-half-tablet">
        <div class="field">
          <label
            class="label"
            for="setup-points-per-turn"
          >{{ t('setup.pointsPerTurn') }}</label>
          <div class="select is-fullwidth">
            <select
              id="setup-points-per-turn"
              v-model.number="pointsPerTurn"
            >
              <option
                v-for="option in POINTS_PER_TURN_OPTIONS"
                :key="option"
                :value="option"
              >
                {{ option }}
              </option>
            </select>
          </div>
        </div>
      </div>
      <div class="column is-half-tablet">
        <div class="field">
          <label
            class="label"
            for="setup-win"
          >{{ t('setup.winCondition') }}</label>
          <div class="select is-fullwidth">
            <select
              id="setup-win"
              v-model="winKind"
            >
              <option value="highest">
                {{ t('setup.win.highest') }}
              </option>
              <option value="lowest">
                {{ t('setup.win.lowest') }}
              </option>
              <option value="firstTo">
                {{ t('setup.win.firstTo') }}
              </option>
              <option value="none">
                {{ t('setup.win.none') }}
              </option>
            </select>
          </div>
          <input
            v-if="winKind === 'firstTo'"
            v-model="winTarget"
            class="input mt-2"
            type="number"
            step="1"
            :aria-label="t('setup.target')"
          >
        </div>
      </div>
    </div>

    <p
      v-if="skippedNames.length > 0"
      class="notification is-warning"
    >
      {{ t('setup.rematchSkipped') }} {{ skippedNames.join(', ') }}
    </p>
    <p
      v-if="errorKey"
      class="notification is-danger"
    >
      {{ t(errorKey) }}
    </p>

    <button
      type="button"
      class="button is-primary is-medium"
      :disabled="busy"
      @click="submit"
    >
      {{ t('setup.create') }}
    </button>

    <ConfirmDialog
      v-if="replaceDialogOpen"
      :title="t('setup.replaceTitle')"
      :text="t('setup.replaceText')"
      :confirm-label="t('setup.create')"
      @confirm="confirmReplace"
      @cancel="replaceDialogOpen = false"
    />
    <ConfirmDialog
      v-if="pendingDeletePlayer"
      :title="t('setup.deletePlayerTitle')"
      :text="t('setup.deletePlayerText')"
      :confirm-label="t('common.delete')"
      danger
      @confirm="confirmDeletePlayer"
      @cancel="pendingDeletePlayer = null"
    />
  </section>
</template>

<style scoped>
.seats {
  list-style: none;
}

.seat {
  display: grid;
  grid-template-areas: 'number name color order remove';
  grid-template-columns: auto 1fr auto auto auto;
  gap: 0.5rem;
  align-items: center;
  padding: 0.5rem 0;
  border-bottom: 1px solid var(--bulma-border-weak);
}

.seat-number {
  grid-area: number;
  min-width: 1.5rem;
  color: var(--bulma-text-weak);
}

.seat-name {
  grid-area: name;
  overflow-wrap: anywhere;
}

.seat-color {
  grid-area: color;
}

.seat-order {
  display: flex;
  grid-area: order;
  gap: 0.25rem;
}

.seat-remove {
  grid-area: remove;
}

@media (width < 640px) {
  .seat {
    grid-template-areas:
      'number name name remove'
      '. color order order';
    grid-template-columns: auto 1fr auto auto;
  }

  .seat-order {
    justify-content: flex-end;
  }
}
</style>