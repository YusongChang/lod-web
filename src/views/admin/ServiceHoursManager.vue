<template>
  <v-container fluid class="pa-6">
    <v-row>
      <v-col cols="12" md="8" lg="6">
        <v-card elevation="2" class="rounded-lg">
          <v-card-title class="text-h6 font-weight-bold pa-4 pb-0">
            系統使用時段
          </v-card-title>

          <v-card-text class="pt-4">
            <v-switch v-model="status" color="success" label="使用狀態" inset hide-details class="mb-6"></v-switch>

            <v-row>
              <v-col cols="12" sm="6">
                <v-text-field v-model="startDateTime" label="開始日期/時間" type="datetime-local" variant="outlined"
                  color="primary" :disabled="!status" prepend-inner-icon="mdi-calendar-start"></v-text-field>
              </v-col>
              <v-col cols="12" sm="6">
                <v-text-field v-model="endDateTime" label="結束日期/時間" type="datetime-local" variant="outlined"
                  color="primary" :disabled="!status" prepend-inner-icon="mdi-calendar-end"></v-text-field>
              </v-col>
            </v-row>
          </v-card-text>

          <v-card-actions class="pa-4 pt-0">
            <v-spacer></v-spacer>
            <v-btn variant="outlined" color="grey-darken-1" class="px-6 mr-2" @click="reset">
              重設
            </v-btn>
            <v-btn color="primary" variant="flat" class="px-6" @click="save" :loading="loading">
              儲存
            </v-btn>
          </v-card-actions>
        </v-card>
      </v-col>
    </v-row>
  </v-container>
</template>

<script setup lang="ts">
import { ref, watch, onMounted } from 'vue'
import { adminService, formatToBackendDateTime, formatToFrontendDateTime } from '@/services/adminService'
import { useSnackbarStore } from '@/stores/snackbar'

const snackbarStore = useSnackbarStore()

const status = ref(false)
const startDateTime = ref('')
const endDateTime = ref('')
const loading = ref(false)

// Temporary storage to remember dates when status is toggled off
const tempStart = ref('')
const tempEnd = ref('')

// ID placeholder if needed for future use (API doc says account: 1)
const currentAccount = ref(1)

const fetchData = async () => {
  loading.value = true
  try {
    const data = await adminService.getServiceHours()
    if (data) {
      status.value = data.status === '1'
      startDateTime.value = formatToFrontendDateTime(data.start_at)
      endDateTime.value = formatToFrontendDateTime(data.end_at)
      tempStart.value = startDateTime.value
      tempEnd.value = endDateTime.value
      if (data.account) {
        currentAccount.value = parseInt(data.account) || 1
      }
    }
  } catch (error: any) {
    snackbarStore.showSnackbar('獲取服務時段失敗')
  } finally {
    loading.value = false
  }
}

watch(status, (newVal) => {
  if (!newVal) {
    tempStart.value = startDateTime.value
    tempEnd.value = endDateTime.value
    startDateTime.value = ''
    endDateTime.value = ''
  } else {
    startDateTime.value = tempStart.value
    endDateTime.value = tempEnd.value
  }
})

const reset = () => {
  startDateTime.value = ''
  endDateTime.value = ''
  tempStart.value = ''
  tempEnd.value = ''
}

const save = async () => {
  loading.value = true
  try {
    const res = await adminService.updateServiceHours({
      status: status.value ? 1 : 0,
      account: currentAccount.value,
      start_at: status.value ? formatToBackendDateTime(startDateTime.value) : null,
      end_at: status.value ? formatToBackendDateTime(endDateTime.value) : null
    })
    
    if (res?.error) {
      snackbarStore.showSnackbar(res.error.message || '儲存失敗')
      return
    }

    snackbarStore.showSnackbar('時段設定已儲存', 'success')
  } catch (error: any) {
    snackbarStore.showSnackbar(error.message || '連線失敗，無法儲存資料')
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  fetchData()
})
</script>
