<template>
  <div class="practice-page">
    <!-- 顶部导航 -->
    <van-nav-bar
      :title="practiceTitle"
      left-arrow
      @click-left="confirmExit"
    >
      <template #right>
        <span class="progress-text">{{ currentIndex + 1 }}/{{ questions.length }}</span>
      </template>
    </van-nav-bar>

    <!-- 进度条 -->
    <van-progress
      :percentage="progressPercentage"
      :show-pivot="false"
      stroke-width="4"
      color="linear-gradient(90deg, #667eea, #764ba2)"
    />

    <!-- 加载状态 -->
    <div v-if="loading" class="loading-container">
      <van-loading type="spinner" size="40" color="#667eea" />
      <p>正在生成题目...</p>
    </div>

    <!-- 练习内容 -->
    <div 
      v-else-if="questions.length > 0" 
      class="practice-content"
      @touchstart="handleTouchStart"
      @touchmove="handleTouchMove"
      @touchend="handleTouchEnd"
    >
      <transition name="slide-fade" mode="out-in">
        <div :key="currentIndex" class="question-wrapper">
          <!-- 拼写练习 -->
          <SpellingQuestion
            v-if="currentQuestion.type === 'spelling'"
            :question="currentQuestion"
            :show-answer="showAnswer"
            @answer="handleAnswer"
          />

          <!-- 词义匹配 -->
          <MatchingQuestion
            v-else-if="currentQuestion.type === 'matching'"
            :question="currentQuestion"
            :show-answer="showAnswer"
            @answer="handleAnswer"
          />

          <!-- 用法练习 -->
          <UsageQuestion
            v-else-if="currentQuestion.type === 'usage'"
            :question="currentQuestion"
            :show-answer="showAnswer"
            @answer="handleAnswer"
          />

          <!-- 综合题目 -->
          <ComprehensiveQuestion
            v-else-if="currentQuestion.type === 'comprehensive'"
            :question="currentQuestion"
            :show-answer="showAnswer"
            @answer="handleAnswer"
          />
        </div>
      </transition>

      <!-- 答案反馈 -->
      <transition name="fade">
        <div v-if="showAnswer" :class="['answer-feedback', currentQuestion.isCorrect ? 'correct' : 'wrong']">
          <div class="feedback-icon">
            {{ currentQuestion.isCorrect ? '✓' : '✗' }}
          </div>
          <div class="feedback-text">
            {{ currentQuestion.isCorrect ? '回答正确！' : '回答错误' }}
          </div>
          <div v-if="!currentQuestion.isCorrect && currentQuestion.correctAnswer" class="correct-answer">
            正确答案：{{ currentQuestion.correctAnswer }}
          </div>
        </div>
      </transition>

      <!-- 底部操作 -->
      <div class="action-bar">
        <van-button
          v-if="!showAnswer"
          type="primary"
          block
          round
          :disabled="!canSubmit"
          @click="submitAnswer"
        >
          提交答案
        </van-button>
        <van-button
          v-else
          type="primary"
          block
          round
          @click="nextQuestion"
        >
          {{ isLastQuestion ? '查看结果' : '下一题' }}
        </van-button>
      </div>
    </div>

    <!-- 空状态 -->
    <div v-else class="empty-state">
      <van-empty description="没有可用的练习题目" />
      <van-button type="primary" round @click="$router.back()">
        返回
      </van-button>
    </div>

    <!-- 退出确认弹窗 -->
    <van-dialog
      v-model:show="showExitDialog"
      title="确认退出"
      message="当前练习进度将不会保存，确定要退出吗？"
      show-cancel-button
      @confirm="$router.back()"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useVocabularyStore } from '@/stores/vocabulary'
import { showToast, showLoadingToast, closeToast } from 'vant'
import {
  generateSpellingQuestions,
  generateMatchingQuestions,
  generateUsageQuestions,
  generateComprehensiveTest,
  calculatePracticeResult,
  evaluateUsageAnswer
} from '@/utils/vocabularyPracticeService'

// 子组件
import SpellingQuestion from './components/SpellingQuestion.vue'
import MatchingQuestion from './components/MatchingQuestion.vue'
import UsageQuestion from './components/UsageQuestion.vue'
import ComprehensiveQuestion from './components/ComprehensiveQuestion.vue'

