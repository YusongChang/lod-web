// ============================================================
// 學員資料服務 (Student Service)
// 資料抽象層：將 115 (XML/SOAP) 與新學年 (JSON/REST) 邏輯隔離
// UI 元件僅需呼叫此模組，不需關心底層傳輸格式
// ============================================================

import { tekomClient, juruiConvertClient, modernClient, traditionalNewClient, trainClient } from './api'
import type { PrecheckResult } from '@/types/student'

// ============================================================
// 115 學年度 (Legacy SOAP/XML)
// ============================================================
export const legacyService = {
  /** 學員登入 IP 與帳密驗證 (智基 SOAP)
   *  沒有這個帳號會回傳的密碼(Studentpwd)為  NNNNNNNNNN
   *  如傳入的參數正確，會回傳的參數為正確的密碼屆時可在前端驗證密碼
   */
  async login(account: string, externalIp: string | null): Promise<string> {
    const xmls = `<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:tem="http://tempuri.org/">
      <soapenv:header/>
      <soapenv:Body>
      <PBNSTDData.Execute xmlns="CEK">
      <Studentpid>${account}</Studentpid>
      <Depofip>${externalIp}</Depofip>
      </PBNSTDData.Execute>
      </soapenv:Body>
      </soapenv:Envelope>`
    const res = await tekomClient.post('apbnstddata.aspx?wsdl', xmls)
    return res.data
  },

  /**
   * 取得學生姓名 (SOAP API)
   * URL: https://box.tekom.com.tw/api/aPMBSTDLOD01A.aspx
   * 回傳原始 XML 字串，由呼叫端解析
   */
  async getStudentName(account: string, pwd: string): Promise<string> {
    const xmls = `<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:tem="http://tempuri.org/">
      <soapenv:Header/>
      <soapenv:Body>
      <tem:PMBSTDLOD01A.Execute>
      <tem:Studentpid>${account}</tem:Studentpid>
      <tem:Studentpwd>${pwd}</tem:Studentpwd>
      </tem:PMBSTDLOD01A.Execute>
      </soapenv:Body>
      </soapenv:Envelope>`
    const res = await tekomClient.post('api/aPMBSTDLOD01A.aspx', xmls)
    return res.data
  },

  /**
   * 取得 115 學年度班級與科目列表
   * URL: https://box.tekom.com.tw/xml/[帳號].xml
   * 回傳原始 XML 字串，由呼叫端使用 XMLParser 解析
   */
  async getSubjectList(account: string): Promise<string> {
    const res = await tekomClient.get(`xml/${account}.xml`)
    return res.data
  },

  /**
   * 取得課堂集數與通知產生課程影片列表
   * URL: https://box.tekom.com.tw/apbnstdvls.aspx?wsdl
   * 回傳 Rtncode > 0 為總集數，0 為無集數或失敗
   */
  async getEpisodeCount(studentpid: string, courseseq: string, subjectstring: string): Promise<string> {
    const xmls = `<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/">
     <soapenv:header/>
      <soapenv:Body>
       <PBNSTDVLS.Execute xmlns="CEK">
        <Studentpid>${studentpid}</Studentpid>
        <Courseseq>${courseseq}</Courseseq>
        <Subjectstring>${subjectstring}</Subjectstring>
       </PBNSTDVLS.Execute>
      </soapenv:Body>
    </soapenv:Envelope>`
    const res = await tekomClient.post('apbnstdvls.aspx?wsdl', xmls)
    return res.data
  },

  /**
   * 取得 115 學年度課程影片列表
   * URL: https://box.tekom.com.tw/xml/[帳號][科目代碼].xml
   */
  async getVideoList(account: string, subjectstring: string): Promise<string> {
    const res = await tekomClient.get(`xml/${account}${subjectstring}.xml`)
    return res.data
  },

  /**
   * 單筆舊E化編碼轉新編碼
   * URL: https://115api.aivod.com.tw/old2new/legacy/convert
   */
  async convertCode(oldCode: string): Promise<{ old_code: string; new_code: string }> {
    const res = await juruiConvertClient.post('legacy/convert', { old_code: oldCode })
    return res.data
  },

}

// ============================================================
// 新學年度 (Modern JSON/REST)
// ============================================================
export const modernService = {
  /** 新學年度學員登入 */
  async login(account: string, password: string): Promise<any> {
    try {
      const uuid = crypto.randomUUID()
      const res = await modernClient.post('/login', {
        studentpid: account,
        studentpw: password,
        uuid: uuid,
        client: 'web',
        prodkind: 'A',
      })

      if (res.data.error_code === 0) {
        return {
          success: true,
          token: res.data.token,
          student: res.data.student,
          message: '登入成功',
        }
      } else {
        return {
          success: false,
          message: res.data.message || '登入失敗',
        }
      }
    } catch (error: any) {
      return {
        success: false,
        message: error.response?.data?.message ?? '智基 erp 連線失敗，請稍後再試',
      }
    }
  },

  /**
   * 取得新學年度班級與科目列表
   * URL: POST course/list
   */
  async getSubjectList(): Promise<any> {
    const res = await modernClient.post('/course/list')
    return res.data
  },

  /**
   * 取得新學年度影片列表
   * URL: POST /video-list
   */
  async getVideoList(studentpid: string, courseseq: string, subjectstring: string): Promise<any> {
    const res = await modernClient.post('/video-list', {
      studentpid,
      courseseq,
      subjectstring,
    })
    return res.data
  },
}

// ============================================================
// 權限預檢服務 (Permission Pre-check)
// 115 / 新學年度共用，一次請求完成所有層級判斷
// ============================================================


export type { PrecheckResult }

export const permissionService = {
  /**
   * 登入前統一檢查
   * 由後端一次完成：系統開放 → 分校權限 → 黑名單 → 帳號權限
   * @throws {Error} 當任一層級未通過時拋出錯誤，訊息即為後端回傳的中文提示
   */
  async unifiedPrecheck(studentId: string, branch: string): Promise<PrecheckResult> {
    const { data } = await traditionalNewClient.get<PrecheckResult>(
      '/back/unified_login_precheck.php',
      { params: { student_id: studentId, branch } },
    )

    if (!data.success) {
      throw new Error(data.message || '權限驗證未通過')
    }

    return data
  },
}

// ============================================================
// 問卷服務 (Survey Service)
// ============================================================
export const surveyService = {
  /**
   * 同步問卷清單與狀態
   * URL: POST /survey/create
   */
  async syncQuestionnaires(account: string, list: any[]): Promise<any> {
    const { data } = await trainClient.post('/survey/create', { account, list })
    return data
  },

  /**
   * 取得指定問卷詳細題目
   * URL: GET /survey/data/:id
   */
  async getQuestions(id: string): Promise<any> {
    const { data } = await trainClient.get(`/survey/data/${id}`)
    return data
  },

  /**
   * 提交問卷作答
   * URL: POST /survey/submit
   */
  async submitAnswers(payload: { survey_id: string; duration: number; answers: any[] }): Promise<any> {
    const { data } = await trainClient.post('/survey/submit', payload)
    return data
  },
}
