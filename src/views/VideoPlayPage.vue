<template>
  <div :class="['video-play-page', { 'fake-fullscreen-mode': isFakeFullscreen }]">
    <!-- 共用導覽列 (橘色) -->
    <NavBar v-if="!isFakeFullscreen" />

    <!-- 主內容區 -->
    <div class="player-page">
      <div class="main-content">
        <!-- 綠色 TopBar (非 v-app-bar，直接貼合播放器上方) -->
        <div v-if="!isFakeFullscreen" class="green-top-bar">
          <v-btn icon variant="text" size="small" @click="goBack">
            <v-icon color="white">mdi-arrow-left</v-icon>
          </v-btn>
          <span class="top-bar-title">{{ lessonName }}</span>
          <v-spacer></v-spacer>
          <v-btn icon variant="text" size="small">
            <v-icon color="white">mdi-menu</v-icon>
          </v-btn>
          <v-btn icon variant="text" size="small" @click="toggleFavorite">
            <v-icon color="#E91E63">{{ isFavorite ? 'mdi-heart' : 'mdi-heart-outline' }}</v-icon>
          </v-btn>
        </div>

        <!-- 影片播放區 (緊貼綠色 TopBar 下方) -->
        <Teleport to="body" :disabled="!isFakeFullscreen">
          <div :class="['video-player-wrapper', { 'is-fake-fullscreen': isFakeFullscreen }]">
            <div class="video-container">
              <video ref="videoPlayerRef" class="video-js vjs-default-skin vjs-big-play-centered" controls
                preload="auto" controlsList="nodownload" oncontextmenu="return false;" playsinline
                webkit-playsinline></video>

              <!-- 播放器覆蓋層 (畫質切換、字幕、設定選單、網路重連、浮水印) -->
              <Teleport v-if="isPlayerReady" to=".video-js">
                <!-- 畫質切換 / 影片無法播放 遮罩 -->
                <Transition name="quality-fade">
                  <div v-if="qualitySwitching || videoUnavailable" class="quality-switching-overlay">
                    <div v-if="qualitySwitching" class="quality-switching-spinner" />
                    <span class="quality-switching-text">{{ videoUnavailable ? '請重新整理' : '畫質切換中...' }}</span>
                  </div>
                </Transition>

                <!-- 字幕覆蓋層 -->
                <div v-if="activeSubtitleText && subtitlesVisible && !isLegacy" class="custom-subtitle-overlay"
                  :style="{ fontSize: `${subtitleFontSize}px` }">
                  <span class="subtitle-text" v-html="activeSubtitleText"></span>
                </div>

                <!-- 設定選單 Overlay (毛玻璃風格) -->
                <Transition name="settings-fade">
                  <div v-if="isSettingsOpen" class="settings-menu-container" @click.stop>
                    <!-- 主選單 -->
                    <div v-if="currentMenu === 'main'" class="settings-menu">
                      <!-- 畫質項目 -->
                      <div class="settings-item" @click="currentMenu = 'quality'">
                        <div class="settings-item-left">
                          <svg class="settings-item-icon" xmlns="http://www.w3.org/2000/svg" width="16" height="16"
                            viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
                            stroke-linecap="round" stroke-linejoin="round">
                            <polygon points="12 2 2 7 12 12 22 7 12 2" />
                            <polyline points="2 17 12 22 22 17" />
                            <polyline points="2 12 12 17 22 12" />
                          </svg>
                          <span>畫質</span>
                        </div>
                        <div class="settings-item-right">
                          <span class="settings-value-badge">{{ selectedQuality }}</span>
                          <svg class="chevron-icon" xmlns="http://www.w3.org/2000/svg" width="14" height="14"
                            viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
                            stroke-linecap="round" stroke-linejoin="round">
                            <polyline points="9 18 15 12 9 6" />
                          </svg>
                        </div>
                      </div>

                      <!-- 播放速度項目 -->
                      <div class="settings-item" @click="currentMenu = 'playbackRate'">
                        <div class="settings-item-left">
                          <svg class="settings-item-icon" xmlns="http://www.w3.org/2000/svg" width="16" height="16"
                            viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
                            stroke-linecap="round" stroke-linejoin="round">
                            <circle cx="12" cy="12" r="10" />
                            <polyline points="12 6 12 12 16 14" />
                          </svg>
                          <span>播放速度</span>
                        </div>
                        <div class="settings-item-right">
                          <span class="settings-value-badge">{{ currentPlaybackRate === 1 ? '正常' :
                            `${currentPlaybackRate}x` }}</span>
                          <svg class="chevron-icon" xmlns="http://www.w3.org/2000/svg" width="14" height="14"
                            viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
                            stroke-linecap="round" stroke-linejoin="round">
                            <polyline points="9 18 15 12 9 6" />
                          </svg>
                        </div>
                      </div>

                      <!-- 字幕項目 (僅非 Legacy 課程顯示) -->
                      <div v-if="!isLegacy" class="settings-item" @click="toggleSubtitles">
                        <div class="settings-item-left">
                          <svg class="settings-item-icon" xmlns="http://www.w3.org/2000/svg" width="16" height="16"
                            viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
                            stroke-linecap="round" stroke-linejoin="round">
                            <rect width="18" height="14" x="3" y="5" rx="2" ry="2" />
                            <path d="M7 15h4M15 15h2M7 11h2M13 11h4" />
                          </svg>
                          <span>字幕</span>
                        </div>
                        <div class="settings-item-right">
                          <span :class="['settings-toggle-badge', { active: subtitlesVisible }]">
                            {{ subtitlesVisible ? '開啟' : '關閉' }}
                          </span>
                        </div>
                      </div>
                    </div>

                    <!-- 畫質子選單 -->
                    <div v-else-if="currentMenu === 'quality'" class="settings-menu submenu">
                      <div class="settings-header" @click="currentMenu = 'main'">
                        <svg class="back-icon" xmlns="http://www.w3.org/2000/svg" width="16" height="16"
                          viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"
                          stroke-linejoin="round">
                          <polyline points="15 18 9 12 15 6" />
                        </svg>
                        <span>畫質</span>
                      </div>
                      <div class="settings-divider" />
                      <div class="settings-item" :class="{ active: selectedQuality === 'HD' }"
                        @click="selectQuality('HD')">
                        <span>HD</span>
                        <svg v-if="selectedQuality === 'HD'" class="check-icon" xmlns="http://www.w3.org/2000/svg"
                          width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                          stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                      </div>
                      <div class="settings-item" :class="{ active: selectedQuality === 'SD' }"
                        @click="selectQuality('SD')">
                        <span>SD</span>
                        <svg v-if="selectedQuality === 'SD'" class="check-icon" xmlns="http://www.w3.org/2000/svg"
                          width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                          stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                      </div>
                    </div>

                    <!-- 播放速度子選單 -->
                    <div v-else-if="currentMenu === 'playbackRate'" class="settings-menu submenu">
                      <div class="settings-header" @click="currentMenu = 'main'">
                        <svg class="back-icon" xmlns="http://www.w3.org/2000/svg" width="16" height="16"
                          viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"
                          stroke-linejoin="round">
                          <polyline points="15 18 9 12 15 6" />
                        </svg>
                        <span>播放速度</span>
                      </div>
                      <div class="settings-divider" />
                      <div v-for="rate in playbackRates" :key="rate" class="settings-item"
                        :class="{ active: currentPlaybackRate === rate }" @click="selectPlaybackRate(rate)">
                        <span>{{ rate === 1 ? '1.0x (正常)' : `${rate}x` }}</span>
                        <svg v-if="currentPlaybackRate === rate" class="check-icon" xmlns="http://www.w3.org/2000/svg"
                          width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                          stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                      </div>
                    </div>
                  </div>
                </Transition>

                <!-- 網路重連遮罩 -->
                <div v-if="isNetworkReconnecting" class="network-error-overlay">
                  <div class="network-error-content">
                    <div class="network-error-spinner" />
                    <p class="network-error-text">網路不穩定，正嘗試取得影片資源，若還是無法播放請檢查網路。</p>
                  </div>
                </div>

                <!-- 浮水印與倒數浮水印 -->
                <div v-if="userHid && watermarkVisible" ref="watermarkEl" :class="['notranslate', watermarkClass]"
                  translate="no" :style="watermarkStyle">
                  {{ userHid }}
                </div>
                <!-- 時段倒數浮水印 -->
                <div v-if="isCountdownActive" class="countdown-watermark">
                  本時段剩餘 {{ countdownTimeText }}
                </div>
              </Teleport>
            </div>
          </div>
        </Teleport>

        <!-- 分頁區域 (緊貼播放器下方) -->
        <div v-if="!isFakeFullscreen" class="content-tabs">
          <v-tabs v-model="activeTab" color="primary" bg-color="white" slider-color="primary">
            <!-- 課程大綱（僅 116 學年度） -->
            <v-tab v-if="!isLegacy" value="outline" class="text-body-2 font-weight-bold">
              <v-icon start size="small">mdi-text-box-outline</v-icon> 課程大綱
            </v-tab>
            <!-- 備註（僅 115 學年度） -->
            <v-tab v-else value="note" class="text-body-2 font-weight-bold">
              <v-icon start size="small">mdi-pencil</v-icon> 備註
            </v-tab>
            <!-- 隨堂測驗（僅新學年度顯示） -->
            <v-tab v-if="!isLegacy" value="quiz" class="text-body-2 font-weight-bold">
              <v-icon start size="small">mdi-clipboard-text</v-icon> 隨堂測驗
            </v-tab>
            <!-- <v-tab value="evaluation" class="text-body-2 font-weight-bold">
              <v-icon start size="small">mdi-book-open-variant</v-icon> 課程評價
            </v-tab>
            <v-tab value="rating" class="text-body-2 font-weight-bold">
              <v-icon start size="small">mdi-star</v-icon> 理解度評分
            </v-tab> -->
          </v-tabs>

          <v-window v-model="activeTab" class="bg-white pa-4">
            <!-- 課程大綱分頁 (僅 116 學年度) -->
            <v-window-item v-if="!isLegacy" value="outline">
              <CourseOutline :video-name="videoCode" />
            </v-window-item>

            <!-- 備註分頁 (僅 115 學年度，留白) -->
            <v-window-item v-else value="note">
              <!-- 依計畫保持空白 -->
            </v-window-item>

            <!-- 隨堂測驗分頁（僅新學年度） -->
            <v-window-item value="quiz">
              <QuizPanel :video-code="videoCode" :subject-string="subjectString" :course-seq="courseSeq" />
            </v-window-item>

            <!-- 課程評價分頁 -->
            <v-window-item value="evaluation">
              <div class="evaluation-action-row w-100 pa-4">
                <div class="text-subtitle-1 font-weight-bold text-grey-darken-3 mb-3">請輸入評價</div>
                <div class="d-flex align-center justify-space-between">
                  <v-rating v-model="evaluationScore" color="amber-lighten-2" active-color="amber-darken-2"
                    empty-icon="mdi-star-outline" full-icon="mdi-star" hover size="large" clearable
                    class="custom-stars"></v-rating>
                  <v-btn class="modern-action-btn font-weight-bold px-6" @click="submitEvaluation">
                    <v-icon start class="mr-1">mdi-send</v-icon> 送出
                  </v-btn>
                </div>
              </div>
            </v-window-item>

            <!-- 理解度評分分頁 -->
            <v-window-item value="rating">
              <div class="rating-action-row w-100 pa-4">
                <div class="text-subtitle-1 font-weight-bold text-grey-darken-3 mb-6">請輸入評分</div>
                <div class="d-flex align-center justify-space-between">
                  <div class="flex-grow-1 mr-8 mt-6 mb-2">
                    <v-slider v-model="ratingScore" color="blue-darken-1" track-color="blue-lighten-4"
                      thumb-color="blue-darken-2" min="0" max="100" step="1" thumb-label="always" hide-details
                      class="custom-slider">
                      <template v-slot:thumb-label="{ modelValue }">
                        <span class="font-weight-bold">{{ modelValue }}%</span>
                      </template>
                    </v-slider>
                  </div>
                  <v-btn class="modern-action-btn font-weight-bold px-6 align-self-center" @click="submitRating">
                    <v-icon start class="mr-1">mdi-send</v-icon> 送出
                  </v-btn>
                </div>
              </div>
            </v-window-item>
          </v-window>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from 'vue'
