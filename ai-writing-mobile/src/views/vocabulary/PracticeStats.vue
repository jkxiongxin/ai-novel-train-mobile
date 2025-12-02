<template>
  <div class="practice-stats-page">
    <van-nav-bar title="学习统计" left-arrow @click-left="$router.back()" />

    <div class="stats-content">
      <!-- 总览卡片 -->
      <div class="overview-card">
        <div class="overview-header">
          <h3>学习概览</h3>
          <span class="period">全部数据</span>
        </div>
        
        <div class="overview-stats">
          <div class="stat-circle">
            <van-circle
              v-model:current-rate="animatedMastery"
              :rate="vocabularyStore.practiceStats.avgMastery"
              :speed="100"
              :stroke-width="60"
              size="100px"
              layer-color="rgba(255,255,255,0.2)"
              color="#fff"
            >
              <template #default>
                <div class="circle-content">
                  <span class="value">{{ vocabularyStore.practiceStats.avgMastery }}%</span>
                  <span class="label">平均掌握度</span>
                </div>
              </template>
            </van-circle>
          </div>
          
          <div class="stat-details">
            <div class="detail-row">
              <span class="detail-label">总词汇量</span>
              <span class="detail-value">{{ vocabularyStore.practiceStats.total }}</span>
            </div>
            <div class="detail-row">
              <span class="detail-label">已掌握</span>
              <span class="detail-value success">{{ vocabularyStore.practiceStats.mastered }}</span>
            </div>
            <div class="detail-row">
              <span class="detail-label">学习中</span>
              <span class="detail-value warning">{{ vocabularyStore.practiceStats.learning }}</span>
            </div>
            <div class="detail-row">
              <span class="detail-label">待复习</span>
              <span class="detail-value danger">{{ vocabularyStore.practiceStats.needReview }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 练习统计 -->
      <div class="section">
        <h3 class="section-title">练习统计</h3>
        <div class="stats-grid">
          <div class="stat-card">
            <div class="stat-icon">📝</div>
            <div class="stat-info">
              <span class="stat-value">{{ vocabularyStore.practiceStats.totalPracticeCount }}</span>
              <span class="stat-label">总练习次数</span>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon">✅</div>
            <div class="stat-info">
              <span class="stat-value">{{ vocabularyStore.practiceStats.totalCorrectCount }}</span>
              <span class="stat-label">正确次数</span>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon">🎯</div>
            <div class="stat-info">
              <span class="stat-value">{{ vocabularyStore.practiceStats.accuracy }}%</span>
              <span class="stat-label">总体正确率</span>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon">📚</div>
            <div class="stat-info">
              <span class="stat-value">{{ recentSessionCount }}</span>
              <span class="stat-label">练习场次</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 学习进度分布 -->
      <div class="section">
        <h3 class="section-title">掌握度分布</h3>
        <div class="progress-distribution">
          <div class="progress-bar">
            <div 
              class="progress-segment mastered" 
              :style="{ width: masteredPercent + '%' }"
            ></div>
            <div 
              class="progress-segment learning" 
              :style="{ width: learningPercent + '%' }"
            ></div>
            <div 
              class="progress-segment new" 
              :style="{ width: newPercent + '%' }"
            ></div>
          </div>
          <div class="progress-legend">
            <div class="legend-item">
              <span class="legend-dot mastered"></span>
              <span class="legend-text">已掌握 {{ masteredPercent }}%</span>
            </div>
            <div class="legend-item">
              <span class="legend-dot learning"></span>
              <span class="legend-text">学习中 {{ learningPercent }}%</span>
            </div>
            <div class="legend-item">
              <span class="legend-dot new"></span>
              <span class="legend-text">未学习 {{ newPercent }}%</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 最近练习记录 -->
      <div class="section">
        <div class="section-header">
          <h3 class="section-title">最近练习</h3>
          <span v-if="vocabularyStore.practiceSessions.length > 5" class="view-all" @click="viewAllSessions">
            查看全部
          </span>
        </div>
        
        <div v-if="recentSessions.length > 0" class="session-list">
          <div 
            v-for="session in recentSessions" 
            :key="session.id" 
            class="session-item"
            @click="viewSessionDetail(session.id)"
          >
            <div class="session-icon">{{ getSessionIcon(session.type) }}</div>
            <div class="session-info">
              <div class="session-title">{{ getSessionTypeName(session.type) }}</div>
              <div class="session-meta">
                {{ formatDate(session.createdAt) }} · {{ session.total }}题
              </div>
            </div>
            <div class="session-result">
              <span :class="['grade', `grade-${session.grade?.toLowerCase()}`]">
                {{ session.grade }}
              </span>
              <span class="accuracy">{{ session.accuracy }}%</span>
            </div>
          </div>
        </div>
        
        <van-empty v-else description="暂无练习记录" />
      </div>

      <!-- 需要重点复习的词汇 -->
      <div v-if="weakWords.length > 0" class="section">
        <h3 class="section-title">重点复习词汇</h3>
        <div class="weak-words-list">
          <div 
            v-for="word in weakWords" 
            :key="word.id" 
            class="weak-word-item"
          >
            <div class="word-info">
              <span class="word">{{ word.word }}</span>
              <span class="mastery">掌握度: {{ getWordMastery(word.id) }}%</span>
            </div>
            <van-progress 
              :percentage="getWordMastery(word.id)" 
              :show-pivot="false"
              stroke-width="4"
              color="#ee0a24"
              track-color="#fff0f0"
            />
          </div>
        </div>
        <van-button 
          type="danger" 
          round 
          block 
          plain
          class="review-btn"
          @click="startWeakWordsPractice"
        >
          练习这些词汇
        </van-button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useVocabularyStore } from '@/stores/vocabulary'

