/** 測驗選項（API 回傳格式） */
export interface QuizQuestionOption {
  /** 選項 ID，如 "A"、"B" */
  id: string
  /** 選項文字 */
  text: string
  /** 是否為正確答案 */
  is_answer: boolean
  /** 正確原因解析 */
  correct_reason?: string
  /** 錯誤原因解析 */
  wrong_reason?: string
}

/** 測驗題目（API 回傳格式） */
export interface QuizQuestion {
  /** 題目文字 */
  Question: string
  /** 選項陣列 */
  Options: QuizQuestionOption[]
  /** 學生答案（前端選取後存入） */
  Student_answer: string
}

/** 取得測驗題目 API 回應 */
export interface QuizApiResponse {
  success: boolean
  data: QuizQuestion[]
  meta: {
    video_name: string
    total_available: number
    selected_count: number
  }
  /** 失敗時回傳 */
  message?: string
  error_code?: string
}

export interface QuizResult {
  id: string
  quizId: string
  studentId: string
  score: number
  submittedAt: string
  /** 答對題數 */
  correctAnswers: number
  /** 總題數 */
  totalQuestions: number
  /** 每題作答對照 */
  details: QuizResultDetail[]
}

/** 每題作答對照 */
export interface QuizResultDetail {
  questionId: string
  /** 使用者選擇的選項 ID */
  userOptionId: string | null
  /** 正確答案選項 ID */
  correctOptionId: string
  /** 是否答對 */
  isCorrect: boolean
}

/** 測驗歷史紀錄項目 (列表 API 回傳) */
export interface QuizHistoryRecord {
  /** 測驗結果 ID */
  id: number
  /** 班級選課序 */
  course_seq: number
  /** 影片編碼 */
  video_name: string
  /** 成績 */
  score: number
  /** 測驗時間 */
  created_at: string
}

/** 測驗詳情 API 回傳 */
export interface QuizHistoryDetail {
  /** 科目編碼 */
  subject_string: string
  /** 班級選課序 */
  course_seq: number
  /** 影片編碼 */
  video_name: string
  /** 成績 */
  score: number
  /** 題目與答案陣列 */
  data: QuizQuestion[]
}