<template>
  <div class="practice-hub-page page-container">
    <van-nav-bar title="词汇练习" left-arrow @click-left="$router.back()">
      <template #right>
        <van-icon name="bar-chart-o" size="22" @click="goToStats" />
      </template>
    </van-nav-bar>

    <!-- 学习概览卡片 -->
    <div class="overview-card">
      <div class="overview-header">
        <h3>今日学习</h3>
        <span class="date">{{ formatDate(new Date()) }}</span>
      </div>
      <div class="overview-stats">
        <div class="stat-ring">
          <van-circle
            v-model:current-rate="masteryRate"
            :rate="masteryRate"
            :speed="100"
            :stroke-width="60"
            size="100px"
            layer-color="#ebedf0"
            color="#667eea"
          >
            <template #default>
              <div class="ring-content">
                <span class="ring-value">{{ vocabularyStore.practiceStats.avgMastery }}%</span>
                <span class="ring-label">掌握度</span>
              </div>
            </template>
          </van-circle>
        </div>
        <div class="stat-details">
          <div class="stat-row">
            <span class="stat-label">已掌握</span>
            <span class="stat-value success">{{ vocabularyStore.practiceStats.mastered }}</span>
          </div>
          <div class="stat-row">
            <span class="stat-label">学习中</span>
            <span class="stat-value warning">{{ vocabularyStore.practiceStats.learning }}</span>
          </div>
          <div class="stat-row">
            <span class="stat-label">待学习</span>
            <span class="stat-value info">{{ vocabularyStore.practiceStats.new }}</span>
          </div>
          <div class="stat-row">
            <span class="stat-label">待复习</span>
            <span class="stat-value danger">{{ vocabularyStore.practiceStats.needReview }}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- 词汇浏览入口 -->
    <div class="vocab-preview-section">
      <div class="preview-header" @click="showVocabList = true">
        <div class="preview-title">
          <van-icon name="list-switching" />
          <span>浏览待练习词汇</span>
        </div>
        <div class="preview-count">
          共 {{ vocabularyStore.vocabulary.length }} 个词汇
          <van-icon name="arrow" />
        </div>
      </div>
      <!-- 词汇预览滚动区 -->
      <div v-if="vocabularyStore.vocabulary.length > 0" class="vocab-scroll">
        <div 
          v-for="word in vocabularyStore.vocabulary.slice(0, 10)" 
          :key="word.id" 
          class="vocab-chip"
          @click="showWordPreview(word)"
        >
          {{ word.word }}
        </div>
        <div v-if="vocabularyStore.vocabulary.length > 10" class="vocab-chip more" @click="showVocabList = true">
          +{{ vocabularyStore.vocabulary.length - 10 }}
        </div>
      </div>
    </div>

    <!-- 复习提醒 -->
    <div v-if="vocabularyStore.wordsNeedingReview.length > 0" class="review-reminder" @click="startReview">
      <div class="reminder-icon">📚</div>
      <div class="reminder-content">
        <h4>有 {{ vocabularyStore.wordsNeedingReview.length }} 个词汇需要复习</h4>
        <p>根据艾宾浩斯遗忘曲线，现在复习效果最佳</p>
      </div>
      <van-icon name="arrow" />
    </div>

    <!-- 练习模式选择 -->
    <div class="practice-modes">
      <h3 class="section-title">选择练习模式</h3>
      
      <div class="mode-grid">
        <div class="mode-card spelling" @click="startPractice('spelling')">
          <div class="mode-icon">✏️</div>
          <div class="mode-info">
            <h4>拼写练习</h4>
            <p>看释义写词汇</p>
          </div>
          <div class="mode-tag">基础</div>
        </div>

        <div class="mode-card matching" @click="startPractice('matching')">
          <div class="mode-icon">🔗</div>
          <div class="mode-info">
            <h4>词义匹配</h4>
            <p>选择正确释义</p>
          </div>
          <div class="mode-tag">巩固</div>
        </div>

        <div class="mode-card usage" @click="startPractice('usage')">
          <div class="mode-icon">📝</div>
          <div class="mode-info">
            <h4>用法练习</h4>
            <p>填空与造句</p>
          </div>
          <div class="mode-tag">进阶</div>
        </div>

        <div class="mode-card comprehensive" @click="startPractice('comprehensive')">
          <div class="mode-icon">🏆</div>
          <div class="mode-info">
            <h4>综合测试</h4>
            <p>全面能力检测</p>
          </div>
          <div class="mode-tag">挑战</div>
        </div>
      </div>
    </div>

    <!-- 快速开始 -->
    <div class="quick-start">
      <h3 class="section-title">快速开始</h3>
      <div class="quick-options">
        <van-button 
          type="primary" 
          round 
          block 
          :disabled="vocabularyStore.vocabulary.length < 4"
          @click="quickStart(10)"
        >
          10词速练
        </van-button>
        <van-button 
          type="default" 
          round 
          block
          :disabled="vocabularyStore.vocabulary.length < 4"
          @click="quickStartAll"
        >
          全部词汇
        </van-button>
      </div>
      <p v-if="vocabularyStore.vocabulary.length < 4" class="hint-text">
        词汇库词汇不足4个，请先添加更多词汇
      </p>
    </div>

    <!-- 最近练习记录 -->
    <div v-if="recentSessions.length > 0" class="recent-sessions">
      <h3 class="section-title">最近练习</h3>
      <div class="session-list">
        <div 
          v-for="session in recentSessions" 
          :key="session.id" 
          class="session-item"
          @click="viewSessionDetail(session)"
        >
          <div class="session-info">
            <span class="session-type">{{ getSessionTypeName(session.type) }}</span>
            <span class="session-date">{{ formatRelativeTime(session.createdAt) }}</span>
          </div>
          <div class="session-result">
            <span :class="['score', getGradeClass(session.grade)]">{{ session.grade }}</span>
            <span class="accuracy">{{ session.accuracy }}%</span>
          </div>
        </div>
      </div>
    </div>

    <!-- 练习设置弹窗 -->
    <van-popup
      v-model:show="showSettings"
      position="bottom"
      round
      :style="{ height: '55%' }"
    >
      <div class="settings-panel">
        <div class="panel-header">
          <span class="panel-title">练习设置</span>
          <van-icon name="cross" @click="showSettings = false" />
        </div>

        <van-cell-group inset>
          <van-cell title="词汇数量" :value="getCountDisplayText()" is-link @click="showCountPicker = true" />
          <van-cell title="难度等级" :value="getDifficultyText(practiceSettings.difficulty)" is-link @click="showDifficultyPicker = true" />
          <van-cell title="词汇来源">
            <template #value>
              <van-checkbox-group v-model="practiceSettings.sources" direction="horizontal">
                <van-checkbox name="all" shape="square">全部</van-checkbox>
                <van-checkbox name="new" shape="square">新词</van-checkbox>
                <van-checkbox name="learning" shape="square">学习中</van-checkbox>
              </van-checkbox-group>
            </template>
          </van-cell>
        </van-cell-group>

        <div class="settings-summary">
          <van-icon name="info-o" />
          <span>将从 {{ getAvailableWordsCount() }} 个可用词汇中选择练习</span>
        </div>

        <div class="panel-actions">
          <van-button type="primary" block round @click="confirmStartPractice">
            开始练习
          </van-button>
        </div>
      </div>
    </van-popup>

    <!-- 数量选择器 -->
    <van-popup v-model:show="showCountPicker" position="bottom" round>
      <van-picker
        :columns="countOptions"
        @confirm="onCountConfirm"
        @cancel="showCountPicker = false"
      />
    </van-popup>

    <!-- 难度选择器 -->
    <van-popup v-model:show="showDifficultyPicker" position="bottom" round>
      <van-picker
        :columns="difficultyOptions"
        @confirm="onDifficultyConfirm"
        @cancel="showDifficultyPicker = false"
      />
    </van-popup>

    <!-- 词汇列表弹窗 -->
    <van-popup
      v-model:show="showVocabList"
      position="bottom"
      round
      :style="{ height: '80%' }"
    >
      <div class="vocab-list-panel">
        <div class="panel-header">
          <span class="panel-title">词汇列表 ({{ vocabularyStore.vocabulary.length }})</span>
          <van-icon name="cross" @click="showVocabList = false" />
        </div>
        
        <!-- 筛选标签 -->
        <div class="filter-tabs">
          <span 
            :class="['filter-tab', { active: vocabFilter === 'all' }]"
            @click="vocabFilter = 'all'"
          >
            全部 ({{ vocabularyStore.vocabulary.length }})
          </span>
          <span 
            :class="['filter-tab', { active: vocabFilter === 'new' }]"
            @click="vocabFilter = 'new'"
          >
            待学习 ({{ vocabularyStore.practiceStats.new }})
          </span>
          <span 
            :class="['filter-tab', { active: vocabFilter === 'learning' }]"
            @click="vocabFilter = 'learning'"
          >
            学习中 ({{ vocabularyStore.practiceStats.learning }})
          </span>
          <span 
            :class="['filter-tab', { active: vocabFilter === 'mastered' }]"
            @click="vocabFilter = 'mastered'"
          >
            已掌握 ({{ vocabularyStore.practiceStats.mastered }})
          </span>
        </div>

        <!-- 词汇列表 -->
        <div class="vocab-list-content">
          <div 
            v-for="word in filteredVocabList" 
            :key="word.id" 
            class="vocab-list-item"
            @click="showWordPreview(word)"
          >
            <div class="word-main">
              <span class="word-text">{{ word.word }}</span>
              <van-tag :type="getTypeTagType(word.type)" size="mini">
                {{ getTypeName(word.type) }}
              </van-tag>
              <van-tag 
                :type="getMasteryTagType(word)" 
                size="mini"
                plain
              >
                {{ getMasteryText(word) }}
              </van-tag>
            </div>
            <div class="word-definition">{{ word.definition }}</div>
          </div>
          <van-empty v-if="filteredVocabList.length === 0" description="暂无词汇" />
        </div>
      </div>
    </van-popup>

    <!-- 词汇预览弹窗 -->
    <van-popup
      v-model:show="showWordDetail"
      position="center"
      round
      :style="{ width: '85%', maxHeight: '70%' }"
    >
      <div v-if="previewWord" class="word-preview-panel">
        <div class="preview-word-header">
          <h2>{{ previewWord.word }}</h2>
          <van-tag :type="getTypeTagType(previewWord.type)">
            {{ getTypeName(previewWord.type) }}
          </van-tag>
        </div>
        <div v-if="previewWord.pronunciation" class="preview-pronunciation">
          {{ previewWord.pronunciation }}
        </div>
        <div class="preview-definition">
          <h4>释义</h4>
          <p>{{ previewWord.definition }}</p>
        </div>
        <div v-if="previewWord.examples && previewWord.examples.length > 0" class="preview-examples">
          <h4>例句</h4>
          <p v-for="(ex, i) in previewWord.examples.slice(0, 2)" :key="i">{{ ex }}</p>
        </div>
        <div class="preview-mastery">
          <span class="mastery-label">掌握度</span>
          <van-progress 
            :percentage="getWordMastery(previewWord)" 
            :show-pivot="true"
            color="linear-gradient(to right, #667eea, #764ba2)"
          />
        </div>
        <van-button type="primary" block round @click="showWordDetail = false">
          关闭
        </van-button>
      </div>
    </van-popup>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useVocabularyStore } from '@/stores/vocabulary'
