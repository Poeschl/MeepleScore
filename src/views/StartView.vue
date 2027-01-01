<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import { faGear, faListUl } from '@fortawesome/free-solid-svg-icons'
import { findOpenMatch } from '../domain/matches'
import { appStore, storageRefused } from '../services/app-state'
import { navigate, screen } from '../services/navigation'
import { requestPersistentStorage } from '../services/storage'
import { requestServiceWorkerVersion } from '../service-worker/version'
import AppLogo from '../components/AppLogo.vue'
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
  const { matches } = appStore.data.value
  // A browser that refused before can agree later, for example after the installation (NFR-08).
  if (matches.length > 0) {
    void requestPersistentStorage()
  }
  const open = findOpenMatch(matches)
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
  <section
    class="section"
    :class="{ 'is-match': screen.name === 'match' }"
  >
    <div class="container">
      <header class="app-header is-flex is-flex-wrap-wrap is-justify-content-space-between is-align-items-center">
        <h1 class="title is-3 is-flex is-align-items-center mb-2">
          <AppLogo class="mr-3" />
          {{ t('app.title') }}
        </h1>
        <nav
          class="buttons app-nav app-chrome"
          :aria-label="t('nav.label')"
        >
          <button
            type="button"
            class="button"
            @click="navigate({ name: 'history' })"
          >
            <FontAwesomeIcon
              :icon="faListUl"
              class="app-nav-icon mr-2"
            />
            {{ t('nav.matches') }}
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

      <p
        v-if="loadFailed"
        class="notification is-danger"
      >
        {{ t('errors.generic') }}
      </p>
      <div
        v-if="storageRefused"
        class="notification is-warning is-light"
        role="status"
      >
        <button
          type="button"
          class="delete"
          :aria-label="t('common.close')"
          @click="storageRefused = false"
        />
        {{ t('setup.storageHint') }}
      </div>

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

      <p class="app-chrome is-size-7 has-text-grey mt-6">
        {{ t('version.label') }}:
        <span v-if="version">{{ version }}</span>
        <span v-else-if="versionFailed">{{ t('version.unavailable') }}</span>
        <span v-else>{{ t('version.loading') }}</span>
      </p>
    </div>
  </section>
</template>

<style scoped>
.app-header {
  margin-bottom: 1rem;
}

/* On phones and tablets the match screen belongs to the score ring: only logo and title stay. */
@media (width < 1024px), (pointer: coarse) {
  .section.is-match {
    padding: 0;
  }

  .is-match .app-chrome {
    display: none;
  }

  .is-match .app-header {
    margin: 0;
    padding: 0.5rem 0.5rem 0;
  }

  .is-match .app-header .title {
    margin: 0;
    font-size: 1.25rem;
  }

  .is-match .app-logo {
    width: 1.75rem;
    height: 1.75rem;
  }
}

.app-nav {
  flex-wrap: nowrap;
}

@media (width < 480px) {
  .app-nav-icon {
    display: none;
  }
}
</style>
