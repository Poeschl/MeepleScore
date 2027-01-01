import { createApp } from 'vue'
import App from './App.vue'
import { i18n } from './config/i18n'
import { setupLogging } from './config/logging'
import { startTheme } from './config/theme'
import './assets/main.scss'

setupLogging()
startTheme()

createApp(App).use(i18n).mount('#app')
