<template>
  <div class="student-area-page">
    <NavBar @navigate="handleNavigate" />
    <v-container class="student-area-container py-6" fluid>
      <v-row justify="center">
        <v-col cols="12" lg="10">
          <v-card elevation="2" class="rounded-lg overflow-hidden">
            <v-tabs v-model="currentTab" bg-color="#f5f5f5" color="primary" show-arrows>
              <v-tab value="history" class="font-weight-bold">
                <v-icon start>mdi-history</v-icon> 看課紀錄
              </v-tab>
              <v-tab value="favorite" class="font-weight-bold">
                <v-icon start>mdi-heart</v-icon> 收藏課程
              </v-tab>
              <v-tab v-if="authStore.isModern" value="quizHistory" class="font-weight-bold">
                <v-icon start>mdi-clipboard-check</v-icon> 測驗紀錄
              </v-tab>
              <!-- <v-tab value="evaluation" class="font-weight-bold">
                <v-icon start>mdi-star</v-icon> 課程評價
              </v-tab> -->
              <!-- <v-tab value="rating" class="font-weight-bold">
                <v-icon start>mdi-head-lightbulb-outline</v-icon> 理解度評分
              </v-tab> -->
            </v-tabs>

            <v-divider></v-divider>

            <v-window v-model="currentTab" class="pa-4 bg-white min-h-[500px]">

              <!-- 1. 看課紀錄 -->
              <v-window-item value="history">
                <div class="d-flex flex-column flex-md-row align-md-center justify-space-between mb-4 gap-4">
                  <div class="text-h6 font-weight-bold text-grey-darken-3 shrink-0">收視過的影片</div>
                  <div class="d-flex align-center gap-2 flex-grow-1 flex-wrap flex-sm-nowrap justify-end">
                    <v-date-input v-model="dateRange" label="時間範圍" multiple="range" density="compact" hide-details
                      variant="outlined" style="max-width: 350px; min-width: 260px;" class="flex-grow-1"></v-date-input>
                    <div class="d-flex gap-2">
                      <v-btn color="" variant="flat" @click="resetDateRange"
                        :disabled="!dateRange || dateRange.length === 0" height="40" class="px-4">
                        重設
                      </v-btn>
                      <v-btn color="primary" variant="flat" @click="fetchWatchHistory" :loading="loading"
                        :disabled="!dateRange || dateRange.length === 0" height="40" class="px-4">
                        <v-icon start>mdi-magnify</v-icon> 搜尋
                      </v-btn>
                    </div>
                  </div>
                </div>

                <div v-if="historyList[0]?.total_count > 0 && !loading"
                  class="text-body-2 text-grey-darken-1 mb-4 bg-grey-lighten-4 pa-2 rounded d-inline-block">
                  <v-icon size="small" color="grey-darken-1" class="me-1">mdi-information-outline</v-icon>
                  {{ dateRangeDisplay }}
                </div>

                <div v-if="loading" class="d-flex flex-column align-center justify-center py-12">
                  <v-progress-circular indeterminate color="primary" size="48" width="4"
                    class="mb-3"></v-progress-circular>
                  <div class="text-grey-darken-1 font-weight-medium">載入資料中...</div>
                </div>

                <v-alert v-else-if="historyList[0]?.total_count === 0" icon="mdi-alert-circle-outline" type="info"
                  variant="tonal" class="mb-4">
                  暫無資料
                </v-alert>

                <v-expansion-panels v-else variant="accordion" class="mb-4">
                  <v-expansion-panel
                    v-for="(item, idx) in pagedHistory"
                    :key="idx"
                    class="history-panel"
                    :class="{ 'history-panel--expired': isItemExpired(item) }"
                  >
                    <v-expansion-panel-title
                      class="py-2"
                      :readonly="isItemExpired(item)"
                      @click="playVideo(item)"
                    >
                      <div
                        class="d-flex flex-column flex-sm-row justify-space-between w-100 align-sm-center pe-4 gap-2">
                        <div class="d-flex align-center ga-2 min-w-0">
                          <v-chip
                            v-if="isItemExpired(item)"
                            size="small"
                            color="error"
                            variant="flat"
                            label
                            class="font-weight-bold shrink-0"
                          >
                            已過期
                          </v-chip>
                          <div class="font-weight-medium text-truncate" style="max-width: 400px;" :title="item.courName">
                            {{ item.courName }}
                          </div>
                        </div>
                        <div class="d-flex align-center gap-4 text-body-2 text-grey-darken-2 shrink-0">
                          <span class="progress-chip bg-blue-lighten-5 text-blue-darken-2 px-2 py-1 rounded">
                            進度 {{ calculateProgress(item.timeCode, item.duration) }} %
                          </span>
                          <span>{{ item.updated_date }} {{ item.updated_time }}</span>
                        </div>
                      </div>
                    </v-expansion-panel-title>
                  </v-expansion-panel>
                </v-expansion-panels>

                <div class="d-flex justify-center" v-if="historyTotalPages > 1">
                  <v-pagination v-model="historyPage" :length="historyTotalPages" :total-visible="7"
                    rounded="circle"></v-pagination>
                </div>
              </v-window-item>

              <!-- 2. 收藏課程 -->
              <v-window-item value="favorite">
                <div class="text-h6 font-weight-bold mb-4 text-grey-darken-3 d-flex align-center">
                  收藏的課程 <v-icon color="pink" class="ml-2">mdi-heart</v-icon>
                </div>

                <v-alert v-if="favoriteList.length === 0 && !loading" icon="mdi-alert-circle-outline" type="info"
                  variant="tonal" class="mb-4">
                  暫無資料
                </v-alert>

                <div v-else-if="loading" class="d-flex flex-column align-center justify-center py-12">
                  <v-progress-circular indeterminate color="primary" size="48" width="4"
                    class="mb-3"></v-progress-circular>
                  <div class="text-grey-darken-1 font-weight-medium">載入資料中...</div>
                </div>

                <v-expansion-panels v-else variant="accordion" class="mb-4">
                  <v-expansion-panel
                    v-for="(item, idx) in pagedFavorites"
                    :key="idx"
                    class="history-panel"
                    :class="{ 'history-panel--expired': isItemExpired(item) }"
                  >
                    <v-expansion-panel-title
                      class="py-2"
                      :readonly="isItemExpired(item)"
                      @click="playVideo(item)"
                    >
                      <div
                        class="d-flex flex-column flex-sm-row justify-space-between w-100 align-sm-center pe-4 gap-2">
                        <div class="d-flex align-center ga-2 min-w-0">
                          <v-chip
                            v-if="isItemExpired(item)"
                            size="small"
                            color="error"
                            variant="flat"
                            label
                            class="font-weight-bold shrink-0"
                          >
                            已過期
                          </v-chip>
                          <div class="font-weight-medium text-truncate" style="max-width: 400px;" :title="item.courName">
                            {{ item.courName }}
                          </div>
                        </div>
                        <div class="d-flex align-center gap-4 text-body-2 text-grey-darken-2 shrink-0">
                          <span class="progress-chip bg-blue-lighten-5 text-blue-darken-2 px-2 py-1 rounded">
                            進度 {{ calculateProgress(item.timeCode, item.duration) }} %
                          </span>
                        </div>
                      </div>
                    </v-expansion-panel-title>
                  </v-expansion-panel>
                </v-expansion-panels>

                <div class="d-flex justify-center" v-if="favoriteTotalPages > 1">
                  <v-pagination v-model="favoritePage" :length="favoriteTotalPages" :total-visible="7"
                    rounded="circle"></v-pagination>
                </div>
              </v-window-item>

              <!-- 4. 測驗紀錄 -->
              <v-window-item value="quizHistory">
                <div class="text-h6 font-weight-bold mb-4 text-grey-darken-3 d-flex align-center">
                  隨堂測驗紀錄 <v-icon color="orange" class="ml-2">mdi-clipboard-check</v-icon>
                </div>

                <v-alert v-if="quizHistoryList.length === 0 && !quizHistoryLoading" icon="mdi-alert-circle-outline"
                  type="info" variant="tonal" class="mb-4">
                  暫無測驗紀錄
                </v-alert>

                <div v-else-if="quizHistoryLoading" class="d-flex flex-column align-center justify-center py-12">
                  <v-progress-circular indeterminate color="primary" size="48" width="4"
                    class="mb-3"></v-progress-circular>
                  <div class="text-grey-darken-1 font-weight-medium">載入資料中...</div>
                </div>

                <!-- 桌面版表格 -->
                <v-table v-else-if="pagedQuizHistory.length > 0" class="quiz-history-table d-none d-md-block">
                  <thead>
                    <tr>
                      <th class="text-left" style="width: 20%">測驗日期</th>
                      <th class="text-left" style="width: 50%">影片名稱</th>
                      <th class="text-left" style="width: 15%">成績</th>
                      <th class="text-left" style="width: 15%">操作</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="item in pagedQuizHistory" :key="item.id">
                      <td>{{ formatQuizDate(item.created_at) }}</td>
                      <td class="text-truncate" style="max-width: 300px;">{{ getCourseName(item.video_name) }}</td>
                      <td>
                        <span :class="getScoreClass(item.score)" class="font-weight-bold">
                          {{ item.score }}分
                        </span>
                      </td>
                      <td>
                        <v-btn variant="outlined" color="orange" size="small" @click="openQuizDetail(item)">
                          詳情
                        </v-btn>
                      </td>
                    </tr>
                  </tbody>
                </v-table>

                <!-- 手機版卡片 -->
                <div v-if="pagedQuizHistory.length > 0" class="d-md-none">
                  <v-card v-for="item in pagedQuizHistory" :key="'m-' + item.id" variant="outlined"
                    class="mb-3 quiz-history-card">
                    <v-card-text class="pa-3">
                      <div class="d-flex justify-space-between align-start">
                        <div class="flex-grow-1 mr-3">
                          <div class="font-weight-medium text-body-2 mb-1 text-truncate" style="max-width: 220px;">
                            {{ getCourseName(item.video_name) }}
                          </div>
                          <div class="text-caption text-grey">{{ formatQuizDate(item.created_at) }}</div>
                        </div>
                        <span :class="getScoreClass(item.score)" class="font-weight-bold text-h6">
                          {{ item.score }}分
                        </span>
                      </div>
                      <div class="d-flex justify-end mt-2">
                        <v-btn variant="outlined" color="orange" size="small" @click="openQuizDetail(item)">
                          查看詳情
                        </v-btn>
                      </div>
                    </v-card-text>
                  </v-card>
                </div>

                <div class="d-flex justify-center" v-if="quizHistoryTotalPages > 1">
                  <v-pagination v-model="quizHistoryPage" :length="quizHistoryTotalPages" :total-visible="7"
                    rounded="circle"></v-pagination>
                </div>
              </v-window-item>

              <!-- 測驗詳情 Dialog -->
              <v-dialog v-model="quizDetailDialog" max-width="750" scrollable>
                <v-card class="quiz-detail-dialog">
                  <v-card-title class="d-flex align-center justify-space-between pa-4">
                    <span class="text-h6 font-weight-bold">{{ quizDetailTitle }}</span>
                    <v-btn icon variant="text" size="small" @click="quizDetailDialog = false">
                      <v-icon>mdi-close</v-icon>
                    </v-btn>
                  </v-card-title>
                  <v-divider></v-divider>
                  <v-card-text class="pa-4">
                    <!-- 載入中 -->
                    <div v-if="quizDetailLoading" class="d-flex flex-column align-center justify-center py-8">
                      <v-progress-circular indeterminate color="primary" size="40" width="3"
                        class="mb-3"></v-progress-circular>
                      <div class="text-grey-darken-1">載入詳情中...</div>
                    </div>

                    <template v-else-if="selectedQuizDetail">
                      <!-- 標頭資訊 -->
                      <div class="dialog-header-info mb-4">
                        <div class="d-flex justify-space-between align-center flex-wrap ga-2">
                          <div class="text-body-1 text-grey-darken-2">
                            測驗時間：<strong>{{ formatQuizDate(selectedQuizDate) }}</strong>
                            <span class="mx-1">|</span>
                            得分：<strong>{{ selectedQuizDetail.score }}分</strong>
                          </div>
                        </div>
                      </div>

                      <!-- 題目列表 -->
                      <div class="question-list">
                        <div v-for="(q, qIndex) in selectedQuizDetail.data" :key="qIndex" class="question-block"
                          :class="isCorrect(q) ? 'block-correct' : 'block-wrong'">
                          <!-- 題號與結果 -->
                          <div class="question-header">
                            <span>第 {{ qIndex + 1 }} 題</span>
                            <v-chip :color="isCorrect(q) ? 'success' : 'error'" size="small" variant="flat" label>
                              <v-icon start size="small">
                                {{ isCorrect(q) ? 'mdi-check-circle' : 'mdi-close-circle' }}
                              </v-icon>
                              {{ isCorrect(q) ? '正確' : '錯誤' }}
                            </v-chip>
                          </div>

                          <!-- 題目文字 -->
                          <div class="question-text">
                            {{ q.Question }}
                          </div>

                          <!-- 選項列表 -->
                          <div class="options-list">
                            <div v-for="opt in q.Options" :key="opt.id" class="option-item"
                              :class="getOptionClass(q, opt)">
                              <span class="option-icon">
                                <v-icon v-if="opt.is_answer" size="small" color="green">mdi-check-circle</v-icon>
                                <v-icon v-else-if="q.Student_answer === opt.id && !opt.is_answer" size="small"
                                  color="red">mdi-close-circle</v-icon>
                                <v-icon v-else size="small" color="grey-lighten-1">mdi-circle-outline</v-icon>
                              </span>
                              <span class="option-label">({{ opt.id }})</span>
                              <span class="option-content">{{ opt.text }}</span>
                            </div>
                          </div>

                          <!-- 答案解析 -->
                          <v-alert v-if="getSelectedOptionReason(q)" :type="isCorrect(q) ? 'success' : 'error'"
                            variant="tonal" density="compact" class="mt-3" :closable="false">
                            <span class="font-weight-bold">{{ isCorrect(q) ? '正確原因：' : '錯誤原因：' }}</span>
                            {{ getSelectedOptionReason(q) }}
                          </v-alert>
                        </div>
                      </div>
                    </template>
                  </v-card-text>
                </v-card>
              </v-dialog>


              <!-- 3. 課程評價 -->
              <v-window-item value="evaluation">
                <div class="text-h6 font-weight-bold mb-4 text-grey-darken-3 d-flex align-center">
                  課程評價
                </div>

                <v-alert v-if="evaluationList.length === 0 && !loading" icon="mdi-alert-circle-outline" type="info"
                  variant="tonal" class="mb-4">
                  暫無資料
                </v-alert>

                <div v-else-if="loading" class="d-flex flex-column align-center justify-center py-12">
                  <v-progress-circular indeterminate color="primary" size="48" width="4"
                    class="mb-3"></v-progress-circular>
                  <div class="text-grey-darken-1 font-weight-medium">載入資料中...</div>
                </div>

                <v-expansion-panels v-else variant="accordion" class="mb-4">
                  <v-expansion-panel v-for="(item, idx) in pagedEvaluations" :key="idx" class="history-panel">
                    <v-expansion-panel-title class="py-2">
                      <div
                        class="d-flex flex-column flex-sm-row justify-space-between w-100 align-sm-center pe-4 gap-2">
                        <div class="font-weight-medium text-truncate" style="max-width: 400px;" :title="item.courName">
                          {{ item.courName }}
                        </div>
                        <div class="d-flex align-center gap-4 text-body-2 text-grey-darken-2 shrink-0">
                          <span
                            class="progress-chip bg-amber-lighten-5 text-amber-darken-2 px-2 py-1 rounded d-flex align-center">
                            <v-icon color="amber-darken-2" start size="small" class="me-1">mdi-star</v-icon>
                            評價 {{ item.evaluation }} 顆星
                          </span>
                          <span>{{ item.updated_at }}</span>
                        </div>
                      </div>
                    </v-expansion-panel-title>
                  </v-expansion-panel>
                </v-expansion-panels>

                <div class="d-flex justify-center" v-if="evaluationTotalPages > 1">
                  <v-pagination v-model="evaluationPage" :length="evaluationTotalPages" :total-visible="7"
                    rounded="circle"></v-pagination>
                </div>
              </v-window-item>

              <!-- 5. 理解度評分 -->
              <v-window-item value="rating">
                <div class="text-h6 font-weight-bold mb-4 text-grey-darken-3 d-flex align-center">
                  理解度評分
                </div>

                <v-alert v-if="ratingList.length === 0 && !loading" icon="mdi-alert-circle-outline" type="info"
                  variant="tonal" class="mb-4">
                  暫無資料
                </v-alert>

                <div v-else-if="loading" class="d-flex flex-column align-center justify-center py-12">
                  <v-progress-circular indeterminate color="primary" size="48" width="4"
                    class="mb-3"></v-progress-circular>
                  <div class="text-grey-darken-1 font-weight-medium">載入資料中...</div>
                </div>

                <v-expansion-panels v-else variant="accordion" class="mb-4">
                  <v-expansion-panel v-for="(item, idx) in pagedRatings" :key="idx" class="history-panel">
                    <v-expansion-panel-title class="py-2">
                      <div
                        class="d-flex flex-column flex-sm-row justify-space-between w-100 align-sm-center pe-4 gap-2">
                        <div class="font-weight-medium text-truncate" style="max-width: 400px;" :title="item.courName">
                          {{ item.courName }}
                        </div>
                        <div class="d-flex align-center gap-4 text-body-2 text-grey-darken-2 shrink-0">
                          <span class="progress-chip bg-blue-lighten-5 text-blue-darken-2 px-2 py-1 rounded">
                            理解度 {{ item.rating }} %
                          </span>
                          <span>{{ item.updated_at }}</span>
                        </div>
                      </div>
                    </v-expansion-panel-title>
                  </v-expansion-panel>
                </v-expansion-panels>

                <div class="d-flex justify-center" v-if="ratingTotalPages > 1">
                  <v-pagination v-model="ratingPage" :length="ratingTotalPages" :total-visible="7"
                    rounded="circle"></v-pagination>
                </div>
              </v-window-item>

            </v-window>
          </v-card>
        </v-col>
      </v-row>
    </v-container>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useAppStore } from '@/stores/app'
