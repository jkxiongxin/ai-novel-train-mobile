<template>
  <div class="result-page">
    <van-nav-bar title="练习结果" left-arrow @click-left="goBack" />

    <div v-if="session" class="result-content">
      <!-- 结果卡片 -->
      <div class="result-card">
        <div :class="['grade-badge', `grade-${session.grade?.toLowerCase()}`]">
          {{ session.grade }}
        </div>
        
        <div class="score-display">
          <div class="score-ring">
            <van-circle
              v-model:current-rate="animatedAccuracy"
              :rate="session.accuracy"
              :speed="100"
              :stroke-width="60"
              size="120px"
              layer-color="#ebedf0"
              :color="getGradeColor(session.grade)"
            >
              <template #default>
                <div class="ring-content">
                  <span class="score-value">{{ session.accuracy }}%</span>
                  <span class="score-label">正确率</span>
                </div>
              </template>
            </van-circle>
          </div>
        </div>

        <div class="stats-grid">
          <div class="stat-item">
            <span class="stat-value correct">{{ session.correct }}</span>
            <span class="stat-label">正确</span>
          </div>
          <div class="stat-item">
            <span class="stat-value wrong">{{ session.wrong }}</span>
            <span class="stat-label">错误</span>
          </div>
          <div class="stat-item">
            <span class="stat-value">{{ session.total }}</span>
            <span class="stat-label">总题</span>
          </div>
          <div class="stat-item">
            <span class="stat-value">{{ formatTime(session.totalTime) }}</span>
            <span class="stat-label">用时</span>
          </div>
        </div>
      </div>

      <!-- 评语 -->
      <div class="comment-section">
        <div class="comment-icon">{{ getCommentEmoji(session.grade) }}</div>
        <p class="comment-text">{{ getCommentText(session.grade, session.accuracy) }}</p>
      </div>

      <!-- 词汇掌握情况 -->
      <div class="words-section">
        <h3 class="section-title">词汇掌握情况</h3>
        
        <van-tabs v-model:active="activeTab" animated>
          <van-tab title="错误词汇" :badge="session.wrong > 0 ? session.wrong : ''">
            <div class="word-list">
              <div
                v-for="item in wrongWords"
                :key="item.wordId"
                class="word-item wrong"
              >
                <div class="word-info">
                  <span class="word">{{ item.word }}</span>
                  <van-icon name="cross" color="#ee0a24" />
                </div>
                <div class="word-progress">
                  <span class="mastery">掌握度: {{ getWordMastery(item.wordId) }}%</span>
                </div>
              </div>
              <van-empty v-if="wrongWords.length === 0" description="太棒了，全部正确！" />
            </div>
          </van-tab>
          
          <van-tab title="正确词汇" :badge="session.correct > 0 ? session.correct : ''">
            <div class="word-list">
              <div
                v-for="item in correctWords"
                :key="item.wordId"
                class="word-item correct"
              >
                <div class="word-info">
                  <span class="word">{{ item.word }}</span>
                  <van-icon name="success" color="#07c160" />
                </div>
                <div class="word-progress">
                  <span class="mastery">掌握度: {{ getWordMastery(item.wordId) }}%</span>
                </div>
              </div>
              <van-empty v-if="correctWords.length === 0" description="加油，继续努力！" />
            </div>
          </van-tab>
        </van-tabs>
      </div>

      <!-- 建议 -->
      <div v-if="wrongWords.length > 0" class="suggestion-section">
        <div class="suggestion-header">
          <van-icon name="bulb-o" />
          <span>学习建议</span>
        </div>
        <div class="suggestion-content">
          <p>你有 {{ wrongWords.length }} 个词汇需要加强练习。建议：</p>
          <ul>
            <li>重点复习错误词汇的释义和用法</li>
            <li>尝试用错误词汇造句加深记忆</li>
            <li>明天记得复习这些词汇</li>
          </ul>
        </div>
      </div>

      <!-- 操作按钮 -->
      <div class="action-buttons">
        <van-button type="primary" round block @click="retryWrongWords" :disabled="wrongWords.length === 0">
          <van-icon name="replay" />
          重练错误词汇
        </van-button>
        <van-button type="default" round block @click="startNewPractice">
          <van-icon name="plus" />
          开始新练习
        </van-button>
        <van-button type="default" round block plain @click="goToVocabulary">
          返回词汇库
        </van-button>
      </div>
    </div>

    <div v-else class="loading-state">
      <van-loading type="spinner" />
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useVocabularyStore } from '@/stores/vocabulary'

const route = useRoute()
const router = useRouter()
const vocabularyStore = useVocabularyStore()

const session = ref(null)
const activeTab = ref(0)
const animatedAccuracy = ref(0)

// 错误词汇
const wrongWords = computed(() => {
  if (!session.value?.questions) return []
  return session.value.questions.filter(q => !q.isCorrect)
})

// 正确词汇
const correctWords = computed(() => {
  if (!session.value?.questions) return []
  return session.value.questions.filter(q => q.isCorrect)
})

// 获取词汇掌握度
const getWordMastery = (wordId) => {
  const progress = vocabularyStore.getWordProgress(wordId)
  return progress?.masteryLevel || 0
}

