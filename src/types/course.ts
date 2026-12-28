/** 課程與科目相關型別定義 */

/** 科目資訊 */
export interface SubjectItem {
  id: string
  name: string
  teacher: string
  subjectString: string
  isExpired: boolean
}

/** 課程/班級資訊 */
export interface CourseItem {
  courseSeq: string
  courseName: string // 班級名稱(商品名稱)
  subjects: SubjectItem[]
  vDate?: string // 課程有效期限 (格式: YYYY/MM/DD;YYYY/MM/DD)
}

/** 影片資訊 (API 回傳 + 前端初始化欄位) */
export interface VideoItem {
  /** 課堂代碼 */
  courID: string
  /** 課堂名稱（原始） */
  courName: string
  /** 影片編碼 */
  videoFile: string
  /** 時長（分鐘） */
  videoLength: number
  /** 顯示名稱：[課堂名稱 集數] */
  displayName: string
  // --- 前端初始化欄位 (參考 videolistMock.md) ---
  /** 進度 (0~100) */
  progress: number
  /** 理解度 */
  rating: string
  /** 影片評價 */
  evaluation: string
  /** 測驗分數 */
  quiz_score: string
  /** 播放進度秒數 (API 回傳) */
  timeCode: number
}

/** 播放頁面所需的影片 context 資訊 (Pinia 存儲用) */
export interface VideoInfo {
  courseSeq: string | number
  subjectString: string
  courId: string
  videoCode: string
  lessonFullName: string
  duration: number
  videoUrl?: string
  lessonName?: string
}