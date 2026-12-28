/**
 * useSubtitles - VTT 字幕解析與即時對應 Composable
 *
 * 參考 XDocs useSubtitles composable，適配新學年度專案。
 * 使用 modernClient（baseURL: cek.aivod.com.tw/backend/api/）取得字幕 VTT 檔。
 */

import { ref } from 'vue'
import { modernClient } from '@/services/api'

export interface ParsedSubtitle {
  startTime: number // 開始時間（秒）
  endTime: number   // 結束時間（秒）
  text: string      // 字幕文字
}

/**
 * 解析 VTT 時間格式 (00:00.000 或 00:00:00.000) 為秒數
 */
const parseVttTime = (timeStr: string): number => {
  const parts = timeStr.trim().split(':')
  if (parts.length === 3) {
    // mm:ss.mmm 格式
    const [minutes = '', seconds = '', ms = ''] = parts
    return parseInt(minutes) * 60 + parseInt(seconds) + (parseInt(ms || '0') / 1000)
  } else if (parts.length === 4) {
    // hh:mm:ss.mmm 格式
    const [hours = '', minutes = '', seconds = '', ms = ''] = parts
    return parseInt(hours) * 3600 + parseInt(minutes) * 60 + parseInt(seconds) + (parseInt(ms || '0') / 1000)
  }
  return 0
}

/**
 * 解析 VTT 字幕內容為結構化陣列
 */
const parseVttContent = (vttContent: string): ParsedSubtitle[] => {
  const subtitles: ParsedSubtitle[] = []

  // 移除 BOM 和正規化換行符
  const content = vttContent.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n')

  // 分割成塊（以空行分隔）
  const blocks = content.split(/\n\n+/)

  for (const block of blocks) {
    const lines = block.trim().split('\n')

    // 跳過 WEBVTT 標頭或空塊
    if (lines.length === 0 || lines[0]?.startsWith('WEBVTT') || lines[0]?.startsWith('NOTE')) {
      continue
    }

    // 尋找時間戳行
    let timeLineIndex = -1
    for (let i = 0; i < lines.length; i++) {
      if (lines[i]?.includes('-->')) {
        timeLineIndex = i
        break
      }
    }

    if (timeLineIndex === -1) continue

    const timeLine = lines[timeLineIndex]
    const timeMatch = timeLine?.match(/(\d{2}:\d{2}[.:]\d{3}|\d{2}:\d{2}:\d{2}[.:]\d{3})\s*-->\s*(\d{2}:\d{2}[.:]\d{3}|\d{2}:\d{2}:\d{2}[.:]\d{3})/)

    if (!timeMatch) continue

    // 將 .ms 改成 :ms
    const startTime = parseVttTime(timeMatch[1]?.replace('.', ':') || '')
    const endTime = parseVttTime(timeMatch[2]?.replace('.', ':') || '')

    // 取得文字行（時間戳之後的所有行）
    const textLines = lines.slice(timeLineIndex + 1)
    const text = textLines.join('\n').trim()

    if (text) {
      subtitles.push({ startTime, endTime, text })
    }
  }
  return subtitles
}

/**
 * VTT 字幕 Composable
 *
 * 提供字幕載入、解析、即時文字取得等功能。
 * 使用 modernClient 透過 `/caption/{VideoFile}.vtt` 路由取得字幕檔。
 */
export const useSubtitles = () => {
  const parsedSubtitles = ref<ParsedSubtitle[]>([])
  const isLoading = ref(false)
  const loadError = ref<string | null>(null)

  /**
   * 載入並解析 VTT 字幕檔
   * @param videoFile 影片編碼 (VideoFile / videoCode)
   */
  const loadSubtitles = async (videoFile: string) => {
    isLoading.value = true
    loadError.value = null
    parsedSubtitles.value = []

    try {
      // modernClient baseURL 為 https://cek.aivod.com.tw/backend/api/
      // 路由為 /caption/{VideoFile}.vtt
      const response = await modernClient.get(`caption/${videoFile}.vtt`, {
        responseType: 'text'
      })
      const vttContent = response.data
      parsedSubtitles.value = parseVttContent(vttContent)
    } catch (error: any) {
      const message = error.response?.status === 404
        ? '字幕未上架'
        : error.response?.data?.message || error.message || '載入字幕時發生錯誤'
      loadError.value = message
      console.warn('字幕載入失敗:', message)
      parsedSubtitles.value = []
    } finally {
      isLoading.value = false
    }
  }

  /**
   * 取得當前時間對應的字幕索引
   */
  const getActiveSubtitleIndex = (time: number): number => {
    if (time === undefined || parsedSubtitles.value.length === 0) return -1
    // 加上容錯時間 (0.05秒)
    const adjustedTime = time + 0.05
    return parsedSubtitles.value.findIndex(sub =>
      adjustedTime >= sub.startTime && adjustedTime < sub.endTime
    )
  }

  /**
   * 取得當前時間對應的字幕文字
   */
  const getActiveSubtitleText = (time: number): string => {
    const index = getActiveSubtitleIndex(time)
    return index !== -1 ? parsedSubtitles.value[index]?.text || '' : ''
  }

  return {
    parsedSubtitles,
    isLoading,
    loadError,
    loadSubtitles,
    getActiveSubtitleIndex,
    getActiveSubtitleText
  }
}
