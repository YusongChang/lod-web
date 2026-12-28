<template>
  <div class="home-wrapper">
    <div class="bg-container">
      <img class="bg-img" src="@/assets/img/LOD_CEK_HOME_NOBTN.jpg" alt="" draggable="false" />

      <!-- 左側登入按鈕 (115) -->
      <div id="enter-btn" @click="openLoginDialog('legacy')"></div>

      <!-- 右側登入按鈕 (116) -->
      <div id="course-116-btn" @click="openLoginDialog('modern')"></div>
    </div>

    <v-dialog v-model="showLoginDialog" persistent max-width="520">
      <v-card class="login-card">
        <v-toolbar color="#fb8c00" class="login-toolbar px-6" flat>
          <v-toolbar-title class="text-center login-title">
            <v-icon size="24">mdi-account</v-icon>
            {{ authStore.isLegacy ? '115' : '116' }} 學員登入
          </v-toolbar-title>
          <v-btn icon color="white" variant="text" size="small" @click="closeLoginDialog">
            <v-icon size="28">mdi-close</v-icon>
          </v-btn>
        </v-toolbar>

        <v-card-text class="login-card-body py-4 px-2">
          <div class="field-wrapper mb-6">
            <v-text-field v-model="account" :error-messages="errors.account" label="Account帳號"
              prepend-inner-icon="mdi-account" color="error" variant="solo" rounded="pill" flat bg-color="#eeeeee"
              class="custom-field" persistent-placeholder autofocus @keyup.enter="focusPassword"
              @blur="handleBlur('account')" />
          </div>
          <div class="field-wrapper mb-4">
            <v-text-field ref="passwordField" v-model="password" :error-messages="errors.password" label="Password密碼"
              prepend-inner-icon="mdi-lock" :type="showPassword ? 'text' : 'password'" color="error" variant="solo"
              rounded="pill" flat bg-color="#eeeeee" class="custom-field" persistent-placeholder @keyup.enter="login"
              @blur="handleBlur('password')" />
          </div>
        </v-card-text>

        <v-card-actions class="justify-end bg-white">
          <v-btn class="login-btn px-8 text-white" size="small" variant="flat" :loading="isLoggingIn" @click="login">
            登入
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import type { AcademicYearType } from '@/types/auth'
import { useAppStore } from '@/stores/app'
import { legacyService, modernService, permissionService } from '@/services/studentService'
import type { LoginResult } from '@/types/student'
import { XMLParser } from 'fast-xml-parser'
import { useSnackbarStore } from '@/stores/snackbar'
import { useForm, useField } from 'vee-validate'

const router = useRouter()
const authStore = useAuthStore()
const appStore = useAppStore()
const snackbarStore = useSnackbarStore()

// --- 驗證規則 ---
const accountRule = (value: string) => {
  if (!value) return '欄位必填'
  if (/\s/.test(value)) return '禁止輸入空白字元'
  if (/[^\x20-\x7E]/.test(value)) return '禁止輸入全型字元'
  if (!/^[A-Za-z][0-9]{9}$/.test(value)) return '帳號格式錯誤 (1位英文字母 + 9位數字)'
  return true
}

const passwordRule = (value: string) => {
  if (!value) return '欄位必填'
  if (/\s/.test(value)) return '禁止輸入空白字元'
  if (/[^\x20-\x7E]/.test(value)) return '禁止輸入全型字元'
  if (value.length < 4) return '密碼至少4碼'
  return true
}

const { validate, errors, resetForm, validateField } = useForm()

// --- 表單資料 ---
const { value: account } = useField<string>('account', accountRule, { initialValue: '', validateOnValueUpdate: false })
const { value: password } = useField<string>('password', passwordRule, { initialValue: '', validateOnValueUpdate: false })
const passwordField = ref<any>(null)

// --- UI 狀態 ---
const showLoginDialog = ref(false)
const isLoggingIn = ref(false)
const showPassword = ref(false)

// ============================================================
// 登入邏輯
// ============================================================

const openLoginDialog = (year: AcademicYearType) => {
  authStore.setAcademicYear(year)
  resetForm()
  showLoginDialog.value = true
}

const closeLoginDialog = () => {
  showLoginDialog.value = false
}

const focusPassword = () => {
  passwordField.value?.focus()
}

const handleBlur = (field: 'account' | 'password') => {
  if (isLoggingIn.value) return
  validateField(field)
}