import { useSnackbarStore } from '@/stores/snackbar'
import { useVideoStore } from '@/stores/video'
import { useCourseStore, isSubjectExpired, type YearKey } from '@/stores/course'
import { recordService } from '@/services/recordService'
import { modernClient } from '@/services/api'
import { useCourseNameCache } from '@/composables/useCourseNameCache'
import NavBar from '@/components/NavBar.vue'
import type { WatchHistoryItem, FavoriteItem, EvaluationItem, RatingItem } from '@/types/record'
import type { QuizHistoryRecord, QuizHistoryDetail, QuizQuestion, QuizQuestionOption } from '@/types/quiz'

const router = useRouter()
const authStore = useAuthStore()
const appStore = useAppStore()
const snackbarStore = useSnackbarStore()
const videoStore = useVideoStore()
const courseStore = useCourseStore()
const { getCourseName, ensureCache: ensureCourseNameCache } = useCourseNameCache()


// --- State ---
const currentTab = ref('history')
const loading = ref(false)
const itemsPerPage = 10

// Dates for History Filter (Default: First day of current month to today)
const today = new Date()
const firstDay = new Date(today.getFullYear(), today.getMonth(), 1)
const formatDate = (d: Date) => {
  const month = '' + (d.getMonth() + 1)
  const day = '' + d.getDate()
  const year = d.getFullYear()
  return [year, month.padStart(2, '0'), day.padStart(2, '0')].join('-')
}
const dateRange = ref<Date[]>([])
const startDate = computed(() => dateRange.value?.[0] ? formatDate(dateRange.value[0]) : '')
const endDate = computed(() => {
  if (!dateRange.value || dateRange.value.length === 0) return ''
  const last = dateRange.value[dateRange.value.length - 1]
  return formatDate(last)
})