import { useRouter, useRoute, onBeforeRouteLeave } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useSnackbarStore } from '@/stores/snackbar'
import { useVideoStore } from '@/stores/video'
import { useCourseStore, isSubjectExpired } from '@/stores/course'
import { traditionalClient, traditionalNewClient, juruiConvertClient, modernClient } from '@/services/api'
import { pointService } from '@/services/pointService'
import { useSubtitles } from '@/composables/useSubtitles'
import {
  inspectWatermark,
  expectedWatermarkState,
  randomHideMs,
  type WatermarkExpectation,
  type WatermarkTamperReason,
} from '@/composables/useWatermarkGuard'
import axios from 'axios'
import NavBar from '@/components/NavBar.vue'
import QuizPanel from '@/components/QuizPanel.vue'
import CourseOutline from '@/components/CourseOutline.vue'
import videojs from 'video.js'
import 'video.js/dist/video-js.css'
import type Player from 'video.js/dist/types/player'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()
const snackbarStore = useSnackbarStore()
const videoStore = useVideoStore()
const courseStore = useCourseStore()

// --- Video.js 實體與 Ref 宣告 (置頂以防止暫時性死區 ReferenceError) ---
const videoPlayerRef = ref<HTMLVideoElement | null>(null)
const player = ref<Player | null>(null)
const isPlayerReady = ref(false)

// --- 路由參數與 Query (僅保留 lessonName) ---
const academicYear = computed(() => route.params.academicYear as string)
const lessonName = computed(() => (route.query.lessonName as string) ?? '')
const playtimecode = computed(() => Number(route.query.playtimecode || 0))

const courseSeq = computed(() => String(videoStore.videoInfo.courseSeq))
const subjectString = computed(() => videoStore.videoInfo.subjectString)
const courId = computed(() => videoStore.videoInfo.courId)
const videoCode = computed(() => videoStore.videoInfo.videoCode)
const lessonFullName = computed(() => videoStore.videoInfo.lessonFullName)
const duration = computed(() => videoStore.videoInfo.duration)
const videoUrl = computed(() => videoStore.videoInfo.videoUrl ?? '')

const VIDEO_BASE_URL = 'https://cek.aivod.com.tw'

const isLegacy = computed(() => academicYear.value === 'legacy')
const apiClient = computed(() => isLegacy.value ? traditionalClient : traditionalNewClient)

// --- 狀態 ---
const isFavorite = ref(false)
const activeTab = ref(isLegacy.value ? 'note' : 'outline')

watch(isLegacy, (legacy) => {
  if (legacy && activeTab.value === 'outline') {
    activeTab.value = 'note'
  } else if (!legacy && activeTab.value === 'note') {
    activeTab.value = 'outline'
  }
})
const evaluationScore = ref(0)
const ratingScore = ref(0)

// --- 字幕功能 ---
const { loadSubtitles, getActiveSubtitleText } = useSubtitles()
const currentTime = ref(0)
const subtitlesVisible = ref(true)
const subtitleFontSize = ref(24)
const activeSubtitleText = computed(() => getActiveSubtitleText(currentTime.value))

const toggleSubtitles = () => {
  subtitlesVisible.value = !subtitlesVisible.value
}

// --- 設定選單與子選單狀態 ---
const isSettingsOpen = ref(false)
const currentMenu = ref<'main' | 'quality' | 'playbackRate'>('main')
const playbackRates = [0.75, 1, 1.25, 1.5, 1.75, 2]
const currentPlaybackRate = ref<number>(1)
let settingsActivityInterval: ReturnType<typeof setInterval> | null = null

const selectPlaybackRate = (rate: number) => {
  currentPlaybackRate.value = rate
  if (player.value) {
    player.value.playbackRate(rate)
  }
  isSettingsOpen.value = false
}

// --- 畫質管理與狀態 ---
const videoPlayUrlHD = ref('')
const videoPlayUrlSD = ref('')
const selectedQuality = ref<'HD' | 'SD'>('SD')
const hasTriedFallback = ref(false)
const qualitySwitching = ref(false)
const videoUnavailable = ref(false)

// --- 網路錯誤自動重連狀態 ---
const isNetworkReconnecting = ref(false)
const networkRetryCount = ref(0)
const MAX_NETWORK_RETRIES = 5
let networkRetryTimeout: ReturnType<typeof setTimeout> | null = null

// 點擊選單外部時關閉選單
const handleGlobalClick = (e: MouseEvent) => {
  if (!isSettingsOpen.value) return
  const target = e.target as HTMLElement
  if (target.closest('.settings-menu-container') || target.closest('.vjs-settings-button')) {
    return
  }
  isSettingsOpen.value = false
}

// 監聽 isSettingsOpen 控制使用者活躍度回報與按鈕樣式同步
watch(isSettingsOpen, (open: boolean) => {
  const settingsBtn = document.querySelector('.vjs-settings-button')
  if (settingsBtn) {
    if (open) {
      settingsBtn.classList.add('vjs-settings-active')
    } else {
      settingsBtn.classList.remove('vjs-settings-active')
    }
  }

  if (open && player.value) {
    player.value.reportUserActivity({} as any)
    settingsActivityInterval = setInterval(() => {
      player.value?.reportUserActivity({} as any)
    }, 2000)
  } else {
    if (settingsActivityInterval) {
      clearInterval(settingsActivityInterval)
      settingsActivityInterval = null
    }
  }
})

// --- Apple 裝置模擬全螢幕與安全加固狀態與方法 ---
const isAppleDevice = computed(() => {
  if (typeof navigator === 'undefined') return false
  const ua = navigator.userAgent
  return /Macintosh|MacIntel|iPhone|iPad|iPod/.test(ua)
})

const isFakeFullscreen = ref(false)
const isTransitioning = ref(false)

// 綜合全螢幕狀態
const isAnyFullscreen = computed(() => (player.value?.isFullscreen() ?? false) || isFakeFullscreen.value)