// 格式化时间
const formatTime = (seconds) => {
  if (seconds < 60) return `${seconds}秒`
  const minutes = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${minutes}分${secs}秒`
}

// 获取等级颜色
const getGradeColor = (grade) => {
  const colors = {
    S: '#fa709a',
    A: '#07c160',
    B: '#1989fa',
    C: '#ff976a',
    D: '#ee0a24'
  }
  return colors[grade] || '#969799'
}

// 获取评语表情
const getCommentEmoji = (grade) => {
  const emojis = {
    S: '🎉',
    A: '😊',
    B: '👍',
    C: '💪',
    D: '📚'
  }
  return emojis[grade] || '📖'
}

// 获取评语文本
const getCommentText = (grade, accuracy) => {
  if (grade === 'S') {
    return '太棒了！你已经完全掌握了这些词汇，继续保持！'
  } else if (grade === 'A') {
    return '非常好！绝大部分词汇你都掌握了，稍加复习就能更进一步！'
  } else if (grade === 'B') {
    return '不错的表现！大部分词汇都正确了，继续加油！'
  } else if (grade === 'C') {
    return '还需努力！建议重点复习错误的词汇，多练习几次。'
  } else {
    return '别灰心！学习需要时间，建议先熟悉这些词汇再来练习。'
  }
}

// 返回
const goBack = () => {
  router.replace('/vocabulary/practice-hub')
}

// 重练错误词汇
const retryWrongWords = () => {
  if (wrongWords.value.length === 0) return
  
  // 获取错误词汇的ID
  const wrongWordIds = wrongWords.value.map(w => w.wordId).join(',')
  router.push({
    path: '/vocabulary/practice',
    query: {
      type: 'retry',
      words: wrongWordIds,
      count: wrongWords.value.length
    }
  })
}

// 开始新练习
const startNewPractice = () => {
  router.push('/vocabulary/practice-hub')
}

// 返回词汇库
const goToVocabulary = () => {
  router.push('/vocabulary')
}

onMounted(async () => {
  await vocabularyStore.init()
  
  const sessionId = route.params.id
  // 从本地存储中查找会话
  const found = vocabularyStore.practiceSessions.find(s => s.id === sessionId)
  if (found) {
    session.value = found
    // 动画显示正确率
    setTimeout(() => {
      animatedAccuracy.value = found.accuracy
    }, 300)
  }
})
</script>

<style scoped>
.result-page {
  min-height: 100vh;
  background-color: #f7f8fa;
}

.result-content {
  padding: 16px;
}

.loading-state {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 60vh;
}

/* 结果卡片 */
.result-card {
  background: white;
  border-radius: 16px;
  padding: 24px;
  text-align: center;
  position: relative;
  overflow: hidden;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
}

.grade-badge {
  position: absolute;
  top: -20px;
  right: -20px;
  width: 80px;
  height: 80px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 32px;
  font-weight: 700;
  color: white;
  transform: rotate(15deg);
}

.grade-badge.grade-s { background: linear-gradient(135deg, #fa709a, #fee140); }
.grade-badge.grade-a { background: linear-gradient(135deg, #07c160, #38ef7d); }
.grade-badge.grade-b { background: linear-gradient(135deg, #1989fa, #4facfe); }
.grade-badge.grade-c { background: linear-gradient(135deg, #ff976a, #ffd86f); }
.grade-badge.grade-d { background: linear-gradient(135deg, #ee0a24, #ff6b6b); }

.score-display {
  margin-bottom: 24px;
}

.score-ring {
  display: flex;
  justify-content: center;
}

.ring-content {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.score-value {
  font-size: 28px;
  font-weight: 700;
  color: #323233;
}

.score-label {
  font-size: 12px;
  color: #969799;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
  padding-top: 20px;
  border-top: 1px solid #f2f3f5;
}

.stat-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}

.stat-item .stat-value {
  font-size: 20px;
  font-weight: 600;
  color: #323233;
}

.stat-item .stat-value.correct { color: #07c160; }
.stat-item .stat-value.wrong { color: #ee0a24; }

.stat-item .stat-label {
  font-size: 12px;
  color: #969799;
}

/* 评语 */
.comment-section {
  display: flex;
  align-items: center;
  gap: 12px;
  margin: 16px 0;
  padding: 16px;
  background: white;
  border-radius: 12px;
}

.comment-icon {
  font-size: 32px;
}

.comment-text {
  flex: 1;
  margin: 0;
  font-size: 14px;
  color: #646566;
  line-height: 1.6;
}

/* 词汇列表 */
.words-section {
  background: white;
  border-radius: 12px;
  padding: 16px;
  margin-bottom: 16px;
}

.section-title {
  font-size: 16px;
  font-weight: 600;
  color: #323233;
  margin: 0 0 16px 0;
}

.word-list {
  padding: 12px 0;
}

.word-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px;
  margin-bottom: 8px;
  border-radius: 8px;
}

.word-item.wrong {
  background: #fff0f0;
}

.word-item.correct {
  background: #e8f7e8;
}

.word-info {
  display: flex;
  align-items: center;
  gap: 8px;
}

.word-info .word {
  font-size: 15px;
  font-weight: 500;
  color: #323233;
}

.word-progress .mastery {
  font-size: 12px;
  color: #969799;
}

/* 建议 */
.suggestion-section {
  background: #fff7e6;
  border-radius: 12px;
  padding: 16px;
  margin-bottom: 16px;
}

.suggestion-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
  font-size: 15px;
  font-weight: 600;
  color: #ff976a;
}

.suggestion-content {
  font-size: 14px;
  color: #646566;
  line-height: 1.6;
}

.suggestion-content p {
  margin: 0 0 8px 0;
}

.suggestion-content ul {
  margin: 0;
  padding-left: 20px;
}

.suggestion-content li {
  margin-bottom: 4px;
}

/* 操作按钮 */
.action-buttons {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-top: 24px;
}
</style>
