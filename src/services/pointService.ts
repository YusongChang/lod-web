import { traditionalClient, modernClient } from './api'
import { useAuthStore } from '@/stores/auth'
import { useVideoStore } from '@/stores/video'

export const pointService = {
  /**
   * 觸發加點機制
   * 會依據 authStore.academicYear 判斷使用 115 舊版或新版加點 API
   */
  async addPoint() {
    const authStore = useAuthStore()
    const videoStore = useVideoStore()

    const isLegacy = authStore.academicYear === 'legacy'
    const account = authStore.user?.account || ''
    const userName = authStore.user?.name || '' // 修正為 .name 以符合型別定義

    const {
      courseSeq,
      subjectString,
      courId,
      videoCode,
      lessonFullName
    } = videoStore.videoInfo

    try {
      if (isLegacy) {
        // 115 學年度 (Legacy)
        const payload = {
          syntax: 'deduct', // 雖然是扣點的語法，但依文件表示這代表加點
          entrance: 2,
          student_id: account,
          student_name: userName, // 文件要求傳學生姓名
          lesson: courseSeq, // 文件寫傳 course_seq
          stb_ip: '',
          course: lessonFullName, // 課程名稱+集數
          subjectString: subjectString,
          course_id: courId,
          video_code: videoCode
        }
        await traditionalClient.post('/back/addPoint.php', payload)
      } else {
        // 新學年度 (Modern)
        const payload = {
          subject_string: subjectString,
          course_seq: Number(courseSeq),
          video_name: videoCode,
          course_id: courId,
          point_add: 1
        }
        // Authorization 標頭由 modernClient 攔截器自動處理
        await modernClient.post('/point/add', payload)
      }
      return true
    } catch (error) {
      console.error('加點請求失敗:', error)
      return false
    }
  }
}