<script setup lang="ts">
import { ref, shallowRef } from 'vue'
import { useI18n } from 'vue-i18n'
import AboutLinks from '../components/AboutLinks.vue'
import ConfirmDialog from '../components/ConfirmDialog.vue'
import { selectLocale } from '../config/i18n'
import type { Locale } from '../config/locale'
import type { ThemePreference } from '../config/preferences'
import { setThemePreference, themePreference } from '../config/theme'
import { parseImportFile, serializeExport } from '../domain/transfer'
import type { AppData } from '../domain/types'
import { appStore, errorMessageKey } from '../services/app-state'
import { downloadTextFile } from '../services/download'

const { t, locale } = useI18n()

// Shallow: IndexedDB cannot store the proxies of a deep ref.
const pendingImport = shallowRef<AppData | null>(null)
const dataError = ref<string | undefined>(undefined)
const dataMessage = ref<string | undefined>(undefined)

function onLocaleChange(value: string): void {
  selectLocale(value as Locale)
}

function onThemeChange(value: string): void {
  setThemePreference(value as ThemePreference)
}

function exportData(): void {
  const now = new Date()
  const fileName = 'meeplescore-' + now.toISOString().slice(0, 10) + '.json'
  downloadTextFile(fileName, serializeExport(appStore.data.value, now))
  dataMessage.value = t('settings.exported')
}

// The file is checked before the user is asked to replace the saved data (FR-26).
async function onFileChosen(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) {
    return
  }
  dataError.value = undefined
  dataMessage.value = undefined
  try {
    pendingImport.value = parseImportFile(await file.text())
  } catch (error) {
    dataError.value = errorMessageKey(error)
  }
}

async function confirmImport(): Promise<void> {
  const data = pendingImport.value
  pendingImport.value = null
  if (!data) {
    return
  }
  try {
    await appStore.replaceAll(data)
    dataMessage.value = t('settings.imported')
  } catch (error) {
    dataError.value = errorMessageKey(error)
  }
}
</script>

<template>
  <section>
    <h2 class="title is-4">
      {{ t('settings.title') }}
    </h2>

    <div class="field">
      <label
        class="label"
        for="settings-language"
      >{{ t('settings.language') }}</label>
      <div class="select">
        <select
          id="settings-language"
          :value="locale"
          @change="onLocaleChange(($event.target as HTMLSelectElement).value)"
        >
          <option value="de">
            Deutsch
          </option>
          <option value="en">
            English
          </option>
        </select>
      </div>
    </div>

    <div class="field">
      <label
        class="label"
        for="settings-theme"
      >{{ t('settings.theme') }}</label>
      <div class="select">
        <select
          id="settings-theme"
          :value="themePreference"
          @change="onThemeChange(($event.target as HTMLSelectElement).value)"
        >
          <option value="system">
            {{ t('settings.themeSystem') }}
          </option>
          <option value="light">
            {{ t('settings.themeLight') }}
          </option>
          <option value="dark">
            {{ t('settings.themeDark') }}
          </option>
        </select>
      </div>
    </div>

    <h3 class="title is-5 mt-6">
      {{ t('settings.data') }}
    </h3>
    <p class="mb-4">
      {{ t('settings.dataHint') }}
    </p>
    <div class="buttons">
      <button
        type="button"
        class="button"
        @click="exportData"
      >
        {{ t('settings.export') }}
      </button>
    </div>
    <div class="file mt-3">
      <label class="file-label">
        <input
          class="file-input"
          type="file"
          accept="application/json,.json"
          @change="onFileChosen"
        >
        <span class="file-cta">
          <span class="file-label">{{ t('settings.importChoose') }}</span>
        </span>
      </label>
    </div>

    <p
      v-if="dataError"
      class="notification is-danger mt-4"
      role="alert"
    >
      {{ t(dataError) }}
    </p>
    <p
      v-if="dataMessage"
      class="notification is-success is-light mt-4"
      role="status"
    >
      {{ dataMessage }}
    </p>

    <AboutLinks />

    <ConfirmDialog
      v-if="pendingImport"
      :title="t('settings.importTitle')"
      :text="t('settings.importText')"
      :confirm-label="t('settings.importConfirm')"
      danger
      @confirm="confirmImport"
      @cancel="pendingImport = null"
    />
  </section>
</template>
