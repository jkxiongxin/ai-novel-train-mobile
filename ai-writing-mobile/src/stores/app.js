import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export const useAppStore = defineStore('app', () => {
  // 状态
  const loading = ref(false)
  const activeTab = ref('home')

  // 用户统计数据
  const statistics = ref({
    totalPractices: 0,
    totalReviewed: 0,
    averageScore: 0,
    totalWords: 0,
    totalTime: 0,
    questionCount: 0,
    recentDays: []
  })

  // 方法
  function setLoading(value) {
    loading.value = value
  }

  function setActiveTab(tab) {
    activeTab.value = tab
  }

  function updateStatistics(data) {
    statistics.value = { ...statistics.value, ...data }
  }

  return {
    loading,
    activeTab,
    statistics,
    setLoading,
    setActiveTab,
    updateStatistics
  }
})
