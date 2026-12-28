<template>
  <v-container fluid class="pa-6">
    <v-card elevation="2" class="rounded-lg">
      <v-card-title class="text-h6 font-weight-bold pa-4">
        問卷管理
      </v-card-title>

      <v-card-text>
        <v-row align="center" class="mb-4">
          <v-col cols="auto" class="d-flex gap-2">
            <v-btn color="success" icon="mdi-text-box-plus" @click="openDialog()" class="mr-2" title="新增問卷"
              :disabled="isAnyLoading"></v-btn>
            <v-btn color="primary" icon="mdi-chart-bar-stacked" @click="openExportDialog" class="mr-2" title="報表"
              :disabled="isAnyLoading"></v-btn>
            <v-btn color="error" icon="mdi-trash-can-outline" @click="deleteSelected"
              :disabled="!selected.length || isAnyLoading" title="刪除所選"></v-btn>
          </v-col>
          <v-spacer></v-spacer>
          <v-col cols="12" sm="4">
            <v-text-field v-model="search" append-inner-icon="mdi-magnify" label="搜尋" variant="outlined"
              density="compact" hide-details></v-text-field>
          </v-col>
        </v-row>

        <v-data-table v-model="selected" :headers="headers" :items="questionnaires" :search="search"
          :loading="isAnyLoading" show-select class="border rounded-lg" item-value="id">
          <template v-slot:item.active="{ item }">
            <v-chip :color="item.active ? 'success' : 'error'" size="small">
              {{ item.active ? '是' : '否' }}
            </v-chip>
          </template>

          <template v-slot:item.actions="{ item }">
            <v-btn icon="mdi-pencil" size="small" color="primary" variant="text" @click="openDialog(item)"
              :disabled="isAnyLoading"></v-btn>
          </template>
        </v-data-table>
      </v-card-text>
    </v-card>

    <!-- Main Questionnaire Dialog -->
    <v-dialog v-model="dialog" max-width="1000px" persistent scrollable>
      <v-card>
        <v-toolbar color="primary" dark>
          <v-toolbar-title class="text-h6">
            {{ editedItem.id ? '編輯問卷' : '新增問卷' }}
          </v-toolbar-title>
          <v-spacer></v-spacer>
          <v-btn icon="mdi-close" variant="text" @click="closeDialog"></v-btn>
        </v-toolbar>

        <v-card-text class="pa-4">
          <v-row>
            <v-col cols="12" sm="6">
              <v-text-field v-model="editedItem.title" label="問卷名稱" variant="outlined"></v-text-field>
            </v-col>
            <v-col cols="12" sm="6">
              <v-text-field v-model="editedItem.start" label="開始時間" type="datetime-local"
                variant="outlined"></v-text-field>
            </v-col>
            <v-col cols="12" sm="6">
              <v-textarea v-model="editedItem.remark" label="問卷說明" variant="outlined" rows="3"></v-textarea>
            </v-col>
            <v-col cols="12" sm="6">
              <v-text-field v-model="editedItem.end" label="結束時間" type="datetime-local"
                variant="outlined"></v-text-field>
              <v-switch v-model="editedItem.active" color="success" label="是否啟用" inset></v-switch>
            </v-col>
          </v-row>

          <v-divider class="my-4"></v-divider>

          <div class="text-h6 mb-2">題目列表</div>

          <v-row class="mb-2">
            <v-col>
              <v-btn color="primary" prepend-icon="mdi-plus" @click="openQuestionDialog()" class="mr-2">新增題目</v-btn>
              <v-btn color="error" prepend-icon="mdi-trash-can-outline" @click="deleteSelectedQuestions"
                :disabled="!qSelected.length">刪除題目</v-btn>
            </v-col>
          </v-row>

          <v-data-table v-model="qSelected" :headers="qHeaders" :items="editedItem.questions" show-select
            class="border rounded" hide-default-footer item-value="_localId">
            <template v-slot:item.type="{ item }">
              {{ getTypeLabel(Number(item.type)) }}
            </template>
            <template v-slot:item.actions="{ item }">
              <v-btn icon="mdi-pencil" size="small" color="primary" variant="text"
                @click="openQuestionDialog(item)"></v-btn>
            </template>
          </v-data-table>
        </v-card-text>

        <v-card-actions class="pa-4 pt-0">
          <v-spacer></v-spacer>
          <v-btn color="primary" variant="flat" @click="save" :loading="saveLoading">
            {{ editedItem.id ? '修改' : '建立' }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- Question Editor Dialog -->
    <v-dialog v-model="qDialog" max-width="800px" persistent>
      <v-card>
        <v-toolbar color="secondary" dark>
          <v-toolbar-title class="text-h6">
            {{ isEditingQuestion ? '修改題目' : '新增題目' }}
          </v-toolbar-title>
          <v-spacer></v-spacer>
          <v-btn icon="mdi-close" variant="text" @click="qDialog = false"></v-btn>
        </v-toolbar>
        <v-card-text class="pa-4">
          <v-row>
            <v-col cols="12" sm="6">
              <v-text-field v-model="editedQuestion.title" label="題目" variant="outlined"></v-text-field>
            </v-col>
            <v-col cols="12" sm="6">
              <v-select v-model="editedQuestion.type" :items="typeArr" item-title="text" item-value="val" label="題型"
                variant="outlined" :disabled="isEditingQuestion"></v-select>
            </v-col>
          </v-row>

          <template v-if="[1, 2].includes(Number(editedQuestion.type))">
            <v-divider class="my-4"></v-divider>
            <div class="text-h6 mb-2">答案列表</div>
            <v-btn color="secondary" prepend-icon="mdi-plus" @click="openOptionDialog()" class="mb-4">新增選項</v-btn>

            <v-data-table :headers="optHeaders" :items="editedQuestion.options" class="border rounded"
              hide-default-footer>
              <template v-slot:item.actions="{ item, index }">
                <v-btn icon="mdi-pencil" size="small" color="primary" variant="text"
                  @click="openOptionDialog(item, index)"></v-btn>
                <v-btn icon="mdi-trash-can-outline" size="small" color="error" variant="text"
                  @click="deleteOption(index)"></v-btn>
              </template>
            </v-data-table>
          </template>
        </v-card-text>
        <v-card-actions class="pa-4 pt-0">
          <v-spacer></v-spacer>
          <v-btn color="secondary" variant="flat" @click="saveQuestion">
            {{ isEditingQuestion ? '修改' : '新增' }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- Option Editor Dialog -->
    <v-dialog v-model="optDialog" max-width="400px">
      <v-card>
        <v-card-title class="bg-grey-lighten-2 text-h6">
          {{ editedOptionIndex > -1 ? '修改選項' : '新增選項' }}
        </v-card-title>
        <v-card-text class="pt-4">
          <v-text-field v-model="optText" label="選項文字" variant="outlined" hide-details></v-text-field>
        </v-card-text>
        <v-card-actions>
          <v-spacer></v-spacer>
          <v-btn variant="text" @click="optDialog = false">取消</v-btn>
          <v-btn color="primary" @click="saveOption">確定</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- Export Report Dialog -->
    <v-dialog v-model="exportDialog" max-width="600px">
      <v-card>
        <v-toolbar color="grey-darken-3" dark>
          <v-toolbar-title class="text-h6">匯出報表</v-toolbar-title>
          <v-spacer></v-spacer>
          <v-btn icon="mdi-close" variant="text" @click="exportDialog = false"></v-btn>
        </v-toolbar>
        <v-card-text class="pt-4">
          <v-tabs v-model="expTab" color="primary" class="mb-4">
            <v-tab value="student">依學生</v-tab>
            <v-tab value="course">依課程</v-tab>
            <v-tab value="teacher">依師資</v-tab>
          </v-tabs>

          <v-window v-model="expTab">
            <v-window-item value="student">
              <v-text-field v-model="expFilters.studentName" label="輸入學生姓名" variant="outlined"></v-text-field>
            </v-window-item>
            <v-window-item value="course">
              <v-autocomplete v-model="expFilters.categoryId" :items="categories" item-title="name" item-value="id"
                label="輸入考試別與科目資料" variant="outlined"></v-autocomplete>
            </v-window-item>
            <v-window-item value="teacher">
              <v-autocomplete v-model="expFilters.teacherId" :items="teachers" item-title="name" item-value="id"
                label="輸入教師" variant="outlined" class="mb-4"></v-autocomplete>
              <v-autocomplete v-model="expFilters.courseId" :items="courses" item-title="name" item-value="id"
                label="輸入科目" variant="outlined"></v-autocomplete>
            </v-window-item>
          </v-window>

          <v-autocomplete v-model="expFilters.questionnaireId" :items="questionnaires" item-title="title"
            item-value="id" label="問卷名稱" variant="outlined" class="mt-4"></v-autocomplete>

          <v-row class="mt-2">
            <v-col cols="6">
              <v-text-field v-model="expFilters.startDate" label="開始日期" type="date" variant="outlined"></v-text-field>
            </v-col>
            <v-col cols="6">
              <v-text-field v-model="expFilters.endDate" label="結束日期" type="date" variant="outlined"></v-text-field>
            </v-col>
          </v-row>
        </v-card-text>
        <v-card-actions class="pa-4 pt-0">
          <v-spacer></v-spacer>
          <v-btn color="primary" variant="flat" @click="exportReport" :loading="exportLoading">匯出</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-container>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { adminService, formatToBackendDateTime, formatToFrontendDateTime } from '@/services/adminService'
import { useSnackbarStore } from '@/stores/snackbar'

const snackbarStore = useSnackbarStore()

// State
const search = ref('')
const loading = ref(false)
const saveLoading = ref(false)
const exportLoading = ref(false)
const deleteLoadingId = ref<number | null>(null)
const isAnyLoading = computed(() => loading.value || saveLoading.value || exportLoading.value || deleteLoadingId.value !== null || detailLoadingId.value !== null)

const dialog = ref(false)
const qDialog = ref(false)
const optDialog = ref(false)
const exportDialog = ref(false)
const expTab = ref('student')

const selected = ref<any[]>([])
const qSelected = ref<any[]>([])

const questionnaires = ref<any[]>([])
const categories = ref<any[]>([])
const teachers = ref<any[]>([])
const courses = ref<any[]>([])

// Headers
const headers = [
  { title: '問卷名稱', key: 'title', align: 'start' as const },
  { title: '是否啟用', key: 'active', align: 'center' as const },
  { title: '開始時間', key: 'start', align: 'center' as const },
  { title: '結束時間', key: 'end', align: 'center' as const },
  { title: '回覆數量', key: 'reply', align: 'center' as const },
  { title: '操作', key: 'actions', align: 'center' as const, sortable: false },
]

const qHeaders = [
  { title: '題目', key: 'title', align: 'start' as const },
  { title: '題型', key: 'type', align: 'center' as const },
  { title: '操作', key: 'actions', align: 'center' as const, sortable: false },
]

const optHeaders = [
  { title: '選項', key: 'title', align: 'start' as const },
  { title: '操作', key: 'actions', align: 'center' as const, sortable: false },
]

const typeArr = [
  { text: '單選', val: '1' },
  { text: '多選', val: '2' },
  { text: '滿意度', val: '3' }
]

const getTypeLabel = (val: any) => typeArr.find(t => String(t.val) === String(val))?.text || ''

// Form Data
const defaultItem = {
  id: null as number | null,
  title: '',
  start: '',
  end: '',
  remark: '',
  active: false,
  questions: [] as any[]
}
const editedItem = reactive({ ...defaultItem })

const defaultQuestion = { _localId: null as number | null, id: null, title: '', type: '1', options: [] as any[] }
const editedQuestion = reactive({ ...defaultQuestion })
const isEditingQuestion = computed(() => editedQuestion._localId !== null)

const optText = ref('')
const editedOptionIndex = ref(-1)

const expFilters = reactive({
  studentName: '',
  categoryId: null,
  teacherId: null,
  courseId: null,
  questionnaireId: null,
  startDate: '',
  endDate: ''
})

// Methods
const fetchData = async () => {
  loading.value = true
  try {
    const data = await adminService.getQuestionnaires()
    questionnaires.value = data
  } catch (err: any) {
    snackbarStore.showSnackbar('讀取資料失敗')
  } finally {
    loading.value = false
  }
}

const detailLoadingId = ref<number | null>(null)

const openDialog = async (item?: any) => {
  if (item) {
    detailLoadingId.value = item.id
    try {
      const detailQuestions = await adminService.getQuestionnaireDetail(item.id)
      // Map backend data to frontend model
      Object.assign(editedItem, {
        ...item,
        start: formatToFrontendDateTime(item.start),
        end: formatToFrontendDateTime(item.end),
        active: !!item.active,
        // Create a local ID for drag/drop or selection if needed, copy questions
        questions: (detailQuestions || []).map((q: any, index: number) => ({
          ...q,
          type: String(q.type),
          _localId: index + 1
        }))
      })
    } catch (err: any) {
      snackbarStore.showSnackbar('讀取題目資料失敗')
      return // Don't open dialog if it fails
    } finally {
      detailLoadingId.value = null
    }
  } else {
    Object.assign(editedItem, { ...defaultItem, questions: [] })
  }
  qSelected.value = []
  dialog.value = true
}

const closeDialog = () => {
  dialog.value = false
}

const save = async () => {
  if (!editedItem.title || !editedItem.start || !editedItem.end || !editedItem.questions.length) {
    snackbarStore.showSnackbar('請填寫完整問卷資訊並至少新增一個題目!')
    return
  }

  if (new Date(editedItem.start) >= new Date(editedItem.end)) {
    snackbarStore.showSnackbar('結束時間必須大於開始時間!')
    return
  }

  saveLoading.value = true
  try {
    const payload = {
      ...editedItem,
      start: formatToBackendDateTime(editedItem.start),
      end: formatToBackendDateTime(editedItem.end),
      active: editedItem.active ? 1 : 0,
      // Remove internal _localId before sending
      questions: editedItem.questions.map(q => {
        const { _localId, ...rest } = q
        return {
          ...rest,
          type: String(q.type),
          multi_select: String(q.type) === '2' ? 1 : 0
        }
      })
    }

    await adminService.saveQuestionnaire(payload)
    snackbarStore.showSnackbar(editedItem.id ? '修改成功' : '新增成功', 'success')
    closeDialog()
    fetchData()
  } catch (err: any) {
    snackbarStore.showSnackbar('儲存失敗')
  } finally {
    saveLoading.value = false
  }
}

const deleteSelected = async () => {
  if (!selected.value.length) return
  if (confirm(`確定刪除選擇的 ${selected.value.length} 筆問卷？`)) {
    deleteLoadingId.value = 1 // Use an arbitrary ID for general delete loader
    try {
      const ids = selected.value.map(item => item)
      await adminService.deleteQuestionnaire(ids)
      snackbarStore.showSnackbar('刪除成功', 'success')
      selected.value = []
      fetchData()
    } catch (err: any) {
      snackbarStore.showSnackbar('刪除失敗')
    } finally {
      deleteLoadingId.value = null
    }
  }
}

// Question Logic
const openQuestionDialog = (item?: any) => {
  if (item) {
    Object.assign(editedQuestion, JSON.parse(JSON.stringify(item)))
  } else {
    Object.assign(editedQuestion, { ...defaultQuestion, _localId: null })
  }
  qDialog.value = true
}

const saveQuestion = () => {
  if (!editedQuestion.title) {
    snackbarStore.showSnackbar('請輸入題目')
    return
  }

  if ([1, 2].includes(Number(editedQuestion.type)) && !editedQuestion.options.length) {
    snackbarStore.showSnackbar('選擇題需至少包含一個選項')
    return
  }

  if (isEditingQuestion.value) {
    const index = editedItem.questions.findIndex(q => q._localId === editedQuestion._localId)
    if (index > -1) {
      editedItem.questions[index] = { ...editedQuestion }
    }
  } else {
    const maxId = editedItem.questions.reduce((max, q) => Math.max(max, q._localId || 0), 0)
    editedItem.questions.push({ ...editedQuestion, _localId: maxId + 1 })
  }
  qDialog.value = false
}

const deleteSelectedQuestions = () => {
  editedItem.questions = editedItem.questions.filter(q => !qSelected.value.includes(q._localId))
  qSelected.value = []
}

// Option Logic
const openOptionDialog = (item?: any, index = -1) => {
  editedOptionIndex.value = index
  optText.value = item ? item.title : ''
  optDialog.value = true
}

const saveOption = () => {
  const text = optText.value.trim()
  if (!text) {
    snackbarStore.showSnackbar('請輸入選項文字')
    return
  }

  if (editedOptionIndex.value > -1) {
    editedQuestion.options[editedOptionIndex.value].title = text
  } else {
    editedQuestion.options.push({ title: text })
  }
  optDialog.value = false
}

const deleteOption = (index: number) => {
  editedQuestion.options.splice(index, 1)
}

// Export Report Logic
const openExportDialog = async () => {
  exportDialog.value = true
  if (!categories.value.length) {
    try {
      const results = await Promise.allSettled([
        adminService.getQuestionnaireFilters('category'),
        adminService.getQuestionnaireFilters('teacher'),
        adminService.getQuestionnaireFilters('course')
      ])
      categories.value = results[0].status === 'fulfilled' ? results[0].value : []
      teachers.value = results[1].status === 'fulfilled' ? results[1].value : []
      courses.value = results[2].status === 'fulfilled' ? results[2].value : []
    } catch (err: any) {
      snackbarStore.showSnackbar(`無法載入篩選條件`)
      console.error('無法載入篩選條件:', err)
    }
  }
}

const exportReport = async () => {
  let searchType = 1
  if (expTab.value === 'student') {
    searchType = 1
    if (!expFilters.studentName) return snackbarStore.showSnackbar('學生姓名未填寫')
  } else if (expTab.value === 'course') {
    searchType = 2
    if (!expFilters.categoryId) return snackbarStore.showSnackbar('考試別與科目資料未填寫')
  } else if (expTab.value === 'teacher') {
    searchType = 3
    if (!expFilters.teacherId || !expFilters.courseId) return snackbarStore.showSnackbar('老師或科目未填寫')
  }

  if (!expFilters.questionnaireId) return snackbarStore.showSnackbar('問卷名稱未填寫')
  if (!expFilters.startDate || !expFilters.endDate) return snackbarStore.showSnackbar('時間欄位未填寫')

  exportLoading.value = true
  try {
    const payload = {
      search_type: searchType,
      student_name: expFilters.studentName,
      survey_main_id: expFilters.questionnaireId,
      unique_course_id: expFilters.categoryId,
      course_id: expFilters.courseId,
      teacher_id: expFilters.teacherId,
      survey_write_start_date: expFilters.startDate, // Might need ISO formatting depending on backend
      survey_write_end_date: expFilters.endDate
    }

    const blob = await adminService.exportQuestionnaireReport(payload)
    // Create a link element, hide it, direct it towards the blob, and then 'click' it programatically
    const url = window.URL.createObjectURL(new Blob([blob]))
    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', `問卷報表_${new Date().getTime()}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)

    snackbarStore.showSnackbar('匯出成功', 'success')
    exportDialog.value = false
  } catch (err: any) {
    snackbarStore.showSnackbar('匯出失敗')
  } finally {
    exportLoading.value = false
  }
}

onMounted(() => {
  fetchData()
})
</script>
