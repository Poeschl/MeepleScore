<script setup lang="ts">
import { onBeforeUnmount, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRegisterSW } from 'virtual:pwa-register/vue'
import log from 'loglevel'

const { t } = useI18n()

let registration: ServiceWorkerRegistration | undefined

const { needRefresh, updateServiceWorker } = useRegisterSW({
  onRegisteredSW(_url, registered) {
    registration = registered
  },
  onRegisterError(error) {
    log.error('Service worker registration failed', error)
  },
  // The default reloads every open tab. Only the tab where the user agreed may reload (NFR-09).
  onNeedReload() {},
})

function applyUpdate() {
  const waiting = registration?.waiting
  if (!waiting) {
    // The new version is already active, because the user agreed in another tab.
    window.location.reload()
    return
  }
  waiting.addEventListener('statechange', () => {
    if (waiting.state === 'activated') {
      window.location.reload()
    }
  })
  void updateServiceWorker()
}

// An installed app can stay open for days without a navigation, so check when the user returns to it.
function checkForUpdate() {
  if (document.visibilityState === 'visible') {
    registration?.update().catch((error: unknown) => {
      log.debug('Update check failed', error)
    })
  }
}

onMounted(() => {
  document.addEventListener('visibilitychange', checkForUpdate)
})
onBeforeUnmount(() => {
  document.removeEventListener('visibilitychange', checkForUpdate)
})
</script>

<template>
  <div
    class="update-notice"
    role="status"
  >
    <div
      v-if="needRefresh"
      class="box"
    >
      <p class="mb-3">
        {{ t('update.available') }}
      </p>
      <div class="buttons">
        <button
          type="button"
          class="button is-primary"
          @click="applyUpdate"
        >
          {{ t('update.apply') }}
        </button>
        <button
          type="button"
          class="button"
          @click="needRefresh = false"
        >
          {{ t('update.later') }}
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.update-notice {
  position: fixed;
  right: 1rem;
  bottom: 1rem;
  left: 1rem;
  z-index: 40;
  max-width: 24rem;
  margin-left: auto;
}

.button {
  min-height: 44px;
}
</style>
