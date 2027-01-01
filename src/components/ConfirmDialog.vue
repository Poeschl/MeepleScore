<script setup lang="ts">
import { useI18n } from 'vue-i18n'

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
  <div
    class="modal is-active"
    role="dialog"
    aria-modal="true"
    @keydown.esc="emit('cancel')"
  >
    <div
      class="modal-background"
      @click="emit('cancel')"
    />
    <div class="modal-card">
      <header class="modal-card-head">
        <p class="modal-card-title">
          {{ title }}
        </p>
      </header>
      <section class="modal-card-body">
        <p>{{ text }}</p>
      </section>
      <footer class="modal-card-foot buttons is-justify-content-flex-end">
        <button
          type="button"
          class="button"
          autofocus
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
      </footer>
    </div>
  </div>
</template>
