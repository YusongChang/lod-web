<template>
  <div class="episode-page-wrapper">
    <!-- 共用導覽列 -->
    <NavBar />

    <!-- 主內容 -->
    <v-container class="episode-page-content" fluid>
      <!-- 返回 + 標題 -->
      <v-row class="px-4 pt-2">
        <v-col cols="12">
          <div class="d-flex align-center ga-2">
            <v-btn icon variant="text" size="small" @click="goBack">
              <v-icon size="28">mdi-arrow-left</v-icon>
            </v-btn>
            <span class="text-headline-small font-weight-bold page-title">
              {{ subjectName }} {{ teacher }}
            </span>
          </div>
        </v-col>
      </v-row>

      <!-- 課程單元內容標題 -->
      <v-row class="px-4 mt-1">
        <v-col cols="12">
          <div class="text-title-large font-weight-bold section-title">
            課程單元內容：
          </div>
        </v-col>
      </v-row>

      <!-- 無影片提示 -->
      <v-row v-if="!isLoading && videos.length === 0" class="px-4 mt-2">
        <v-col cols="12">
          <v-alert type="warning" variant="tonal" class="text-title-medium">
            此科目無提供影片
          </v-alert>
        </v-col>
      </v-row>

      <!-- 影片列表 -->
      <v-row class="px-4 mt-1">
        <v-col cols="12">
          <div v-for="(video, idx) in videos" :key="idx" class="episode-row" @click="handleVideoClick(video)">
            <!-- 左側：集數名稱 -->
            <div class="episode-name">
              {{ video.displayName }}
            </div>

            <!-- 右側：狀態欄位 -->
            <div class="episode-info">
              <span class="info-item">
                進度:{{ video.progress }} %
              </span>
              <span class="info-item">
                影片評價: {{ video.evaluation }}
              </span>
              <span class="info-item">
                理解度: {{ video.rating }}
              </span>
              <span class="info-item">
                測驗分數: {{ video.quiz_score }}
              </span>
              <span class="info-item info-duration">
                {{ video.videoLength }}分鐘
              </span>
            </div>
          </div>
        </v-col>
      </v-row>
    </v-container>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useAppStore } from '@/stores/app'
import { useSnackbarStore } from '@/stores/snackbar'
import { useVideoStore } from '@/stores/video'
import { legacyService, modernService } from '@/services/studentService'
import { recordService } from '@/services/recordService'
import { XMLParser } from 'fast-xml-parser'
import NavBar from '@/components/NavBar.vue'
import type { VideoItem } from '@/types/course'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()
const appStore = useAppStore()
const snackbarStore = useSnackbarStore()
const videoStore = useVideoStore()

// --- 路由參數 ---
const academicYear = computed(() => route.params.academicYear as string)
const courseSeq = computed(() => route.params.courseSeq as string)
const subjectString = computed(() => route.params.subjectString as string)
const subjectName = computed(() => (route.query.subjectName as string) ?? '')
const teacher = computed(() => (route.query.teacher as string) ?? '')
const isLegacy = computed(() => academicYear.value === 'legacy')

const videos = ref<VideoItem[]>([])
const isLoading = ref(false)

// ============================================================
// 115 學年度 CourName 解析
// 格式：;114年;司法特考-四等;考取班;行政法概要;陳治宇;台北志光;1
// ============================================================
const parseLegacyCourName = (raw: string): string => {
  const parts = raw.split(';').filter(Boolean)
  if (parts.length >= 7) {
    const name = parts[3] ?? ''
    const episode = parts[6] ?? ''
    return `${name} ${episode}`
  }
  return raw
}

// ============================================================
// 新學年度 CourName 解析
// 格式：116年 初等考 年度班 社政法規大意 張庭 中區面授 A 01 000
// ============================================================
const parseModernCourName = (raw: string): string => {
  const parts = raw.split(' ')
  if (parts.length >= 3) {
    const name = parts[3] ?? ''
    const episode = parts[7] ?? ''
    return `${name} ${episode}`
  }
  return raw
}

// ============================================================
// 資料載入
// ============================================================

/** 115 學年度：先觸發產生影片清單，再取得影片列表 */
const loadLegacyVideos = async () => {
  const account = authStore.user?.account
  if (!account) return

  const parser = new XMLParser({
    ignoreAttributes: true,
    removeNSPrefix: true,
    parseTagValue: false,
  })

  // 步驟 1: 觸發產生影片清單 + 取得集數
  const episodeXml = await legacyService.getEpisodeCount(
    account,
    courseSeq.value,
    subjectString.value,
  )
  const episodeParsed = parser.parse(episodeXml)
  const rtncode = String(
    episodeParsed?.Envelope?.Body?.['PBNSTDVLS.ExecuteResponse']?.Rtncode ?? '0',
  ).trim()

  const totalEpisodes = parseInt(rtncode, 10)
  if (isNaN(totalEpisodes) || totalEpisodes <= 0) {
    snackbarStore.showSnackbar('此課程無提供影片', 'warning')
    return
  }

  // 步驟 2: 取得影片列表 XML
  const videoXml = await legacyService.getVideoList(account, subjectString.value)
  const videoParsed = parser.parse(videoXml)

  const rawVideos = videoParsed?.VLS?.StudentPID?.VideoS?.Video
  const videoArr = Array.isArray(rawVideos)
    ? rawVideos
    : rawVideos
      ? [rawVideos]
      : []

  // 初始化欄位
  videos.value = videoArr.map((v: any) => ({
    courID: String(v.CourID ?? ''),
    courName: String(v.CourName ?? ''),
    videoFile: String(v.VideoFile ?? ''),
    videoLength: parseInt(String(v.VideoLength ?? '0'), 10),
    displayName: parseLegacyCourName(String(v.CourName ?? '')),
    progress: 0,
    rating: '尚未評分',
    evaluation: '尚未評價',
    quiz_score: '無測驗題',
    timeCode: 0,
  }))
}

