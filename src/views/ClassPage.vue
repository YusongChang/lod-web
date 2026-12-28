<template>
  <div class="class-page-wrapper">
    <!-- 共用導覽列 -->
    <NavBar />

    <!-- 主內容 -->
    <v-container class="class-page-content" fluid>
      <!-- 歡迎區塊 -->
      <v-row class="align-center mb-4 px-4">
        <v-col cols="12">
          <div class="d-flex flex-wrap justify-start align-center ga-3">
            <div class="text-headline-large font-weight-bold welcome-text">
              {{ authStore.user?.name ?? '學員' }}，歡迎回來
            </div>
            <v-btn v-if="questionPending > 0" color="success" class="text-title-medium" @click="handleQuestionnaire">
              填寫課程問卷
            </v-btn>
            <v-btn v-else disabled color="success" class="text-title-medium">
              已完成
            </v-btn>
            <span class="text-title-medium stats-text">
              已填寫：{{ questionDone }}，未填寫：{{ questionPending }}
            </span>
          </div>
        </v-col>
      </v-row>

      <!-- 課程分頁 (Tabs) -->
      <v-row class="px-4">
        <v-col cols="12">
          <v-tabs v-if="courseNames.length > 0" v-model="currentTab" color="primary" show-arrows>
            <v-tab v-for="(name, idx) in courseNames" :key="idx" :value="idx" class="font-weight-bold">
              {{ name }}
            </v-tab>
          </v-tabs>
          <v-divider />
        </v-col>
      </v-row>

      <!-- 科目列表 -->
      <v-row v-if="courses.length > 0" class="px-4 mt-2">
        <v-col cols="12">
          <v-window v-model="currentTab">
            <v-window-item v-for="(_course, cIdx) in courses" :key="cIdx" :value="cIdx">
              <v-container fluid>
                <!-- 科目網格 -->
                <v-row>
                  <v-col v-for="(subject, sIdx) in pagedSubjects" :key="sIdx" cols="6" sm="4" md="2" lg="2" xl="2"
                    class="pa-1">
                    <v-card
                      class="subject-card position-relative d-flex justify-center align-center text-center"
                      :class="{ 'subject-card--expired': subject.isExpired }"
                      :color="subject.isExpired ? '#e0e0e0' : '#c5cae9'"
                      height="80"
                      flat
                      @click="goSubject(subject)"
                    >
                      <v-chip
                        v-if="subject.isExpired"
                        size="x-small"
                        color="error"
                        variant="flat"
                        label
                        class="expired-badge font-weight-bold"
                      >
                        已過期
                      </v-chip>
                      <v-card-subtitle :class="[
                        'font-weight-bold text-black pa-1 subject-subtitle',
                        subjectFontClass(subject.name),
                      ]">
                        <div>{{ subject.name }}</div>
                        <div>{{ subject.teacher }}</div>
                      </v-card-subtitle>
                    </v-card>
                  </v-col>
                </v-row>

                <!-- 分頁 -->
                <v-row v-if="totalPages > 1" justify="center" class="mt-4">
                  <v-col cols="auto">
                    <v-pagination v-model="currentPage" :length="totalPages" :total-visible="7" rounded="circle" />
                  </v-col>
                </v-row>
              </v-container>
            </v-window-item>
          </v-window>
        </v-col>
      </v-row>
    </v-container>

    <!-- 問卷填寫提示對話框 -->
    <v-dialog v-model="questionDlg" persistent max-width="500">
      <v-card>
        <v-toolbar color="warning" dark>
          <v-toolbar-title class="text-h5">課程問卷通知</v-toolbar-title>
          <v-spacer></v-spacer>
          <v-btn icon @click="questionDlg = false">
            <v-icon>mdi-close</v-icon>
          </v-btn>
        </v-toolbar>
        <v-card-text class="text-h6 py-4">
          您尚有課程問卷未完成，是否前往頁面?
        </v-card-text>
        <v-card-actions>
          <v-spacer></v-spacer>
          <v-btn color="warning" class="text-h6" dark size="large" @click="handleQuestionnaire">
            前往
            <v-icon>mdi-arrow-right</v-icon>
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useAppStore } from '@/stores/app'
import { useSnackbarStore } from '@/stores/snackbar'
import { useCourseStore, type YearKey } from '@/stores/course'
import NavBar from '@/components/NavBar.vue'
import type { CourseItem, SubjectItem } from '@/types/course'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()
const appStore = useAppStore()
const snackbarStore = useSnackbarStore()
const courseStore = useCourseStore()

