// ============================================================
// 應用程式入口 (Main Entry)
// ============================================================

import { createApp } from 'vue'
import { createPinia } from 'pinia'
import piniaPersistedstate from 'pinia-plugin-persistedstate'
import vuetify from './plugins/vuetify'
import router from './router'
import App from './App.vue'
import { setupRouterGuards } from './router/guards'

// 全域樣式
import './styles/main.scss'

const app = createApp(App)

const pinia = createPinia()
pinia.use(piniaPersistedstate)
app.use(pinia)
app.use(vuetify)

// 啟用路由守衛
setupRouterGuards(router)
app.use(router)

app.mount('#app')