const route = useRoute()
const router = useRouter()
const vocabularyStore = useVocabularyStore()

// 状态
const loading = ref(true)
const questions = ref([])
const currentIndex = ref(0)
const showAnswer = ref(false)
const showExitDialog = ref(false)
const startTime = ref(null)
const questionStartTime = ref(null)

// 触摸滑动相关
const touchStartX = ref(0)
const touchStartY = ref(0)
const touchEndX = ref(0)
const touchEndY = ref(0)
const isSwiping = ref(false)

// 当前题目
const currentQuestion = computed(() => questions.value[currentIndex.value] || {})

// 是否最后一题
const isLastQuestion = computed(() => currentIndex.value === questions.value.length - 1)

// 进度百分比
const progressPercentage = computed(() => {
  if (questions.value.length === 0) return 0
  return Math.round(((currentIndex.value + 1) / questions.value.length) * 100)
})

// 练习标题
const practiceTitle = computed(() => {
  const type = route.query.type
  const titles = {
    spelling: '拼写练习',
    matching: '词义匹配',
    usage: '用法练习',
    comprehensive: '综合测试',
    review: '复习模式',
    quick: '快速练习'
  }
  return titles[type] || '词汇练习'
})

// 是否可以提交
const canSubmit = computed(() => {
  const q = currentQuestion.value
  if (!q) return false
  
  if (q.type === 'spelling') {
    return q.userAnswer && q.userAnswer.trim().length > 0
  }
  if (q.type === 'matching') {
    return q.userAnswer !== null && q.userAnswer !== undefined
  }
  if (q.type === 'usage') {
    return q.userAnswer && q.userAnswer.trim().length > 0
  }
  if (q.type === 'comprehensive') {
    return q.userAnswer && q.userAnswer.trim().length > 0
  }
  return false
})

// 处理答案输入
const handleAnswer = (answer) => {
  const q = questions.value[currentIndex.value]
  if (q) {
    q.userAnswer = answer
  }
}

// 提交答案
const submitAnswer = async () => {
  const q = questions.value[currentIndex.value]
  if (!q) return

  // 记录答题时间
  q.timeSpent = Math.round((Date.now() - questionStartTime.value) / 1000)

  // 判断答案是否正确
  if (q.type === 'spelling') {
    q.isCorrect = q.userAnswer.trim() === q.correctAnswer
  } else if (q.type === 'matching') {
    q.isCorrect = q.userAnswer === q.correctWordId
  } else if (q.type === 'usage') {
    if (q.mode === 'fill') {
      q.isCorrect = q.userAnswer.trim() === q.correctAnswer
    } else if (q.mode === 'compose') {
      // 造句题使用AI评估
      try {
        const evaluation = await evaluateUsageAnswer(q, q.userAnswer)
        q.aiEvaluation = evaluation
        q.isCorrect = evaluation.isCorrect
      } catch (error) {
        console.error('AI评估失败:', error)
        // 如果AI评估失败，使用简单判断
        q.isCorrect = q.userAnswer.includes(q.word)
        q.aiEvaluation = {
          score: q.isCorrect ? 60 : 30,
          isCorrect: q.isCorrect,
          feedback: '评估服务暂时不可用，已使用简单判断。',
          suggestions: ['确保句子包含目标词汇'],
          highlights: []
        }
      }
    } else if (q.mode === 'correct') {
      q.isCorrect = q.userAnswer.trim() === q.correctAnswer
    }
  } else if (q.type === 'comprehensive') {
    // 综合题简单判断是否包含关键词
    q.isCorrect = q.userAnswer.includes(q.word)
  }

  // 更新学习进度
  if (q.wordId) {
    await vocabularyStore.updateWordProgressByAnswer(q.wordId, q.isCorrect)
  }

  showAnswer.value = true
}

// 下一题
const nextQuestion = () => {
  if (isLastQuestion.value) {
    // 完成练习，保存结果并跳转
    finishPractice()
  } else {
    currentIndex.value++
    showAnswer.value = false
    questionStartTime.value = Date.now()
  }
}

// 上一题（仅在已提交答案时可用）
const prevQuestion = () => {
  if (currentIndex.value > 0) {
    currentIndex.value--
    showAnswer.value = true // 显示上一题的答案
  }
}

