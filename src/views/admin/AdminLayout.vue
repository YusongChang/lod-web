<template>
  <v-app>
    <v-navigation-drawer v-model="drawer" app>
      <v-list-item class="py-4">
        <v-list-item-title class="text-h6 text-center font-weight-bold">
          LOD Web 後台管理
        </v-list-item-title>
      </v-list-item>

      <v-divider></v-divider>

      <v-list nav>
        <v-list-item v-for="item in menuItems" :key="item.path" :to="item.path" :prepend-icon="item.icon"
          :title="item.title" color="primary" rounded="lg"></v-list-item>
      </v-list>
    </v-navigation-drawer>

    <v-app-bar elevation="0" border="b">
      <v-app-bar-nav-icon @click="drawer = !drawer"></v-app-bar-nav-icon>
      <v-toolbar-title></v-toolbar-title>
      <v-spacer></v-spacer>

      <div class="d-flex align-center mr-4">
        <v-icon size="large" class="mr-2">mdi-account-circle-outline</v-icon>
        <span class="text-subtitle-1 font-weight-medium">{{ adminAuthStore.username }}</span>
      </div>

      <v-btn icon color="error" title="登出" @click="logout" variant="text">
        <v-icon>mdi-logout</v-icon>
      </v-btn>
    </v-app-bar>

    <v-main class="bg-background">
      <router-view v-slot="{ Component }">
        <transition name="fade" mode="out-in">
          <component :is="Component" />
        </transition>
      </router-view>
    </v-main>
  </v-app>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAdminAuthStore } from '@/stores/adminAuth'

const router = useRouter()
const adminAuthStore = useAdminAuthStore()
const drawer = ref(true)

const menuItems = [
  // {
  //   title: '系統使用時段',
  //   icon: 'mdi-clock-time-four-outline',
  //   path: '/supercek/service-hours-manager'
  // },
  {
    title: '可使用分校',
    icon: 'mdi-school-outline',
    path: '/supercek/division-manager'
  },
  {
    title: '可使用帳號',
    icon: 'mdi-account-key-outline',
    path: '/supercek/account-manager'
  },
  {
    title: '黑名單管理',
    icon: 'mdi-account-lock-outline',
    path: '/supercek/blacklist-manager'
  },
  {
    title: '評量報表',
    icon: 'mdi-chart-gantt',
    path: '/supercek/evaluation-manager'
  },
  {
    title: '問卷管理',
    icon: 'mdi-note-edit-outline',
    path: '/supercek/questionnaire-manager'
  }
]

const logout = () => {
  adminAuthStore.logout()
  router.push('/supercek/login')
}
</script>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
