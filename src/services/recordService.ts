import { traditionalClient, traditionalNewClient } from './api'
import { useAuthStore } from '@/stores/auth'
import type { WatchHistoryItem, FavoriteItem, RatingItem, EvaluationItem } from '@/types/record'

// 根據 authStore 的狀態取得對應的 API Client
const getClient = () => {
  const authStore = useAuthStore()
  return authStore.isLegacy ? traditionalClient : traditionalNewClient
}

export const recordService = {
  /**
   * 取得看課紀錄
   * @param account 登入帳號
   * @param start 紀錄開始日期時間 (YYYY-MM-DD)
   * @param end 紀錄結束日期時間 (YYYY-MM-DD)
   */
  async getWatchHistory(account: string, start: string, end: string, years: string[]): Promise<WatchHistoryItem[]> {
    try {
      const client = getClient()
      const res = await client.get('/course/play_record.php', {
        params: { syntax: 2, account, start, end, years: JSON.stringify(years) }
      })
      return res.data?.list || []
    } catch (err) {
      console.error(`Fetch play_record failed:`, err)
      return []
    }
  },

  /**
   * 取得收藏紀錄
   * @param account 登入帳號
   * @param years 學年度陣列
   */
  async getFavorites(account: string, years: string[]): Promise<FavoriteItem[]> {
    try {
      const client = getClient()
      const res = await client.get('/course/favorite_record.php', {
        params: { syntax: 2, account, years: JSON.stringify(years) }
      })
      return res.data?.list || []
    } catch (err) {
      console.error(`Fetch favorite_record failed:`, err)
      return []
    }
  },

  /**
   * 取得課程評價紀錄
   * @param account 登入帳號
   * @param years 學年度陣列
   */
  async getEvaluations(account: string, years: string[]): Promise<EvaluationItem[]> {
    try {
      const client = getClient()
      const res = await client.get('/course/rating_record.php', {
        params: { syntax: 2, account, type: 'evaluation', years: JSON.stringify(years) }
      })
      return res.data?.list || []
    } catch (err) {
      console.error(`Fetch rating_record (evaluation) failed:`, err)
      return []
    }
  },

  /**
   * 取得理解度評分紀錄
   * @param account 登入帳號
   * @param years 學年度陣列
   */
  async getRatings(account: string, years: string[]): Promise<RatingItem[]> {
    try {
      const client = getClient()
      const res = await client.get('/course/rating_record.php', {
        params: { syntax: 2, account, type: 'rating', years: JSON.stringify(years) }
      })
      return res.data?.list || []
    } catch (err) {
      console.error(`Fetch rating_record (rating) failed:`, err)
      return []
    }
  },

  /**
   * 取得單筆影片觀看進度 (syntax: 3)
   */
  async getVideoPlayRecord(account: string, code: string): Promise<any> {
    try {
      const client = getClient()
      const res = await client.get('/course/play_record.php', {
        params: { syntax: 3, account, code }
      })
      return res.data?.list?.[0] || null
    } catch (err) {
      console.error(`Fetch single play_record failed:`, err)
      return null
    }
  },

  /**
   * 取得單筆影片評價與理解度 (syntax: 3)
   */
  async getVideoRatingRecord(account: string, code: string): Promise<any> {
    try {
      const client = getClient()
      const res = await client.get('/course/rating_record.php', {
        params: { syntax: 3, account, code }
      })
      return res.data?.list?.[0] || null
    } catch (err) {
      console.error(`Fetch single rating_record failed:`, err)
      return null
    }
  }
}

