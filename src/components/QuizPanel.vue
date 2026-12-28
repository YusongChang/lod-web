<template>
  <div class="quiz-panel">
    <!-- 載入中 -->
    <div v-if="loading" class="quiz-state-box">
      <v-progress-circular indeterminate color="orange" size="40" />
      <p class="text-grey-darken-1 mt-3">載入測驗中...</p>
    </div>

    <!-- 無測驗 -->
    <div v-else-if="!quiz" class="quiz-state-box">
      <v-icon size="64" color="grey-lighten-1">mdi-help-circle-outline</v-icon>
      <p class="text-grey mt-3">目前沒有可用的測驗</p>
      <v-btn color="orange" variant="flat" prepend-icon="mdi-auto-fix" :loading="loading" @click="fetchQuiz"
        class="mt-2">
        使用 AI 生成測驗
      </v-btn>
    </div>

    <!-- 測驗結果（含訂正） -->
    <div v-else-if="result" class="quiz-result-view">
      <!-- 標題列 -->
      <div class="quiz-title-bar">
        <h3 class="text-subtitle-1 font-weight-bold">課程測驗</h3>
        <v-btn variant="outlined" color="orange" size="small" prepend-icon="mdi-auto-fix" :loading="loading"
          @click="fetchQuiz">
          利用 AI 生成新測驗
        </v-btn>
      </div>

      <!-- 結果摘要 -->
      <v-card variant="tonal" color="success" class="mb-4 pa-4">
        <div class="d-flex justify-space-between align-center mb-2">
          <h4 class="text-h6 font-weight-bold">測驗結果</h4>
          <div class="text-right">
            <div class="text-h5 font-weight-black text-green-darken-2">{{ result.score }}/100</div>
            <div class="text-caption text-grey-darken-1">分數</div>
          </div>
        </div>
        <v-card variant="flat" color="white" class="pa-3 rounded-lg">
          <div class="text-body-2 text-grey-darken-1">
            <div>測驗紀錄: {{ formatSubmittedAt(result.submittedAt) }}</div>
            <div>正確答案: {{ computedCorrectAnswers }} / {{ computedTotalQuestions }}</div>
          </div>
        </v-card>
      </v-card>

      <!-- 題目訂正列表 -->
      <div class="question-list">
        <v-card v-for="(question, index) in quiz.questions" :key="index" variant="outlined"
          :color="getQuestionBlockColor(index)" class="mb-4 pa-4">
          <!-- 題號 + 結果 Tag -->
          <div class="d-flex align-center ga-2 mb-2">
            <span class="text-body-2 font-weight-bold text-grey-darken-2">{{ index + 1 }}. 【 單選題 】</span>
            <v-chip v-if="getQuestionDetail(index)" :color="getQuestionDetail(index)!.isCorrect ? 'success' : 'error'"
              size="small" label>
              <v-icon start size="small">{{ getQuestionDetail(index)!.isCorrect ? 'mdi-check-circle' :
                'mdi-close-circle' }}</v-icon>
              {{ getQuestionDetail(index)!.isCorrect ? '正確' : '錯誤' }}
            </v-chip>
          </div>

          <!-- 題目文字 -->
          <div class="text-body-2 font-weight-bold mb-3" style="line-height: 1.7;">{{ question.Question }}</div>

          <!-- 選項訂正 -->
          <div class="d-flex flex-column ga-2">
            <div v-for="(option, optIndex) in question.Options" :key="option.id"
              :class="['option-item', getResultOptionClass(index, option.id)]">
              <v-icon size="18" class="mr-2">
                {{ isCorrectOption(index, option.id) ? 'mdi-check-circle' : isWrongSelection(index, option.id) ?
                  'mdi-close-circle' : 'mdi-circle-outline' }}
              </v-icon>
              <span class="option-label font-weight-bold text-grey-darken-2 mr-1">{{ optionLabels[optIndex] }}</span>
              <span class="text-body-2">{{ option.text }}</span>
            </div>
          </div>

          <!-- 答案解析 -->
          <v-alert
            v-if="getQuestionDetail(index) && getSelectedOptionReason(question, getQuestionDetail(index)!.userOptionId)"
            :type="getQuestionDetail(index)!.isCorrect ? 'success' : 'error'" variant="tonal" density="compact"
            class="mt-3">
            <span class="font-weight-bold">{{ getQuestionDetail(index)!.isCorrect ? '正確原因：' : '錯誤原因：' }}</span>
            {{ getSelectedOptionReason(question, getQuestionDetail(index)!.userOptionId) }}
          </v-alert>
        </v-card>
      </div>
    </div>

    <!-- 答題介面 -->
    <div v-else class="quiz-form">
      <!-- 標題列 -->
      <div class="quiz-title-bar">
        <h3 class="text-subtitle-1 font-weight-bold">課程測驗</h3>
        <v-btn variant="outlined" color="orange" size="small" prepend-icon="mdi-auto-fix" :loading="loading"
          @click="fetchQuiz">
          利用 AI 生成新測驗
        </v-btn>
      </div>

      <!-- 進度指示 -->
      <div class="text-center text-body-2 font-weight-bold text-grey-darken-2 mb-3">
        第 {{ currentQuestionIndex + 1 }} / {{ quiz.questions.length }} 題
      </div>

      <!-- 單題顯示 -->
      <v-card v-if="currentQuestion" variant="outlined" class="pa-4 mb-4">
        <div class="text-body-2 font-weight-bold text-grey-darken-2 mb-2">
          {{ currentQuestionIndex + 1 }}. 【 單選題 】
        </div>
        <div class="text-body-2 font-weight-bold mb-3" style="line-height: 1.7;">{{ currentQuestion.Question }}</div>

        <!-- 選項列表 -->
        <div class="d-flex flex-column ga-2">
          <div v-for="(option, optIndex) in currentQuestion.Options" :key="option.id"
            :class="['option-item', 'option-interactive', { 'option-selected': answers[currentQuestionIndex] === option.id }]"
            @click="selectOption(currentQuestionIndex, option.id)">
            <v-icon size="18" class="mr-2">
              {{ answers[currentQuestionIndex] === option.id ? 'mdi-radiobox-marked' : 'mdi-radiobox-blank' }}
            </v-icon>
            <span class="option-label font-weight-bold text-grey-darken-2 mr-1">{{ optionLabels[optIndex] }}</span>
            <span class="text-body-2">{{ option.text }}</span>
          </div>
        </div>
      </v-card>

      <!-- 導覽按鈕 -->
      <div class="d-flex justify-space-between align-center pt-3" style="border-top: 1px solid #e2e8f0;">
        <v-btn variant="outlined" color="grey" prepend-icon="mdi-arrow-left" :disabled="currentQuestionIndex === 0"
          @click="goToPrevQuestion">
          上一題
        </v-btn>
        <v-btn v-if="!isLastQuestion" variant="outlined" color="grey" append-icon="mdi-arrow-right"
          :disabled="answers[currentQuestionIndex] == null" @click="goToNextQuestion">
          下一題
        </v-btn>
        <v-btn v-else color="orange" variant="flat" prepend-icon="mdi-check" :loading="submitting"
          :disabled="!allAnswered" @click="submitQuiz">
          提交答案
        </v-btn>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { modernClient } from '@/services/api'
