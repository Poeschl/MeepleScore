<script setup lang="ts">
import { onMounted, useId, useTemplateRef } from 'vue'

defineProps<{ title: string }>()

const emit = defineEmits<{ close: [] }>()

const dialog = useTemplateRef<HTMLDialogElement>('dialog')
const titleId = useId()

// The native modal dialog keeps the focus inside and closes on Escape.
onMounted(() => {
  dialog.value?.showModal()
})
</script>

<template>
  <dialog
    ref="dialog"
    class="base-dialog"
    :aria-labelledby="titleId"
    @cancel.prevent="emit('close')"
    @click.self="emit('close')"
  >
    <div class="base-dialog-content">
      <h2
        :id="titleId"
        class="title is-5"
      >
        {{ title }}
      </h2>
      <slot />
      <div
        v-if="$slots.actions"
        class="buttons is-right mt-5"
      >
        <slot name="actions" />
      </div>
    </div>
  </dialog>
</template>

<style scoped>
.base-dialog {
  width: min(30rem, calc(100vw - 2rem));
  max-height: calc(100dvh - 2rem);
  margin: auto;
  padding: 0;
  overflow-y: auto;
  border: 1px solid var(--bulma-border);
  border-radius: var(--bulma-radius-large);
  background: var(--bulma-scheme-main);
  color: var(--bulma-text);
}

.base-dialog::backdrop {
  background: rgb(0 0 0 / 60%);
}

.base-dialog-content {
  padding: 1.25rem;
}
</style>
