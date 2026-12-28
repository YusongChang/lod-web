<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useAppStore } from '@/stores/app'

const router = useRouter()
const authStore = useAuthStore()
const appStore = useAppStore()

// --- 計算屬性 ---
const displayName = computed(() => {
  const branch = authStore.branchName ? `${authStore.branchName}-` : ''
  const name = authStore.user?.name ?? '---'
  return `${branch}${name}`
})

// --- 事件處理 ---
const handleNavigate = (target: string) => {
  if (target === 'myCourses') {
    const academicYear = authStore.academicYear || 'legacy'
    router.push({ name: 'ClassPage', params: { academicYear } })
  } else if (target === 'courseArea') {
    router.push({ name: 'StudentArea' })
  }
}

const handleLogout = async () => {
  try {
    appStore.showLoading()
    authStore.logout()
  } finally {
    appStore.hideLoading()
  }
}
</script>

<template>
  <v-app-bar color="#fb8c00" flat density="comfortable">
    <v-spacer />

    <!-- 我的課程 -->
    <v-btn variant="flat" color="#fb8c00" class="nav-btn mx-1" @click="handleNavigate('myCourses')">
      <v-icon start>mdi-home</v-icon>
      <span class="d-none d-sm-inline">我的課程</span>
    </v-btn>

    <!-- 看課專區 -->
    <v-btn variant="flat" color="#fb8c00" class="nav-btn mx-1" @click="handleNavigate('courseArea')">
      <v-icon start>mdi-book-open-variant</v-icon>
      <span class="d-none d-sm-inline">看課專區</span>
    </v-btn>

    <!-- 使用者資訊 -->
    <div class="d-flex align-center mx-2">
      <v-icon class="mr-1">mdi-account-circle</v-icon>
      <span class="d-none d-md-inline user-name">
        {{ displayName }}
      </span>
    </div>

    <!-- 登出 -->
    <v-btn variant="flat" color="#fb8c00" class="nav-btn mx-1" @click="handleLogout">
      <v-icon start>mdi-logout</v-icon>
      <span class="d-none d-sm-inline">登出</span>
    </v-btn>
  </v-app-bar>
</template>

<style lang="scss" scoped>
.nav-btn {
  color: white !important;
  font-weight: 600;
  letter-spacing: 0.5px;
  text-transform: none;
}

.user-name {
  color: white;
  font-weight: 500;
  font-size: 14px;
}
</style>
