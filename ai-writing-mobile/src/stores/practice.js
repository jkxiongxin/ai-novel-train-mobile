import { defineStore } from 'pinia'
import { ref } from 'vue'

export const usePracticeStore = defineStore('practice', () => {
  // 练习类型定义
  const practiceTypes = [
    { type: 'dialogue', name: '人物对白', icon: '💬', color: '#ff6b6b' },
    { type: 'emotion', name: '情绪渲染', icon: '❤️', color: '#ee5a6f' },
    { type: 'battle', name: '战斗场景', icon: '⚔️', color: '#4ecdc4' },
    { type: 'psychology', name: '心理活动', icon: '🧠', color: '#95e1d3' },
    { type: 'environment', name: '环境描写', icon: '🌄', color: '#f38181' },
    { type: 'plot', name: '情节转折', icon: '🔄', color: '#aa96da' },
    { type: 'chapter', name: '章节创作', icon: '📖', color: '#fcbad3' },
    { type: 'comprehensive', name: '综合训练', icon: '⭐', color: '#ffffd2' }
  ]

  // 当前练习数据
  const currentPractice = ref(null)
  const currentQuestion = ref(null)
  const practiceContent = ref('')
  const practiceStartTime = ref(null)
  const wordCount = ref(0)

  // 方法
  function setPractice(practice) {
    currentPractice.value = practice
  }

  function setQuestion(question) {
    currentQuestion.value = question
  }

  function updateContent(content) {
    practiceContent.value = content
    wordCount.value = content.length
  }

  function startPractice() {
    practiceStartTime.value = Date.now()
  }

  function getTimeSpent() {
    if (!practiceStartTime.value) return 0
    return Math.floor((Date.now() - practiceStartTime.value) / 1000)
  }

  function resetPractice() {
    currentPractice.value = null
    currentQuestion.value = null
    practiceContent.value = ''
    practiceStartTime.value = null
    wordCount.value = 0
  }

  return {
    practiceTypes,
    currentPractice,
    currentQuestion,
    practiceContent,
    wordCount,
    setPractice,
    setQuestion,
    updateContent,
    startPractice,
    getTimeSpent,
    resetPractice
  }
})