const login = async () => {
  const { valid } = await validate()
  if (!valid) return

  const trimmedAccount = account.value.trim().toUpperCase()
  const trimmedPwd = password.value.trim()

  isLoggingIn.value = true
  appStore.showLoading()

  try {
    // 1. 身份驗證 (115/116)，取得分校名稱
    const loginResult = authStore.isLegacy
      ? await handleLegacyLogin(trimmedAccount, trimmedPwd)
      : await handleModernLogin(trimmedAccount, trimmedPwd)

    // 2. 統一登入權限檢查 (系統 → 分校 → 黑名單 → 帳號)
    await permissionService.unifiedPrecheck(trimmedAccount, loginResult.branch)

    // 3. 所有檢查通過，正式完成登入並儲存資料
    authStore.setUser(loginResult.userInfo)
    authStore.setToken(loginResult.token)
    if (loginResult.branch) {
      authStore.setBranchName(loginResult.branch)
    }

    showLoginDialog.value = false
    const yearParam = authStore.isLegacy ? 'legacy' : 'modern'
    router.push({ name: 'ClassPage', params: { academicYear: yearParam } })
  } catch (err: any) {
    console.error('登入錯誤:', err)
    snackbarStore.showSnackbar(err.message ?? '登入時發生錯誤')
  } finally {
    isLoggingIn.value = false
    appStore.hideLoading()
  }
}



/** 115 學年度登入流程 (Legacy SOAP) */
const handleLegacyLogin = async (account: string, pwd: string): Promise<LoginResult> => {
  const upperAccount = account.toUpperCase()

  // 步驟 1: 智基登入驗證
  const loginResponseXml = await legacyService.login(upperAccount, null)

  const parser = new XMLParser({
    ignoreAttributes: true,
    removeNSPrefix: true,
    parseTagValue: false, // 避免 "0000" 被轉為 0
  })

  const parsedData = parser.parse(loginResponseXml)

  // 依據 XDocs/login_soap_api.md 結構：Envelope -> Body -> PBNSTDData.ExecuteResponse -> Studentpwd
  const responseBody = parsedData?.Envelope?.Body
  const executeResponse = responseBody?.['PBNSTDData.ExecuteResponse']

  if (!executeResponse || !('Studentpwd' in executeResponse)) {
    throw new Error('登入失敗，智基 API 回傳格式錯誤。')
  }

  // fast-xml-parser 如果標籤內容只為數字，可能會被轉為 number 型別因此轉為字串
  const serverPwd = String(executeResponse.Studentpwd)

  if (serverPwd === 'NNNNNNNNNN') throw new Error('帳號不存在。')
  if (serverPwd !== pwd) throw new Error('密碼錯誤。')

  // 步驟 2: 取得分校名稱 (參照 ClassPage.loadLegacyData)
  const subjectXml = await legacyService.getSubjectList(upperAccount)
  const subjectParsed = parser.parse(subjectXml)
  const coursesData = subjectParsed?.Courses
  const branch = String(coursesData?.Branch ?? '').replace(/\s/g, '')
  if (branch) authStore.setBranchName(branch)

  // 步驟 3: 取得學生姓名
  const nameResponseXml = await legacyService.getStudentName(upperAccount, pwd)
  const nameParsedData = parser.parse(nameResponseXml)

  const nameResponseBody = nameParsedData?.Envelope?.Body
  const nameExecuteResponse = nameResponseBody?.['PMBSTDLOD01A.ExecuteResponse']

  if (!nameExecuteResponse) {
    throw new Error('無法取得學生姓名，智基 API 回傳格式錯誤。')
  }

  const rtnCode = String(nameExecuteResponse.Rtncode)
  if (rtnCode === 'N') throw new Error('密碼錯誤。')
  if (rtnCode === 'X') throw new Error('帳號不存在。')
  if (rtnCode === 'S') throw new Error('帳號已停權。')

  const studentName = String(nameExecuteResponse.Studentname || upperAccount).replace(/\s/g, '')

  // 步驟 4: 取 userHid，account 首位字母移除後轉 16 進制可得
  const userHid = parseInt(upperAccount.slice(1), 10).toString(16)

  // 設定使用者資訊 (暫緩跳轉，由 login 函式統一處理)
  const userInfo = { account: upperAccount, name: studentName, userHid }
  const token = 'tkz' // TODO: 開發者設定 115 學年度 Token 儲存邏輯

  return { branch, userInfo, token }
}

