<template>
  <div class="questionnaire-page-wrapper">
    <!-- 共用導覽列 -->
    <NavBar />

    <!-- 主內容 -->
    <v-container class="questionnaire-page-content" fluid>
      <!-- 標題區塊 -->
      <v-row class="justify-center">
        <v-col cols="12" xl="10" class="d-flex align-center">
          <div class="text-headline-large font-weight-bold mr-4">課程問卷</div>
          <v-btn color="success" class="text-h6 mr-2" size="large" variant="flat" @click="goBack">
            回我的課程
          </v-btn>
          <v-spacer />
          <div class="text-h6 mr-2 stats-text">
            已填寫：{{ questionDone }}，未填寫：{{ questionPending }}
          </div>
        </v-col>
      </v-row>

      <!-- 課程分頁 (Tabs) -->
      <v-row class="justify-center">
        <v-col cols="12" xl="10">
          <v-tabs v-if="courseNames.length > 0" v-model="currentTab" color="primary" show-arrows>
            <v-tab v-for="(name, idx) in courseNames" :key="idx" :value="idx" class="font-weight-bold">
              {{ name }}
            </v-tab>
          </v-tabs>
          <v-divider />
        </v-col>
      </v-row>

      <!-- 問卷科目列表 - 嚴格參照附圖設計 -->
      <v-row v-if="courses.length > 0" class="justify-center mt-2">
        <v-col cols="12" xl="10">
          <v-window v-model="currentTab">
            <v-window-item v-for="(_course, cIdx) in courses" :key="cIdx" :value="cIdx">
              <v-container fluid class="pa-0">
                <v-row>
                  <v-col v-for="(item, sIdx) in pagedItems" :key="sIdx" cols="12" sm="6" md="4" lg="3" xl="2"
                    class="pa-2 d-flex justify-center">
                    <v-card
                      class="questionnaire-item-card d-flex flex-column align-center justify-center text-center pa-4"
                      variant="outlined" width="100%" max-width="280" height="200">
                      <!-- 科目名稱 -->
                      <div class="subject-title font-weight-bold text-h6 mb-1">
                        {{ item.courseName }}
                      </div>
                      <!-- 老師名稱 -->
                      <div class="teacher-name text-subtitle-1 mb-2">
                        {{ item.teacherName }}
                      </div>
                      <!-- 填寫時間 -->
                      <div class="time-text text-body-2 text-grey-darken-1 mb-4">
                        {{ item.finishTime ?? '--' }}
                      </div>
                      <!-- 按鈕狀態 -->
                      <v-btn v-if="!item.finish" color="success" variant="flat" class="status-btn font-weight-bold"
                        @click="openQuestionnaire(item)">
                        未填寫
                      </v-btn>
                      <v-btn v-else disabled variant="flat" color="success" class="status-btn font-weight-bold">
                        已填寫
                      </v-btn>
                    </v-card>
                  </v-col>
                </v-row>

                <!-- 分頁 -->
                <v-row v-if="totalPages > 1" justify="center" class="mt-6">
                  <v-col cols="auto">
                    <v-pagination v-model="currentPage" :length="totalPages" :total-visible="7" rounded="circle" />
                  </v-col>
                </v-row>
              </v-container>
            </v-window-item>
          </v-window>
        </v-col>
      </v-row>

      <!-- 無資料 -->
      <v-row v-else class="justify-center mt-6">
        <v-col cols="12" xl="10" class="text-center">
          <div class="text-title-large text-medium-emphasis">尚無問卷資料</div>
        </v-col>
      </v-row>
    </v-container>

    <!-- 問卷填寫對話框 -->
    <v-dialog v-model="dialogVisible" max-width="800" persistent>
      <v-card class="dialog-card">
        <v-card-title class="d-flex align-center pt-4 px-6">
          <div class="text-h6 font-weight-bold">
            科目：{{ selectedItem?.courseName }}
          </div>
          <v-spacer />
          <v-btn icon variant="text" @click="closeDialog">
            <v-icon>mdi-close</v-icon>
          </v-btn>
        </v-card-title>

        <v-card-title class="pt-0 pb-4 px-6">
          <div class="text-subtitle-1 font-weight-bold">
            師資：{{ selectedItem?.teacherName }}
          </div>
        </v-card-title>

        <v-divider />

        <v-card-text class="py-5 px-6 dialog-body">
          <div v-for="(question, qIdx) in questionList" :key="question.id" class="question-block mb-6">
            <div class="font-weight-bold question-title mb-2">
              {{ qIdx + 1 }}. {{ question.title }}
            </div>
            <v-radio-group v-model="answers[question.id]" inline hide-details>
              <v-radio v-for="opt in question.options" :key="opt.value" :label="opt.label" :value="opt.value"
                class="mr-6" />
            </v-radio-group>
          </div>
        </v-card-text>

        <v-divider />

        <v-card-actions class="pa-4">
          <v-spacer />
          <v-btn variant="flat" color="primary" @click="submitAnswers">
            送出
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useSnackbarStore } from '@/stores/snackbar'
import NavBar from '@/components/NavBar.vue'