const dateRangeDisplay = computed(() => {
  const start = startDate.value || formatDate(firstDay)
  const end = endDate.value || formatDate(today)
  return `${start} ~ ${end} 共 ${historyList.value.length} 筆紀錄`
})

const resetDateRange = () => {
  dateRange.value = []
  historyList.value = []
}

// Data Lists
const historyList = ref<WatchHistoryItem[]>([])
const favoriteList = ref<FavoriteItem[]>([])
const evaluationList = ref<EvaluationItem[]>([])
const ratingList = ref<RatingItem[]>([])
const quizHistoryList = ref<QuizHistoryRecord[]>([])
const quizHistoryLoading = ref(false)

// Quiz Detail Dialog
const quizDetailDialog = ref(false)
const quizDetailLoading = ref(false)
const selectedQuizDetail = ref<QuizHistoryDetail | null>(null)
const selectedQuizDate = ref('')

// Pagination States
const historyPage = ref(1)
const favoritePage = ref(1)
const evaluationPage = ref(1)
const ratingPage = ref(1)
const quizHistoryPage = ref(1)

// --- Computed Pagination ---
const pagedHistory = computed(() => {
  const start = (historyPage.value - 1) * itemsPerPage
  return historyList.value.slice(start, start + itemsPerPage)
})
const historyTotalPages = computed(() => Math.max(1, Math.ceil(historyList.value.length / itemsPerPage)))

