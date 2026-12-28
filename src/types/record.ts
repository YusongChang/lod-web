// ============================================================
// 紀錄相關型別定義 (看課紀錄、收藏、評價等)
// ============================================================

/** 看課紀錄 (Watch History) */
export interface WatchHistoryItem {
  courseSeq: string
  subjectString: string
  courId: string
  code: string
  title: string
  courName: string
  timeCode: string
  duration: string
  updated_date: string
  updated_time: string
  total_count: number
}

/** 收藏課程 (Favorite) */
export interface FavoriteItem {
  courseSeq: string
  subjectString: string
  courId: string
  code: string
  title: string
  courName: string
  timeCode: string
  duration: string
  total_count: number
}

/** 課程評價 (Evaluation) */
export interface EvaluationItem {
  courId: string
  code: string
  courName: string
  evaluation: string
  updated_at: string
}

/** 理解度評分 (Rating) */
export interface RatingItem {
  courId: string
  code: string
  courName: string
  rating: string
  type?: string
  updated_at: string
}