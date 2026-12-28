// ============================================================
// 應用程式狀態管理 (App Store)
// 負責全域 Loading
// ============================================================

import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useAppStore = defineStore('app', () => {

  // --- UI 狀態 ---
  const isLoading = ref(false)

  const showLoading = () => {
    isLoading.value = true
  }

  const hideLoading = () => {
    isLoading.value = false
  }

  return {
    isLoading,
    showLoading,
    hideLoading
  }
})
