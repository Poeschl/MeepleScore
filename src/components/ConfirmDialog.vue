<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import BaseDialog from './BaseDialog.vue'

defineProps<{
  title: string
  text: string
  confirmLabel: string
  danger?: boolean
}>()

const emit = defineEmits<{
  confirm: []
  cancel: []
}>()

const { t } = useI18n()
</script>

<template>
  <BaseDialog
    :title="title"
    @close="emit('cancel')"
  >
    <p>{{ text }}</p>
    <template #actions>
      <button
        type="button"
        class="button"
        @click="emit('cancel')"
      >
        {{ t('common.cancel') }}
      </button>
      <button
        type="button"
        class="button"
        :class="danger ? 'is-danger' : 'is-primary'"
        @click="emit('confirm')"
      >
        {{ confirmLabel }}
      </button>
    </template>
  </BaseDialog>
</template>