const router = useRouter()
const vocabularyStore = useVocabularyStore()

const animatedMastery = ref(0)

// 最近练习记录
const recentSessions = computed(() => {
  return vocabularyStore.practiceSessions.slice(0, 5)
})

// 练习场次数
const recentSessionCount = computed(() => {
  return vocabularyStore.practiceSessions.length
})

// 掌握度分布百分比
const masteredPercent = computed(() => {
  const total = vocabularyStore.practiceStats.total
  if (total === 0) return 0
  return Math.round((vocabularyStore.practiceStats.mastered / total) * 100)
})

const learningPercent = computed(() => {
  const total = vocabularyStore.practiceStats.total
  if (total === 0) return 0
  return Math.round((vocabularyStore.practiceStats.learning / total) * 100)
})

const newPercent = computed(() => {
  return 100 - masteredPercent.value - learningPercent.value
})

// 薄弱词汇（掌握度低于50%且练习过的）
const weakWords = computed(() => {
  return vocabularyStore.vocabulary
    .filter(word => {
      const progress = vocabularyStore.wordProgress[word.id]
      return progress && progress.practiceCount > 0 && progress.masteryLevel < 50
    })
    .sort((a, b) => {
      const progressA = vocabularyStore.wordProgress[a.id]
      const progressB = vocabularyStore.wordProgress[b.id]
      return (progressA?.masteryLevel || 0) - (progressB?.masteryLevel || 0)
    })
    .slice(0, 10)
})

// 获取词汇掌握度
const getWordMastery = (wordId) => {
  const progress = vocabularyStore.wordProgress[wordId]
  return progress?.masteryLevel || 0
}