import { legacyService, modernService, surveyService } from '@/services/studentService'
import { XMLParser } from 'fast-xml-parser'
import type { QuestionnaireItem, Question, CourseGroup } from '@/types/survey'

// ─── 依賴注入 ──────────────────────────────────────────
const router = useRouter()
const authStore = useAuthStore()
const snackbar = useSnackbarStore()

// ─── 響應式狀態 ────────────────────────────────────────
const currentTab = ref(0)
const currentPage = ref(1)
const itemsPerPage = 30

const questionDone = ref(0)
const questionPending = ref(0)
const courses = ref<CourseGroup[]>([])
const questionList = ref<Question[]>([])

// 問卷對話框
const dialogVisible = ref(false)
const selectedItem = ref<QuestionnaireItem | null>(null)
const fillStartTime = ref<number>(0)
const answers = ref<Record<string, string>>({})
const isSubmitting = ref(false)
const isLoading = ref(false)

// ─── 工具方法 ──────────────────────────────────────────
const formatDate = (dateStr: string): string => {
  if (!dateStr) return ''
  return dateStr.split('T')[0].replace(/-/g, '/')
}

/** 課程名稱列表 */
const courseNames = computed(() => courses.value.map((c) => c.courseName))

/** 當前 Tab 下所有問卷項目 */
const currentItems = computed(() => {
  if (courses.value.length === 0) return []
  return courses.value[currentTab.value]?.items ?? []
})

/** 總頁數 */
const totalPages = computed(() =>
  Math.max(1, Math.ceil(currentItems.value.length / itemsPerPage)),
)

/** 當前頁面的問卷項目 */
const pagedItems = computed(() => {
  const start = (currentPage.value - 1) * itemsPerPage
  return currentItems.value.slice(start, start + itemsPerPage)
})

// ─── 監聽器 ────────────────────────────────────────────

/** Tab 切換時重置分頁 */
watch(currentTab, () => {
  currentPage.value = 1
})

// ─── 方法 ──────────────────────────────────────────────

/** 返回我的課程 */
const goBack = () => {
  const year = authStore.isLegacy ? 'legacy' : 'modern'
  router.push({ name: 'ClassPage', params: { academicYear: year } })
}

/** 載入資料並同步問卷 */
const initData = async () => {
  const account = authStore.user?.account
  if (!account) return

  isLoading.value = true
  appStore.showLoading()
  try {
    let rawCoursesList: any[] = []

    // 1. 取得課程原始資料並計算 vDate (與 ClassPage 邏輯一致)
    if (authStore.isLegacy) {
      const xmlData = await legacyService.getSubjectList(account)
      const parser = new XMLParser({ ignoreAttributes: true, removeNSPrefix: true, parseTagValue: false })
      const parsed = parser.parse(xmlData)
      const coursesData = parsed?.Courses
      const rawArr = Array.isArray(coursesData?.Course) ? coursesData.Course : coursesData?.Course ? [coursesData.Course] : []

      rawCoursesList = rawArr.filter(Boolean).map((c: any) => ({
        CourseName: String(c.CourseName ?? ''),
        VDate: String(c.VDate ?? ''),
        SubjectString: (Array.isArray(c.SubjectS?.Subject) ? c.SubjectS.Subject : c.SubjectS?.Subject ? [c.SubjectS.Subject] : []).map((s: any) => String(s.SubjectString ?? ''))
      }))
    } else {
      const data = await modernService.getSubjectList()
      if (data.error_code === 0 && data.course_data?.Course) {
        const rawArr = Array.isArray(data.course_data.Course) ? data.course_data.Course : [data.course_data.Course]
        rawCoursesList = rawArr.filter(Boolean).map((c: any) => {
          const rawSubjects = Array.isArray(c.Subject) ? c.Subject : c.Subject ? [c.Subject] : []
          let vDate = ''
          if (rawSubjects.length > 0 && rawSubjects[0].SubjectStart && rawSubjects[0].SubjectEnd) {
            vDate = `${formatDate(rawSubjects[0].SubjectStart)};${formatDate(rawSubjects[0].SubjectEnd)}`
          }
          return {
            CourseName: String(c.CourseName ?? ''),
            VDate: vDate,
            SubjectString: rawSubjects.map((s: any) => String(s.SubjectString ?? ''))
          }
        })
      }
    }

    // 2. 同步問卷並取得清單
    const res = await surveyService.syncQuestionnaires(account, rawCoursesList)
    questionDone.value = res.done ?? 0
    questionPending.value = res.pending ?? 0

    // 3. 轉換 API 的 list 物件為 CourseGroup 格式
    if (res.list) {
      courses.value = Object.values(res.list).map((group: any) => ({
        courseName: group.CourseName,
        items: group.CourseList.map((item: any) => ({
          surveyId: String(item.survey_id),
          courseName: item.course_name,
          teacherName: item.teacher_name,
          finish: !!item.finish,
          finishTime: item.finish_time || null
        }))
      }))
    }
  } catch (err) {
    console.error('載入問卷清單失敗:', err)
    snackbar.showSnackbar('載入問卷清單失敗', 'error')
  } finally {
    isLoading.value = false
    appStore.hideLoading()
  }
}

