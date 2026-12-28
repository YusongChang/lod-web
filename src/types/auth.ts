/** 學員認證相關型別定義 */

/** 學年度類型：legacy = 115, modern = 新學年度 */
export type AcademicYearType = 'legacy' | 'modern'

/** 使用者資訊 */
export interface UserInfo {
  account: string
  name: string,
  userHid: string
}

/** 新學年度登入參數 */
export interface ModernLoginParams {
  studentpid: string
  studentpw: string
  uuid: string
  client: 'web' | 'app'
  prodkind: 'A'
}

/** 新學年度登入 API 回傳結構 */
export interface LoginResponse {
  error_code: number
  message: string
  token: string
  token_expire: string
  redis_write_ok: boolean
  student: {
    studentpid: string
    depcode: string
    branch: string
    name: string
    check: string
  }
}