// 按鈕 SVG 常數
const fullscreenSvg = `<span class="vjs-icon-placeholder" aria-hidden="true"><svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" x2="14" y1="3" y2="10"/><line x1="3" x2="10" y1="21" y2="14"/></svg></span>`
const exitFullscreenSvg = `<span class="vjs-icon-placeholder" aria-hidden="true"><svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="4 14 10 14 10 20"/><polyline points="20 10 14 10 14 4"/><line x1="14" x2="21" y1="10" y2="3"/><line x1="3" x2="10" y1="21" y2="14"/></svg></span>`

// 雙向監聽：1. 監聽路由參數以同步模擬全螢幕狀態
watch(() => route.query.fullscreen, (newVal) => {
  isFakeFullscreen.value = newVal === 'true'
}, { immediate: true })

// 雙向監聽：2. 程式碼主動關閉模擬全螢幕時，同步回退歷史紀錄
watch(isFakeFullscreen, (newVal) => {
  if (!newVal && route.query.fullscreen === 'true') {
    router.back()
  }
})

const toggleFakeFullscreen = () => {
  const nextState = !isFakeFullscreen.value
  if (nextState) {
    router.push({ query: { ...route.query, fullscreen: 'true' } })
  } else {
    if (route.query.fullscreen === 'true') {
      router.back()
    } else {
      isFakeFullscreen.value = false
    }
  }
}

// 監聽全螢幕觸發過渡緩衝與 Body 觸控限制
watch(isAnyFullscreen, (fullscreen) => {
  if (typeof document !== 'undefined') {
    document.body.style.touchAction = fullscreen ? 'none' : 'manipulation'
  }
  isTransitioning.value = true
  setTimeout(() => {
    isTransitioning.value = false
  }, 1500)
})

// 監聽模擬全螢幕切換，即時更新自訂按鈕圖示與文字
watch(isFakeFullscreen, (fullscreen) => {
  if (typeof document !== 'undefined' && isAppleDevice.value) {
    const fakeBtn = document.querySelector('.vjs-fullscreen-control') as HTMLElement | null
    if (fakeBtn) {
      fakeBtn.innerHTML = fullscreen ? exitFullscreenSvg : fullscreenSvg
      fakeBtn.setAttribute('title', fullscreen ? '離開全螢幕' : '全螢幕')
      fakeBtn.setAttribute('aria-label', fullscreen ? '離開全螢幕' : '全螢幕')
    }
  }
})

let cleanIOSListener: (() => void) | null = null

const initIOSNativeFullscreenPrevention = (videoEl: HTMLVideoElement) => {
  const handleBeginFullscreen = (e: Event) => {
    e.preventDefault()
    if (typeof (videoEl as any).webkitExitFullscreen === 'function') {
      ; (videoEl as any).webkitExitFullscreen()
    }
    if (player.value) {
      player.value.pause()
    }
    // snackbarStore.showSnackbar('系統防拷保護已啟用，請點擊播放器右下角的全螢幕按鈕進行觀看。', 'warning')
  }

  videoEl.addEventListener('webkitbeginfullscreen', handleBeginFullscreen)

  cleanIOSListener = () => {
    videoEl.removeEventListener('webkitbeginfullscreen', handleBeginFullscreen)
  }
}

// --- 浮水印防竄改保護 ---
const userHid = computed(() => authStore.user?.userHid || authStore.user?.account || 'UNKNOWN')
const watermarkVisible = ref(true)
const isFirstShow = ref(true)
const watermarkEl = ref<HTMLElement | null>(null)
/** 每次掛載隨機產生的 class，讓外部既成的 CSS 選擇器失效 */
const watermarkClass = `wm-${Math.random().toString(36).slice(2, 10)}`
let isForcedLogout = false
let watermarkObserver: MutationObserver | null = null
let watermarkInterval: ReturnType<typeof setInterval> | null = null
let watermarkHighlightTimeout: ReturnType<typeof setTimeout> | null = null

// 浮水印時程與偵測門檻
const WATERMARK_SHOW_MS = 3 * 60 * 1000 // 顯示 3 分鐘
const WATERMARK_HIDE_MIN_MS = 6 * 60 * 1000 // 隱藏最短 6 分鐘
const WATERMARK_HIDE_MAX_MS = 10 * 60 * 1000 // 隱藏最長 10 分鐘
const WATERMARK_GRACE_MS = 2000 // 切換點前後不判定
const WATERMARK_SETTLE_MS = 2000 // 顯示後穩定時間，之後才開始偵測
const WATCHDOG_STALL_MS = 5000 // 偵測迴圈停止超過此時間即列為可疑
const WATCHDOG_CONFIRM_MS = 5000 // 可疑狀態持續超過此時間即判定竄改

// 偵測狀態（刻意使用非響應式變數，避免被 Vue DevTools 修改）
let watermarkContainer: HTMLElement | null = null
/** 上次夾回位置的時間；top/left 的 CSS transition 為 1s，故 1500ms 內不偵測 */
let lastClampAt = 0
const WATERMARK_CLAMP_SETTLE_MS = 1500
let isUnmounted = false
let watermarkExpectation: WatermarkExpectation | null = null
let isProtectionActive = false
let isProtectionReady = false
let cycleStartedAt = 0
/** 當輪隱藏時間（每輪重抽；驅動與偵測共用同一數值，避免誤判） */
let currentHideMs = randomHideMs(WATERMARK_HIDE_MIN_MS, WATERMARK_HIDE_MAX_MS)
let shownByGuardAt = 0
let lastIntervalTickAt = 0
let stallSuspectedAt = 0

// 浮水印顏色相關
const WATERMARK_COLOR_DEFAULT = 'rgba(255, 255, 255, 0.38)'
const WATERMARK_COLOR_HIGHLIGHT = 'rgba(255, 163, 3, 0.61)'
const watermarkColor = ref(WATERMARK_COLOR_DEFAULT)

// 浮水印動態位置
const watermarkPosition = ref({ top: '3%', left: '3%' })

// 浮水印樣式以 inline style 綁定（不依賴固定 class，配合隨機 class 防止外部 CSS 覆寫）
const watermarkStyle = computed(() => ({
  position: 'absolute' as const,
  top: watermarkPosition.value.top,
  left: watermarkPosition.value.left,
  color: watermarkColor.value,
  fontSize: '1.5rem',
  fontWeight: 'bold',
  pointerEvents: 'none' as const,
  zIndex: 999,
  userSelect: 'none' as const,
  whiteSpace: 'nowrap' as const,
  forcedColorAdjust: 'none' as const,
  textShadow: '1px 1px 2px rgba(0, 0, 0, 0.5)',
  transition: 'top 1s ease-in-out, left 1s ease-in-out',
}))

// --- 時段倒數浮水印 ---
const isCountdownActive = ref(false)
const countdownTimeText = ref('10:00')
let countdownInterval: ReturnType<typeof setInterval> | null = null

/**
 * 檢查並更新時段倒數浮水印狀態與時間
 * 每次整點開始倒數 10 分鐘，其餘時間不顯示
 */
const checkCountdown = () => {
  const now = new Date()
  const minutes = now.getMinutes()
  const seconds = now.getSeconds()

  if (minutes < 10) {
    isCountdownActive.value = true
    const remainingSec = 600 - (minutes * 60 + seconds)
    const mm = String(Math.floor(remainingSec / 60)).padStart(2, '0')
    const ss = String(remainingSec % 60).padStart(2, '0')
    countdownTimeText.value = `${mm}:${ss}`
  } else {
    isCountdownActive.value = false
  }
}

// === 浮水印防竄改保護邏輯 ===
const handleTamperingDetected = (reason: WatermarkTamperReason | string) => {
  // 發現竄改，立即停止監聽避免無窮迴圈
  cleanUpWatermarkProtection()

  // 停止影片、解除全螢幕
  if (player.value) {
    player.value.pause()
    if (player.value.isFullscreen()) {
      player.value.exitFullscreen()
    }
  }

  // 通知解除模擬全螢幕
  if (isFakeFullscreen.value) {
    isFakeFullscreen.value = false
  }

  console.error(`偵測到竄改行為 (${reason}), 強制登出!`)
  isForcedLogout = true
  snackbarStore.showSnackbar(`偵測到非法行為（${reason}），強制登出。`, 'error')

  const performLogoutAndRedirect = () => {
    // 執行登出（logout 內部已包含導向首頁）
    authStore.logout()
  }

  // 檢查是否處於全螢幕狀態，若是則先退出全螢幕再跳轉，避免瀏覽器黑畫面或卡死
  if (document.fullscreenElement) {
    document.exitFullscreen()
      .catch((err) => console.error('退出全螢幕失敗:', err))
      .finally(performLogoutAndRedirect)
  } else {
    performLogoutAndRedirect()
  }
}

// 登出（token 被清除）時立即停止保護，避免登出流程中誤判
watch(() => authStore.token, (t) => {
  if (!t) cleanUpWatermarkProtection()
})

const cleanUpWatermarkProtection = () => {
  isProtectionActive = false
  if (watermarkObserver) {
    watermarkObserver.disconnect()
    watermarkObserver = null
  }
  if (watermarkInterval) {
    clearInterval(watermarkInterval)
    watermarkInterval = null
  }
  if (watermarkHighlightTimeout) {
    clearTimeout(watermarkHighlightTimeout)
    watermarkHighlightTimeout = null
  }
}