// 触摸开始
const handleTouchStart = (event) => {
  touchStartX.value = event.touches[0].clientX
  touchStartY.value = event.touches[0].clientY
  isSwiping.value = false
}

// 触摸移动
const handleTouchMove = (event) => {
  if (!touchStartX.value || !touchStartY.value) return
  
  const touchCurrentX = event.touches[0].clientX
  const touchCurrentY = event.touches[0].clientY
  const diffX = touchStartX.value - touchCurrentX
  const diffY = touchStartY.value - touchCurrentY
  
  // 判断是否为水平滑动
  if (Math.abs(diffX) > Math.abs(diffY)) {
    isSwiping.value = true
  }
}

// 触摸结束
const handleTouchEnd = (event) => {
  touchEndX.value = event.changedTouches[0].clientX
  touchEndY.value = event.changedTouches[0].clientY
  
  const diffX = touchStartX.value - touchEndX.value
  const diffY = touchStartY.value - touchEndY.value
  
  // 判断滑动方向和距离（水平滑动距离大于50px，且水平滑动距离大于垂直滑动距离）
  if (Math.abs(diffX) > 50 && Math.abs(diffX) > Math.abs(diffY)) {
    if (diffX > 0) {
      // 向左滑动，下一题
      if (showAnswer.value) {
        nextQuestion()
      }
    } else {
      // 向右滑动，上一题（仅在已提交答案时）
      if (showAnswer.value) {
        prevQuestion()
      }
    }
  }
  
  // 重置状态
  isSwiping.value = false
  touchStartX.value = 0
  touchStartY.value = 0
}

// 完成练习
const finishPractice = async () => {
  const result = calculatePracticeResult(questions.value)
  const totalTime = Math.round((Date.now() - startTime.value) / 1000)

  // 保存练习会话
  const session = await vocabularyStore.savePracticeSession({
    type: route.query.type,
    questions: questions.value.map(q => ({
      wordId: q.wordId,
      word: q.word,
      isCorrect: q.isCorrect,
      timeSpent: q.timeSpent
    })),
    ...result,
    totalTime
  })

  // 跳转到结果页
  router.replace(`/vocabulary/practice/result/${session.id}`)
}

// 确认退出
const confirmExit = () => {
  if (currentIndex.value > 0 || showAnswer.value) {
    showExitDialog.value = true
  } else {
    router.back()
  }
}

