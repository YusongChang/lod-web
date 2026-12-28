// ============================================================
// Vuetify 插件配置 (Vuetify Plugin)
// ============================================================

import 'vuetify/styles'
import '@mdi/font/css/materialdesignicons.css'
import { createVuetify } from 'vuetify'
import * as labsComponents from 'vuetify/labs/components'
import { zhHant } from 'vuetify/locale'

const vuetify = createVuetify({
  components: {
    ...labsComponents,
  },
  locale: {
    locale: 'zhHant',
    messages: { zhHant },
  },
  date: {
  },
  // components and directives are now automatically imported by vite-plugin-vuetify
  theme: {
    defaultTheme: 'light',
    themes: {
      light: {
        dark: false,
        colors: {
          background: '#f5f5f5',
          surface: '#ffffff',
          'surface-light': '#fafafa',
          primary: '#1565c0',
          'primary-darken-1': '#0d47a1',
          secondary: '#fb8c00',
          accent: '#00bcd4',
          error: '#c62828',
          info: '#1565c0',
          success: '#2e7d32',
          warning: '#f9a825',
        },
      },
      dark: {
        dark: true,
        colors: {
          background: '#121212',
          surface: '#1e1e2f',
          'surface-light': '#2a2a3d',
          primary: '#1565c0',
          'primary-darken-1': '#0d47a1',
          secondary: '#ff8f00',
          accent: '#00bcd4',
          error: '#c62828',
          info: '#1565c0',
          success: '#2e7d32',
          warning: '#f9a825',
        },
      },
    },
  },
  defaults: {
    VBtn: {
      rounded: 'lg',
      elevation: 0,
    },
    VCard: {
      rounded: 'lg',
      elevation: 2,
    },
    VTextField: {
      variant: 'outlined',
      density: 'comfortable',
    },
    VDialog: {
      maxWidth: 520,
    },
  },
})

export default vuetify