/**
 * 隨機更新浮水印位置
 * 產生一組不超出容器範圍的 top / left 百分比
 */
const updateWatermarkPosition = () => {
  // 預留 15% 邊距避免貼邊或遮擋控制列
  const maxTop = 80 // 最大 top 百分比 (留底部空間給控制列)
  const maxLeft = 80 // 最大 left 百分比 (留右側空間給浮水印寬度)
  const minOffset = 2 // 最小偏移百分比

  const randomTop = Math.floor(Math.random() * (maxTop - minOffset)) + minOffset
  const randomLeft = Math.floor(Math.random() * (maxLeft - minOffset)) + minOffset

  watermarkPosition.value = {
    top: `${randomTop}%`,
    left: `${randomLeft}%`
  }
}

/**
 * 把浮水印位置夾回容器內（窄螢幕下 80% 的 left 可能讓文字溢出）
 * 有調整位置時回傳 true
 */
const clampWatermarkPosition = (): boolean => {
  const el = watermarkEl.value
  const container = watermarkContainer
  if (!el || !container) return false
  const cRect = container.getBoundingClientRect()
  if (cRect.width <= 0 || cRect.height <= 0) return false
  const nRect = el.getBoundingClientRect()
  const nw = nRect.right - nRect.left
  const nh = nRect.bottom - nRect.top
  const maxLeftPct = Math.max(0, ((cRect.width - nw) / cRect.width) * 100)
  const maxTopPct = Math.max(0, ((cRect.height - nh) / cRect.height) * 100)
  const curLeft = parseFloat(watermarkPosition.value.left)
  const curTop = parseFloat(watermarkPosition.value.top)
  let left = watermarkPosition.value.left
  let top = watermarkPosition.value.top
  let changed = false
  if (curLeft > maxLeftPct) {
    left = `${Math.floor(maxLeftPct)}%`
    changed = true
  }
  if (curTop > maxTopPct) {
    top = `${Math.floor(maxTopPct)}%`
    changed = true
  }
  if (changed) watermarkPosition.value = { top, left }
  return changed
}

/** 目前時程下是否應該執行偵測：應顯示、迴圈顯示後已穩定、且不在位置 transition 期間 */
const shouldInspectWatermark = (now: number): boolean => {
  if (!isProtectionReady || shownByGuardAt === 0) return false
  if (now - lastClampAt < WATERMARK_CLAMP_SETTLE_MS) return false
  const phase = expectedWatermarkState(cycleStartedAt, now, WATERMARK_SHOW_MS, currentHideMs, WATERMARK_GRACE_MS)
  return phase === 'visible' && now - shownByGuardAt >= WATERMARK_SETTLE_MS
}

/** 進入顯示階段：顯示、換位置（非首次）、前 5 秒橘色高亮 */
const showWatermarkPhase = (now: number) => {
  if (!isFirstShow.value) {
    updateWatermarkPosition()
  }
  watermarkVisible.value = true
  shownByGuardAt = now
  nextTick(() => {
    if (clampWatermarkPosition()) lastClampAt = Date.now()
  })

  watermarkColor.value = WATERMARK_COLOR_HIGHLIGHT
  if (watermarkHighlightTimeout) clearTimeout(watermarkHighlightTimeout)
  watermarkHighlightTimeout = setTimeout(() => {
    watermarkColor.value = WATERMARK_COLOR_DEFAULT
  }, 5 * 1000)
}

/**
 * 單一驅動迴圈：先偵測、再依獨立時程驅動顯示／隱藏
 * 由 setInterval 每秒呼叫；watchdog 在迴圈停擺時也會代為呼叫
 */
const runWatermarkTick = () => {
  if (!authStore.isLoggedIn) return
  if (!isProtectionActive || !watermarkContainer || !watermarkExpectation) return
  const now = Date.now()

  // 1. 偵測前先把位置夾回容器內；本次有調整時略過偵測直到 transition 結束
  if (clampWatermarkPosition()) lastClampAt = now

  if (shouldInspectWatermark(now)) {
    const reason = inspectWatermark(watermarkEl.value, watermarkContainer, watermarkExpectation)
    if (reason) {
      handleTamperingDetected(reason)
      return
    }
  }

  // 2. 驅動顯示／隱藏
  if (!isProtectionReady) return
  const phase = expectedWatermarkState(cycleStartedAt, now, WATERMARK_SHOW_MS, currentHideMs, WATERMARK_GRACE_MS)
  if (phase === 'visible' && shownByGuardAt === 0) {
    // 新一輪開始：重新錨定起點並重抽隱藏時間，使每輪長度不同且偵測與驅動一致
    cycleStartedAt = now
    currentHideMs = randomHideMs(WATERMARK_HIDE_MIN_MS, WATERMARK_HIDE_MAX_MS)
    showWatermarkPhase(now)
  } else if (phase === 'hidden' && shownByGuardAt !== 0) {
    watermarkVisible.value = false
    shownByGuardAt = 0
    isFirstShow.value = false
  }
}

/**
 * Watchdog：由影片 timeupdate 觸發
 * 偵測迴圈停擺（例如計時器被全部清除）時先代為執行偵測；
 * 停擺持續超過 WATCHDOG_CONFIRM_MS 仍未恢復，才判定為竄改
 * （休眠喚醒、背景分頁恢復時迴圈約 1 秒內就會恢復，不會誤判）
 */
const checkWatermarkWatchdog = () => {
  if (!authStore.isLoggedIn) return
  if (!isProtectionActive || !isProtectionReady) return
  if (document.visibilityState !== 'visible') return
  if (!player.value || player.value.paused()) return

  const now = Date.now()
  if (now - lastIntervalTickAt <= WATCHDOG_STALL_MS) return

  if (stallSuspectedAt === 0) {
    stallSuspectedAt = now
  } else if (now - stallSuspectedAt > WATCHDOG_CONFIRM_MS) {
    handleTamperingDetected('stalled')
    return
  }
  runWatermarkTick()
}

/**
 * 初始化浮水印防竄改保護
 */
const initWatermarkProtection = () => {
  if (isUnmounted || player.value?.isDisposed?.()) return
  const container = (player.value?.el() as HTMLElement | undefined) ?? document.querySelector<HTMLElement>('.video-js')
  if (!container || !userHid.value) return

  const now = Date.now()
  watermarkContainer = container
  watermarkExpectation = {
    text: userHid.value,
    allowedColors: [WATERMARK_COLOR_DEFAULT, WATERMARK_COLOR_HIGHLIGHT],
  }
  isProtectionActive = true
  isProtectionReady = false
  cycleStartedAt = now
  currentHideMs = randomHideMs(WATERMARK_HIDE_MIN_MS, WATERMARK_HIDE_MAX_MS) // 每次初始化重抽
  lastIntervalTickAt = now
  stallSuspectedAt = 0

  // 首次顯示（初始 watermarkVisible 已為 true）
  showWatermarkPhase(now)

  // 影片可播放後才正式啟動偵測，給予影片與 CSS 初始動畫充分的讀取時間
  if (player.value) {
    if (player.value.readyState() >= 2) {
      isProtectionReady = true
    } else {
      player.value.one('canplay', () => {
        isProtectionReady = true
      })
    }
  } else {
    setTimeout(() => { isProtectionReady = true }, 3000)
  }

  // 1. 監聽浮水印節點被移除
  watermarkObserver = new MutationObserver((mutations: MutationRecord[]) => {
    if (!authStore.isLoggedIn) return
    if (!shouldInspectWatermark(Date.now())) return // 隱藏階段由迴圈自行移除，不視為竄改

    const removed = mutations.some((mutation: MutationRecord) =>
      mutation.type === 'childList' &&
      Array.from(mutation.removedNodes).some((node: Node) =>
        (node as HTMLElement).classList?.contains(watermarkClass),
      ),
    )
    if (removed) {
      handleTamperingDetected('missing')
    }
  })
  watermarkObserver.observe(container, { childList: true, subtree: true })

  // 2. 每秒執行偵測與顯示驅動
  watermarkInterval = setInterval(() => {
    lastIntervalTickAt = Date.now()
    stallSuspectedAt = 0
    runWatermarkTick()
  }, 1000)
}

// --- 播放紀錄 ---
let watchHistoryTimer: ReturnType<typeof setInterval> | null = null
const updateWatchHistory = async () => {
  if (!player.value) return
  const timeCode = Math.floor(player.value.currentTime() ?? 0)
  const videoDuration = duration.value || Math.floor(player.value.duration() ?? 0)

  if (videoDuration === 0 || isNaN(videoDuration) || timeCode === 0) return

  try {
    const payload: any = {
      syntax: 1,
      account: authStore.user?.account,
      courseSeq: Number(courseSeq.value),
      subjectString: subjectString.value,
      courId: courId.value,
      code: videoCode.value,
      courName: lessonFullName.value,
      timeCode: timeCode,
      duration: videoDuration
    }

    // 新學年度不一定需要這段防呆，但有兩組參數
    await apiClient.value.post('/course/play_record.php', payload)
    console.log('播放紀錄已更新:', timeCode, '/', videoDuration)
  } catch (err) {
    console.error('更新播放紀錄失敗', err)
  }
}