/** 開啟問卷填寫對話框 */
const openQuestionnaire = async (item: QuestionnaireItem) => {
  selectedItem.value = item
  answers.value = {}
  fillStartTime.value = Date.now()

  appStore.showLoading()
  try {
    const data = await surveyService.getQuestions(item.surveyId)
    if (data.questions) {
      questionList.value = data.questions.map((q: any) => ({
        id: String(q.id),
        title: q.title,
        options: q.options ? JSON.parse(q.options).map((opt: string) => ({ label: opt, value: opt })) : []
      }))
      dialogVisible.value = true
    }
  } catch (err) {
    console.error('取得題目失敗:', err)
    snackbar.showSnackbar('取得題目失敗', 'error')
  } finally {
    appStore.hideLoading()
  }
}

/** 關閉對話框 */
const closeDialog = () => {
  dialogVisible.value = false
  selectedItem.value = null
  questionList.value = []
}

/** 送出問卷答案 */
const submitAnswers = async () => {
  if (!selectedItem.value) return

  const unanswered = questionList.value.filter((q) => !answers.value[q.id])
  if (unanswered.length > 0) {
    snackbar.showSnackbar('有題目未填寫', 'error')
    return
  }

  isSubmitting.value = true
  appStore.showLoading()
  try {
    const duration = Math.floor((Date.now() - fillStartTime.value) / 1000)
    const formattedAnswers = Object.entries(answers.value).map(([id, val]) => ({
      question_id: id,
      selected_option_title: val
    }))

    await surveyService.submitAnswers({
      survey_id: selectedItem.value.surveyId,
      duration,
      answers: formattedAnswers
    })

    snackbar.showSnackbar('問卷送出成功', 'success')
    closeDialog()
    await initData() // 重新整理清單
  } catch (err) {
    console.error('送出問卷失敗:', err)
    snackbar.showSnackbar('送出問卷失敗', 'error')
  } finally {
    isSubmitting.value = false
    appStore.hideLoading()
  }
}

import { onMounted } from 'vue'
import { useAppStore } from '@/stores/app'
const appStore = useAppStore()

onMounted(() => {
  initData()
})
</script>

<style lang="scss" scoped>
.questionnaire-page-wrapper {
  min-height: 100vh;
  background-color: #f5f5f5;
}

.questionnaire-page-content {
  padding-top: $spacing-lg;
}

.stats-text {
  color: #212121;
}

// ─── 問卷項目卡片 (嚴格參照附圖) ───────────────────────
.questionnaire-item-card {
  background-color: white;
  border-radius: 4px !important;
  border: 1px solid #e0e0e0;
  transition: all $transition-fast;

  &:hover {
    box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
  }
}

.subject-title {
  color: #000;
  line-height: 1.3;
}

.teacher-name {
  color: #000;
}

.time-text {
  color: #757575;
  font-family: monospace; // 為了對齊時間格式
}

.status-btn {
  min-width: 100px;
  letter-spacing: 2px;
  border-radius: 4px;
}

// ─── 對話框 ──────────────────────────────────────────
.dialog-card {
  border-radius: $radius-md !important;
}

.dialog-body {
  max-height: 60vh;
  overflow-y: auto;
}

.question-block {
  padding: $spacing-sm 0;
}

.question-title {
  color: #212121;
  font-size: 1rem;
}
</style>
