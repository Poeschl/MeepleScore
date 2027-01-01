<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { selectLocale } from '../config/i18n'
import type { Locale } from '../config/locale'
import { setThemePreference, themePreference } from '../config/theme'
import type { ThemePreference } from '../config/preferences'

const { t, locale } = useI18n()

function onLocaleChange(value: string): void {
  selectLocale(value as Locale)
}

function onThemeChange(value: string): void {
  setThemePreference(value as ThemePreference)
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
  </section>
</template>