import type {
  QuizQuestion,
  QuizApiResponse,
  QuizResult,
  QuizResultDetail
} from '@/types/quiz'

const props = defineProps<{
  videoCode: string
  subjectString: string
  courseSeq: string | number
}>()

const authStore = useAuthStore()

const optionLabels = ['(A)', '(B)', '(C)', '(D)', '(E)', '(F)']

/** API 回傳的題目陣列 */
const quiz = ref<{ questions: QuizQuestion[] } | null>(null)
/** 使用題目索引作為 key 來記錄作答 */
const answers = ref<Record<number, string>>({})
const result = ref<QuizResult | null>(null)
const loading = ref(false)
const submitting = ref(false)
const currentQuestionIndex = ref(0)

/** 目前顯示的題目 */
const currentQuestion = computed(() => {
  if (!quiz.value) return null
  return quiz.value.questions[currentQuestionIndex.value] ?? null
})

/** 是否為最後一題 */
const isLastQuestion = computed(() => {
  if (!quiz.value) return true
  return currentQuestionIndex.value >= quiz.value.questions.length - 1
})

const allAnswered = computed(() => {
  if (!quiz.value) return false
  return quiz.value.questions.every((_: QuizQuestion, index: number) => answers.value[index] != null)
})

function selectOption(questionIndex: number, optionId: string) {
  answers.value[questionIndex] = optionId
}