import { showToast } from 'vant'

const router = useRouter()
const vocabularyStore = useVocabularyStore()

// 掌握度环形进度
const masteryRate = ref(0)

// 跳转到统计页面
const goToStats = () => {
  router.push('/vocabulary/practice-stats')
}

// 弹窗状态
const showSettings = ref(false)
const showCountPicker = ref(false)
const showDifficultyPicker = ref(false)
const showVocabList = ref(false)
const showWordDetail = ref(false)

// 词汇筛选
const vocabFilter = ref('all')
const previewWord = ref(null)

// 当前选择的练习类型
const selectedPracticeType = ref('')

// 练习设置
const practiceSettings = ref({
  count: 'all', // 可以是数字或 'all'
  difficulty: 'medium',
  sources: ['all']
})

// 选项配置 - 增加"全部"选项
const countOptions = computed(() => {
  const total = vocabularyStore.vocabulary.length
  return [
    { text: `全部 (${total}个)`, value: 'all' },
    { text: '5个', value: 5 },
    { text: '10个', value: 10 },
    { text: '15个', value: 15 },
    { text: '20个', value: 20 },
    { text: '30个', value: 30 },
    { text: '50个', value: 50 }
  ]
})

const difficultyOptions = [
  { text: '简单', value: 'easy' },
  { text: '中等', value: 'medium' },
  { text: '困难', value: 'hard' }
]

