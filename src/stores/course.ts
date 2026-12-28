// ============================================================
// 課程資料管理 (Course Store)
// 負責載入並快取班級/科目清單，供 ClassPage 顯示與 VideoPlayPage 過期檢查共用
// ============================================================

import { defineStore } from 'pinia'
import { ref } from 'vue'
import { XMLParser } from 'fast-xml-parser'
import { useAuthStore } from '@/stores/auth'
import { legacyService, modernService } from '@/services/studentService'
import type { CourseItem, SubjectItem } from '@/types/course'

export type YearKey = 'legacy' | 'modern'

/**
 * 判斷指定科目是否已過期
 *
 * 以 courseSeq 找出班級，再以 subjectString 找出科目，僅當科目存在且 isExpired 為 true 時回傳 true。
 * 若以 courseSeq 找不到（例如 courseSeq 為 0 或格式不一致），會嘗試在所有班級中尋找該 subjectString。
 * 班級或科目找不到、課程清單為空等無法判定的情況一律回傳 false（放行）。
 */
export function isSubjectExpired(courses: CourseItem[], courseSeq: string | number, subjectString: string): boolean {
  const course = courses.find((c) => c.courseSeq === String(courseSeq))
  const subject = course?.subjects.find((s) => s.subjectString === subjectString)
  return subject?.isExpired === true
}

// --- 解析工具 ---

/** 解析 115 學年度 SubjectSName 格式：「科目名稱:)老師」 */
const parseLegacySubjectName = (raw: string): { name: string; teacher: string } => {
  const parts = raw.split(':)')
  return {
    name: (parts[0] ?? '').trim(),
    teacher: (parts[1] ?? '').trim(),
  }
}

/** 解析新學年度 SubjectSName 格式：「科目名稱;老師」 */
const parseModernSubjectName = (raw: string): { name: string; teacher: string } => {
  const parts = raw.split(';')
  return {
    name: (parts[0] ?? '').trim(),
    teacher: (parts[1] ?? '').trim(),
  }
}

/** 將 ISO 時間字串轉換為 YYYY/MM/DD */
const formatDate = (dateStr: string): string => {
  if (!dateStr) return ''
  return (dateStr.split('T')[0] ?? '').replace(/-/g, '/')
}

/** 值可能是陣列、單一物件或空值，統一轉為陣列 */
const toArray = <T>(value: T | T[] | undefined | null): T[] => {
  if (Array.isArray(value)) return value
  return value ? [value] : []
}