const startWatchHistoryTimer = () => {
  // 每 5 分鐘更新一次
  watchHistoryTimer = setInterval(updateWatchHistory, 5 * 60 * 1000)
}

// --- Video.js ---

/**
 * 新增自訂控制列按鈕（設定齒輪按鈕、模擬全螢幕按鈕等）
 */
const addCustomButtons = () => {
  if (!player.value) return

  const controlBar = player.value.getChild('controlBar')
  if (!controlBar) return

  // 建立設定按鈕（齒輪圖示）
  const settingsBtn = document.createElement('button')
  settingsBtn.className = 'vjs-control vjs-button vjs-settings-button'
  if (isSettingsOpen.value) {
    settingsBtn.classList.add('vjs-settings-active')
  }
  settingsBtn.setAttribute('type', 'button')
  settingsBtn.setAttribute('title', '設定')
  settingsBtn.setAttribute('aria-label', '設定')
  // 使用 Settings / Gear SVG
  settingsBtn.innerHTML = `
    <span class="vjs-icon-placeholder" aria-hidden="true">
      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/>
        <circle cx="12" cy="12" r="3"/>
      </svg>
    </span>`

  settingsBtn.addEventListener('click', (e: Event) => {
    e.preventDefault()
    e.stopPropagation()
    isSettingsOpen.value = !isSettingsOpen.value
    if (isSettingsOpen.value) {
      currentMenu.value = 'main'
    }
  })

  // 將按鈕加入控制列
  const controlBarEl = controlBar.el()
  const fullscreenBtn = controlBarEl.querySelector('.vjs-fullscreen-control') as HTMLElement | null
  if (fullscreenBtn) {
    // 插入到全螢幕按鈕前
    controlBarEl.insertBefore(settingsBtn, fullscreenBtn)

    // Apple 裝置：攔截全螢幕按鈕，改為模擬全螢幕
    if (isAppleDevice.value) {
      const clonedBtn = fullscreenBtn.cloneNode(true) as HTMLElement
      clonedBtn.innerHTML = fullscreenSvg
      clonedBtn.setAttribute('title', '全螢幕')
      clonedBtn.setAttribute('aria-label', '全螢幕')
      clonedBtn.classList.add('vjs-fake-fullscreen-button')
      fullscreenBtn.parentNode?.replaceChild(clonedBtn, fullscreenBtn)
      clonedBtn.addEventListener('click', (e: Event) => {
        e.preventDefault()
        e.stopPropagation()
        toggleFakeFullscreen()
      })
    }
  } else {
    controlBarEl.appendChild(settingsBtn)
  }

  // 點擊控制列按鈕後自動移除焦點，避免殘留焦點
  controlBarEl.addEventListener('mouseup', () => {
    requestAnimationFrame(() => {
      const focused = document.activeElement as HTMLElement
      if (focused && controlBarEl.contains(focused)) {
        focused.blur()
      }
    })
  })
}

const initPlayer = () => {
  if (!videoPlayerRef.value) return

  // 啟動 iOS 原生全螢幕手勢攔截保護
  initIOSNativeFullscreenPrevention(videoPlayerRef.value)

  player.value = videojs(videoPlayerRef.value, {
    controls: true,
    playbackRates: [0.75, 1, 1.25, 1.5, 1.75, 2],
    controlBar: {
      playbackRateMenuButton: false,
      skipButtons: {
        forward: 10,
        backward: 10
      },
      pictureInPictureToggle: false
    },
    fluid: true,
    sources: [{
      src: videoUrl.value,
      type: videoUrl.value.includes('.m3u8') ? 'application/x-mpegURL' : 'video/mp4'
    }],
    html5: {
      vhs: {
        overrideNative: false
      }
    }
  }, () => {
    isPlayerReady.value = true
    addCustomButtons()

    // 啟動浮水印防竄改保護
    if (userHid.value) {
      nextTick(() => {
        initWatermarkProtection()
      })
    }
  })

  // --- 字幕：追蹤播放時間與浮水印 Watchdog ---
  player.value.on('timeupdate', () => {
    if (player.value) {
      currentTime.value = player.value.currentTime() ?? 0
    }
    checkWatermarkWatchdog()
  })

  // 強化 play/pause 狀態同步，避免圖示卡住無法切換
  player.value.on(['play', 'playing'], () => {
    if (player.value) {
      player.value.removeClass('vjs-paused')
      player.value.addClass('vjs-playing')
    }
  })

  player.value.on(['pause', 'ended'], () => {
    if (player.value) {
      player.value.removeClass('vjs-playing')
      player.value.addClass('vjs-paused')
    }
  })

  player.value.on('loadedmetadata', () => {
    qualitySwitching.value = false
    videoUnavailable.value = false
    const videoEl = player.value?.tech?.({ IWillNotUseThisInPlugins: true })?.el() as HTMLVideoElement | undefined
    if (videoEl) {
      console.log(
        `[VideoPlayer] 影片原始解析度: ${videoEl.videoWidth} x ${videoEl.videoHeight}`,
        `| 播放器顯示尺寸: ${videoEl.clientWidth} x ${videoEl.clientHeight}`,
        `| 縮放比: ${(videoEl.clientWidth / videoEl.videoWidth).toFixed(2)}x`
      )
    }
  })

  // 監聽影片錯誤並啟動自動重連或備用畫質 fallback
  player.value.on('error', () => {
    const error = player.value?.error()
    if (!error) return
    if (error.code === 2) {
      handleNetworkError()
    } else {
      handlePlayError()
    }
  })

  // --- 字幕：響應式字型大小 ---
  const subtitleResizeObserver = new ResizeObserver((entries: ResizeObserverEntry[]) => {
    for (const entry of entries) {
      const width = entry.contentRect.width
      // 字幕字型大小：播放器寬度的 3%，限制在 14px ~ 40px 之間
      let size = width * 0.03
      size = Math.max(14, Math.min(size, 40))
      subtitleFontSize.value = size
    }
  })
  subtitleResizeObserver.observe(videoPlayerRef.value)

  // 清理 ResizeObserver
  onUnmounted(() => {
    subtitleResizeObserver.disconnect()
  })

  // 監聽 Video.js 全螢幕狀態變更
  player.value.on('fullscreenchange', () => {
    // 浮水印與各項覆蓋層已直接 Teleport 至 .video-js，全螢幕與一般模式下皆穩定存在
  })

  // 續看邏輯：如果 query 帶有 playtimecode，則在 metadata 載入後跳轉
  if (playtimecode.value > 0) {
    player.value.one('loadedmetadata', () => {
      if (player.value) {
        player.value.currentTime(playtimecode.value)
      }
    })
  }
}

// --- API 功能 ---
/**
 * 加點相關邏輯
 */
let lastPointTime = 0
let addPointTimer: ReturnType<typeof setTimeout> | null = null

const executeAddPoint = async (force = false) => {
  if (!force) {
    const now = Date.now()
    if (now - lastPointTime < 30000) {
      // 距離上次加點不足 30 秒，攔截
      return
    }
  }
  const success = await pointService.addPoint()
  if (success) {
    lastPointTime = Date.now()
  }
}

/**
 * 啟動定時加點循環
 * 隨機抽取 25-30 分鐘作為間隔
 */
const startAddPointLoop = () => {
  const randomMinutes = Math.floor(Math.random() * (30 - 25 + 1)) + 25
  console.log(`下一次自動加點將在 ${randomMinutes} 分鐘後觸發`)

  addPointTimer = setTimeout(async () => {
    await executeAddPoint(false)
    startAddPointLoop() // 遞迴呼叫以實現下一次隨機間隔
  }, randomMinutes * 60 * 1000)
}

/**
 * 二階段取得影片播放網址 (HD + SD)
 * 第一階段：gen-link → 取得 gen_path
 * 第二階段：當前網域 + gen_path → 取得 play_url (HD) 與 play_url_sd (SD)
 */
const fetchVideoLink = async (): Promise<{ hd: string; sd: string }> => {
  // 獲取資源前強制加點
  await executeAddPoint(true)

  let fileCode = videoCode.value

  if (isLegacy.value) {
    // 115 學年度 (Legacy)：先進行編碼轉換
    try {
      const response = await juruiConvertClient.post('/legacy/convert', {
        old_code: videoCode.value
      })
      const data = response.data
      if (data?.new_code) {
        fileCode = data.new_code
      } else {
        throw new Error(data?.message || '轉換 API 未回傳新編碼')
      }
    } catch (error: any) {
      snackbarStore.showSnackbar('影片未上架', 'warning')
      console.error('[Legacy Convert Error]:', error)
      throw error
    }
  }

  try {
    // 第一階段：取得 gen_path
    const path = isLegacy.value ? '/115/vod/gen-link' : '/vod/gen-link'

    // 115 學年度 (Legacy) 時端點 header 需攜帶參數 Jurui
    const config = isLegacy.value
      ? { headers: { Jurui: '7bSEahsafu9c3T2fVqZu' } }
      : undefined

    const genRes = await modernClient.post(path, {
      file: fileCode,
      site_id: '6'
    }, config)

    if (genRes.data.error_code !== 0 || !genRes.data.gen_path) {
      throw new Error(genRes.data.message || '產生播放連結失敗')
    }

    const genPath = genRes.data.gen_path

    // 第二階段：取得實際播放位址
    const playUrlRes = await axios.get(`${VIDEO_BASE_URL}${genPath}`)

    if (playUrlRes.data.error_code !== 0 || (!playUrlRes.data.play_url && !playUrlRes.data.play_url_sd)) {
      throw new Error(playUrlRes.data.message || '取得播放位址失敗')
    }

    const hdUrl = playUrlRes.data.play_url
      ? `${VIDEO_BASE_URL}${playUrlRes.data.play_url}`
      : ''
    const sdUrl = playUrlRes.data.play_url_sd
      ? `${VIDEO_BASE_URL}${playUrlRes.data.play_url_sd}`
      : ''

    return { hd: hdUrl, sd: sdUrl }
  } catch (error: any) {
    snackbarStore.showSnackbar('影片未上架', 'warning')
    console.error('[Fetch Video Source Error]:', error)
    throw error
  }
}

