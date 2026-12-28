import { traditionalClient, traditionalNewClient, trainClient } from './api'

// Helper function to format datetime to YYYY-MM-DD HH:mm:ss for backend
export const formatToBackendDateTime = (dateTimeString: string | null) => {
  if (!dateTimeString) return null
  return dateTimeString.replace('T', ' ') + ':00'
}

// Helper function to format backend datetime to YYYY-MM-DDTHH:mm for frontend datetime-local input
export const formatToFrontendDateTime = (dateTimeString: string | null | undefined) => {
  if (!dateTimeString) return ''
  return dateTimeString.replace(' ', 'T').substring(0, 16)
}

export const adminService = {
  // 1. 系統使用時段 API
  async getServiceHours() {
    try {
      const res = await traditionalNewClient.get('/back/permission_frontend.php', {
        params: { syntax: 'read' }
      })
      return res.data?.list?.[0] || null
    } catch (err) {
      console.error('Fetch service hours failed:', err)
      throw err
    }
  },

  async updateServiceHours(data: { status: number, account: number, start_at: string | null, end_at: string | null }) {
    try {
      const res = await traditionalNewClient.post('/back/permission_frontend.php', {
        syntax: 'update',
        ...data
      })
      return res.data
    } catch (err) {
      console.error('Update service hours failed:', err)
      throw err
    }
  },

  // 2. 對分校開放狀態 API
  async getDivisionSwitch() {
    try {
      const res = await traditionalNewClient.get('/back/permission_division_switch.php', {
        params: { syntax: 'read' }
      })
      return res.data?.list?.[0] || null
    } catch (err) {
      console.error('Fetch division switch failed:', err)
      throw err
    }
  },

  async updateDivisionSwitch(data: { all_status: number, multi_status: number }) {
    try {
      const res = await traditionalNewClient.post('/back/permission_division_switch.php', {
        syntax: 'update',
        ...data
      })
      return res.data
    } catch (err) {
      console.error('Update division switch failed:', err)
      throw err
    }
  },

  // 3. 分校 API
  async getDivisions() {
    try {
      const res = await traditionalNewClient.get('/back/permission_division.php', {
        params: { syntax: 'read' }
      })
      return res.data?.list || []
    } catch (err) {
      console.error('Fetch divisions failed:', err)
      throw err
    }
  },

  async createDivision(data: any) {
    try {
      const res = await traditionalNewClient.post('/back/permission_division.php', {
        syntax: 'store',
        ...data
      })
      return res.data
    } catch (err) {
      console.error('Create division failed:', err)
      throw err
    }
  },

  async updateDivision(data: any) {
    try {
      const res = await traditionalNewClient.post('/back/permission_division.php', {
        syntax: 'update',
        ...data
      })
      return res.data
    } catch (err) {
      console.error('Update division failed:', err)
      throw err
    }
  },

  async deleteDivision(id: string | number) {
    try {
      const res = await traditionalNewClient.post('/back/permission_division.php', {
        syntax: 'delete',
        id
      })
      return res.data
    } catch (err) {
      console.error('Delete division failed:', err)
      throw err
    }
  },

  // 4. 可使用帳號開放狀態 API
  async getAccountSwitch() {
    try {
      const res = await traditionalNewClient.get('/back/permission_student_all.php', {
        params: { syntax: 'read' }
      })
      return res.data?.list?.[0] || null
    } catch (err) {
      console.error('Fetch account switch failed:', err)
      throw err
    }
  },

  async updateAccountSwitch(data: { all_status: number, multi_status: number }) {
    try {
      const res = await traditionalNewClient.post('/back/permission_student_all.php', {
        syntax: 'update',
        ...data
      })
      return res.data
    } catch (err) {
      console.error('Update account switch failed:', err)
      throw err
    }
  },

  // 5. 可使用帳號 API
  async getAccounts() {
    try {
      const res = await traditionalNewClient.get('/back/permission_student.php', {
        params: { syntax: 'read' }
      })
      return res.data?.list || []
    } catch (err) {
      console.error('Fetch accounts failed:', err)
      throw err
    }
  },

  async createAccount(data: any) {
    try {
      const res = await traditionalNewClient.post('/back/permission_student.php', {
        syntax: 'store',
        ...data
      })
      return res.data
    } catch (err) {
      console.error('Create account failed:', err)
      throw err
    }
  },

  async uploadAccountExcel(file: File) {
    // 上傳 excel 檔案 file(binary)"

    try {
      const formData = new FormData()
      formData.append('file', file)

      const res = await traditionalNewClient.post('/back/permission_student.php', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      })
      return res.data
    } catch (err) {
      console.error('Upload account excel failed:', err)
      throw err
    }
  },

  async updateAccount(data: any) {
    try {
      const res = await traditionalNewClient.post('/back/permission_student.php', {
        syntax: 'update',
        ...data
      })
      return res.data
    } catch (err) {
      console.error('Update account failed:', err)
      throw err
    }
  },

  async deleteAccount(id: string | number) {
    try {
      const res = await traditionalNewClient.post('/back/permission_student.php', {
        syntax: 'delete',
        id
      })
      return res.data
    } catch (err) {
      console.error('Delete account failed:', err)
      throw err
    }
  },

  // 6. 黑名單 API
  async getBlacklist() {
    try {
      const res = await traditionalNewClient.get('/back/permission_student_black.php', {
        params: { syntax: 'read' }
      })
      return res.data?.list || []
    } catch (err) {
      console.error('Fetch blacklist failed:', err)
      throw err
    }
  },

  async createBlacklist(data: any) {
    try {
      const res = await traditionalNewClient.post('/back/permission_student_black.php', {
        syntax: 'store',
        ...data
      })
      return res.data
    } catch (err) {
      console.error('Create blacklist failed:', err)
      throw err
    }
  },

  async updateBlacklist(data: any) {
    try {
      const res = await traditionalNewClient.post('/back/permission_student_black.php', {
        syntax: 'update',
        ...data
      })
      return res.data
    } catch (err) {
      console.error('Update blacklist failed:', err)
      throw err
    }
  },

  async deleteBlacklist(id: string | number) {
    try {
      const res = await traditionalNewClient.post('/back/permission_student_black.php', {
        syntax: 'delete',
        id
      })
      return res.data
    } catch (err) {
      console.error('Delete blacklist failed:', err)
      throw err
    }
  },

  // 7. 評量報表 API
  async getEvaluationReport(isLegacy: boolean, type: 'understanding' | 'evaluation' | 'quiz', filters: any) {
    const client = isLegacy ? traditionalClient : traditionalNewClient
    let syntax = ''
    let endpoint = ''

    if (type === 'understanding') {
      syntax = 'rating'
      endpoint = '/course/rating_record.php'
    } else if (type === 'evaluation') {
      syntax = 'eval'
      endpoint = '/course/rating_record.php'
    } else if (type === 'quiz') {
      syntax = 'score'
      endpoint = '/course/quizzes_record.php'
    }

    const searchArr = []
    searchArr.push(filters.year)
    searchArr.push(filters.classify)
    searchArr.push(filters.class)
    searchArr.push(filters.subject)
    searchArr.push(filters.teacher)

    const params: any = { syntax }
    if (searchArr.length > 0) {
      params.search = searchArr
    }
    console.log(params)
    try {
      const res = await client.get(endpoint, { params })
      return res.data
    } catch (err) {
      console.error(`Fetch evaluation report (${type}) failed:`, err)
      throw err
    }
  },

  async getEvaluationReview(isLegacy: boolean, type: 'understanding' | 'evaluation' | 'quiz', item: any) {
    const client = isLegacy ? traditionalClient : traditionalNewClient
    let syntax = ''
    let endpoint = ''

    if (type === 'understanding') {
      syntax = 'rateCour'
      endpoint = '/course/rating_record.php'
    } else if (type === 'evaluation') {
      syntax = 'evalCour'
      endpoint = '/course/rating_record.php'
    } else if (type === 'quiz') {
      syntax = 'scoreCour'
      endpoint = '/course/quizzes_record.php'
    }

    const params: any = { syntax }
    if (!isLegacy) { // modern (116_api)
      // params.videoCode = item.videoCode
      params.courName = item.fullName
    } else {
      params.courName = `${item.year};${item.classify};${item.class};${item.subject};${item.teacher};${item.dep};${item.courNo}`
    }

    try {
      const res = await client.get(endpoint, { params })
      return res.data
    } catch (err) {
      console.error(`Fetch evaluation review (${type}) failed:`, err)
      throw err
    }
  },

  // 8. 問卷管理 API
  async getQuestionnaires() {
    try {
      const res = await trainClient.get('/survey/list')
      return res.data?.list || []
    } catch (err) {
      console.error('Fetch questionnaires failed:', err)
      throw err
    }
  },

  async getQuestionnaireDetail(id: string | number) {
    try {
      const res = await trainClient.get(`/survey/edit/${id}`)
      return res.data?.result || []
    } catch (err) {
      console.error(`Fetch questionnaire detail failed for ID ${id}:`, err)
      throw err
    }
  },

  async saveQuestionnaire(data: any) {
    try {
      let res
      if (data.id) {
        res = await trainClient.post('/survey/update', data)
      } else {
        res = await trainClient.post('/survey/add', data)
      }
      return res.data
    } catch (err) {
      console.error('Save questionnaire failed:', err)
      throw err
    }
  },

  async deleteQuestionnaire(ids: (string | number)[]) {
    try {
      // 使用 Promise.allSettled 處理多筆請求，避免單一請求失敗導致整體 Reject (Fail-fast)
      const results = await Promise.allSettled(
        ids.map(id => trainClient.post('/survey/del', { id }))
      )

      // 檢查是否有失敗的請求
      const failed = results.filter(r => r.status === 'rejected')
      if (failed.length > 0) {
        console.warn(`${failed.length} 筆問卷刪除失敗`, failed)
        // 可以根據專案需求決定是否拋出錯誤，或回傳詳細狀態
        if (failed.length === ids.length) throw new Error('所有問卷刪除皆失敗')
      }

      return results
    } catch (err) {
      console.error('Delete questionnaire failed:', err)
      throw err
    }
  },

  // 問卷報表過濾條件選項 API
  async getQuestionnaireFilters(type: 'category' | 'teacher' | 'course') {
    try {
      const routeMap = {
        category: '/survey/unique_course/list',
        teacher: '/survey/teacher/list',
        course: '/survey/course/list'
      }
      const res = await trainClient.get(routeMap[type])
      if (type === 'category') return res.data?.unique_course_list || []
      if (type === 'teacher') return res.data?.teacher_list || []
      if (type === 'course') return res.data?.course_list || []
      return []
    } catch (err) {
      console.error(`Fetch questionnaire filter (${type}) failed:`, err)
      throw err
    }
  },

  async exportQuestionnaireReport(data: any) {
    try {
      const res = await trainClient.get('/survey/export', {
        params: data,
        responseType: 'blob' // Assuming CSV/Excel export returns binary data
      })
      return res.data
    } catch (err) {
      console.error('Export questionnaire report failed:', err)
      throw err
    }
  }
}
