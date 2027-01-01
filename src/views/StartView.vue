<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import { faDice } from '@fortawesome/free-solid-svg-icons'
import { requestServiceWorkerVersion } from '../service-worker/version'

const { t } = useI18n()

const version = ref<string | null>(null)
const versionFailed = ref(false)

onMounted(async () => {
  try {
    version.value = await requestServiceWorkerVersion()
  } catch {
    versionFailed.value = true
  }
})
</script>

<template>
  <section class="section">
    <div class="container">
      <h1 class="title is-flex is-align-items-center">
        <FontAwesomeIcon
          :icon="faDice"
          class="mr-3"
        />
        {{ t('app.title') }}
      </h1>
      <p class="subtitle">
        {{ t('app.tagline') }}
      </p>
      <p class="is-size-7">
        {{ t('version.label') }}:
        <span v-if="version">{{ version }}</span>
        <span v-else-if="versionFailed">{{ t('version.unavailable') }}</span>
        <span v-else>{{ t('version.loading') }}</span>
      </p>
    </div>
  </section>
</template>