const pagedFavorites = computed(() => {
  const start = (favoritePage.value - 1) * itemsPerPage
  return favoriteList.value.slice(start, start + itemsPerPage)
})
const favoriteTotalPages = computed(() => Math.max(1, Math.ceil(favoriteList.value.length / itemsPerPage)))

const pagedEvaluations = computed(() => {
  const start = (evaluationPage.value - 1) * itemsPerPage
  return evaluationList.value.slice(start, start + itemsPerPage)
})
const evaluationTotalPages = computed(() => Math.max(1, Math.ceil(evaluationList.value.length / itemsPerPage)))

const pagedRatings = computed(() => {
  const start = (ratingPage.value - 1) * itemsPerPage
  return ratingList.value.slice(start, start + itemsPerPage)
})
const ratingTotalPages = computed(() => Math.max(1, Math.ceil(ratingList.value.length / itemsPerPage)))

const pagedQuizHistory = computed(() => {
  const start = (quizHistoryPage.value - 1) * itemsPerPage
  return quizHistoryList.value.slice(start, start + itemsPerPage)
})
const quizHistoryTotalPages = computed(() => Math.max(1, Math.ceil(quizHistoryList.value.length / itemsPerPage)))

const quizDetailTitle = computed(() => {
  if (!selectedQuizDetail.value) return '測驗詳情'
  const videoName = selectedQuizDetail.value.video_name
  if (!videoName) return '測驗詳情'
  return getCourseName(videoName)
})