/** 新學年度 */
const loadModernVideos = async () => {
  const account = authStore.user?.account
  if (!account) return

  const data = await modernService.getVideoList(
    account,
    courseSeq.value,
    subjectString.value,
  )

  if (data.error_code !== 0) {
    snackbarStore.showSnackbar(data.message ?? '取得影片列表失敗')
    return
  }

  const rawVideos = data?.VideoS?.Video

  if (!rawVideos || rawVideos.length === 0) {
    snackbarStore.showSnackbar('此課程無提供影片', 'warning')
    return
  }

  const videoArr = Array.isArray(rawVideos)
    ? rawVideos
    : rawVideos
      ? [rawVideos]
      : []

  videos.value = videoArr.map((v: any) => ({
    courID: String(v.CourID ?? ''),
    courName: String(v.CourName ?? ''),
    videoFile: String(v.VideoFile ?? ''),
    videoLength: parseInt(String(v.VideoLength ?? '0'), 10),
    displayName: parseModernCourName(String(v.CourName ?? '')),
    progress: 0,
    rating: '尚未評分',
    evaluation: '尚未評價',
    quiz_score: '無測驗題',
    timeCode: 0,
  }))
}

/** 取得各集進度與評分狀態 */
const fetchVideoStatuses = async () => {
  const account = authStore.user?.account
  if (!account || videos.value.length === 0) return

  // 建立扁平化的非同步請求陣列，讓每個請求獨立更新 UI，互不等待
  const promises = videos.value.flatMap(video => [
    recordService.getVideoPlayRecord(account, video.videoFile).then(playRes => {
      // 更新進度與 timeCode
      if (playRes && typeof playRes.progress === 'number') {
        video.progress = playRes.progress >= 95 ? 100 : playRes.progress
        video.timeCode = playRes.timeCode || 0
      }
    }),

    recordService.getVideoRatingRecord(account, video.videoFile).then(ratingRes => {
      // 更新評價與理解度
      if (ratingRes) {
        if (ratingRes.evaluation) {
          video.evaluation = `${ratingRes.evaluation} 星`
        }
        if (ratingRes.rating) {
          video.rating = `${ratingRes.rating}%`
        }
      }
    })
  ])

  // 等待所有請求結束，確保載入狀態的完整性
  await Promise.allSettled(promises)
}

// ============================================================
// 事件處理
// ============================================================

/** 點擊影片 */
const handleVideoClick = async (video: VideoItem) => {

  const fullName = isLegacy.value ? video.courName.substring(1) : video.courName // 115 需去除第一個 ; 號
  const duration = video.videoLength * 60 // 轉秒數

  // 將敏感資訊存入 Pinia (sessionStorage)
  videoStore.setVideoInfo({
    courseSeq: courseSeq.value,
    subjectString: subjectString.value,
    courId: video.courID,
    videoCode: video.videoFile,
    lessonFullName: fullName,
    duration: duration,
  })

  router.push({
    name: 'VideoPlayPage',
    params: {
      academicYear: academicYear.value,
      courseSeq: courseSeq.value,
      subjectString: subjectString.value
    },
    query: {
      lessonName: video.displayName,
      playtimecode: video.timeCode ?? 0,
    }
  })
}

const goBack = () => {
  router.back()
}

// --- 初始化 ---
onMounted(async () => {
  isLoading.value = true
  appStore.showLoading()
  try {
    if (isLegacy.value) {
      await loadLegacyVideos()
    } else {
      await loadModernVideos()
    }
    // 列表載入後，非同步抓取狀態 (不阻塞 UI)
    fetchVideoStatuses()
  } catch (err) {
    console.error('載入影片列表失敗:', err)
    snackbarStore.showSnackbar('載入影片列表失敗')
  } finally {
    isLoading.value = false
    appStore.hideLoading()
  }
})
</script>

<style lang="scss" scoped>
.episode-page-wrapper {
  min-height: 100vh;
  background-color: #ffffff;
}

.episode-page-content {
  padding-top: $spacing-md;
}

.page-title {
  color: #212121;
}

.section-title {
  color: #212121;
}

.episode-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 8px;
  border-bottom: 1px solid #f0f0f0;
  cursor: pointer;
  transition: background-color $transition-fast;

  &:hover {
    background-color: #fafafa;
  }
}

.episode-name {
  font-size: 0.95rem;
  font-weight: 500;
  color: #212121;
  white-space: nowrap;
  min-width: 140px;
}

.episode-info {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 16px;
  justify-content: flex-end;
}

.info-item {
  font-size: 0.85rem;
  color: #616161;
  white-space: nowrap;
}

.info-duration {
  font-weight: 600;
  color: #212121;
  min-width: 70px;
  text-align: right;
}
</style>
