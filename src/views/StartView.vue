<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import { faDice, faGear, faListUl, faPlus } from '@fortawesome/free-solid-svg-icons'
import { findOpenMatch } from '../domain/matches'
import { appStore, storageRefused } from '../services/app-state'
import { navigate, screen } from '../services/navigation'
import { requestServiceWorkerVersion } from '../service-worker/version'
import HistoryView from './HistoryView.vue'
import MatchSetup from './MatchSetup.vue'
import MatchView from './MatchView.vue'
import SettingsView from './SettingsView.vue'

const { t } = useI18n()

const version = ref<string | null>(null)
const versionFailed = ref(false)
const loadFailed = ref(false)

// An open match opens first when the page opens (FR-19).
async function loadData(): Promise<void> {
  try {
    await appStore.load()
  } catch {
    loadFailed.value = true
    return
  }
  const open = findOpenMatch(appStore.data.value.matches)
  navigate(open ? { name: 'match', matchId: open.id } : { name: 'history' })
}

onMounted(async () => {
  void loadData()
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
      <header class="is-flex is-flex-wrap-wrap is-justify-content-space-between is-align-items-center mb-4">
        <h1 class="title is-3 is-flex is-align-items-center mb-2">
          <FontAwesomeIcon
            :icon="faDice"
            class="mr-3"
          />
          {{ t('app.title') }}
        </h1>
        <nav
          class="buttons"
          aria-label="Main"
        >
          <button
            type="button"
            class="button"
            @click="navigate({ name: 'history' })"
          >
            <FontAwesomeIcon
              :icon="faListUl"
              class="mr-2"
            />
            {{ t('nav.matches') }}
          </button>
          <button
            type="button"
            class="button is-primary"
            @click="navigate({ name: 'setup' })"
          >
            <FontAwesomeIcon
              :icon="faPlus"
              class="mr-2"
            />
            {{ t('nav.newMatch') }}
          </button>
          <button
            type="button"
            class="button"
            :aria-label="t('nav.settings')"
            @click="navigate({ name: 'settings' })"
          >
            <FontAwesomeIcon :icon="faGear" />
          </button>
        </nav>
      </header>
      <p class="subtitle is-6">
        {{ t('app.tagline') }}
      </p>

      <p
        v-if="loadFailed"
        class="notification is-danger"
      >
        {{ t('errors.generic') }}
      </p>
      <p
        v-if="storageRefused"
        class="notification is-warning"
      >
        {{ t('setup.storageHint') }}
      </p>

      <HistoryView v-if="screen.name === 'history'" />
      <MatchSetup
        v-else-if="screen.name === 'setup'"
        :rematch-of="screen.rematchOf"
      />
      <MatchView
        v-else-if="screen.name === 'match'"
        :match-id="screen.matchId"
      />
      <SettingsView v-else />

      <p class="is-size-7 has-text-grey mt-6">
        {{ t('version.label') }}:
        <span v-if="version">{{ version }}</span>
        <span v-else-if="versionFailed">{{ t('version.unavailable') }}</span>
        <span v-else>{{ t('version.loading') }}</span>
      </p>
    </div>
  </section>
</template>
