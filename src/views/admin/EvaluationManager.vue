<template>
  <v-container fluid class="pa-6">
    <v-card elevation="2" class="rounded-lg">
      <v-card-title class="text-h6 font-weight-bold pa-4">
        評量報表
      </v-card-title>

      <v-tabs v-model="apiYear" color="primary" align-tabs="start" class="px-4" :disabled="isAnyLoading">
        <v-tab value="legacy">115 學年度</v-tab>
        <v-tab value="modern">116 學年度之後</v-tab>
      </v-tabs>

      <v-divider></v-divider>

      <v-tabs v-model="tab" color="primary" align-tabs="start" class="px-4" :disabled="isAnyLoading">
        <v-tab value="understanding">理解度</v-tab>
        <v-tab value="evaluation">課程評價</v-tab>
        <v-tab value="quiz">測驗分數</v-tab>
      </v-tabs>

      <v-card-text class="pt-6">
        <v-row class="mb-2">
          <v-col cols="12" sm="6" md="2">
            <v-text-field v-model="filters.year" label="年度" variant="outlined" density="compact" hide-details
              clearable></v-text-field>
          </v-col>
          <v-col cols="12" sm="6" md="2">
            <v-text-field v-model="filters.classify" label="考試別" variant="outlined" density="compact" hide-details
              clearable></v-text-field>
          </v-col>
          <v-col cols="12" sm="6" md="2">
            <v-text-field v-model="filters.class" label="班別" variant="outlined" density="compact" hide-details
              clearable></v-text-field>
          </v-col>
          <v-col cols="12" sm="6" md="2">
            <v-text-field v-model="filters.subject" label="科目" variant="outlined" density="compact" hide-details
              clearable></v-text-field>
          </v-col>
          <v-col cols="12" sm="6" md="2">
            <v-text-field v-model="filters.teacher" label="師資" variant="outlined" density="compact" hide-details
              clearable></v-text-field>
          </v-col>
          <v-col cols="12" md="2" class="d-flex ga-2">
            <v-btn color="grey" variant="outlined" prepend-icon="mdi-refresh" @click="resetSearch"
              :disabled="isSearchEmpty || isAnyLoading" class="flex-1-1">重設</v-btn>
            <v-btn color="primary" prepend-icon="mdi-magnify" @click="search" :disabled="isSearchEmpty || isAnyLoading"
              class="flex-1-1">搜尋</v-btn>
          </v-col>
        </v-row>

        <div class="d-flex justify-end mb-2">
          <v-btn color="secondary" variant="outlined" prepend-icon="mdi-export" @click="exportData"
            :disabled="isAnyLoading || items.length === 0">匯出</v-btn>
        </div>

        <v-data-table v-model="selected" :headers="headers" :items="items" :loading="loading" show-select
          class="border rounded-lg" :class="{ 'pe-none': isAnyLoading }" :disabled="isAnyLoading">
          <template v-slot:item.review="{ item }">
            <v-btn icon="mdi-eye" size="small" color="primary" variant="text" @click="openReviewDialog(item)"
              :loading="reviewLoadingId === item.no" :disabled="isAnyLoading"></v-btn>
          </template>
          <template #no-data>
            無任何資料
          </template>
        </v-data-table>
      </v-card-text>
    </v-card>

    <!-- Review Dialog -->
    <v-dialog v-model="reviewDialog" max-width="800px">
      <v-card>
        <v-toolbar color="grey-darken-3" dark>
          <v-toolbar-title class="text-h6">
            {{ currentTabTitle }} 檢視
          </v-toolbar-title>
          <v-spacer></v-spacer>
          <v-btn icon="mdi-close" variant="text" @click="reviewDialog = false"></v-btn>
        </v-toolbar>

        <v-card-subtitle class="pt-4 pb-2 text-h6">
          {{ reviewSubtitle }}
        </v-card-subtitle>

        <v-card-text>
          <v-table class="border rounded">
            <thead>
              <tr>
                <th class="text-left">No.</th>
                <th class="text-left">課程名稱</th>
                <th class="text-left">{{ currentColumnName }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in reviewList" :key="item.no">
                <td>{{ item.no }}</td>
                <td>{{ item.name }}</td>
                <td>{{ item.values }}</td>
              </tr>
              <tr class="font-weight-bold bg-grey-lighten-4">
                <td colspan="2" class="text-right">平均</td>
                <td>{{ reviewAvg }}</td>
              </tr>
            </tbody>
          </v-table>
        </v-card-text>

        <v-card-actions class="pa-4 pt-0">
          <v-spacer></v-spacer>
          <v-btn color="secondary" variant="outlined" @click="exportReviewData"
            :disabled="reviewList.length === 0">匯出檢視</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-container>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch, onMounted } from 'vue'
import { adminService } from '@/services/adminService'
import { useSnackbarStore } from '@/stores/snackbar'
import ExcelJS from 'exceljs'
import { saveAs } from 'file-saver'
import { delay } from '@/utils'

const apiYear = ref(localStorage.getItem('evaluationManager_apiYear') || 'legacy')
const tab = ref(localStorage.getItem('evaluationManager_tab') || 'understanding')
const loading = ref(false)
const reviewLoadingId = ref<number | null>(null)
const isAnyLoading = computed(() => loading.value || reviewLoadingId.value !== null)

