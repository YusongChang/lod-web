import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useSnackbarStore = defineStore('snackbar', () => {
  const show = ref(false)
  const message = ref('')
  const color = ref('error')
  const timeout = ref(2000)
  const variant = ref<'flat' | 'text' | 'elevated' | 'tonal' | 'outlined' | 'plain'>('tonal')
  const icon = ref('mdi-alert-circle-outline')

  const showSnackbar = (
    msg: string,
    optionsOrColor?: string | {
      color?: string
      timeout?: number
      variant?: 'flat' | 'text' | 'elevated' | 'tonal' | 'outlined' | 'plain'
      icon?: string
    }
  ) => {
    // 重設預設值，避免前一次調用的狀態殘留
    color.value = 'error'
    timeout.value = 2000
    variant.value = 'tonal'
    icon.value = 'mdi-alert-circle-outline'

    message.value = msg

    if (typeof optionsOrColor === 'string') {
      color.value = optionsOrColor
      // 根據顏色自動切換圖標 (選配，可以增加體驗)
      if (optionsOrColor === 'success') icon.value = 'mdi-check-circle-outline'
      if (optionsOrColor === 'warning') icon.value = 'mdi-alert-outline'
    } else if (optionsOrColor) {
      if (optionsOrColor.color) color.value = optionsOrColor.color
      if (optionsOrColor.timeout) timeout.value = optionsOrColor.timeout
      if (optionsOrColor.variant) variant.value = optionsOrColor.variant
      if (optionsOrColor.icon) icon.value = optionsOrColor.icon
    }

    show.value = true
  }

  const hideSnackbar = () => {
    show.value = false
  }

  return {
    show,
    message,
    color,
    timeout,
    variant,
    icon,
    showSnackbar,
    hideSnackbar
  }
})
