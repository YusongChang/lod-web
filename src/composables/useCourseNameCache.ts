// ============================================================
// 課程名稱快取 (Course Name Cache)
// 將新學年度影片編碼 (video_name) 轉換為中文課堂名稱
// 僅供新學年度 (modern) 使用
// ============================================================

import { ref } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { modernService } from '@/services/studentService'
import { compressionUtils } from '@/utils/compression'

const CACHE_KEY = 'course_name_cache'

/** 模組層級的狀態，所有 composable 實例共享 */
const isReady = ref(false)
const isFetching = ref(false)
/** 記憶體內映射表，避免每次都讀 sessionStorage */
let memoryMap: Record<string, string> | null = null

export const useCourseNameCache = () => {
  const authStore = useAuthStore()

  /**
   * 從 sessionStorage 讀取快取至記憶體
   */
  const loadFromStorage = (): boolean => {
    const data = compressionUtils.get<Record<string, string>>(CACHE_KEY)
    if (!data) return false

    memoryMap = data
    isReady.value = true
    return true
  }

  /**
   * 確保快取已建立（幂等，重複呼叫不重複請求）
   * 僅新學年度使用者才會真正發出 API 請求並建立快取
   */
  const ensureCache = async (): Promise<void> => {
    // 僅供新學年度使用
    if (!authStore.isModern) return

    // 已就緒，直接返回
    if (isReady.value && memoryMap) return

    // 嘗試從 sessionStorage 恢復
    if (loadFromStorage()) return

    // 防止重複請求
    if (isFetching.value) return
    isFetching.value = true

    try {
      const studentpid = authStore.user?.account
      if (!studentpid) return

      // 1. 取得班級與科目清單
      const data = await modernService.getSubjectList()
      if (data.error_code !== 0 || !data.course_data) return

      const rawCourses = Array.isArray(data.course_data.Course)
        ? data.course_data.Course
        : data.course_data.Course
          ? [data.course_data.Course]
          : []

      // 2. 組合所有科目的 video-list 請求
      const requests: { courseseq: string; subjectstring: string }[] = []

      rawCourses.filter(Boolean).forEach((c: any) => {
        const courseSeq = String(c.CourseSeq ?? '')
        const subjects = Array.isArray(c.Subject) ? c.Subject : c.Subject ? [c.Subject] : []
        subjects.forEach((s: any) => {
          requests.push({
            courseseq: courseSeq,
            subjectstring: String(s.SubjectString ?? '')
          })
        })
      })

      if (requests.length === 0) return

      // 3. 並行取得所有影片清單
      const promises = requests.map(req =>
        modernService.getVideoList(studentpid, req.courseseq, req.subjectstring)
          .catch(() => null) // 單一科目失敗不影響整體
      )

      const results = await Promise.allSettled(promises)

      // 4. 建立 video_name → CourName 映射
      const map: Record<string, string> = {}

      results.forEach(res => {
        if (res.status === 'fulfilled' && res.value) {
          const resData = res.value
          if (resData?.error_code === 0 && resData?.VideoS?.Video) {
            const videos = Array.isArray(resData.VideoS.Video)
              ? resData.VideoS.Video
              : [resData.VideoS.Video]
            videos.forEach((v: any) => {
              if (v.VideoFile && v.CourName) {
                map[v.VideoFile] = v.CourName
              }
            })
          }
        }
      })

      // 5. 存入 sessionStorage 與記憶體
      memoryMap = map
      compressionUtils.set(CACHE_KEY, map)
      isReady.value = true

    } catch (error) {
      console.error('[useCourseNameCache] 建立課程名稱快取失敗:', error)
    } finally {
      isFetching.value = false
    }
  }

  /**
   * 查詢中文課堂名稱
   * @param videoName 影片編碼 (video_name)
   * @returns 中文課堂名稱，找不到時回傳原始 videoName
   */
  const getCourseName = (videoName: string): string => {
    if (!memoryMap) return videoName
    return memoryMap[videoName] || videoName
  }

  return {
    isReady,
    ensureCache,
    getCourseName,
  }
}