const isLegacy = computed(() => route.params.academicYear === 'legacy')
const yearKey = computed<YearKey>(() => (isLegacy.value ? 'legacy' : 'modern'))

const courses = computed<CourseItem[]>(() => courseStore.coursesByYear[yearKey.value])
const courseNames = computed(() => courses.value.map((c: CourseItem) => c.courseName))

const currentTab = ref(0)
const currentPage = ref(1)
const itemsPerPage = 30 // 6 列 × 5 欄

// 問卷統計
const questionDone = ref(0)
const questionPending = ref(0)
const questionDlg = ref(false)

// --- 計算屬性 ---
const currentSubjects = computed(() => {
  if (courses.value.length === 0) return []
  return courses.value[currentTab.value]?.subjects ?? []
})

const totalPages = computed(() =>
  Math.max(1, Math.ceil(currentSubjects.value.length / itemsPerPage)),
)

const pagedSubjects = computed(() => {
  const start = (currentPage.value - 1) * itemsPerPage
  return currentSubjects.value.slice(start, start + itemsPerPage)
})

// Tab 切換時重置分頁
watch(currentTab, () => {
  currentPage.value = 1
})

// --- 工具方法 ---
/** 科目名稱超過 10 字時套用較小字體 */
const subjectFontClass = (name: string): string => {
  return name.length > 10 ? 'text-title-medium' : ''
}

// --- 事件處理 ---
const goSubject = (subject: SubjectItem) => {
  if (subject.isExpired) {
    snackbarStore.showSnackbar('此科目已過期，無法進入', 'warning')
    return
  }
  const currentCourse = courses.value[currentTab.value]
  if (!currentCourse) return
  router.push({
    name: 'EpisodePage',
    params: {
      academicYear: isLegacy.value ? 'legacy' : 'modern',
      courseSeq: currentCourse?.courseSeq ?? '',
      subjectString: subject.subjectString,
    },
    query: {
      subjectName: subject.name,
      teacher: subject.teacher,
    },
  })
}

const handleQuestionnaire = () => {
  questionDlg.value = false
  router.push({ name: 'QuestionnairePage' })
}

/** 整理資料並同步問卷 */
// const syncQuestionnaire = async () => {
//   const account = authStore.user?.account
//   if (!account || courses.value.length === 0) return

//   const list = courses.value.map(c => ({
//     CourseName: c.courseName,
//     VDate: c.vDate,
//     SubjectString: c.subjects.map(s => s.subjectString),
//   }))

//   try {
//     const res = await surveyService.syncQuestionnaires(account, list)
//     questionDone.value = res.done ?? 0
//     questionPending.value = res.pending ?? 0

//     if (questionPending.value > 0) {
//       questionDlg.value = true
//     }
//   } catch (err) {
//     console.error('同步問卷失敗:', err)
//   }
// }

// --- 初始化 ---
onMounted(async () => {
  appStore.showLoading()
  try {
    // 進入科目列表時強制重新抓取，確保過期狀態為最新
    await courseStore.fetchCourses(yearKey.value, { force: true })
    // await syncQuestionnaire() // 暫停使用
  } finally {
    appStore.hideLoading()
  }
})
</script>

<style lang="scss" scoped>
.class-page-wrapper {
  min-height: 100vh;
  background-color: #f5f5f5;
}

.class-page-content {
  padding-top: $spacing-lg;
}

.welcome-text {
  color: #212121;
}

.stats-text {
  color: #616161;
}

.subject-card {
  position: relative;
  cursor: pointer;
  transition: transform $transition-fast, box-shadow $transition-fast;
  border-radius: $radius-sm !important;

  &:hover:not(.subject-card--expired) {
    transform: translateY(-2px);
    box-shadow: $shadow-md;
  }
}

.subject-card--expired {
  cursor: not-allowed !important;
  opacity: 0.75;
}

.expired-badge {
  position: absolute;
  top: 4px;
  right: 4px;
  font-size: 10px !important;
  height: 18px !important;
  padding: 0 4px !important;
  letter-spacing: 0.5px;
  z-index: 1;
}

.subject-subtitle {
  color: #212121 !important;
  font-weight: 500;
  line-height: 1.4;
  white-space: normal;
  overflow: hidden;
  text-overflow: ellipsis;
  opacity: 1 !important;
}
</style>
