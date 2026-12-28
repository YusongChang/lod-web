// ============================================================
// API 基礎配置 (Base URL & Axios Instances)
// ============================================================

import axios, { type AxiosInstance } from 'axios'
import { useAuthStore } from '@/stores/auth'
import { useSnackbarStore } from '@/stores/snackbar'

// --- 115 學年度 API 位址 (Legacy) ---
/** 智基 API */
const TEKOM_BASE_URL = 'https://box.tekom.com.tw'
/** 鉅銳舊E化轉換 API */
const JURUI_CONVERT_URL = 'https://115api.aivod.com.tw/old2new'
/** 新學年度鉅銳API (Modern) */
const MODERN_BASE_URL = 'https://cek.aivod.com.tw'
const MODERN_API = `${MODERN_BASE_URL}/backend/api`
const TRADITIONAL_API = `${MODERN_BASE_URL}/115_api`
const TRADITIONAL_NEW_API = `${MODERN_BASE_URL}/116_api`
const TRAIN_API = 'https://trainapi.aivod.com.tw:5431/api'
// ============================================================
// Axios 實例建立與攔截器配置
// ============================================================

/**
 * 權限檢查攔截器
 * 在請求發出前主動觸發權限預檢 (排除預檢 API 自身以避免無限遞迴)
 */
const setupPermissionInterceptor = (client: AxiosInstance) => {
  client.interceptors.request.use(async (config) => {
    if (config.url?.includes('unified_login_precheck.php')) {
      return config
    }

    const authStore = useAuthStore()
    if (authStore.isLoggedIn) {
      await authStore.checkPermission()
    }
    return config
  })
}

/**
 * 智基 SOAP/XML API 實例
 */
const createTekomClient = (): AxiosInstance => {
  const client = axios.create({
    baseURL: `${TEKOM_BASE_URL}/`,
    timeout: 60000,
  })
  client.interceptors.response.use(
    (response) => response,
    (error) => {
      console.error('[智基 API] 連線失敗:', error.message)
      return Promise.reject(error)
    },
  )
  return client
}

/**
 * 鉅銳舊E化轉換 API 實例
 */
const createJuruiConvertClient = (): AxiosInstance => {
  const client = axios.create({
    baseURL: `${JURUI_CONVERT_URL}/`,
    timeout: 60000,
  })
  client.interceptors.response.use(
    (response) => response,
    (error) => {
      console.error('[鉅銳舊E化轉換 API] 連線失敗:', error.message)
      return Promise.reject(error)
    },
  )
  return client
}

/**
 * 新學年度鉅銳 API 實例
 */
const createModernClient = (): AxiosInstance => {
  const client = axios.create({
    baseURL: `${MODERN_API}/`,
    timeout: 60000,
    headers: {
      'Content-Type': 'application/json',
    }
  })

  // 請求攔截器：自動注入 Token
  client.interceptors.request.use((config) => {
    const authStore = useAuthStore()
    if (authStore.token) {
      config.headers.Authorization = `Bearer ${authStore.token}`
    }
    return config
  })
  client.interceptors.response.use(
    (response) => response,
    (error) => {
      if (error.response && error.response.status === 401) {
        const authStore = useAuthStore()
        authStore.logout()
        const snackbarStore = useSnackbarStore()
        snackbarStore.showSnackbar('帳號已在其他裝置登入。', {
          color: 'error',
          timeout: 3000,
        })
      }
      console.error('[鉅銳新學年度 API] 連線失敗:', error.message)
      return Promise.reject(error)
    },
  )
  return client
}

/**
 * 鉅銳 115 學年度 API 實例
 */
const createTraditionalClient = (): AxiosInstance => {
  const client = axios.create({
    baseURL: `${TRADITIONAL_API}/`,
    timeout: 60000,
    headers: {
      'Content-Type': 'application/json',
    }
  })

  client.interceptors.request.use((config) => {
    return config
  })
  client.interceptors.response.use(
    (response) => response,
    (error) => {
      console.error('[鉅銳115學年度 API] 連線失敗:', error.message)
      return Promise.reject(error)
    },
  )
  return client
}

/**
 * 鉅銳 新學年度 API 實例
 */
const createTraditionalNewClient = (): AxiosInstance => {
  const client = axios.create({
    baseURL: `${TRADITIONAL_NEW_API}/`,
    timeout: 60000,
    headers: {
      'Content-Type': 'application/json',
    }
  })

  client.interceptors.request.use((config) => {
    return config
  })
  client.interceptors.response.use(
    (response) => response,
    (error) => {
      console.error('[鉅銳116學年度 API] 連線失敗:', error.message)
      return Promise.reject(error)
    },
  )
  return client
}

/**
 * 訓練/問卷 API 實例
 */
const createTrainClient = (): AxiosInstance => {
  const client = axios.create({
    baseURL: `${TRAIN_API}/`,
    timeout: 60000,
    headers: {
      'Content-Type': 'application/json',
    }
  })

  client.interceptors.request.use((config) => {
    return config
  })
  client.interceptors.response.use(
    (response) => response,
    (error) => {
      console.error('[Train API] 連線失敗:', error.message)
      return Promise.reject(error)
    },
  )
  return client
}

// --- 單例實例匯出 ---
export const tekomClient = createTekomClient()
setupPermissionInterceptor(tekomClient)

export const juruiConvertClient = createJuruiConvertClient()
setupPermissionInterceptor(juruiConvertClient)

export const modernClient = createModernClient()
setupPermissionInterceptor(modernClient)

export const traditionalClient = createTraditionalClient()
setupPermissionInterceptor(traditionalClient)

export const traditionalNewClient = createTraditionalNewClient()
setupPermissionInterceptor(traditionalNewClient)

export const trainClient = createTrainClient()
setupPermissionInterceptor(trainClient)