function goToNextQuestion() {
  if (!quiz.value) return
  if (answers.value[currentQuestionIndex.value] == null) return
  if (currentQuestionIndex.value < quiz.value.questions.length - 1) {
    currentQuestionIndex.value++
  }
}

function goToPrevQuestion() {
  if (currentQuestionIndex.value > 0) {
    currentQuestionIndex.value--
  }
}

// ============ API ============

/** 透過後端 API 取得測驗題目 */
const fetchQuiz = async () => {
  loading.value = true
  resetQuiz()
  try {
    const res = await modernClient.post<QuizApiResponse>('/exam/questions', {
      video_name: props.videoCode
    })
    if (res.data.success && res.data.data?.length) {
      quiz.value = { questions: res.data.data }
    } else {
      console.error('取得測驗失敗', res.data.message)
      quiz.value = null
    }
  } catch (e) {
    console.error('取得測驗失敗', e)
    quiz.value = null
  } finally {
    loading.value = false
  }
}

/** 提交答案並計算成績 */
const submitQuiz = async () => {
  submitting.value = true
  try {
    if (quiz.value) {
      const details: QuizResultDetail[] = quiz.value.questions.map((q: QuizQuestion, index: number) => {
        const userOptionId = answers.value[index] ?? null
        const correctOption = q.Options.find(opt => opt.is_answer)
        const correctOptionId = correctOption?.id ?? ''
        return {
          questionId: String(index),
          userOptionId,
          correctOptionId,
          isCorrect: userOptionId === correctOptionId
        }
      })
      const correctCount = details.filter(d => d.isCorrect).length
      const total = quiz.value.questions.length
      const calculatedScore = total > 0 ? Math.round((correctCount / total) * 100) : 0

      // 準備提交給 API 的題目與作答資料
      const submitData = quiz.value.questions.map((q, index) => ({
        ...q,
        Student_answer: answers.value[index] ?? ''
      }))

      // 發送 API 請求
      try {
        const response = await modernClient.post('/exam/results', {
          subject_string: String(props.subjectString),
          studentpid: authStore.user?.account || '',
          student_name: authStore.user?.name || '',
          course_seq: Number(props.courseSeq),
          video_name: props.videoCode,
          score: calculatedScore,
          data: submitData,
          academicYear: 116
        })

        if (!response.data || !response.data.success) {
          console.error('API 回傳失敗:', response.data)
        }
      } catch (apiError) {
        console.error('API 提交測驗失敗:', apiError)
      }

      // 無論 API 成功與否，皆在本地端顯示訂正畫面
      result.value = {
        id: `result-${Date.now()}`,
        quizId: '',
        studentId: authStore.user?.account || '',
        score: calculatedScore,
        submittedAt: new Date().toISOString(),
        correctAnswers: correctCount,
        totalQuestions: total,
        details
      }
    }
  } catch (e) {
    console.error('提交測驗發生非預期錯誤:', e)
  } finally {
    submitting.value = false
  }
}

const resetQuiz = () => {
  answers.value = {}
  result.value = null
  currentQuestionIndex.value = 0
}

