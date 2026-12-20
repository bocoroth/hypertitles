import { createApp } from 'vue'
import { createPinia } from 'pinia'
import { createI18n } from 'vue-i18n'
import piniaPluginPersistedstate from 'pinia-plugin-persistedstate'
import './style.css'
import OpenVue from 'openvue/config'
import Lara from '@openvue/themes/lara'

import App from '@/App.vue'

// import translations
import es from '@/locales/es.json'
import en from '@/locales/en.json'

// configure i18n
const i18n = createI18n({
  locale: 'en',
  fallbackLocale: 'en',
  messages: { es, en }
})

const pinia = createPinia()
const app = createApp(App)

pinia.use(piniaPluginPersistedstate)
app.use(pinia)
app.use(i18n)
app.use(OpenVue, {
  theme: {
    preset: Lara,
    options: {
      darkModeSelector: '.app-container'
    }
  }
})

app.mount('#app')