// --- Methods ---
const calculateProgress = (timeCode: string, duration: string) => {
  const tc = parseInt(timeCode) || 0
  const d = parseInt(duration) || 1
  if (d === 0) return 0
  const progress = Math.round((tc / d) * 100)
  return progress > 100 ? 100 : progress
}

const getAccountAndYears = () => {
  const account = authStore.user?.account || ''
  const years = authStore.userYears || []
  return { account, years }
}

/** 判斷紀錄項目所屬科目是否已過期 */
const isItemExpired = (item: { courseSeq?: string | number; subjectString?: string }): boolean => {
  if (!item?.subjectString) return false
  const yearKey: YearKey = authStore.isLegacy ? 'legacy' : 'modern'
  return isSubjectExpired(
    courseStore.coursesByYear[yearKey] || [],
    item.courseSeq ?? '',
    item.subjectString,
  )
}

/** 確保科目清單已載入，供過期檢查使用 */
const ensureCoursesLoaded = async () => {
  try {
    const yearKey: YearKey = authStore.isLegacy ? 'legacy' : 'modern'
    await courseStore.fetchCourses(yearKey)
  } catch (err) {
    console.error('[StudentArea] 載入課程清單失敗:', err)
  }
}

const fetchWatchHistory = async () => {
  await ensureCoursesLoaded()
  const { account, years } = getAccountAndYears()
  if (!account || years.length === 0) return

  loading.value = true
  appStore.showLoading()
  try {
    // 若 dateRange 為空，則預設使用當月第一天與今天
    const start = startDate.value || formatDate(firstDay)
    const end = endDate.value || formatDate(today)

    historyList.value = await recordService.getWatchHistory(account, start, end, years)
    historyPage.value = 1
  } catch (error) {
    console.error('Fetch history failed', error)
  } finally {
    loading.value = false
    appStore.hideLoading()
  }
}

