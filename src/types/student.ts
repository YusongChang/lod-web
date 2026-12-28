import type { UserInfo } from './auth'

/** 標準化登入結果 */
export interface LoginResult {
  branch: string
  userInfo: UserInfo
  token: string
}

/** 統一登入預檢回傳結果 */
export interface PrecheckResult {
  success: boolean
  message: string
  code: number
  branch_info?: {
    name: string
    all_student: string
  }
}