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
    <div v-else-if="questions.length > 0" class="practice-content">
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
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useVocabularyStore } from '@/stores/vocabulary'
import { showToast, showLoadingToast, closeToast } from 'vant'
import {
  generateSpellingQuestions,
  generateMatchingQuestions,
  generateUsageQuestions,
  generateComprehensiveTest,
  calculatePracticeResult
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
      // 造句题需要AI评估，暂时简单判断
      q.isCorrect = q.userAnswer.includes(q.word)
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
        if (sourceList.includes('new') && progress.status === 'new') return true
        if (sourceList.includes('learning') && progress.status === 'learning') return true
        if (sourceList.includes('review') && vocabularyStore.wordsNeedingReview.some(w => w.id === word.id)) return true
        return sourceList.includes('all')
      })
    }

    // 检查词汇数量
    if (availableWords.length < 5) {
      showToast('可用词汇不足，请先添加更多词汇')
      router.back()
      return
    }

    // 根据类型生成题目
    if (type === 'spelling') {
      questions.value = generateSpellingQuestions(availableWords, {
        count: wordCount,
        difficulty: difficulty || 'medium'
      })
    } else if (type === 'matching') {
      questions.value = generateMatchingQuestions(availableWords, {
        count: wordCount
      })
    } else if (type === 'usage') {
      questions.value = await generateUsageQuestions(availableWords, {
        count: Math.min(wordCount, 10), // 用法题数量限制
        mode: 'fill'
      })
    } else if (type === 'comprehensive') {
      const test = await generateComprehensiveTest(availableWords, {
        totalQuestions: wordCount
      })
      questions.value = test.questions
    } else if (type === 'review') {
      // 复习模式：混合题型
      const reviewWords = vocabularyStore.wordsNeedingReview.slice(0, wordCount)
      const half = Math.ceil(reviewWords.length / 2)
      
      const spellingQs = generateSpellingQuestions(reviewWords.slice(0, half), {
        count: half,
        difficulty: 'medium'
      })
      const matchingQs = generateMatchingQuestions(reviewWords.slice(half), {
        count: reviewWords.length - half
      })
      
      questions.value = shuffleArray([...spellingQs, ...matchingQs])
    } else {
      // 快速练习：混合题型
      const half = Math.ceil(wordCount / 2)
      const spellingQs = generateSpellingQuestions(availableWords, {
        count: half,
        difficulty: 'medium'
      })
      const matchingQs = generateMatchingQuestions(availableWords, {
        count: wordCount - half
      })
      
      questions.value = shuffleArray([...spellingQs, ...matchingQs])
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