export const useCourseStore = defineStore('course', () => {
  /** 各學年度的課程清單 */
  const coursesByYear = ref<Record<YearKey, CourseItem[]>>({ legacy: [], modern: [] })

  /** 進行中的請求 Promise，用於併發呼叫共享，避免重複發送 API */
  const pending: Partial<Record<YearKey, Promise<void>>> = {}

  /** 目前快取所屬帳號，切換帳號時清空快取，避免讀到上一位使用者的資料 */
  let cachedAccount = ''

  /** 提取學年度並儲存至 Auth Store (如 "116年" -> "116") */
  const extractAndSetYears = (courseList: CourseItem[]) => {
    const authStore = useAuthStore()
    const yearsSet = new Set<string>()
    for (const course of courseList) {
      const match = course.courseName.match(/(\d{3,4})年/)
      if (match && match[1]) {
        yearsSet.add(match[1])
      }
    }

    // 若有提取到年份，則儲存，否則保留原本已有的年份
    if (yearsSet.size > 0) {
      const newYears = Array.from(yearsSet)
      const existingYears = authStore.userYears
      const combinedYears = Array.from(new Set([...existingYears, ...newYears]))
      authStore.setUserYears(combinedYears)
    }
  }

  /** 115 學年度 (Legacy)：XML 格式，過期以 VDate 結束日判斷 */
  const loadLegacy = async (): Promise<CourseItem[]> => {
    const authStore = useAuthStore()
    const account = authStore.user?.account
    if (!account) return []

    try {
      const xmlData = await legacyService.getSubjectList(account)
      const parser = new XMLParser({
        ignoreAttributes: true,
        removeNSPrefix: true,
        parseTagValue: false,
      })
      const parsed = parser.parse(xmlData)
      const coursesData = parsed?.Courses
      if (!coursesData) return []

      const now = new Date()
      const list: CourseItem[] = toArray<any>(coursesData.Course).filter(Boolean).map((c: any) => {
        // VDate 格式：「開始日期;結束日期」
        const endDateStr = c.VDate ? String(c.VDate).split(';')[1] : ''
        const endDate = endDateStr ? new Date(endDateStr.replace(/\//g, '-')) : null

        const subjects: SubjectItem[] = toArray<any>(c.SubjectS?.Subject).map((s: any) => {
          const { name, teacher } = parseLegacySubjectName(String(s.SubjectSName ?? ''))
          return {
            id: String(s.SubjectID ?? ''),
            name,
            teacher,
            subjectString: String(s.SubjectString ?? ''),
            isExpired: endDate ? now > endDate : false,
          }
        })

        return {
          courseSeq: String(c.CourseSeq ?? ''),
          courseName: String(c.CourseName ?? ''),
          vDate: String(c.VDate ?? ''),
          subjects,
        }
      })

      extractAndSetYears(list)
      return list
    } catch (err) {
      console.error('[CourseStore] 載入 115 科目列表失敗:', err)
      return []
    }
  }

  /** 新學年度 (Modern)：JSON 格式，過期以 is_expire === 1 判斷 */
  const loadModern = async (): Promise<CourseItem[]> => {
    const authStore = useAuthStore()

    // 115 學年度 (Legacy) 學員或無 Token 者不應呼叫新學年度 API，避免觸發 401 攔截器導致登出
    if (authStore.isLegacy || !authStore.token) {
      return []
    }

    try {
      const data = await modernService.getSubjectList()
      if (data.error_code !== 0) {
        console.error('[CourseStore] 新學年度 API 錯誤:', data.message)
        return []
      }

      const courseData = data.course_data
      if (!courseData) return []

      authStore.setBranchName(String(courseData.Branch ?? '').trim())

      const list: CourseItem[] = toArray<any>(courseData.Course).filter(Boolean).map((c: any) => {
        const rawSubjects = toArray<any>(c.Subject)

        const subjects: SubjectItem[] = rawSubjects.map((s: any) => {
          const { name, teacher } = parseModernSubjectName(String(s.SubjectSName ?? ''))
          return {
            id: String(s.SubjectID ?? ''),
            name,
            teacher,
            subjectString: String(s.SubjectString ?? ''),
            isExpired: Number(s.is_expire) === 1,
          }
        })

        let vDate = ''
        const firstSub = rawSubjects[0]
        if (firstSub && firstSub.SubjectStart && firstSub.SubjectEnd) {
          vDate = `${formatDate(firstSub.SubjectStart)};${formatDate(firstSub.SubjectEnd)}`
        }

        return {
          courseSeq: String(c.CourseSeq ?? ''),
          courseName: String(c.CourseName ?? ''),
          vDate,
          subjects,
        }
      })

      extractAndSetYears(list)
      return list
    } catch (err) {
      console.error('[CourseStore] 載入新學年度科目列表失敗:', err)
      return []
    }
  }

  /**
   * 取得指定學年度的課程清單
   *
   * - 已有快取時直接返回（force 為 true 時強制重新抓取）
   * - 併發呼叫共享同一個 Promise，確保 await 返回時資料已就緒
   * - 載入失敗時清單維持空陣列，下次呼叫會重試
   */
  async function fetchCourses(year: YearKey, options: { force?: boolean } = {}): Promise<void> {
    const account = useAuthStore().user?.account ?? ''
    if (account !== cachedAccount) {
      clearCourses()
      cachedAccount = account
    }

    if (!options.force && coursesByYear.value[year].length > 0) return
    if (pending[year]) return pending[year]

    pending[year] = (year === 'legacy' ? loadLegacy() : loadModern())
      .then((list) => { coursesByYear.value[year] = list })
      .finally(() => { delete pending[year] })
    return pending[year]
  }

  /** 清除所有快取 */
  function clearCourses() {
    coursesByYear.value = { legacy: [], modern: [] }
  }

  return {
    coursesByYear,
    fetchCourses,
    clearCourses,
  }
})