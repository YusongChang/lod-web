// ============================================================
// 路由守衛 (Router Guards)
// 負責處理全域導航攔截、權限檢查與重新導向邏輯
// ============================================================

import type { Router } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useAdminAuthStore } from '@/stores/adminAuth'

export function setupRouterGuards(router: Router) {
  router.beforeEach((to, _from, next) => {
    const authStore = useAuthStore()
    const adminAuthStore = useAdminAuthStore()

    // --- 管理端 (Admin) 路由守衛 ---
    if (to.matched.some(record => record.meta.requiresAuth)) {
      if (!adminAuthStore.isLoggedIn) {
        next({ name: 'AdminLogin' })
        return
      }
    }

    // 已登入管理者訪問登入頁面，重導向至後台首頁
    if (to.name === 'AdminLogin' && adminAuthStore.isLoggedIn) {
      next({ path: '/supercek' })
      return
    }

    // --- 前台 (Student) 路由守衛 ---
    // 假設非後台路由且非首頁才需要檢查學員登入 (排除 Admin 相關路徑)
    const isAdminRoute = to.path.startsWith('/supercek')
    
    if (!isAdminRoute) {
      // 處理首頁邏輯：若已登入則跳轉至功能頁 (ClassPage)
      if (to.name === 'Home' && authStore.isLoggedIn) {
        next({
          name: 'ClassPage',
          params: { academicYear: authStore.academicYear }
        })
        return
      }

      // 處理其他需要登入權限的頁面：若未登入則導回首頁
      // 假設除了 Home 以外的頁面都需要登入
      if (to.name !== 'Home' && !authStore.isLoggedIn) {
        next({ name: 'Home' })
        return
      }
    }

    // 通過驗證
    next()
  })
}