/**
 * 根據使用者選擇的畫質解析實際播放網址
 * 預設使用 SD；若選擇 HD 則使用 HD
 * 若所選畫質無對應來源，則自動切換至另一畫質並以 Snackbar 提示
 */
const resolvePlayUrl = (hd: string, sd: string, preferQuality: 'HD' | 'SD'): string => {
  if (preferQuality === 'HD') {
    if (hd) return hd
    if (sd) {
      selectedQuality.value = 'SD'
      snackbarStore.showSnackbar('暫未提供 HD 畫質，已為您自動切換 SD', 'info')
      return sd
    }
  } else {
    if (sd) return sd
    if (hd) {
      selectedQuality.value = 'HD'
      snackbarStore.showSnackbar('尚未提供 SD 畫質，已為您自動切換 HD', 'info')
      return hd
    }
  }

  throw new Error('無可用的播放來源')
}

/**
 * 處理畫質手動切換事件 (來自設定選單)
 */
const selectQuality = (quality: 'HD' | 'SD') => {
  if (quality === selectedQuality.value) {
    isSettingsOpen.value = false
    return
  }

  selectedQuality.value = quality
  hasTriedFallback.value = false
  videoUnavailable.value = false

  try {
    const newUrl = resolvePlayUrl(videoPlayUrlHD.value, videoPlayUrlSD.value, quality)
    if (newUrl !== videoUrl.value) {
      qualitySwitching.value = true
      cleanUpNetworkRetry()
      isNetworkReconnecting.value = false
      networkRetryCount.value = 0

      const curTime = player.value?.currentTime() ?? 0

      if (player.value?.error()) {
        player.value.error(null as any)
      }

      videoStore.videoInfo.videoUrl = newUrl

      if (player.value) {
        player.value.src({
          src: newUrl,
          type: newUrl.includes('.m3u8') ? 'application/x-mpegURL' : 'video/mp4'
        })

        player.value.one('loadedmetadata', () => {
          if (player.value && curTime > 0) {
            player.value.currentTime(curTime)
          }
        })

        player.value.one('canplay', () => {
          qualitySwitching.value = false
          player.value?.play()?.catch(() => { })
        })

        player.value.load()
      }
    }
  } catch (err: any) {
    console.error('畫質切換失敗:', err)
    qualitySwitching.value = false
    videoUnavailable.value = true
    snackbarStore.showSnackbar('無可用的播放來源', 'error')
  } finally {
    isSettingsOpen.value = false
  }
}

/**
 * 處理播放失敗事件：自動切換至另一畫質 fallback
 */
const handlePlayError = () => {
  if (hasTriedFallback.value) {
    qualitySwitching.value = false
    videoUnavailable.value = true
    snackbarStore.showSnackbar('所有畫質來源皆無法播放，請重新整理再試。', 'warning')
    return
  }

  const alternateQuality: 'HD' | 'SD' = selectedQuality.value === 'HD' ? 'SD' : 'HD'
  const alternateUrl = alternateQuality === 'HD' ? videoPlayUrlHD.value : videoPlayUrlSD.value

  if (!alternateUrl) {
    qualitySwitching.value = false
    videoUnavailable.value = true
    snackbarStore.showSnackbar('當前影片無其他可用畫質，請稍後再試', 'error')
    return
  }

  hasTriedFallback.value = true
  selectedQuality.value = alternateQuality
  videoUnavailable.value = false
  qualitySwitching.value = true

  cleanUpNetworkRetry()
  isNetworkReconnecting.value = false
  networkRetryCount.value = 0

  const curTime = player.value?.currentTime() ?? 0

  if (player.value?.error()) {
    player.value.error(null as any)
  }

  videoStore.videoInfo.videoUrl = alternateUrl

  if (player.value) {
    player.value.src({
      src: alternateUrl,
      type: alternateUrl.includes('.m3u8') ? 'application/x-mpegURL' : 'video/mp4'
    })

    player.value.one('loadedmetadata', () => {
      if (player.value && curTime > 0) {
        player.value.currentTime(curTime)
      }
    })

    player.value.one('canplay', () => {
      qualitySwitching.value = false
      player.value?.play()?.catch(() => { })
    })

    player.value.load()
  }

  snackbarStore.showSnackbar(`尚未提供 ${alternateQuality === 'HD' ? 'SD' : 'HD'} 畫質，已為您自動切換 ${alternateQuality}`, 'warning')
}

/**
 * 網路錯誤自動重連機制
 * 當偵測到網路錯誤 (MediaError code 2) 時，自動嘗試重新載入影片
 * 使用指數退避策略：2s, 4s, 8s, 16s, 32s
 */
const handleNetworkError = () => {
  if (networkRetryCount.value >= MAX_NETWORK_RETRIES) {
    isNetworkReconnecting.value = false
    handlePlayError()
    return
  }

  isNetworkReconnecting.value = true
  networkRetryCount.value++

  const delay = Math.pow(2, networkRetryCount.value) * 1000 // 指數退避: 2s, 4s, 8s...

  networkRetryTimeout = setTimeout(() => {
    if (!player.value) return

    const curTime = player.value.currentTime() ?? 0
    player.value.error(null as any)

    const currentSrc = videoUrl.value
    player.value.src({
      src: currentSrc,
      type: currentSrc.includes('.m3u8') ? 'application/x-mpegURL' : 'video/mp4'
    })

    player.value.one('loadedmetadata', () => {
      if (player.value && curTime > 0) {
        player.value.currentTime(curTime)
      }
    })

    player.value.one('canplay', () => {
      isNetworkReconnecting.value = false
      networkRetryCount.value = 0
      player.value?.play()?.catch(() => { })
    })

    player.value.load()
  }, delay)
}

const cleanUpNetworkRetry = () => {
  if (networkRetryTimeout) {
    clearTimeout(networkRetryTimeout)
    networkRetryTimeout = null
  }
}


const fetchFavoriteStatus = async () => {
  try {
    const payload = {
      syntax: 4,
      account: authStore.user?.account,
      courId: courId.value,
      ...(isLegacy.value ? {} : { code: videoCode.value })
    }
    const res = await apiClient.value.get('/course/favorite_record.php', { params: payload })
    if (res.data?.favour === 'Y') {
      isFavorite.value = true
    }
  } catch (err) {
    console.error('取得收藏狀態失敗', err)
  }
}

const toggleFavorite = async () => {
  // 檢查播放時間是否滿 10 秒 (僅在欲加入收藏時檢查)
  if (!isFavorite.value) {
    const currentTime = player.value?.currentTime() ?? 0
    if (currentTime < 10) {
      snackbarStore.showSnackbar('影片播放未滿 10 秒，無法收藏', 'warning')
      return
    }
  }

  try {
    const syntax = isFavorite.value ? 3 : 1
    const payload = {
      syntax,
      account: authStore.user?.account,
      courId: courId.value,
      ...(isLegacy.value ? {} : { code: videoCode.value })
    }
    await apiClient.value.post('/course/favorite_record.php', payload)
    isFavorite.value = !isFavorite.value
    snackbarStore.showSnackbar(isFavorite.value ? '已加入收藏' : '已取消收藏', 'success')
  } catch (err) {
    console.error('更新收藏狀態失敗', err)
    snackbarStore.showSnackbar('收藏操作失敗', 'error')
  }
}

const submitEvaluation = async () => {
  if (!evaluationScore.value) {
    snackbarStore.showSnackbar('請先選擇星等', 'warning')
    return
  }
  try {
    const payload = {
      syntax: 1,
      account: authStore.user?.account,
      courId: courId.value,
      ...(isLegacy.value ? {} : { code: videoCode.value }),
      courName: lessonFullName.value,
      rating: String(evaluationScore.value),
      type: 'evaluation'
    }
    const res = await apiClient.value.post('/course/rating_record.php', payload)
    if (res.data?.status === 'success') {
      snackbarStore.showSnackbar('評價已送出', 'success')
    } else {
      snackbarStore.showSnackbar(res.data?.message || '評價送出失敗', 'error')
    }
  } catch (err) {
    console.error('評價送出失敗', err)
    snackbarStore.showSnackbar('評價送出失敗', 'error')
  }
}

