<template>
  <v-container fluid class="pa-6">
    <v-card elevation="2" class="rounded-lg">
      <v-card-title class="text-h6 font-weight-bold pa-4">
        可使用帳號
      </v-card-title>

      <v-card-text>
        <v-row class="mb-4">
          <v-col cols="12" sm="6" md="3">
            <v-switch v-model="allStatus" color="success" label="開啟所有使用狀態" inset hide-details
              @change="toggleStatus('all')"></v-switch>
          </v-col>
          <v-col cols="12" sm="6" md="3">
            <v-switch v-model="multiStatus" color="success" label="多帳號使用狀態" inset hide-details
              @change="toggleStatus('multi')"></v-switch>
          </v-col>
        </v-row>

        <v-row align="center" class="mb-2">
          <v-col cols="auto" class="d-flex gap-2">
            <v-btn color="success" prepend-icon="mdi-plus" @click="openDialog()" class="mr-2">
              增加學員帳號
            </v-btn>
            <v-btn color="secondary" prepend-icon="mdi-file-import" @click="csvDialog = true">
              批次匯入
            </v-btn>
          </v-col>
          <v-spacer></v-spacer>
          <v-col cols="12" sm="4">
            <v-text-field v-model="search" append-inner-icon="mdi-magnify" label="搜尋" variant="outlined"
              density="compact" hide-details></v-text-field>
          </v-col>
        </v-row>

        <v-data-table :headers="headers" :items="accounts" :search="search" :loading="loading"
          class="border rounded-lg">
          <template v-slot:item.status="{ item }">
            <v-chip :color="item.status === '1' ? 'success' : 'error'" size="small">
              {{ item.status === '1' ? '啟用' : '停用' }}
            </v-chip>
          </template>

          <template v-slot:item.actions="{ item }">
            <v-btn icon="mdi-pencil" size="small" color="primary" variant="text" class="mr-2"
              @click="openDialog(item)"></v-btn>
            <v-btn icon="mdi-delete" size="small" color="error" variant="text" @click="confirmDelete(item)"></v-btn>
          </template>
        </v-data-table>
      </v-card-text>
    </v-card>

    <!-- Form Dialog -->
    <v-dialog v-model="dialog" max-width="600px" persistent>
      <v-card>
        <v-toolbar :color="editedItem.id ? 'primary' : 'success'" dark>
          <v-toolbar-title class="text-h6">
            {{ editedItem.id ? '編輯學員' : '新增學員帳號' }}
          </v-toolbar-title>
          <v-spacer></v-spacer>
          <v-btn icon="mdi-close" variant="text" @click="closeDialog"></v-btn>
        </v-toolbar>

        <v-card-text class="pt-6">
          <v-form v-model="valid">
            <v-autocomplete v-model="editedItem.branch_id" :items="divisions" item-title="branch" item-value="id"
              label="分校" variant="outlined" :rules="[v => !!v || '分校為必選']"></v-autocomplete>

            <v-text-field v-model="editedItem.student_id" :rules="[v => !!v || '帳號為必填']" label="帳號" variant="outlined"
              required></v-text-field>

            <v-switch v-model="editedItem.status" true-value="1" false-value="0" label="使用狀態" color="primary"
              inset></v-switch>

            <v-text-field v-model="editedItem.exp_date" label="使用期限" type="date" variant="outlined"
              :disabled="editedItem.status !== '1'" class="mt-2"></v-text-field>

            <v-row>
              <v-col cols="6">
                <v-text-field v-model="editedItem.usable_time_start" label="使用時段 (開始)" type="time" variant="outlined"
                  :disabled="editedItem.status !== '1'"></v-text-field>
              </v-col>
              <v-col cols="6">
                <v-text-field v-model="editedItem.usable_time_end" label="使用時段 (結束)" type="time" variant="outlined"
                  :disabled="editedItem.status !== '1'"></v-text-field>
              </v-col>
            </v-row>

            <v-textarea v-model="editedItem.note" label="備註 50 個字以內" variant="outlined" rows="3"></v-textarea>
          </v-form>
        </v-card-text>

        <v-card-actions class="pa-4 pt-0">
          <v-spacer></v-spacer>
          <v-btn variant="text" @click="closeDialog">取消</v-btn>
          <v-btn :color="editedItem.id ? 'primary' : 'success'" variant="flat" @click="save" :disabled="!valid">
            {{ editedItem.id ? '修改' : '新增' }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- CSV Import Dialog -->
    <v-dialog v-model="csvDialog" max-width="500px">
      <v-card>
        <v-toolbar color="secondary" dark>
          <v-toolbar-title class="text-h6">批次匯入</v-toolbar-title>
          <v-spacer></v-spacer>
          <v-btn icon="mdi-close" variant="text" @click="csvDialog = false"></v-btn>
        </v-toolbar>
        <v-card-text class="pt-6">
          <p class="mb-4 text-body-1 font-weight-medium">
            請使用此 <a href="https://cek.aivod.com.tw/116_api/back/files/account.xlsx"
              class="text-primary text-decoration-none">Excel 範本檔</a> 編輯學生資料後匯入。
          </p>
          <v-file-input v-model="file"
            accept=".csv, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel"
            label="選取檔案" variant="outlined" prepend-icon="mdi-paperclip"></v-file-input>
        </v-card-text>
        <v-card-actions class="pa-4 pt-0">
          <v-spacer></v-spacer>
          <v-btn variant="text" @click="csvDialog = false">取消</v-btn>
          <v-btn color="secondary" variant="flat" @click="uploadCsv" :disabled="!file">
            匯入
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-container>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { adminService } from '@/services/adminService'
import { useSnackbarStore } from '@/stores/snackbar'

const snackbarStore = useSnackbarStore()

const allStatus = ref(false)
const multiStatus = ref(false)
const search = ref('')
const loading = ref(false)
const dialog = ref(false)
const csvDialog = ref(false)
const valid = ref(false)
const file = ref<File | null>(null)

const headers = [
  { title: '帳號', key: 'student_id', align: 'center' as const },
  { title: '分校', key: 'branch_name', align: 'center' as const },
  { title: '使用狀態', key: 'status', align: 'center' as const },
  { title: '更新時間', key: 'updated_at', align: 'center' as const },
  { title: '使用期限', key: 'exp_date', align: 'center' as const },
  { title: '備註', key: 'note', align: 'center' as const },
  { title: '操作', key: 'actions', align: 'center' as const, sortable: false },
]

const accounts = ref<any[]>([])
const divisions = ref<any[]>([])

const defaultItem = {
  id: null as string | number | null,
  branch_id: null as string | number | null,
  student_id: '',
  old_student_id: '',
  status: '0',
  exp_date: '',
  usable_time_start: '',
  usable_time_end: '',
  note: ''
}

const editedItem = reactive({ ...defaultItem })

const fetchGlobalStatus = async () => {
  try {
    const switchData = await adminService.getAccountSwitch()
    if (switchData) {
      allStatus.value = switchData.all_status === '1'
      multiStatus.value = switchData.multi_status === '1'
    }
  } catch (error: any) {
    snackbarStore.showSnackbar('獲取系統全域狀態失敗')
  }
}

const toggleStatus = async (type: 'all' | 'multi') => {
  const prevAll = allStatus.value
  const prevMulti = multiStatus.value

  if (type === 'all' && allStatus.value) multiStatus.value = false
  if (type === 'multi' && multiStatus.value) allStatus.value = false

  try {
    const res = await adminService.updateAccountSwitch({
      all_status: allStatus.value ? 1 : 0,
      multi_status: multiStatus.value ? 1 : 0
    })

    if (res?.error) {
      throw new Error(res.error.message || '更新失敗')
    }

    snackbarStore.showSnackbar('狀態更新成功', 'success')
  } catch (error: any) {
    allStatus.value = prevAll
    multiStatus.value = prevMulti
    snackbarStore.showSnackbar(error.message || '連線失敗，無法更新狀態')
  }
}

const fetchData = async () => {
  loading.value = true
  try {
    const results = await Promise.allSettled([
      adminService.getDivisions(),
      adminService.getAccounts()
    ])

    const divs = results[0].status === 'fulfilled' ? results[0].value : []
    const accs = results[1].status === 'fulfilled' ? results[1].value : []

    if (results[0].status === 'rejected' || results[1].status === 'rejected') {
      snackbarStore.showSnackbar('部分資料獲取失敗')
    }

    divisions.value = divs

    // Map branch_id to branch name for display in table (if backend doesn't provide branch name directly)
    const divisionMap = new Map(divs.map((d: any) => [String(d.id), d.branch]))
    accounts.value = accs.map((acc: any) => {
      return {
        ...acc,
        branch_name: divisionMap.get(String(acc.branch_id)) || acc.branch_id
      }
    })
  } catch (error: any) {
    snackbarStore.showSnackbar('獲取帳號列表失敗')
  } finally {
    loading.value = false
  }
}

const openDialog = (item?: any) => {
  if (item) {
    Object.assign(editedItem, item)
    editedItem.old_student_id = item.student_id
    if (editedItem.usable_time_start) editedItem.usable_time_start = editedItem.usable_time_start.substring(0, 5)
    if (editedItem.usable_time_end) editedItem.usable_time_end = editedItem.usable_time_end.substring(0, 5)
  } else {
    Object.assign(editedItem, defaultItem)
  }
  dialog.value = true
}

const closeDialog = () => {
  dialog.value = false
  Object.assign(editedItem, defaultItem)
}

const save = async () => {
  try {
    const payload = {
      branch_id: editedItem.branch_id,
      student_id: editedItem.student_id,
      status: parseInt(editedItem.status) || 0,
      expDate: editedItem.exp_date || null,
      timeStart: editedItem.usable_time_start ? editedItem.usable_time_start + ':00' : null,
      timeEnd: editedItem.usable_time_end ? editedItem.usable_time_end + ':00' : null,
      note: editedItem.note || ''
    }

    let res
    if (editedItem.id) {
      res = await adminService.updateAccount({
        id: editedItem.id,
        old_student_id: editedItem.old_student_id,
        ...payload
      })
    } else {
      res = await adminService.createAccount(payload)
    }

    if (res?.error) {
      snackbarStore.showSnackbar(res.error.message || '儲存失敗')
      return
    }

    snackbarStore.showSnackbar(editedItem.id ? '修改成功' : '新增成功', 'success')
    closeDialog()
    await fetchData()
  } catch (error: any) {
    snackbarStore.showSnackbar(error.message || '連線失敗，無法儲存資料')
  }
}

const confirmDelete = async (item: any) => {
  if (confirm(`確定要刪除帳號 [${item.student_id}] 嗎?`)) {
    try {
      const res = await adminService.deleteAccount(item.id)
      if (res?.error) {
        snackbarStore.showSnackbar(res.error.message || '刪除失敗')
        return
      }
      snackbarStore.showSnackbar('刪除成功', 'success')
      await fetchData()
    } catch (error: any) {
      snackbarStore.showSnackbar(error.message || '連線失敗，無法刪除資料')
    }
  }
}

const uploadCsv = async () => {
  if (!file.value) return

  try {
    const res = await adminService.uploadAccountExcel(file.value)
    if (res?.error) {
      snackbarStore.showSnackbar(res.error.message || '匯入失敗')
      return
    }
    snackbarStore.showSnackbar('帳號匯入成功', 'success')
    csvDialog.value = false
    file.value = null
    await fetchData()
  } catch (error: any) {
    snackbarStore.showSnackbar(error.message || '連線失敗，無法匯入資料')
  }
}

onMounted(() => {
  fetchGlobalStatus()
  fetchData()
})
</script>