// 最近练习记录
const recentSessions = computed(() => {
  return vocabularyStore.practiceSessions.slice(0, 5)
})

// 筛选后的词汇列表
const filteredVocabList = computed(() => {
  const words = vocabularyStore.vocabulary
  if (vocabFilter.value === 'all') return words
  
  return words.filter(word => {
    const progress = vocabularyStore.getWordProgress(word.id)
    if (vocabFilter.value === 'new') {
      return !progress || progress.masteryLevel === 0
    }
    if (vocabFilter.value === 'learning') {
      return progress && progress.masteryLevel > 0 && progress.masteryLevel < 80
    }
    if (vocabFilter.value === 'mastered') {
      return progress && progress.masteryLevel >= 80
    }
    return true
  })
})

// 获取可用词汇数量
const getAvailableWordsCount = () => {
  if (practiceSettings.value.sources.includes('all')) {
    return vocabularyStore.vocabulary.length
  }
  
  let count = 0
  const sources = practiceSettings.value.sources
  
  vocabularyStore.vocabulary.forEach(word => {
    const progress = vocabularyStore.getWordProgress(word.id)
    if (sources.includes('new') && (!progress || progress.masteryLevel === 0)) {
      count++
    } else if (sources.includes('learning') && progress && progress.masteryLevel > 0 && progress.masteryLevel < 80) {
      count++
    }
  })
  
  return count || vocabularyStore.vocabulary.length
}

