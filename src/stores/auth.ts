// ============================================================
// 認證狀態管理 (Auth Store)
// 負責學員登入/登出狀態、學年度判斷、Token 管理
// ============================================================

import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { AcademicYearType, UserInfo } from '@/types/auth'
import { heartbeatService } from '@/services/heartbeatService'
import { permissionService } from '@/services/studentService'
import { useSnackbarStore } from '@/stores/snackbar'
import router from '@/router'

export const useAuthStore = defineStore('auth', () => {
  // --- 狀態 ---
  const user = ref<UserInfo | null>(null)
  const token = ref<string>('')
  const userHid = ref<string>('')
  const academicYear = ref<AcademicYearType>('legacy')
  const isLoggedIn = ref(false)
  const favorites = ref<string>('[]')
  const branchName = ref<string>('')
  const userYears = ref<string[]>([])

  // --- 非響應式狀態 (不持久化) ---
  let heartbeatTimer: ReturnType<typeof setInterval> | null = null
  let permissionTimer: ReturnType<typeof setTimeout> | null = null
  let lastPermissionCheckTime = 0

  // --- 計算屬性 ---
  /** 是否為 115 學年度 */
  const isLegacy = computed(() => academicYear.value === 'legacy')
  /** 是否為新學年度 */
  const isModern = computed(() => academicYear.value === 'modern')
  /** 登入對話框標題 */
  const loginDialogTitle = computed(() =>
    academicYear.value === 'legacy' ? '115 學員登入' : '116 學員登入',
  )

  // --- 動作 ---
  /** 設定目前操作的學年度 */
  const setAcademicYear = (year: AcademicYearType) => {
    academicYear.value = year
  }

  /** 登入成功後設定使用者資訊 */
  const setUser = (info: UserInfo) => {
    userYears.value = [] // 每次登入前/時先清除 userYears 避免儲存舊資訊
    user.value = info
    isLoggedIn.value = true
    lastPermissionCheckTime = Date.now() // 初始化檢查時間，避免登入後第一個請求立即觸發重複檢查
    startHeartbeat()
    startPermissionTimer()
  }

  /** 設定 Token */
  const setToken = (newToken: string) => {
    token.value = newToken
  }

  /** 設定 User HID */
  const setUserHid = (hid: string) => {
    userHid.value = hid
  }

  const setFavorites = (favs: string) => {
    favorites.value = favs
  }

  /** 設定分校名稱 */
  const setBranchName = (name: string) => {
    branchName.value = name
  }

  /** 設定擁有的學年度 */
  const setUserYears = (years: string[]) => {
    userYears.value = years
  }

  /** 登出並清空狀態，並自動導向首頁 */
  const logout = () => {
    stopHeartbeat()
    stopPermissionTimer()
    lastPermissionCheckTime = 0
    user.value = null
    token.value = ''
    userHid.value = ''
    isLoggedIn.value = false
    favorites.value = '[]'
    academicYear.value = 'legacy'
    branchName.value = ''
    userYears.value = []
    router.push({ name: 'Home' })
  }

  /** 啟動心跳 */
  const startHeartbeat = () => {
    if (heartbeatTimer) return // 防止重複啟動
    if (!user.value?.account) return

    // 啟動時先發送一次
    heartbeatService.sendHeartbeat(user.value.account)

    // 每 5 分鐘發送一次 (300,000 ms)
    heartbeatTimer = setInterval(() => {
      if (user.value?.account) {
        heartbeatService.sendHeartbeat(user.value.account)
      }
    }, 300000)
  }

  /** 停止心跳 */
  const stopHeartbeat = () => {
    if (heartbeatTimer) {
      clearInterval(heartbeatTimer)
      heartbeatTimer = null
    }
  }

  /** 啟動權限檢查定時器 (10-20分鐘隨機) */
  const startPermissionTimer = () => {
    stopPermissionTimer()
    if (!isLoggedIn.value) return

    const delay = Math.floor(Math.random() * (1200000 - 600000 + 1)) + 600000
    permissionTimer = setTimeout(async () => {
      await checkPermission(true)
      startPermissionTimer()
    }, delay)
  }

  /** 停止權限檢查定時器 */
  const stopPermissionTimer = () => {
    if (permissionTimer) {
      clearTimeout(permissionTimer)
      permissionTimer = null
    }
  }

  /** 檢查權限狀態 */
  const checkPermission = async (force = false) => {
    if (!isLoggedIn.value || !user.value?.account) return

    const now = Date.now()
    if (!force && (now - lastPermissionCheckTime < 30000)) return

    lastPermissionCheckTime = now

    try {
      await permissionService.unifiedPrecheck(user.value.account, branchName.value)
    } catch (error: any) {
      const snackbarStore = useSnackbarStore()
      snackbarStore.showSnackbar(error.message || '您的權限已失效，請重新登入', {
        color: 'error',
        timeout: 5000
      })
      logout()
    }
  }

  return {
    // 狀態
    user,
    token,
    userHid,
    academicYear,
    isLoggedIn,
    favorites,
    branchName,
    userYears,
    // 計算屬性
    isLegacy,
    isModern,
    loginDialogTitle,
    // 動作
    setAcademicYear,
    setUser,
    setToken,
    setUserHid,
    setFavorites,
    setBranchName,
    setUserYears,
    logout,
    startHeartbeat,
    stopHeartbeat,
    checkPermission,
    startPermissionTimer,
    stopPermissionTimer
  }
}, {
  persist: true,
})