// 格式化日期
const formatDate = (timestamp) => {
  const date = new Date(timestamp)
  const now = new Date()
  const diff = now - date
  
  if (diff < 60000) return '刚刚'
  if (diff < 3600000) return `${Math.floor(diff / 60000)}分钟前`
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}小时前`
  if (diff < 604800000) return `${Math.floor(diff / 86400000)}天前`
  
  return `${date.getMonth() + 1}月${date.getDate()}日`
}

// 获取练习类型名称
const getSessionTypeName = (type) => {
  const names = {
    spelling: '拼写练习',
    matching: '词义匹配',
    usage: '用法练习',
    comprehensive: '综合测试',
    review: '复习模式',
    quick: '快速练习',
    retry: '错题重练'
  }
  return names[type] || '练习'
}

// 获取练习类型图标
const getSessionIcon = (type) => {
  const icons = {
    spelling: '✏️',
    matching: '🔗',
    usage: '📝',
    comprehensive: '🏆',
    review: '📚',
    quick: '⚡',
    retry: '🔄'
  }
  return icons[type] || '📖'
}

// 查看练习详情
const viewSessionDetail = (sessionId) => {
  router.push(`/vocabulary/practice/result/${sessionId}`)
}

// 查看全部记录
const viewAllSessions = () => {
  // 可以跳转到完整的练习历史页面
  // router.push('/vocabulary/practice-history')
}

// 开始薄弱词汇练习
const startWeakWordsPractice = () => {
  const wordIds = weakWords.value.map(w => w.id).join(',')
  router.push({
    path: '/vocabulary/practice',
    query: {
      type: 'retry',
      words: wordIds,
      count: weakWords.value.length
    }
  })
}

onMounted(async () => {
  await vocabularyStore.init()
  // 动画显示掌握度
  setTimeout(() => {
    animatedMastery.value = vocabularyStore.practiceStats.avgMastery
  }, 300)
})
</script>

<style scoped>
.practice-stats-page {
  min-height: 100vh;
  background-color: #f7f8fa;
}

.stats-content {
  padding: 16px;
}

/* 总览卡片 */
.overview-card {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 16px;
  padding: 20px;
  color: white;
  margin-bottom: 16px;
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
}

.overview-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.overview-header h3 {
  font-size: 18px;
  font-weight: 600;
  margin: 0;
}

.period {
  font-size: 12px;
  opacity: 0.8;
}

.overview-stats {
  display: flex;
  align-items: center;
  gap: 24px;
}

.stat-circle {
  flex-shrink: 0;
}

.circle-content {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.circle-content .value {
  font-size: 22px;
  font-weight: 600;
}

.circle-content .label {
  font-size: 11px;
  opacity: 0.9;
}

.stat-details {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.detail-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.detail-label {
  font-size: 13px;
  opacity: 0.9;
}

.detail-value {
  font-size: 16px;
  font-weight: 600;
}

.detail-value.success { color: #a8edab; }
.detail-value.warning { color: #ffd89a; }
.detail-value.danger { color: #ffb3b3; }

/* 区块 */
.section {
  background: white;
  border-radius: 12px;
  padding: 16px;
  margin-bottom: 16px;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.section-title {
  font-size: 16px;
  font-weight: 600;
  color: #323233;
  margin: 0 0 16px 0;
}

.view-all {
  font-size: 13px;
  color: #1989fa;
}

/* 统计网格 */
.stats-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px;
}

.stat-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px;
  background: #f7f8fa;
  border-radius: 10px;
}

.stat-icon {
  font-size: 28px;
}

.stat-info {
  display: flex;
  flex-direction: column;
}

.stat-info .stat-value {
  font-size: 20px;
  font-weight: 600;
  color: #323233;
}

.stat-info .stat-label {
  font-size: 12px;
  color: #969799;
}

/* 进度分布 */
.progress-distribution {
  padding: 8px 0;
}

.progress-bar {
  display: flex;
  height: 12px;
  border-radius: 6px;
  overflow: hidden;
  background: #f2f3f5;
  margin-bottom: 16px;
}

.progress-segment {
  height: 100%;
  transition: width 0.5s ease;
}

.progress-segment.mastered { background: #07c160; }
.progress-segment.learning { background: #ff976a; }
.progress-segment.new { background: #ebedf0; }

.progress-legend {
  display: flex;
  justify-content: center;
  gap: 20px;
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 6px;
}

.legend-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
}

.legend-dot.mastered { background: #07c160; }
.legend-dot.learning { background: #ff976a; }
.legend-dot.new { background: #ebedf0; }

.legend-text {
  font-size: 12px;
  color: #646566;
}

/* 练习列表 */
.session-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.session-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  background: #f7f8fa;
  border-radius: 10px;
  cursor: pointer;
}

.session-icon {
  font-size: 24px;
}

.session-info {
  flex: 1;
}

.session-title {
  font-size: 14px;
  font-weight: 500;
  color: #323233;
}

.session-meta {
  font-size: 12px;
  color: #969799;
  margin-top: 2px;
}

.session-result {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 2px;
}

.grade {
  font-size: 18px;
  font-weight: 700;
}

.grade-s { color: #fa709a; }
.grade-a { color: #07c160; }
.grade-b { color: #1989fa; }
.grade-c { color: #ff976a; }
.grade-d { color: #ee0a24; }

.accuracy {
  font-size: 12px;
  color: #969799;
}

/* 薄弱词汇 */
.weak-words-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-bottom: 16px;
}

.weak-word-item {
  padding: 12px;
  background: #fff0f0;
  border-radius: 8px;
}

.weak-word-item .word-info {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.weak-word-item .word {
  font-size: 15px;
  font-weight: 500;
  color: #323233;
}

.weak-word-item .mastery {
  font-size: 12px;
  color: #ee0a24;
}

.review-btn {
  margin-top: 8px;
}
</style>
