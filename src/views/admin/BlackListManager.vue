<template>
  <v-container fluid class="pa-6">
    <v-card elevation="2" class="rounded-lg">
      <v-card-title class="text-h6 font-weight-bold pa-4 text-error">
        黑名單管理
      </v-card-title>

      <v-card-text>
        <v-row align="center" class="mb-2">
          <v-col cols="auto">
            <v-btn color="error" prepend-icon="mdi-plus" @click="openDialog()">
              新增黑名單
            </v-btn>
          </v-col>
          <v-spacer></v-spacer>
          <v-col cols="12" sm="4">
            <v-text-field v-model="search" append-inner-icon="mdi-magnify" label="搜尋" variant="outlined"
              density="compact" hide-details></v-text-field>
          </v-col>
        </v-row>

        <v-data-table :headers="headers" :items="blacklists" :search="search" :loading="loading"
          class="border rounded-lg">
          <template v-slot:item.actions="{ item }">
            <v-btn icon="mdi-pencil" size="small" color="primary" variant="text" class="mr-2"
              @click="openDialog(item)"></v-btn>
            <v-btn icon="mdi-delete" size="small" color="error" variant="text" @click="confirmDelete(item)"></v-btn>
          </template>
        </v-data-table>
      </v-card-text>
    </v-card>

    <!-- Form Dialog -->
    <v-dialog v-model="dialog" max-width="500px" persistent>
      <v-card>
        <v-toolbar :color="editedItem.id ? 'primary' : 'error'" dark>
          <v-toolbar-title class="text-h6">
            {{ editedItem.id ? '編輯黑名單' : '新增黑名單' }}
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
          </v-form>
        </v-card-text>

        <v-card-actions class="pa-4 pt-0">
          <v-spacer></v-spacer>
          <v-btn variant="text" @click="closeDialog">取消</v-btn>
          <v-btn :color="editedItem.id ? 'primary' : 'error'" variant="flat" @click="save" :disabled="!valid">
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

const search = ref('')
const loading = ref(false)
const dialog = ref(false)
const valid = ref(false)

const headers = [
  { title: '帳號', key: 'student_id', align: 'center' as const },
  { title: '分校', key: 'branch_name', align: 'center' as const },
  { title: '更新時間', key: 'updated_at', align: 'center' as const },
  { title: '操作', key: 'actions', align: 'center' as const, sortable: false },
]

const blacklists = ref<any[]>([])
const divisions = ref<any[]>([])

const defaultItem = {
  id: null as string | number | null,
  branch_id: null as string | number | null,
  student_id: '',
  status: 0 // As per docs, status is always 0 for blacklist
}

const editedItem = reactive({ ...defaultItem })

const fetchData = async () => {
  loading.value = true
  try {
    const results = await Promise.allSettled([
      adminService.getDivisions(),
      adminService.getBlacklist()
    ])

    const divs = results[0].status === 'fulfilled' ? results[0].value : []
    const blist = results[1].status === 'fulfilled' ? results[1].value : []

    if (results[0].status === 'rejected' || results[1].status === 'rejected') {
      snackbarStore.showSnackbar('部分資料獲取失敗')
    }

    divisions.value = divs

    const divisionMap = new Map(divs.map((d: any) => [String(d.id), d.branch]))
    blacklists.value = blist.map((item: any) => ({
      ...item,
      branch_name: divisionMap.get(String(item.branch_id)) || item.branch_id
    }))
  } catch (error: any) {
    snackbarStore.showSnackbar('獲取黑名單列表失敗')
  } finally {
    loading.value = false
  }
}

const openDialog = (item?: any) => {
  if (item) {
    Object.assign(editedItem, item)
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
      status: editedItem.status
    }

    let res
    if (editedItem.id) {
      res = await adminService.updateBlacklist({ id: editedItem.id, ...payload })
    } else {
      res = await adminService.createBlacklist(payload)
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
  if (confirm(`確定要將帳號 [${item.student_id}] 移出黑名單嗎?`)) {
    try {
      const res = await adminService.deleteBlacklist(item.id)
      if (res?.error) {
        snackbarStore.showSnackbar(res.error.message || '移除失敗')
        return
      }
      snackbarStore.showSnackbar('已移出黑名單', 'success')
      await fetchData()
    } catch (error: any) {
      snackbarStore.showSnackbar(error.message || '連線失敗，無法移除資料')
    }
  }
}

onMounted(() => {
  fetchData()
})
</script>
