import { createApp } from 'vue'
import App from './App.vue'
import { i18n } from './config/i18n'
import { setupLogging } from './config/logging'
import './assets/main.scss'

setupLogging()

createApp(App).use(i18n).mount('#app')
