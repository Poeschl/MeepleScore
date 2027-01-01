<script setup lang="ts">
import { onMounted, ref, useTemplateRef } from 'vue'
import { useI18n } from 'vue-i18n'
import { appStore, errorMessageKey } from '../services/app-state'
import BaseDialog from './BaseDialog.vue'

const props = defineProps<{
  matchId: string
  playerId: string
  playerName: string
  total: number
}>()

const emit = defineEmits<{ close: [] }>()

const { t } = useI18n()

// Vue turns the value of a number field into a number and keeps invalid input as text.
const value = ref<string | number>(props.total)
const errorKey = ref<string | undefined>(undefined)
const input = useTemplateRef<HTMLInputElement>('input')

onMounted(() => {
  input.value?.select()
})

async function save(): Promise<void> {
  errorKey.value = undefined
  try {
    await appStore.setTotal(props.matchId, props.playerId, value.value)
    emit('close')
  } catch (error) {
    errorKey.value = errorMessageKey(error)
  }
}
</script>

<template>
  <BaseDialog
    :title="t('match.totalOf', { name: playerName })"
    @close="emit('close')"
  >
    <form
      id="total-form"
      novalidate
      @submit.prevent="save"
    >
      <input
        ref="input"
        v-model="value"
        class="input is-large has-text-centered"
        :class="{ 'is-danger': errorKey }"
        type="number"
        step="1"
        :aria-label="t('match.totalOf', { name: playerName })"
      >
      <p
        v-if="errorKey"
        class="help is-danger"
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
        form="total-form"
        class="button is-primary"
      >
        {{ t('common.save') }}
      </button>
    </template>
  </BaseDialog>
</template>
