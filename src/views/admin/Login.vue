<template>
  <v-app class="bg-background">
    <v-main>
      <v-container class="fill-height" fluid>
        <v-row align="center" justify="center">
          <v-col cols="12" sm="8" md="6" lg="4">
            <v-card class="elevation-12 rounded-xl pa-6">
              <v-card-title class="text-center text-h5 font-weight-bold mb-4">
                <v-icon size="large" color="primary" class="mr-2">mdi-shield-account</v-icon>
                LOD Web 管理者登入
              </v-card-title>

              <v-card-text>
                <form @submit.prevent="submit">
                  <v-text-field v-model="account.value.value" :error-messages="account.errorMessage.value"
                    label="帳號 (Account)" prepend-inner-icon="mdi-account" variant="outlined" color="primary"
                    rounded="lg" class="mb-4" autofocus></v-text-field>

                  <v-text-field v-model="password.value.value" :error-messages="password.errorMessage.value"
                    label="密碼 (Password)" prepend-inner-icon="mdi-lock"
                    :append-inner-icon="showPassword ? 'mdi-eye-off' : 'mdi-eye'"
                    :type="showPassword ? 'text' : 'password'" variant="outlined" color="primary" rounded="lg"
                    @click:append-inner="showPassword = !showPassword" class="mb-6"></v-text-field>

                  <v-btn block color="primary" size="x-large" rounded="lg" type="submit" :loading="loading"
                    class="text-body-1 font-weight-bold">
                    登入 <v-icon right class="ml-2">mdi-arrow-right</v-icon>
                  </v-btn>
                </form>
              </v-card-text>
            </v-card>
          </v-col>
        </v-row>
      </v-container>
    </v-main>
  </v-app>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useField, useForm } from 'vee-validate'
import { useAdminAuthStore } from '@/stores/adminAuth'
import { useSnackbarStore } from '@/stores/snackbar'

const router = useRouter()
const adminAuthStore = useAdminAuthStore()
const snackbarStore = useSnackbarStore()
const showPassword = ref(false)
const loading = ref(false)

// Initialize vee-validate form
const { handleSubmit } = useForm()

// Define validation rules manually since we aren't importing specific rules to keep it lightweight
const isRequired = (value: string) => {
  if (value && value.trim()) return true
  return '此為必填欄位'
}

const account = useField('account', isRequired)
const password = useField('password', isRequired)

const submit = handleSubmit(async (values) => {
  loading.value = true

  try {
    // 模擬網路延遲
    await new Promise(resolve => setTimeout(resolve, 600))

    // 前端驗證邏輯
    if (values.account === 'admin123' && values.password === 'admin123') {
      adminAuthStore.login({
        account: values.account as string,
        username: '超級管理者',
        token: 'admin-session-token'
      })

      // 登入成功，導向第一個管理頁面
      router.push('/supercek/division-manager')
    } else {
      snackbarStore.showSnackbar('帳號或密碼錯誤')
    }
  } catch (error) {
    console.error('Login failed:', error)
  } finally {
    loading.value = false
  }
})
</script>
