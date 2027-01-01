<script setup lang="ts">
import { faGithub, faMastodon } from '@fortawesome/free-brands-svg-icons'
import { faGlobe } from '@fortawesome/free-solid-svg-icons'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()

const links = [
  { href: 'https://poeschl.xyz', label: 'about.website', icon: faGlobe },
  { href: 'https://chaos.social/@Mr_Poeschl', label: 'about.mastodon', icon: faMastodon },
  { href: 'https://github.com/Poeschl/MeepleScore', label: 'about.source', icon: faGithub },
]
</script>

<template>
  <footer class="about-links mt-6 pt-3">
    <a
      v-for="link in links"
      :key="link.href"
      class="button is-text"
      :href="link.href"
      target="_blank"
      rel="noopener"
      :title="t(link.label)"
      :aria-label="t(link.label)"
    >
      <span class="icon">
        <FontAwesomeIcon
          :icon="link.icon"
          class="fa-xl"
        />
      </span>
    </a>
  </footer>
</template>

<style scoped>
.about-links {
  display: flex;
  justify-content: center;
  gap: 0.5rem;
  border-top: 1px solid var(--bulma-border);
}

.about-links .button {
  min-width: 44px;
  min-height: 44px;
}
</style>
