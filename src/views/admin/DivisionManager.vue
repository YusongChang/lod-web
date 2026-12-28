<template>
  <v-container fluid class="pa-6">
    <v-card elevation="2" class="rounded-lg">
      <v-card-title class="text-h6 font-weight-bold pa-4">
        可使用分校
      </v-card-title>

      <v-card-text>
        <v-row class="mb-4">
          <v-col cols="12" sm="6" md="3">
            <v-switch v-model="allStatus" color="success" label="開啟所有使用狀態" inset hide-details
              @change="toggleStatus('all')"></v-switch>
          </v-col>
          <v-col cols="12" sm="6" md="3">
            <v-switch v-model="multiStatus" color="success" label="多分校使用狀態" inset hide-details
              @change="toggleStatus('multi')"></v-switch>
          </v-col>
        </v-row>

        <v-row align="center" class="mb-2">
          <v-col cols="auto">
            <v-btn color="success" prepend-icon="mdi-plus" @click="openDialog()">
              新增分校
            </v-btn>
          </v-col>
          <v-spacer></v-spacer>
          <v-col cols="12" sm="4">
            <v-text-field v-model="search" append-inner-icon="mdi-magnify" label="搜尋" variant="outlined"
              density="compact" hide-details></v-text-field>
          </v-col>
        </v-row>

        <v-data-table :headers="headers" :items="divisions" :search="search" :loading="loading"
          class="border rounded-lg">
          <template v-slot:item.status="{ item }">
            <v-chip :color="item.status === '1' ? 'success' : 'error'" size="small">
              {{ item.status === '1' ? '啟用' : '停用' }}
            </v-chip>
          </template>

          <template v-slot:item.all_student="{ item }">
            <v-icon :color="item.all_student === '1' ? 'success' : 'grey'">
              {{ item.all_student === '1' ? 'mdi-check-circle' : 'mdi-minus-circle' }}
            </v-icon>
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
            {{ editedItem.id ? '編輯分校' : '新增分校' }}
          </v-toolbar-title>
          <v-spacer></v-spacer>
          <v-btn icon="mdi-close" variant="text" @click="closeDialog"></v-btn>
        </v-toolbar>

        <v-card-text class="pt-6">
          <v-form v-model="valid">
            <v-text-field v-model="editedItem.branch" :rules="[v => !!v || '分校名稱為必填']" label="分校名稱" variant="outlined"
              required></v-text-field>

            <v-row>
              <v-col cols="6">
                <v-switch v-model="editedItem.status" true-value="1" false-value="0" label="使用狀態" color="primary"
                  inset></v-switch>
              </v-col>
              <v-col cols="6">
                <v-switch v-model="editedItem.all_student" true-value="1" false-value="0" label="All Student"
                  color="primary" inset></v-switch>
              </v-col>
            </v-row>

            <v-text-field v-model="editedItem.exp_date" label="使用期限" type="date" variant="outlined"
              :disabled="editedItem.all_student === '1'" class="mt-2" clearable></v-text-field>

            <v-row>
              <v-col cols="6">
                <v-text-field v-model="editedItem.usable_time_start" label="使用時段 (開始)" type="time" variant="outlined"
                  :disabled="editedItem.all_student === '1'" clearable></v-text-field>
              </v-col>
              <v-col cols="6">
                <v-text-field v-model="editedItem.usable_time_end" label="使用時段 (結束)" type="time" variant="outlined"
                  :disabled="editedItem.all_student === '1'" clearable></v-text-field>
              </v-col>
            </v-row>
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
const valid = ref(false)

const headers = [
  { title: '編號', key: 'number', align: 'center' as const },
  { title: '分校名稱', key: 'branch', align: 'center' as const },
  { title: '使用狀態', key: 'status', align: 'center' as const },
  { title: 'All Student', key: 'all_student', align: 'center' as const },
  { title: '更新時間', key: 'updated_at', align: 'center' as const },
  { title: '操作', key: 'actions', align: 'center' as const, sortable: false },
]

const divisions = ref<any[]>([])

const defaultItem = {
  id: null as string | number | null,
  number: '',
  branch: '',
  status: '0',
  all_student: '0',
  exp_date: '',
  usable_time_start: '',
  usable_time_end: '',
  updated_at: ''
}

const editedItem = reactive({ ...defaultItem })

const fetchGlobalStatus = async () => {
  try {
    const switchData = await adminService.getDivisionSwitch()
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
    const res = await adminService.updateDivisionSwitch({
      all_status: allStatus.value ? 1 : 0,
      multi_status: multiStatus.value ? 1 : 0
    })

    if (res?.error) {
      throw new Error(res.error.message || '更新失敗')
    }

    snackbarStore.showSnackbar('狀態更新成功', 'success')
  } catch (error: any) {
    // 恢復狀態
    allStatus.value = prevAll
    multiStatus.value = prevMulti
    snackbarStore.showSnackbar(error.message || '連線失敗，無法更新狀態')
  }
}

const fetchDivisions = async () => {
  loading.value = true
  try {
    const data = await adminService.getDivisions()
    // adminService.getDivisions returns [] on error, but we want to detect if it's an error
    // In this specific service implementation, it returns [] for both "no data" and "error".
    // We'll trust the catch block in the service or improve it there if needed.
    divisions.value = data
  } catch (error: any) {
    snackbarStore.showSnackbar('獲取分校列表失敗')
  } finally {
    loading.value = false
  }
}

const openDialog = (item?: any) => {
  if (item) {
    Object.assign(editedItem, item)
    // HTML time input expects HH:mm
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
      branch: editedItem.branch,
      status: parseInt(editedItem.status) || 0,
      all_student: parseInt(editedItem.all_student) || 0,
      expDate: editedItem.exp_date || null,
      timeStart: editedItem.usable_time_start ? editedItem.usable_time_start + ':00' : null,
      timeEnd: editedItem.usable_time_end ? editedItem.usable_time_end + ':00' : null
    }

    let res
    if (editedItem.id) {
      res = await adminService.updateDivision({ id: editedItem.id, ...payload })
    } else {
      res = await adminService.createDivision(payload)
    }

    if (res?.error) {
      snackbarStore.showSnackbar(res.error.message || '儲存失敗')
      return
    }

    snackbarStore.showSnackbar(editedItem.id ? '修改成功' : '新增成功', 'success')
    closeDialog()
    await fetchDivisions()
  } catch (error: any) {
    snackbarStore.showSnackbar(error.message || '連線失敗，無法儲存資料')
  }
}

const confirmDelete = async (item: any) => {
  if (confirm(`確定要刪除分校 [${item.branch}] 嗎?`)) {
    try {
      const res = await adminService.deleteDivision(item.id)
      if (res?.error) {
        snackbarStore.showSnackbar(res.error.message || '刪除失敗')
        return
      }
      snackbarStore.showSnackbar('刪除成功', 'success')
      await fetchDivisions()
    } catch (error: any) {
      snackbarStore.showSnackbar(error.message || '連線失敗，無法刪除資料')
    }
  }
}

onMounted(() => {
  fetchGlobalStatus()
  fetchDivisions()
})
</script>
