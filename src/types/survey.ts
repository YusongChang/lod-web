/** 問卷相關型別定義 */

/** 問卷清單單一項目 */
export interface QuestionnaireItem {
  surveyId: string
  courseName: string
  teacherName: string
  finish: boolean
  finishTime: string | null
}

/** 問卷題目選項 */
export interface QuestionOption {
  label: string
  value: string
}

/** 問卷題目資訊 */
export interface Question {
  id: string
  title: string
  options: QuestionOption[]
}

/** 問卷課程分組 (用於 Tabs 渲染) */
export interface CourseGroup {
  courseName: string
  items: QuestionnaireItem[]
}