const submitRating = async () => {
  if (!ratingScore.value) {
    snackbarStore.showSnackbar('請先選擇分數', 'warning')
    return
  }
  try {
    const payload = {
      syntax: 1,
      account: authStore.user?.account,
      courId: courId.value,
      ...(isLegacy.value ? {} : { code: videoCode.value }),
      courName: lessonFullName.value,
      rating: String(ratingScore.value),
      type: 'rating'
    }
    const res = await apiClient.value.post('/course/rating_record.php', payload)
    if (res.data?.status === 'success') {
      snackbarStore.showSnackbar('評分已送出', 'success')
    } else {
      snackbarStore.showSnackbar(res.data?.message || '評分送出失敗', 'error')
    }
  } catch (err) {
    console.error('評分送出失敗', err)
    snackbarStore.showSnackbar('評分送出失敗', 'error')
  }
}

// --- 生命週期 ---
onMounted(async () => {
  // 課程過期檢查：過期科目直接導回科目列表，不發任何影片 / 加點 API
  const yearKey = isLegacy.value ? 'legacy' : 'modern'
  try {
    await courseStore.fetchCourses(yearKey)
  } catch (e) {
    // 載入失敗視為無法判定，放行不擋
    console.warn('[VideoPlayPage] 過期檢查前載入課程清單失敗:', e)
  }
  if (isSubjectExpired(courseStore.coursesByYear[yearKey], courseSeq.value, subjectString.value)) {
    snackbarStore.showSnackbar('此課程已過期，無法觀看', 'warning')
    router.back()
    return
  }

  window.addEventListener('click', handleGlobalClick)

  nextTick(async () => {
    try {
      const urls = await fetchVideoLink()
      videoPlayUrlHD.value = urls.hd
      videoPlayUrlSD.value = urls.sd
      const initialUrl = resolvePlayUrl(urls.hd, urls.sd, selectedQuality.value)
      videoStore.videoInfo.videoUrl = initialUrl
      initPlayer()

      // 載入該影片的字幕 (路由: /caption/{VideoFile}.vtt)
      if (!isLegacy.value) {
        await loadSubtitles(videoCode.value)
      }
    } catch (err) {
      console.error('載入影片播放網址失敗:', err)
      videoUnavailable.value = true
    }
  })
  fetchFavoriteStatus()
  startWatchHistoryTimer()

  // 啟動隨機定時加點循環 (25-30 分鐘)
  startAddPointLoop()

  // 啟動時段倒數浮水印
  checkCountdown()
  countdownInterval = setInterval(checkCountdown, 1000)
})

onUnmounted(() => {
  isUnmounted = true
  window.removeEventListener('click', handleGlobalClick)
  cleanIOSListener?.()
  if (settingsActivityInterval) {
    clearInterval(settingsActivityInterval)
    settingsActivityInterval = null
  }
  cleanUpNetworkRetry()
  if (player.value) {
    player.value.dispose()
  }
  cleanUpWatermarkProtection()
  if (watchHistoryTimer) clearInterval(watchHistoryTimer)
  if (addPointTimer) clearTimeout(addPointTimer)

  // 清理時段倒數浮水印計時器
  if (countdownInterval) {
    clearInterval(countdownInterval)
    countdownInterval = null
  }
})

onBeforeRouteLeave(async (_to, _from, next) => {
  if (isForcedLogout) {
    next()
    return
  }
  await updateWatchHistory()
  next()
})

const goBack = () => {
  router.back()
}
</script>

<style lang="scss" scoped>
.video-play-page {
  min-height: 100vh;
  background-color: #eeeeee;
}

.player-page {
  max-width: 1300px;
  margin: 0 auto;
  padding: 1rem;
  transition: all 0.3s ease;
}

.main-content {
  min-width: 0;
}

.green-top-bar {
  display: flex;
  align-items: center;
  background-color: #4CAF50;
  padding: 4px 8px;
  border-radius: 8px 8px 0 0;
}

.top-bar-title {
  color: white;
  font-size: 1rem;
  font-weight: bold;
  margin-left: 4px;
}

.video-player-wrapper {
  position: relative;
}

.video-container {
  position: relative;
  width: 100%;
  background-color: #000;
}

/* Video.js 自訂樣式*/
.video-js :deep(.vjs-current-time),
.video-js :deep(.vjs-time-control),
.video-js :deep(.vjs-time-divider) {
  display: block !important;
}

.video-js :deep(.vjs-remaining-time) {
  display: none !important;
}

/* 設定按鈕始終顯示並置中 */
.video-js :deep(.vjs-settings-button) {
  display: flex !important;
  justify-content: center;
  align-items: center;
}

.video-js :deep(.vjs-settings-button .vjs-icon-placeholder),
.video-js :deep(.vjs-fake-fullscreen-button .vjs-icon-placeholder) {
  display: flex !important;
  justify-content: center;
  align-items: center;
  width: 100%;
  height: 100%;
}

.video-js :deep(.vjs-settings-button svg),
.video-js :deep(.vjs-fake-fullscreen-button svg) {
  transition: color 0.2s, transform 0.2s;
}

/* 清除 Video.js 預設圖示內容，避免擠壓自訂 SVG */
.video-js :deep(.vjs-settings-button .vjs-icon-placeholder:before),
.video-js :deep(.vjs-fake-fullscreen-button .vjs-icon-placeholder:before) {
  content: none !important;
}

.video-js :deep(.vjs-settings-button.vjs-settings-active svg) {
  color: #f97316;
}

/* ============================
   設定選單（毛玻璃風格）
   ============================ */
.settings-menu-container {
  position: absolute;
  bottom: 50px;
  right: 12px;
  z-index: 1001;
  width: 210px;
  background: rgba(24, 24, 28, 0.92);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 8px;
  color: #fff;
  font-size: 13px;
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.6);
  user-select: none;
  overflow: hidden;
  pointer-events: auto;
}

.settings-menu {
  display: flex;
  flex-direction: column;
  padding: 6px 0;
}

.settings-header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  font-size: 13px;
  font-weight: 600;
  color: #f1f5f9;
  cursor: pointer;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  transition: background 0.15s;

  &:hover {
    background: rgba(255, 255, 255, 0.08);
  }

  .back-icon {
    stroke: #94a3b8;
  }
}

.settings-divider {
  height: 0;
  margin: 0;
}

.settings-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 9px 14px;
  cursor: pointer;
  transition: background 0.15s;
  color: #e2e8f0;

  &:hover {
    background: rgba(255, 255, 255, 0.1);
    color: #fff;
  }

  &.active {
    color: #f97316;
    font-weight: 500;
  }
}

.settings-item-left {
  display: flex;
  align-items: center;
  gap: 10px;
}

.settings-item-icon {
  stroke: #94a3b8;
  flex-shrink: 0;
}

.settings-item:hover .settings-item-icon {
  stroke: #fff;
}

.settings-item-right {
  display: flex;
  align-items: center;
  gap: 6px;
}

.settings-value-badge {
  font-size: 12px;
  color: #94a3b8;
}

.chevron-icon {
  stroke: #64748b;
}

.settings-item:hover .chevron-icon {
  stroke: #cbd5e1;
}

.settings-toggle-badge {
  font-size: 11px;
  padding: 2px 8px;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.1);
  color: #94a3b8;
  font-weight: 500;
  transition: all 0.2s;

  &.active {
    background: rgba(249, 115, 22, 0.2);
    color: #f97316;
    border: 1px solid rgba(249, 115, 22, 0.4);
  }
}

.check-icon {
  stroke: #f97316;
}

/* 設定選單淡入/滑動動畫 */
.settings-fade-enter-active,
.settings-fade-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}

.settings-fade-enter-from,
.settings-fade-leave-to {
  opacity: 0;
  transform: translateY(8px) scale(0.96);
}

/* ============================
   畫質切換 / 影片無法播放 遮罩
   ============================ */
.quality-switching-overlay {
  position: absolute;
  inset: 0;
  z-index: 1000;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1rem;
  background: rgba(0, 0, 0, 0.75);
}

.quality-switching-spinner {
  width: 36px;
  height: 36px;
  border: 3px solid rgba(255, 255, 255, 0.2);
  border-top-color: #fff;
  border-radius: 50%;
  animation: quality-spin 0.8s linear infinite;
}

.quality-switching-text {
  color: #fff;
  font-size: 0.9rem;
  font-weight: 500;
  letter-spacing: 0.05em;
}

@keyframes quality-spin {
  to {
    transform: rotate(360deg);
  }
}

.quality-fade-enter-active,
.quality-fade-leave-active {
  transition: opacity 0.3s ease;
}

.quality-fade-enter-from,
.quality-fade-leave-to {
  opacity: 0;
}

/* ============================
   網路錯誤重連遮罩
   ============================ */
.network-error-overlay {
  position: absolute;
  inset: 0;
  background-color: rgba(0, 0, 0, 0.75);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
  pointer-events: none;
}

.network-error-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1.25rem;
  padding: 1.5rem 2rem;
  max-width: 80%;
}

