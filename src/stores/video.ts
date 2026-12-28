import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { VideoInfo } from '@/types/course'

export const useVideoStore = defineStore('video', () => {
  const videoInfo = ref<VideoInfo>({
    courseSeq: '',
    subjectString: '',
    courId: '',
    videoCode: '',
    lessonFullName: '',
    duration: 0,
    videoUrl: ''
  })

  const setVideoInfo = (info: VideoInfo) => {
    videoInfo.value = { ...info }
  }

  const clearVideoInfo = () => {
    videoInfo.value = {
      courseSeq: '',
      subjectString: '',
      courId: '',
      videoCode: '',
      lessonFullName: '',
      duration: 0,
      videoUrl: ''
    }
  }

  return {
    videoInfo,
    setVideoInfo,
    clearVideoInfo
  }
}, {
  persist: {
    storage: sessionStorage,
    key: 'lod-video-info'
  }
})