const fetchFavorites = async () => {
  await ensureCoursesLoaded()
  const { account, years } = getAccountAndYears()
  if (!account || years.length === 0) return

  loading.value = true
  try {
    favoriteList.value = await recordService.getFavorites(account, years)
    favoritePage.value = 1
  } catch (error) {
    console.error('Fetch favorites failed', error)
  } finally {
    loading.value = false
  }
}

const fetchEvaluations = async () => {
  const { account, years } = getAccountAndYears()
  if (!account || years.length === 0) return

  loading.value = true
  try {
    evaluationList.value = await recordService.getEvaluations(account, years)
    evaluationPage.value = 1
  } catch (error) {
    console.error('Fetch evaluations failed', error)
  } finally {
    loading.value = false
  }
}

const fetchRatings = async () => {
  const { account, years } = getAccountAndYears()
  if (!account || years.length === 0) return

  loading.value = true
  try {
    ratingList.value = await recordService.getRatings(account, years)
    ratingPage.value = 1
  } catch (error) {
    console.error('Fetch ratings failed', error)
  } finally {
    loading.value = false
  }
}

// --- Quiz History Methods ---
const fetchQuizHistory = async () => {
  const account = authStore.user?.account
  if (!account) return

  quizHistoryLoading.value = true
  try {
    const response = await modernClient.get(`/exam/students/${account}/exam-records`, {
      params: { academicYear: 116 }
    })
    if (Array.isArray(response.data)) {
      quizHistoryList.value = response.data
    } else if (response.data?.success === false) {
      quizHistoryList.value = []
      console.warn('測驗紀錄回傳失敗:', response.data.message)
    }
  } catch (error) {
    console.error('Failed to fetch quiz history:', error)
    quizHistoryList.value = []
  } finally {
    quizHistoryLoading.value = false
    quizHistoryPage.value = 1
  }
}