.network-error-spinner {
  width: 40px;
  height: 40px;
  border: 3px solid rgba(255, 255, 255, 0.25);
  border-top-color: #f97316;
  border-radius: 50%;
  animation: network-spin 0.8s linear infinite;
}

.network-error-text {
  color: rgba(255, 255, 255, 0.9);
  font-size: 0.95rem;
  line-height: 1.6;
  text-align: center;
  margin: 0;
  user-select: none;
}

@keyframes network-spin {
  to {
    transform: rotate(360deg);
  }
}

/* ============================
   小螢幕手機直向 (Portrait) 控制列修正
   進度條獨立置頂（雙行佈局），參照 YouTube / Bilibili 主流做法
   ============================ */
@media (max-width: 640px) {

  /* 1. 控制列允許換行，高度自適應 */
  .video-js :deep(.vjs-control-bar) {
    flex-wrap: wrap !important;
    height: auto !important;
    padding: 0 !important;
  }

  /* 2. 進度條獨立為第一行，佔滿整個寬度 */
  .video-js :deep(.vjs-progress-control) {
    width: 100% !important;
    flex: 0 0 100% !important;
    order: -1 !important;
    height: 12px !important;
    margin: 0 !important;
  }

  .video-js :deep(.vjs-progress-control:hover) {
    height: 16px !important;
  }

  /* 3. 手機直向隱藏音量控制面板 */
  .video-js :deep(.vjs-volume-panel) {
    display: none !important;
  }

  /* 4. 第二行的按鈕與時間緊湊化 */
  .video-js :deep(.vjs-control) {
    width: 30px !important;
    min-width: 30px !important;
    height: 34px !important;
  }

  .video-js :deep(.vjs-current-time),
  .video-js :deep(.vjs-duration) {
    font-size: 0.7rem !important;
    padding: 0 3px !important;
    line-height: 34px !important;
    min-width: auto !important;
    width: auto !important;
  }

  .video-js :deep(.vjs-time-divider) {
    font-size: 0.7rem !important;
    padding: 0 1px !important;
    min-width: auto !important;
    width: auto !important;
    line-height: 34px !important;
  }

  /* 5. 快進/快退按鈕稍微縮小 */
  .video-js :deep(.vjs-skip-forward-10),
  .video-js :deep(.vjs-skip-backward-10) {
    width: 28px !important;
    min-width: 28px !important;
  }

  /* 6. Spacer 彈性填充 */
  .video-js :deep(.vjs-custom-control-spacer),
  .video-js :deep(.vjs-spacer) {
    flex: 1 1 0% !important;
    min-width: 0 !important;
  }

  /* 7. 自訂按鈕 (設定、全螢幕) 也緊湊化 */
  .video-js :deep(.vjs-settings-button),
  .video-js :deep(.vjs-fullscreen-control),
  .video-js :deep(.vjs-fake-fullscreen-button) {
    width: 30px !important;
    min-width: 30px !important;
  }

  .video-js :deep(.vjs-settings-button svg),
  .video-js :deep(.vjs-fake-fullscreen-button svg) {
    width: 16px !important;
    height: 16px !important;
  }

  /* 8. 設定選單定位：手機版上移至雙行控制列上方 */
  .settings-menu-container {
    bottom: 80px !important;
    right: 6px !important;
    width: 190px !important;
    max-height: 50vh !important;
    overflow-y: auto !important;
  }

  /* 9. 字幕定位：位於進度條上方 */
  .custom-subtitle-overlay {
    bottom: 54px !important;
  }
}

/* ============================
   自動隱藏控制列規則
   ============================ */
.video-js.vjs-has-started.vjs-user-inactive.vjs-playing :deep(.vjs-control-bar) {
  opacity: 0 !important;
  visibility: hidden !important;
  pointer-events: none !important;
  transition: visibility 1s ease, opacity 1s ease !important;
}

.video-js :deep(.vjs-control-bar) {
  transition: visibility 0.3s ease, opacity 0.3s ease !important;
}

.video-js.vjs-has-started.vjs-user-inactive.vjs-playing .custom-subtitle-overlay {
  bottom: 12px !important;
  transition: bottom 0.4s ease !important;
}

.custom-subtitle-overlay {
  transition: bottom 0.3s ease !important;
}

/* --- 字幕覆蓋層樣式 --- */
.custom-subtitle-overlay {
  position: absolute;
  bottom: 10%;
  left: 0;
  width: 100%;
  text-align: center;
  pointer-events: none;
  z-index: 999;
  padding: 0 20px;
}

.subtitle-text {
  background-color: rgba(0, 0, 0, 0.6);
  color: white;
  padding: 2px 8px;
  border-radius: 4px;
  text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.8);
  display: inline-block;
}

.countdown-watermark {
  position: absolute;
  top: 16px;
  right: 16px;
  background: rgba(0, 0, 0, 0.25);
  /* 降低背景不透明度 */
  backdrop-filter: blur(2px);
  /* 降低毛玻璃模糊度，避免遮擋或干擾影片 */
  border: 1px solid rgba(255, 255, 255, 0.1);
  /* 軟化邊框 */
  color: rgba(255, 255, 255, 0.85);
  /* 更柔和的半透明白色 */
  padding: 4px 10px;
  border-radius: 4px;
  font-size: 0.85rem;
  font-weight: 500;
  pointer-events: none;
  z-index: 1000;
  user-select: none;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
  transition: opacity 0.3s ease;
  text-shadow: 1px 1px 2px rgba(0, 0, 0, 0.4);
  letter-spacing: 0.5px;
  font-variant-numeric: tabular-nums;
  font-family: 'Roboto Mono', Consolas, Monaco, monospace, sans-serif;
}

.content-tabs {
  background: white;
  border-radius: 0 0 8px 8px;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
  overflow: hidden;
}

.mt-4 {
  margin-top: 1rem;
}

:deep(.v-tab--selected) {
  color: #1976D2 !important;
}

:deep(.v-slider-thumb__label) {
  font-size: 12px;
}

/* 現代化卡片式評價與評分介面 */
.evaluation-action-row,
.rating-action-row {
  background: #f8fafc;
  border-radius: 14px;
  border: 1px solid #edf2f7;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.01);

  &:hover {
    box-shadow: 0 4px 18px rgba(0, 0, 0, 0.03);
    border-color: #e2e8f0;
    background: #ffffff;
  }
}

.modern-action-btn {
  background: linear-gradient(135deg, #1e88e5, #1565c0) !important;
  color: white !important;
  border-radius: 10px !important;
  text-transform: none !important;
  letter-spacing: 0.5px !important;
  padding: 0 24px !important;
  height: 42px !important;
  box-shadow: 0 4px 12px rgba(21, 101, 192, 0.25) !important;
  transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1) !important;

  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 6px 18px rgba(21, 101, 192, 0.35) !important;
    background: linear-gradient(135deg, #2196f3, #1e88e5) !important;
  }

  &:active {
    transform: translateY(0);
  }
}

.custom-stars :deep(.v-icon) {
  transition: transform 0.2s cubic-bezier(0.175, 0.885, 0.32, 1.275);

  &:hover {
    transform: scale(1.18) rotate(5deg);
  }
}

.custom-slider :deep(.v-slider-thumb__label) {
  background-color: #1565c0 !important;
  color: white !important;
  font-weight: bold;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.15);
}

/* 模擬全螢幕模式 */
.fake-fullscreen-mode {
  &.video-play-page {
    max-width: 100% !important;
    padding: 0 !important;
    background: #000;
  }

  .player-page {
    max-width: 100% !important;
    padding: 0 !important;
  }
}
</style>

<style lang="scss">
/* 全域（非 Scoped）樣式，確保 Teleport 到 body 的影片播放器能 100% 套用樣式，不受 Vue Scoped 屬性屬性選擇器限制 */
.video-player-wrapper.is-fake-fullscreen {
  position: fixed !important;
  top: 0 !important;
  left: 0 !important;
  right: 0 !important;
  /* 移除 bottom: 0，改用 100dvh 徹底解決 Safari 動態工具列導致高度溢出的問題 */
  height: 100dvh !important;
  z-index: 99999 !important;
  /* 確保高於所有 UI 元件 */
  background: #000 !important;

  /* 改用 Flexbox 置中，配合 Aspect Ratio 達到各裝置完美無遮擋顯示 */
  display: flex !important;
  flex-direction: column !important;
  justify-content: center !important;
  align-items: center !important;

  .video-container {
    width: 100% !important;
    max-height: 100dvh !important;
    position: relative !important;
  }

  .video-js {
    width: 100% !important;
    height: 100% !important;
    max-height: 100dvh !important;
    padding-top: 0 !important;
    aspect-ratio: 16 / 9;

    video,
    .vjs-tech {
      object-fit: contain !important;
      position: absolute !important;
      top: 0 !important;
      left: 0 !important;
      width: 100% !important;
      height: 100% !important;
    }

    .vjs-control-bar {
      padding-left: calc(env(safe-area-inset-left, 0px) + 16px) !important;
      padding-right: calc(env(safe-area-inset-right, 0px) + 16px) !important;
      padding-bottom: env(safe-area-inset-bottom, 0px) !important;
      height: calc(3em + env(safe-area-inset-bottom, 0px)) !important;
      box-sizing: border-box !important;
    }
  }
}
</style>