/** 新學年度登入流程 (Modern JSON) */
const handleModernLogin = async (account: string, pwd: string): Promise<LoginResult> => {
  const upperAccount = account.toUpperCase()
  const result = await modernService.login(upperAccount, pwd)

  if (!result.success) throw new Error(result.message)

  const student = result.student
  const branch = String(student?.branch ?? '').replace(/\s/g, '')

  const userInfo = {
    account: student?.studentpid?.toUpperCase() || upperAccount,
    name: (student?.name || upperAccount).replace(/\s/g, ''),
    userHid: student?.check || '',
  }
  const token = result.token

  return { branch, userInfo, token }
}

onMounted(() => {
})

onBeforeUnmount(() => {
})
</script>

<style lang="scss" scoped>
.home-wrapper {
  user-select: none;
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background-color: #e8751f;
}

.bg-container {
  position: absolute;
  top: 53%;
  left: 0;
  width: 100%;
  transform: translateY(-50%);
}

.bg-img {
  width: 100%;
  display: block;
  pointer-events: none;
}

#enter-btn {
  position: absolute;
  top: 46.3%;
  left: 28.9%;
  transform: translate(-50%, -50%);
  width: 14.2%;
  aspect-ratio: 1;
  cursor: pointer;
  background: url("@/assets/img/course_115_unhover.png") no-repeat center center / contain;
  z-index: 2;

  &:hover {
    background-image: url("@/assets/img/course_115_hover.png");
  }
}

#course-116-btn {
  position: absolute;
  top: 46.3%;
  left: 71.2%;
  transform: translate(-50%, -50%);
  width: 14.1%;
  aspect-ratio: 1;
  border-radius: 50%;
  cursor: pointer;
  background: url("@/assets/img/course_116_unhover.png") no-repeat center center / contain;
  z-index: 2;

  &:hover {
    background-image: url("@/assets/img/course_116_hover.png");
  }
}

// 登入對話框
.login-card {
  overflow: hidden;
  background-color: white !important;
}

.login-toolbar {
  height: 64px !important;

  .login-title {
    font-size: 1.3rem !important;
    font-weight: 500;
    letter-spacing: 1px;
    margin: 0 auto;
  }
}

.login-card-body {
  background-color: white !important;
}

.custom-field {
  :deep(.v-field) {
    border-radius: 50px !important;
    height: 64px !important;
    display: flex;
    align-items: center;
    padding-left: 15px;

    .v-field__prepend-inner {
      padding-top: 0;
      align-items: center;

      .v-icon {
        font-size: 2rem;
        color: #757575;
      }
    }

    .v-field__append-inner {
      padding-top: 0;
      align-items: center;

      .v-icon {
        font-size: 2rem;
        color: #757575;
      }
    }

    .v-field__input {
      font-size: 1.4rem;
      padding-top: 15px !important;
      padding-bottom: 0;
      min-height: unset;
      color: #000000;
    }

    .v-label.v-field-label {
      top: 15px !important;
      font-size: 1.2rem !important;
      color: #757575;

      &.v-field-label--floating {
        top: 5px !important;
        font-size: 0.9rem !important;
        transform: translateY(-50%) !important;
      }
    }

    position: relative;
    overflow: hidden;

    &::after {
      content: '';
      position: absolute;
      bottom: 0;
      left: 50%;
      width: 0;
      height: 3px;
      background-color: #ff5252;
      transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
      transform: translateX(-50%);
      z-index: 2;
    }

    &.v-field--focused,
    &.v-field--error {
      &::after {
        width: 100%;
      }

      .v-icon,
      .v-field-label {
        color: #ff5252 !important;
      }
    }
  }

  :deep(.v-input__details) {
    padding-left: 30px;
    padding-top: 8px;
    font-size: 1.1rem;
    color: #ff5252;
    font-weight: bold;
  }

  // 處理瀏覽器自動填入的樣式覆蓋
  :deep(input:-webkit-autofill),
  :deep(input:-webkit-autofill:hover),
  :deep(input:-webkit-autofill:focus),
  :deep(input:-webkit-autofill:active) {
    -webkit-box-shadow: 0 0 0 1000px #eeeeee inset !important;
    -webkit-text-fill-color: #000000 !important;
    transition: background-color 5000s ease-in-out 0s;
  }
}

.login-btn {
  background-color: #fb8c00 !important;
  font-size: 0.875rem;
  font-weight: bold;
  margin-right: 12px !important;
}
</style>