// 初始化练习
const initPractice = async () => {
  loading.value = true

  try {
    const { type, count, difficulty, sources } = route.query
    const wordCount = parseInt(count) || 10
    
    // 获取可用词汇
    let availableWords = [...vocabularyStore.vocabulary]
    
    // 根据来源筛选
    if (sources) {
      const sourceList = sources.split(',')
      availableWords = availableWords.filter(word => {
        const progress = vocabularyStore.getWordProgress(word.id)
        if (sourceList.includes('new') && (!progress || progress.status === 'new' || progress.masteryLevel === 0)) return true
        if (sourceList.includes('learning') && progress && progress.status === 'learning') return true
        if (sourceList.includes('review') && vocabularyStore.wordsNeedingReview.some(w => w.id === word.id)) return true
        return sourceList.includes('all')
      })
    }

    // 检查词汇数量
    if (availableWords.length < 4) {
      showToast('可用词汇不足，请先添加更多词汇')
      router.back()
      return
    }

    // 根据类型生成题目
    if (type === 'spelling') {
      questions.value = generateSpellingQuestions(availableWords, {
        count: Math.min(wordCount, availableWords.length),
        difficulty: difficulty || 'medium'
      })
    } else if (type === 'matching') {
      // 词义匹配题需要至少4个词汇来生成选项
      if (availableWords.length < 4) {
        showToast('词义匹配需要至少4个词汇')
        router.back()
        return
      }
      questions.value = generateMatchingQuestions(availableWords, {
        count: Math.min(wordCount, availableWords.length)
      })
    } else if (type === 'usage') {
      // 用法练习
      const usageCount = Math.min(wordCount, 10, availableWords.length)
      questions.value = generateUsageQuestions(availableWords, {
        count: usageCount,
        mode: 'compose'
      })
    } else if (type === 'comprehensive') {
      // 综合测试需要足够的词汇
      if (availableWords.length < 20) {
        showToast('综合测试需要至少20个词汇')
        router.back()
        return
      }
      const test = await generateComprehensiveTest(availableWords, {
        totalQuestions: wordCount
      })
      questions.value = test.questions
    } else if (type === 'review') {
      // 复习模式：混合题型
      let reviewWords = vocabularyStore.wordsNeedingReview.slice(0, wordCount)
      
      // 如果待复习词汇不足，使用全部词汇
      if (reviewWords.length < 4) {
        reviewWords = shuffleArray([...availableWords]).slice(0, wordCount)
      }
      
      // 确保有足够词汇
      if (reviewWords.length < 4) {
        showToast('可用词汇不足')
        router.back()
        return
      }
      
      // 混合拼写和匹配题
      const half = Math.ceil(reviewWords.length / 2)
      const spellingWords = reviewWords.slice(0, half)
      const matchingWords = reviewWords
      
      const spellingQs = generateSpellingQuestions(spellingWords, {
        count: half,
        difficulty: 'medium'
      })
      const matchingQs = generateMatchingQuestions(matchingWords, {
        count: Math.min(reviewWords.length - half, matchingWords.length)
      })
      
      questions.value = shuffleArray([...spellingQs, ...matchingQs])
    } else {
      // 快速练习：混合题型
      const actualCount = Math.min(wordCount, availableWords.length)
      const half = Math.ceil(actualCount / 2)
      
      const spellingQs = generateSpellingQuestions(availableWords, {
        count: half,
        difficulty: 'medium'
      })
      const matchingQs = generateMatchingQuestions(availableWords, {
        count: actualCount - half
      })
      
      questions.value = shuffleArray([...spellingQs, ...matchingQs])
    }

    // 确保生成了题目
    if (questions.value.length === 0) {
      showToast('题目生成失败，请重试')
      router.back()
      return
    }

    startTime.value = Date.now()
    questionStartTime.value = Date.now()

  } catch (error) {
    console.error('初始化练习失败:', error)
    showToast('初始化失败，请重试')
    router.back()
  } finally {
    loading.value = false
  }
}

// 数组随机排序
function shuffleArray(array) {
  const result = [...array]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

// 监听路由变化，重新初始化练习
watch(
  () => route.query.type,
  async (newType, oldType) => {
    if (newType !== oldType) {
      // 重置状态
      questions.value = []
      currentIndex.value = 0
      showAnswer.value = false
      loading.value = true
      
      // 重新初始化练习
      await initPractice()
    }
  },
  { immediate: false }
)

onMounted(async () => {
  await vocabularyStore.init()
  await initPractice()
})
</script>

<style scoped>
.practice-page {
  min-height: 100vh;
  background-color: #f7f8fa;
  display: flex;
  flex-direction: column;
}

.progress-text {
  font-size: 14px;
  color: #646566;
}

.loading-container {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 16px;
  color: #969799;
}

.practice-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  padding: 16px;
  touch-action: pan-y; /* 允许垂直滚动，但让水平滑动事件传递给JS处理 */
}

.question-wrapper {
  flex: 1;
}

/* 答案反馈 */
.answer-feedback {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px;
  border-radius: 12px;
  margin-top: 16px;
}

.answer-feedback.correct {
  background: #e8f7e8;
}

.answer-feedback.wrong {
  background: #fff0f0;
}

.feedback-icon {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  font-weight: 600;
}

.correct .feedback-icon {
  background: #07c160;
  color: white;
}

.wrong .feedback-icon {
  background: #ee0a24;
  color: white;
}

.feedback-text {
  font-size: 16px;
  font-weight: 600;
}

.correct .feedback-text {
  color: #07c160;
}

.wrong .feedback-text {
  color: #ee0a24;
}

.correct-answer {
  margin-left: auto;
  font-size: 14px;
  color: #646566;
}

/* 操作栏 */
.action-bar {
  padding: 16px 0;
  margin-top: auto;
}

/* 空状态 */
.empty-state {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 20px;
}

/* 过渡动画 */
.slide-fade-enter-active {
  transition: all 0.3s ease-out;
}

.slide-fade-leave-active {
  transition: all 0.2s cubic-bezier(1, 0.5, 0.8, 1);
}

.slide-fade-enter-from {
  transform: translateX(20px);
  opacity: 0;
}

.slide-fade-leave-to {
  transform: translateX(-20px);
  opacity: 0;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