const fetchQuizDetail = async (resultId: number) => {
  const account = authStore.user?.account
  if (!account) return

  quizDetailLoading.value = true
  try {
    const response = await modernClient.get(`/exam/results/${account}/${resultId}`, {
      params: { academicYear: 116 }
    })
    if (response.data) {
      selectedQuizDetail.value = response.data
    }
  } catch (error) {
    console.error('Failed to fetch quiz detail:', error)
    quizDetailDialog.value = false
  } finally {
    quizDetailLoading.value = false
  }
}

const openQuizDetail = (item: QuizHistoryRecord) => {
  selectedQuizDetail.value = null
  selectedQuizDate.value = item.created_at
  quizDetailDialog.value = true
  fetchQuizDetail(item.id)
}

const formatQuizDate = (dateStr: string) => {
  if (!dateStr) return ''
  const date = new Date(dateStr)
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  const hh = String(date.getHours()).padStart(2, '0')
  const mm = String(date.getMinutes()).padStart(2, '0')
  return `${y}-${m}-${d} ${hh}:${mm}`
}

const getScoreClass = (score: number) => {
  if (score >= 90) return 'text-green'
  if (score >= 60) return 'text-orange'
  return 'text-red'
}

const isCorrect = (q: QuizQuestion) => {
  const correctOption = q.Options.find(opt => opt.is_answer)
  return correctOption && q.Student_answer === correctOption.id
}

const getOptionClass = (q: QuizQuestion, opt: QuizQuestionOption) => {
  if (opt.is_answer) return 'option-correct'
  if (q.Student_answer === opt.id && !opt.is_answer) return 'option-wrong'
  return 'option-default'
}

const getSelectedOptionReason = (q: QuizQuestion) => {
  const userOptionId = q.Student_answer
  if (!userOptionId) return undefined
  const selectedOption = q.Options.find(opt => opt.id === userOptionId)
  if (!selectedOption) return undefined
  return selectedOption.is_answer ? selectedOption.correct_reason : selectedOption.wrong_reason
}

const loadTabData = async (tab: string) => {
  appStore.showLoading()
  await ensureCoursesLoaded()
  if (tab === 'history' && historyList.value.length === 0) {
    await fetchWatchHistory()
  } else if (tab === 'favorite' && favoriteList.value.length === 0) {
    await fetchFavorites()
  } else if (tab === 'evaluation' && evaluationList.value.length === 0) {
    await fetchEvaluations()
  } else if (tab === 'rating' && ratingList.value.length === 0) {
    await fetchRatings()
  } else if (tab === 'quizHistory' && quizHistoryList.value.length === 0) {
    await ensureCourseNameCache()
    await fetchQuizHistory()
  }
  appStore.hideLoading()
}

const playVideo = (item: any) => {
  if (isItemExpired(item)) {
    snackbarStore.showSnackbar('此課程科目已過期，無法觀看', 'warning')
    return
  }

  const academicYear = authStore.academicYear || 'modern'

  // 將資訊存入 Pinia (sessionStorage)
  videoStore.setVideoInfo({
    courseSeq: item.courseSeq || '0',
    subjectString: item.subjectString || 'none',
    courId: item.courId,
    videoCode: item.code,
    lessonFullName: item.courName ?? item.title,
    duration: parseInt(item.duration) || 0,
    videoUrl: ''
  })

  router.push({
    name: 'VideoPlayPage',
    params: {
      academicYear,
      courseSeq: item.courseSeq || '0',
      subjectString: item.subjectString || 'none'
    },
    query: {
      lessonName: item.title ?? item.courName,
      playtimecode: item.timeCode ?? 0
    }
  })
}

