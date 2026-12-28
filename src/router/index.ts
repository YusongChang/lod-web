// ============================================================
// 路由配置 (Router Configuration)
// 通用化命名，不直接使用固定學年度數字
// ============================================================

import { createRouter, createWebHistory } from 'vue-router'
import type { RouteRecordRaw } from 'vue-router'

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    name: 'Home',
    component: () => import('@/views/Home.vue'),
  },
  {
    // 以 academicYear 參數區分學年度
    path: '/class/:academicYear',
    name: 'ClassPage',
    component: () => import('@/views/ClassPage.vue'),
    props: true,
  },
  {
    // 影片列表頁
    path: '/episode/:academicYear/:courseSeq/:subjectString',
    name: 'EpisodePage',
    component: () => import('@/views/EpisodePage.vue'),
    props: true,
  },
  {
    // 影片播放頁
    path: '/video/:academicYear/:courseSeq/:subjectString',
    name: 'VideoPlayPage',
    component: () => import('@/views/VideoPlayPage.vue'),
    props: true,
  },
  {
    // 課程問卷
    path: '/questionnaire',
    name: 'QuestionnairePage',
    component: () => import('@/views/QuestionnairePage.vue'),
  },
  {
    // 看課專區
    path: '/student-area',
    name: 'StudentArea',
    component: () => import('@/views/StudentArea.vue'),
  },
  {
    // 管理者登入
    path: '/supercek/login',
    name: 'AdminLogin',
    component: () => import('@/views/admin/Login.vue'),
  },
  {
    // 後台管理布局
    path: '/supercek',
    component: () => import('@/views/admin/AdminLayout.vue'),
    meta: { requiresAuth: true },
    children: [
      {
        path: '',
        redirect: '/supercek/division-manager',
      },
      {
        path: 'service-hours-manager',
        name: 'ServiceHoursManager',
        component: () => import('@/views/admin/ServiceHoursManager.vue'),
      },
      {
        path: 'division-manager',
        name: 'DivisionManager',
        component: () => import('@/views/admin/DivisionManager.vue'),
      },
      {
        path: 'blacklist-manager',
        name: 'BlackListManager',
        component: () => import('@/views/admin/BlackListManager.vue'),
      },
      {
        path: 'account-manager',
        name: 'AccountManager',
        component: () => import('@/views/admin/AccountManager.vue'),
      },
      {
        path: 'evaluation-manager',
        name: 'EvaluationManager',
        component: () => import('@/views/admin/EvaluationManager.vue'),
      },
      {
        path: 'questionnaire-manager',
        name: 'QuestionnaireManager',
        component: () => import('@/views/admin/QuestionnaireManager.vue'),
      },
    ],
  },
  {
    // 404 重導
    path: '/:pathMatch(.*)*',
    redirect: '/',
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

export default router
