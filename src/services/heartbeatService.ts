// ============================================================
// 心跳服務 (Heartbeat Service)
// 負責發送定期心跳以統計在線人數
// ============================================================

import axios from 'axios'

const HEARTBEAT_URL = 'https://cms89.aivod.com.tw:4431/api/home-heartbeat'

export const heartbeatService = {
  /**
   * 發送心跳
   * @param studentpid 學生帳號
   */
  async sendHeartbeat(studentpid: string): Promise<void> {
    if (!studentpid) return

    try {
      await axios.post(HEARTBEAT_URL, {
        studentpid
      })
      // 成功回傳不需處理
    } catch (error: any) {
      // 失敗回應僅在控制台顯示
      console.error('[Heartbeat] 發送心跳失敗:', error?.response?.data?.message || error.message)
    }
  }
}