const selected = ref([])
const reviewDialog = ref(false)
const snackbarStore = useSnackbarStore()

const filters = reactive({
  year: '',
  classify: '',
  class: '',
  subject: '',
  teacher: ''
})

const isSearchEmpty = computed(() => {
  return !filters.year && !filters.classify && !filters.class && !filters.subject && !filters.teacher
})



const currentTabTitle = computed(() => {
  switch (tab.value) {
    case 'understanding': return '理解度'
    case 'quiz': return '測驗分數'
    case 'evaluation': return '課程評價'
    default: return ''
  }
})

const currentColumnName = computed(() => {
  switch (tab.value) {
    case 'understanding': return '理解度%'
    case 'quiz': return '分數'
    case 'evaluation': return '星數'
    default: return ''
  }
})

const headers = [
  { title: 'No.', key: 'no', align: 'center' as const },
  { title: '年度', key: 'year', align: 'center' as const },
  { title: '考試別', key: 'classify', align: 'center' as const },
  { title: '班別', key: 'class', align: 'center' as const },
  { title: '科目', key: 'subject', align: 'center' as const },
  { title: '師資', key: 'teacher', align: 'center' as const },
  { title: '堂數', key: 'courNo', align: 'center' as const },
  { title: '平均', key: 'avg', align: 'center' as const },
  { title: '筆數', key: 'total', align: 'center' as const },
  { title: '檢視', key: 'review', align: 'center' as const, sortable: false },
]

const items = ref<any[]>([])
const reviewList = ref<any[]>([])
const reviewSubtitle = ref('')
const reviewAvg = ref(0)

onMounted(() => {
  // 僅在畫面載入時觸發一次
  fetchItems()
})

watch(tab, (newVal) => {
  localStorage.setItem('evaluationManager_tab', newVal)
  fetchItems()
})

watch(apiYear, (newVal) => {
  localStorage.setItem('evaluationManager_apiYear', newVal)
  fetchItems()
})

const fetchItems = async () => {
  loading.value = true
  items.value = []
  selected.value = []

  try {
    await delay(2000) // 延遲 2 秒以測試 Loading 狀態
    const data = await adminService.getEvaluationReport(
      apiYear.value === 'legacy',
      tab.value as any,
      filters
    )

    if (data?.error) {
      snackbarStore.showSnackbar(data.error.message)
    } else {
      items.value = data?.list || []
    }
  } catch (error) {
    console.error(error)
  } finally {
    loading.value = false
  }
}

const search = () => {
  fetchItems()
}

const resetSearch = () => {
  filters.year = ''
  filters.classify = ''
  filters.class = ''
  filters.subject = ''
  filters.teacher = ''
  fetchItems()
}

const openReviewDialog = async (item: any) => {
  reviewLoadingId.value = item.no
  reviewSubtitle.value = `${item.year}${item.classify}${item.subject}${item.class};${item.teacher}第${item.courNo}堂`
  reviewAvg.value = item.avg

  try {
    reviewList.value = []
    await delay(2000) // 延遲 2 秒以測試 Loading 狀態
    const data = await adminService.getEvaluationReview(
      apiYear.value === 'legacy',
      tab.value as any,
      item
    )

    if (data?.error) {
      snackbarStore.showSnackbar(data.error.message)
    } else {
      const list = data?.list || []
      reviewList.value = list.map((i: any, idx: number) => ({
        no: i.no || idx + 1,
        name: i.name || i.courName || '',
        values: i.values || i.value || ''
      }))
    }
    reviewDialog.value = true
  } catch (error) {
    console.error(error)
  } finally {
    reviewLoadingId.value = null
  }
}

const exportData = async () => {
  const workbook = new ExcelJS.Workbook()
  const worksheet = workbook.addWorksheet('總表')

  const today = new Date()
  const dateStr = `${today.getFullYear()}/${today.getMonth() + 1}/${today.getDate()}`
  worksheet.getCell('A1').value = dateStr

  const headerRow = worksheet.getRow(2)
  const headerCols = ['資料序號 no', '年度', '考試別', '班別', '科目', '師資', '堂數', currentColumnName.value + '平均值', '筆數']
  headerRow.values = headerCols

  const dataToExport = selected.value.length > 0 ? selected.value : items.value

  dataToExport.forEach((item) => {
    worksheet.addRow([
      item.no, item.year, item.classify, item.class, item.subject, item.teacher, item.courNo, item.avg, item.total
    ])
  })

  const buffer = await workbook.xlsx.writeBuffer()
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
  saveAs(blob, '評量報表_總表.xlsx')
}

const exportReviewData = async () => {
  const workbook = new ExcelJS.Workbook()
  const worksheet = workbook.addWorksheet('檢視表')

  const today = new Date()
  const dateStr = `${today.getFullYear()}/${today.getMonth() + 1}/${today.getDate()}`
  worksheet.getCell('A1').value = dateStr

  const headerRow = worksheet.getRow(2)
  const headerCols = ['資料序號', '課程名稱', currentColumnName.value]
  headerRow.values = headerCols

  reviewList.value.forEach((item) => {
    worksheet.addRow([
      item.no, item.name, item.values
    ])
  })

  const buffer = await workbook.xlsx.writeBuffer()
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
  saveAs(blob, `評量報表_詳情_${reviewSubtitle.value}.xlsx`)
}

</script>