// 获取数量显示文本
const getCountDisplayText = () => {
  if (practiceSettings.value.count === 'all') {
    return `全部 (${vocabularyStore.vocabulary.length}个)`
  }
  return `${practiceSettings.value.count}个`
}

// 格式化日期
const formatDate = (date) => {
  return `${date.getMonth() + 1}月${date.getDate()}日`
}

// 格式化相对时间
const formatRelativeTime = (timestamp) => {
  const now = Date.now()
  const diff = now - timestamp
  
  if (diff < 60000) return '刚刚'
  if (diff < 3600000) return `${Math.floor(diff / 60000)}分钟前`
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}小时前`
  return `${Math.floor(diff / 86400000)}天前`
}

// 获取练习类型名称
const getSessionTypeName = (type) => {
  const names = {
    spelling: '拼写练习',
    matching: '词义匹配',
    usage: '用法练习',
    comprehensive: '综合测试',
    review: '复习模式',
    quick: '快速练习'
  }
  return names[type] || '练习'
}

// 获取难度文本
const getDifficultyText = (difficulty) => {
  const texts = {
    easy: '简单',
    medium: '中等',
    hard: '困难'
  }
  return texts[difficulty] || '中等'
}

// 获取等级样式类
const getGradeClass = (grade) => {
  const classes = {
    S: 'grade-s',
    A: 'grade-a',
    B: 'grade-b',
    C: 'grade-c',
    D: 'grade-d'
  }
  return classes[grade] || 'grade-d'
}

// 获取类型名称
const getTypeName = (type) => {
  const names = { idiom: '成语', phrase: '短语', word: '词语' }
  return names[type] || '词语'
}

// 获取类型标签样式
const getTypeTagType = (type) => {
  const types = { idiom: 'warning', phrase: 'primary', word: 'success' }
  return types[type] || 'default'
}

// 获取掌握度文本
const getMasteryText = (word) => {
  const progress = vocabularyStore.getWordProgress(word.id)
  if (!progress || progress.masteryLevel === 0) return '待学习'
  if (progress.masteryLevel >= 80) return '已掌握'
  return `${progress.masteryLevel}%`
}

// 获取掌握度标签样式
const getMasteryTagType = (word) => {
  const progress = vocabularyStore.getWordProgress(word.id)
  if (!progress || progress.masteryLevel === 0) return 'default'
  if (progress.masteryLevel >= 80) return 'success'
  return 'warning'
}

// 获取词汇掌握度
const getWordMastery = (word) => {
  const progress = vocabularyStore.getWordProgress(word.id)
  return progress ? progress.masteryLevel : 0
}

// 显示词汇预览
const showWordPreview = (word) => {
  previewWord.value = word
  showWordDetail.value = true
}

// 开始练习
const startPractice = (type) => {
  if (vocabularyStore.vocabulary.length < 4) {
    showToast('词汇库词汇不足4个，请先添加更多词汇')
    return
  }
  
  selectedPracticeType.value = type
  
  if (type === 'comprehensive') {
    // 综合测试直接跳转，需要至少20个词汇
    if (vocabularyStore.vocabulary.length < 20) {
      showToast('综合测试需要至少20个词汇')
      return
    }
    router.push({
      path: '/vocabulary/practice',
      query: { type: 'comprehensive', count: 20 }
    })
  } else {
    showSettings.value = true
  }
}

// 开始复习
const startReview = () => {
  const reviewCount = vocabularyStore.wordsNeedingReview.length
  router.push({
    path: '/vocabulary/practice',
    query: { type: 'review', count: reviewCount }
  })
}

// 快速开始
const quickStart = (count) => {
  router.push({
    path: '/vocabulary/practice',
    query: { type: 'quick', count }
  })
}

// 快速开始全部
const quickStartAll = () => {
  router.push({
    path: '/vocabulary/practice',
    query: { type: 'quick', count: vocabularyStore.vocabulary.length }
  })
}

// 确认开始练习
const confirmStartPractice = () => {
  showSettings.value = false
  
  // 计算实际练习数量
  const count = practiceSettings.value.count === 'all' 
    ? vocabularyStore.vocabulary.length 
    : practiceSettings.value.count
  
  // 处理来源
  const sources = practiceSettings.value.sources.includes('all') 
    ? 'all' 
    : practiceSettings.value.sources.join(',')
  
  router.push({
    path: '/vocabulary/practice',
    query: {
      type: selectedPracticeType.value,
      count,
      difficulty: practiceSettings.value.difficulty,
      sources
    }
  })
}

// 查看练习详情
const viewSessionDetail = (session) => {
  router.push(`/vocabulary/practice/result/${session.id}`)
}

// 选择器确认
const onCountConfirm = ({ selectedOptions }) => {
  practiceSettings.value.count = selectedOptions[0].value
  showCountPicker.value = false
}

const onDifficultyConfirm = ({ selectedOptions }) => {
  practiceSettings.value.difficulty = selectedOptions[0].value
  showDifficultyPicker.value = false
}

// 初始化
onMounted(async () => {
  await vocabularyStore.init()
  // 动画显示掌握度
  setTimeout(() => {
    masteryRate.value = vocabularyStore.practiceStats.avgMastery
  }, 300)
})
</script>

<style scoped>
.practice-hub-page {
  background-color: #f7f8fa;
  padding-bottom: 20px;
  /* 继承 page-container 的滚动样式 */
}

/* 概览卡片 */
.overview-card {
  margin: 16px;
  padding: 20px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 16px;
  color: white;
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

.date {
  font-size: 13px;
  opacity: 0.9;
}

.overview-stats {
  display: flex;
  align-items: center;
  gap: 24px;
}

.stat-ring {
  flex-shrink: 0;
}

.ring-content {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.ring-value {
  font-size: 20px;
  font-weight: 600;
}

.ring-label {
  font-size: 12px;
  opacity: 0.9;
}

.stat-details {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.stat-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.stat-label {
  font-size: 13px;
  opacity: 0.9;
}

.stat-value {
  font-size: 16px;
  font-weight: 600;
  padding: 2px 10px;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.2);
}

.stat-value.success { background: rgba(7, 193, 96, 0.3); }
.stat-value.warning { background: rgba(255, 151, 106, 0.3); }
.stat-value.info { background: rgba(25, 137, 250, 0.3); }
.stat-value.danger { background: rgba(238, 10, 36, 0.3); }

/* 复习提醒 */
.review-reminder {
  margin: 16px;
  padding: 16px;
  background: white;
  border-radius: 12px;
  display: flex;
  align-items: center;
  gap: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  border-left: 4px solid #ee0a24;
}

.reminder-icon {
  font-size: 32px;
}

.reminder-content {
  flex: 1;
}

.reminder-content h4 {
  font-size: 15px;
  font-weight: 600;
  color: #323233;
  margin: 0 0 4px 0;
}

.reminder-content p {
  font-size: 12px;
  color: #969799;
  margin: 0;
}

/* 练习模式 */
.practice-modes {
  margin: 16px;
}

.section-title {
  font-size: 16px;
  font-weight: 600;
  color: #323233;
  margin: 0 0 12px 4px;
}

.mode-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px;
}

.mode-card {
  background: white;
  border-radius: 12px;
  padding: 16px;
  position: relative;
  overflow: hidden;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  transition: all 0.3s ease;
}

.mode-card:active {
  transform: scale(0.98);
}

.mode-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 4px;
}

.mode-card.spelling::before { background: linear-gradient(90deg, #667eea, #764ba2); }
.mode-card.matching::before { background: linear-gradient(90deg, #f093fb, #f5576c); }
.mode-card.usage::before { background: linear-gradient(90deg, #4facfe, #00f2fe); }
.mode-card.comprehensive::before { background: linear-gradient(90deg, #fa709a, #fee140); }

.mode-icon {
  font-size: 32px;
  margin-bottom: 12px;
}

.mode-info h4 {
  font-size: 16px;
  font-weight: 600;
  color: #323233;
  margin: 0 0 4px 0;
}

.mode-info p {
  font-size: 12px;
  color: #969799;
  margin: 0;
}

.mode-tag {
  position: absolute;
  top: 12px;
  right: 12px;
  font-size: 10px;
  padding: 2px 8px;
  border-radius: 10px;
  background: #f2f3f5;
  color: #646566;
}

/* 快速开始 */
.quick-start {
  margin: 16px;
}

.quick-options {
  display: flex;
  gap: 12px;
}

.quick-options .van-button {
  flex: 1;
}

.hint-text {
  font-size: 12px;
  color: #969799;
  text-align: center;
  margin-top: 8px;
}

/* 最近练习 */
.recent-sessions {
  margin: 16px;
}

.session-list {
  background: white;
  border-radius: 12px;
  overflow: hidden;
}

.session-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 14px 16px;
  border-bottom: 1px solid #f2f3f5;
}

.session-item:last-child {
  border-bottom: none;
}

.session-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.session-type {
  font-size: 14px;
  color: #323233;
  font-weight: 500;
}

.session-date {
  font-size: 12px;
  color: #969799;
}

.session-result {
  display: flex;
  align-items: center;
  gap: 12px;
}

.score {
  font-size: 20px;
  font-weight: 600;
}

.grade-s { color: #fa709a; }
.grade-a { color: #07c160; }
.grade-b { color: #1989fa; }
.grade-c { color: #ff976a; }
.grade-d { color: #ee0a24; }

.accuracy {
  font-size: 14px;
  color: #646566;
}

/* 设置面板 */
.settings-panel {
  padding: 16px;
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.panel-title {
  font-size: 18px;
  font-weight: 600;
  color: #323233;
}

.panel-actions {
  margin-top: 24px;
}

.settings-summary {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 16px;
  margin-top: 12px;
  background: #f7f8fa;
  border-radius: 8px;
  font-size: 13px;
  color: #646566;
}

:deep(.van-checkbox-group--horizontal) {
  gap: 12px;
}

:deep(.van-checkbox__label) {
  font-size: 13px;
}

/* 词汇预览区域 */
.vocab-preview-section {
  margin: 16px;
  background: white;
  border-radius: 12px;
  padding: 16px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
}

.preview-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
  cursor: pointer;
}

.preview-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 15px;
  font-weight: 600;
  color: #323233;
}

.preview-count {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 13px;
  color: #969799;
}

.vocab-scroll {
  display: flex;
  gap: 8px;
  overflow-x: auto;
  padding-bottom: 4px;
  -webkit-overflow-scrolling: touch;
}

.vocab-scroll::-webkit-scrollbar {
  display: none;
}

.vocab-chip {
  flex-shrink: 0;
  padding: 6px 14px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border-radius: 16px;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.3s ease;
}

.vocab-chip:active {
  transform: scale(0.95);
}

.vocab-chip.more {
  background: #f2f3f5;
  color: #646566;
}

/* 词汇列表面板 */
.vocab-list-panel {
  height: 100%;
  display: flex;
  flex-direction: column;
  padding: 16px;
}

.filter-tabs {
  display: flex;
  gap: 8px;
  padding: 12px 0;
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
}

.filter-tabs::-webkit-scrollbar {
  display: none;
}

.filter-tab {
  flex-shrink: 0;
  padding: 6px 14px;
  background: #f2f3f5;
  border-radius: 16px;
  font-size: 12px;
  color: #646566;
  cursor: pointer;
  transition: all 0.3s ease;
}

.filter-tab.active {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
}

.vocab-list-content {
  flex: 1;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
}

.vocab-list-item {
  padding: 14px;
  border-bottom: 1px solid #f2f3f5;
  cursor: pointer;
}

.vocab-list-item:active {
  background: #f7f8fa;
}

.word-main {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 6px;
}

.word-text {
  font-size: 16px;
  font-weight: 600;
  color: #323233;
}

.word-definition {
  font-size: 13px;
  color: #969799;
  line-height: 1.4;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* 词汇预览弹窗 */
.word-preview-panel {
  padding: 24px;
}

.preview-word-header {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
}

.preview-word-header h2 {
  font-size: 24px;
  font-weight: 600;
  color: #323233;
  margin: 0;
}

.preview-pronunciation {
  font-size: 14px;
  color: #1989fa;
  margin-bottom: 16px;
}

.preview-definition,
.preview-examples {
  margin-bottom: 16px;
}

.preview-definition h4,
.preview-examples h4 {
  font-size: 13px;
  color: #969799;
  margin: 0 0 8px 0;
}

.preview-definition p,
.preview-examples p {
  font-size: 14px;
  color: #323233;
  line-height: 1.6;
  margin: 0 0 4px 0;
}

.preview-mastery {
  margin: 20px 0;
}

.mastery-label {
  font-size: 13px;
  color: #969799;
  display: block;
  margin-bottom: 8px;
}
</style>