const handleNavigate = (target: string) => {
  if (target === 'myCourses') {
    const academicYear = authStore.academicYear || 'legacy'
    router.push({ name: 'ClassPage', params: { academicYear } })
  } else if (target === 'courseArea') {
    // Already here
  }
}

// --- Lifecycle & Watchers ---
watch(currentTab, (newTab) => {
  loadTabData(newTab)
})

onMounted(async () => {
  if (authStore.userYears.length === 0) {
    // 若沒有 userYears 可能代表使用者沒有經過 ClassPage 或無課程，提示或防呆
    // 可以先塞入當年做預設，或由 ClassPage 確保有值。
    const defaultYear = String(new Date().getFullYear() - 1911)
    authStore.setUserYears([defaultYear])
  }
  await ensureCoursesLoaded()
  loadTabData(currentTab.value)
})

</script>

<style lang="scss" scoped>
.student-area-page {
  min-height: 100vh;
  background-color: #f5f5f5;
}

.min-h-\[500px\] {
  min-height: 500px;
}

.gap-2 {
  gap: 8px;
}

.gap-4 {
  gap: 16px;
}

.history-panel {
  transition: transform 0.2s ease, box-shadow 0.2s ease;

  &:hover:not(.history-panel--expired) {
    transform: translateY(-2px);
    box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
  }
}

.history-panel--expired {
  background-color: #fafafa !important;
  opacity: 0.8;
  cursor: not-allowed !important;

  :deep(.v-expansion-panel-title) {
    cursor: not-allowed !important;
  }
}

:deep(.v-expansion-panel-title__overlay) {
  opacity: 0 !important;
}

:deep(.v-expansion-panel-title) {
  padding: 12px 16px;
}

.progress-chip {
  display: inline-block;
  font-size: 0.85rem;
  font-weight: 600;
}

/* ============ Quiz History 樣式 ============ */
.quiz-history-table {
  :deep(th) {
    background: #f8fafc !important;
    color: #475569 !important;
    font-weight: 600 !important;
    border-bottom: 1px solid #e2e8f0;
  }

  :deep(tr:hover) {
    background: #f8fafc;
  }
}

.quiz-history-card {
  transition: transform 0.2s ease, box-shadow 0.2s ease;

  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
  }
}

/* ============ Quiz Detail Dialog 樣式 ============ */
.quiz-detail-dialog {
  .dialog-header-info {
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    border-radius: 0.5rem;
    padding: 1rem 1.25rem;

    strong {
      color: #0f172a;
    }
  }

  .question-list {
    display: flex;
    flex-direction: column;
    gap: 1.5rem;
  }

  .question-block {
    border: 1px solid #e2e8f0;
    border-radius: 0.5rem;
    padding: 1.25rem;

    &.block-correct {
      border-color: #22c55e;
    }

    &.block-wrong {
      border-color: #ef4444;
    }
  }

  .question-header {
    font-size: 0.9rem;
    font-weight: 600;
    color: #475569;
    margin-bottom: 0.75rem;
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }

  .question-text {
    font-size: 0.9rem;
    font-weight: 600;
    color: #0f172a;
    line-height: 1.7;
    margin-bottom: 1rem;
  }

  .options-list {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }

  .option-item {
    display: flex;
    align-items: flex-start;
    gap: 0.5rem;
    border: 2px solid #e2e8f0;
    border-radius: 0.5rem;
    padding: 0.75rem 1rem;
    font-size: 0.875rem;
    color: #334155;
    line-height: 1.5;

    &.option-correct {
      border-color: #22c55e;
      background: #f0fdf4;
    }

    &.option-wrong {
      border-color: #ef4444;
      background: #fef2f2;
    }
  }

  .option-icon {
    flex-shrink: 0;
    margin-top: 0.1rem;
  }

  .option-label {
    flex-shrink: 0;
    font-weight: 600;
    color: #475569;
  }

  .option-content {
    flex: 1;
  }
}
</style>