// 當影片切換時，清除測驗資料並回到「生成測驗」狀態
watch(() => props.videoCode, () => {
  resetQuiz()
  quiz.value = null
})

// ============ 結果訂正輔助方法 ============

const computedCorrectAnswers = computed(() => {
  if (result.value?.correctAnswers != null) return result.value.correctAnswers
  return result.value?.details?.filter(d => d.isCorrect).length ?? 0
})

const computedTotalQuestions = computed(() => {
  if (result.value?.totalQuestions != null) return result.value.totalQuestions
  return quiz.value?.questions?.length ?? 0
})

function getQuestionDetail(questionIndex: number): QuizResultDetail | undefined {
  return result.value?.details?.find(d => d.questionId === String(questionIndex))
}

function getQuestionBlockColor(questionIndex: number): string {
  const detail = getQuestionDetail(questionIndex)
  if (!detail) return ''
  return detail.isCorrect ? 'success' : 'error'
}

function getResultOptionClass(questionIndex: number, optionId: string): string {
  const detail = getQuestionDetail(questionIndex)
  if (!detail) return 'option-default'
  if (optionId === detail.correctOptionId) return 'option-correct'
  if (optionId === detail.userOptionId && optionId !== detail.correctOptionId) return 'option-wrong'
  return 'option-default'
}

function isCorrectOption(questionIndex: number, optionId: string): boolean {
  const detail = getQuestionDetail(questionIndex)
  return detail?.correctOptionId === optionId
}

function isWrongSelection(questionIndex: number, optionId: string): boolean {
  const detail = getQuestionDetail(questionIndex)
  if (!detail) return false
  return detail.userOptionId === optionId && optionId !== detail.correctOptionId
}

function getSelectedOptionReason(question: QuizQuestion, userOptionId: string | null): string | undefined {
  if (!userOptionId) return undefined
  const selectedOption = question.Options.find(opt => opt.id === userOptionId)
  if (!selectedOption) return undefined
  return selectedOption.is_answer ? selectedOption.correct_reason : selectedOption.wrong_reason
}

function formatSubmittedAt(dateStr: string): string {
  try {
    const d = new Date(dateStr)
    return d.toLocaleString('zh-TW')
  } catch {
    return dateStr
  }
}
</script>

<style scoped lang="scss">
.quiz-panel {
  padding: 1.5rem;
  background: white;
  min-height: 400px;
}

/* ============ 狀態區塊 ============ */

.quiz-state-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 300px;
  gap: 0.25rem;
}

/* ============ 標題列 ============ */

.quiz-title-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1.5rem;
  border-bottom: 1px solid #e2e8f0;
  padding-bottom: 1rem;
}

/* ============ 選項共用 ============ */

.option-item {
  display: flex;
  align-items: flex-start;
  border: 2px solid #e2e8f0;
  border-radius: 0.5rem;
  padding: 0.75rem 1rem;
  font-size: 0.875rem;
  color: #334155;
  line-height: 1.5;

  /* 答題模式 — 可互動 */
  &.option-interactive {
    cursor: pointer;
    transition: all 0.15s;

    &:hover {
      border-color: #cbd5e1;
      background: #f8fafc;
    }
  }

  /* 答題模式 — 已選取 */
  &.option-selected {
    border-color: #f97316;
    background: #fff7ed;

    .v-icon {
      color: #f97316;
    }
  }

  /* 訂正模式 — 正確 */
  &.option-correct {
    border-color: #22c55e;
    background: #f0fdf4;

    .v-icon {
      color: #22c55e;
    }
  }

  /* 訂正模式 — 選錯 */
  &.option-wrong {
    border-color: #ef4444;
    background: #fef2f2;

    .v-icon {
      color: #ef4444;
    }
  }

  /* 訂正模式 — 預設 */
  &.option-default {
    .v-icon {
      color: #94a3b8;
    }
  }
}

.option-label {
  flex-shrink: 0;
}
</style>
