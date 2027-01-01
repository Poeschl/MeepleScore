<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { toDateTimeLocal, fromDateTimeLocal } from '../domain/format'
import { winConditionFrom, targetOf, type WinKind } from '../domain/win-condition'
import { POINTS_PER_TURN_OPTIONS } from '../domain/validation'
import type { Match } from '../domain/types'
import { appStore, errorMessageKey } from '../services/app-state'
import BaseDialog from './BaseDialog.vue'

const props = defineProps<{ match: Match }>()

const emit = defineEmits<{ close: [] }>()

const { t } = useI18n()

// Players, order, colors and start score are fixed once the match exists (FR-11).
const gameName = ref(props.match.gameName)
const date = ref(toDateTimeLocal(props.match.date))
const winKind = ref<WinKind>(props.match.winCondition.type)
const winTarget = ref(targetOf(props.match.winCondition))
const pointsPerTurn = ref(props.match.pointsPerTurn)
const errorKey = ref<string | undefined>(undefined)

async function save(): Promise<void> {
  errorKey.value = undefined
  try {
    await appStore.updateMatchSettings(props.match.id, {
      gameName: gameName.value,
      date: fromDateTimeLocal(date.value),
      winCondition: winConditionFrom(winKind.value, winTarget.value),
      pointsPerTurn: pointsPerTurn.value,
    })
    emit('close')
  } catch (error) {
    errorKey.value = errorMessageKey(error)
  }
}
</script>

<template>
  <BaseDialog
    :title="t('match.editTitle')"
    @close="emit('close')"
  >
    <form
      id="settings-form"
      novalidate
      @submit.prevent="save"
    >
      <div class="field">
        <label
          class="label"
          for="edit-game"
        >{{ t('setup.gameName') }}</label>
        <input
          id="edit-game"
          v-model="gameName"
          class="input"
          type="text"
          maxlength="60"
        >
      </div>
      <div class="field">
        <label
          class="label"
          for="edit-date"
        >{{ t('match.date') }}</label>
        <input
          id="edit-date"
          v-model="date"
          class="input"
          type="datetime-local"
        >
      </div>
      <div class="field">
        <label
          class="label"
          for="edit-win"
        >{{ t('setup.winCondition') }}</label>
        <div class="select is-fullwidth">
          <select
            id="edit-win"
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
      <div class="field">
        <label
          class="label"
          for="edit-points"
        >{{ t('setup.pointsPerTurn') }}</label>
        <div class="select is-fullwidth">
          <select
            id="edit-points"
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
      <p
        v-if="errorKey"
        class="notification is-danger"
        role="alert"
      >
        {{ t(errorKey) }}
      </p>
    </form>
    <template #actions>
      <button
        type="button"
        class="button"
        @click="emit('close')"
      >
        {{ t('common.cancel') }}
      </button>
      <button
        type="submit"
        form="settings-form"
        class="button is-primary"
      >
        {{ t('common.save') }}
      </button>
    </template>
  </BaseDialog>
</template>
