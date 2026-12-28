// ============================================================
// 管理端認證狀態管理 (Admin Auth Store)
// 負責管理者登入狀態、權限 Token
// ============================================================

import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export const useAdminAuthStore = defineStore('adminAuth', () => {
  // --- 狀態 ---
  const token = ref('')
  const account = ref('')
  const username = ref('')

  // --- 計算屬性 ---
  const isLoggedIn = computed(() => !!token.value)

  // --- 動作 ---
  /** 登入成功後設定資訊 */
  function login(data: { account: string; username: string; token: string }) {
    account.value = data.account
    username.value = data.username
    token.value = data.token
  }

  /** 登出並清空狀態 */
  function logout() {
    token.value = ''
    account.value = ''
    username.value = ''
  }

  return {
    // 狀態
    token,
    account,
    username,
    // 計算屬性
    isLoggedIn,
    // 動作
    login,
    logout
  }
}, {
  persist: {
    key: 'lod_admin_auth',
    storage: sessionStorage, // 使用 sessionStorage 保持分頁隔離與安全性
  }
})
