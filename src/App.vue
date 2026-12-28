<template>
  <v-app>
    <!-- 全域 Loading 覆蓋層 -->
    <v-overlay v-model="appStore.isLoading" class="d-flex align-center justify-center" persistent scrim="black">
      <v-progress-circular indeterminate size="64" width="6" color="secondary" />
    </v-overlay>

    <!-- 主要內容 -->
    <v-main>
      <router-view />
    </v-main>

    <!-- 全域 Snackbar -->
    <v-snackbar
      v-model="snackbarStore.show"
      location="top center"
      :timeout="snackbarStore.timeout"
      :color="snackbarStore.color"
      :variant="snackbarStore.variant"
      :prepend-icon="snackbarStore.icon"
    >
      {{ snackbarStore.message }}
    </v-snackbar>
  </v-app>
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import { useAppStore } from '@/stores/app'
import { useSnackbarStore } from '@/stores/snackbar'
import { useAuthStore } from '@/stores/auth'

const appStore = useAppStore()
const snackbarStore = useSnackbarStore()
const authStore = useAuthStore()

onMounted(() => {
  // 如果已登入，啟動心跳 (處理頁面重新載入的情況)
  if (authStore.isLoggedIn) {
    authStore.startHeartbeat()
  }
})
</script>

<style lang="scss">
.v-application {
  font-family: $font-family-primary !important;
}
</style>
