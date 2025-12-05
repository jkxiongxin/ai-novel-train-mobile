<template>
  <div class="home-page page-container">
    <!-- 顶部标题 -->
    <van-nav-bar title="AI写作训练" fixed placeholder />

    <div class="home-content">
      <!-- 统计概览卡片 -->
      <div class="stats-overview">
        <van-grid :column-num="3" :border="false">
          <van-grid-item>
            <template #text>
              <div class="stat-value">{{ statistics.totalPractices }}</div>
              <div class="stat-label">总练习</div>
            </template>
          </van-grid-item>
          <van-grid-item>
            <template #text>
              <div class="stat-value">{{ statistics.totalReviewed }}</div>
              <div class="stat-label">已评审</div>
            </template>
          </van-grid-item>
          <van-grid-item>
            <template #text>
              <div class="stat-value">{{ statistics.averageScore || '-' }}</div>
              <div class="stat-label">平均分</div>
            </template>
          </van-grid-item>
        </van-grid>

        <van-grid :column-num="3" :border="false">
          <van-grid-item>
            <template #text>
              <div class="stat-value">{{ formatNumber(statistics.totalWords) }}</div>
              <div class="stat-label">累计字数</div>
            </template>
          </van-grid-item>
          <van-grid-item>
            <template #text>
              <div class="stat-value">{{ formatTime(statistics.totalTime) }}</div>
              <div class="stat-label">累计时间</div>
            </template>
          </van-grid-item>
          <van-grid-item>
            <template #text>
              <div class="stat-value">{{ statistics.questionCount }}</div>
              <div class="stat-label">题库数量</div>
            </template>
          </van-grid-item>
        </van-grid>
      </div>

      <!-- 快速开始 -->
      <div class="quick-start">
        <div class="section-title">
          <van-icon name="fire-o" />
          快速开始
        </div>
        <van-grid :column-num="4" :border="false">
          <van-grid-item
            v-for="type in practiceTypes"
            :key="type.key"
            @click="startPractice(type)"
          >
            <template #icon>
              <div class="practice-icon" :style="{ background: type.gradient }">
                {{ type.icon }}
              </div>
            </template>
            <template #text>
              <span class="practice-name">{{ type.name }}</span>
            </template>
          </van-grid-item>
        </van-grid>
      </div>

      <!-- 随心练习入口 -->
      <div class="freewrite-entry">
        <van-cell
          title="随心练习"
          icon="edit"
          is-link
          @click="goToFreewrite"
          center
        >
          <template #label>
            <span style="color: #969799;">自由写作，不限题目，番茄时间法</span>
          </template>
          <template #right-icon>
            <van-icon name="arrow" color="#1989fa" />
          </template>
        </van-cell>
      </div>

      <!-- 知识点学习入口 -->
      <div class="knowledge-entry">
        <van-cell
          title="知识点学习"
          icon="bookmark-o"
          is-link
          @click="goToKnowledge"
          center
        >
          <template #label>
            <span style="color: #969799;">系统学习小说创作技巧和知识点</span>
          </template>
          <template #right-icon>
            <van-icon name="arrow" color="#667eea" />
          </template>
        </van-cell>
      </div>

      <!-- 题库管理入口 -->
      <div class="question-bank-entry">
        <van-cell
          title="题库管理"
          icon="notes-o"
          is-link
          @click="goToQuestionBank"
          center
        >
          <template #label>
            <span style="color: #969799;">管理 AI 生成的练习题目</span>
          </template>
          <template #value>
            <span class="question-count">{{ statistics.questionCount }} 道</span>
          </template>
        </van-cell>
      </div>

      <!-- 最近7天统计 -->
      <div class="recent-stats">
        <div class="section-title">
          <van-icon name="chart-trending-o" />
          最近7天
        </div>
        <div class="activity-bars" v-if="recentActivity.length">
          <div
            v-for="(day, index) in recentActivity"
            :key="index"
            class="activity-day"
          >
            <div class="activity-bar-wrapper">
              <div
                class="activity-bar"
                :style="{ height: `${day.height}%` }"
                :class="{ today: day.isToday }"
              ></div>
            </div>
            <div class="activity-label">{{ day.label }}</div>
            <div class="activity-count" v-if="day.count > 0">{{ day.count }}</div>
          </div>
        </div>
        <div class="chart-placeholder" v-else>
          <van-empty description="暂无练习数据" image="search" />
        </div>
      </div>
    </div>

    <!-- 难度选择弹窗 -->
    <van-action-sheet
      v-model:show="showDifficultySheet"
      :actions="difficultyActions"
      cancel-text="取消"
      @select="onDifficultySelect"
    >
      <template #description>
        <div class="difficulty-header">
          <span class="selected-type-icon">{{ selectedType?.icon }}</span>
          <span class="selected-type-name">{{ selectedType?.name }}</span>
          <span class="difficulty-hint">请选择难度等级</span>
        </div>
      </template>
    </van-action-sheet>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { Preferences } from '@capacitor/preferences'

const router = useRouter()

// 练习类型定义（符合文档）
const practiceTypes = [
  {
    key: 'dialogue',
    name: '人物对白',
    icon: '💬',
    gradient: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
  },
  {
    key: 'emotion',
    name: '情绪渲染',
    icon: '❤️',
    gradient: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)'
  },
  {
    key: 'battle',
    name: '战斗场景',
    icon: '⚔️',
    gradient: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)'
  },
  {
    key: 'psychology',
    name: '心理活动',
    icon: '🧠',
    gradient: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)'
  },
  {
    key: 'environment',
    name: '环境描写',
    icon: '🌄',
    gradient: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)'
  },
  {
    key: 'twist',
    name: '情节转折',
    icon: '🔄',
    gradient: 'linear-gradient(135deg, #a18cd1 0%, #fbc2eb 100%)'
  },
  {
    key: 'chapter',
    name: '章节创作',
    icon: '📖',
    gradient: 'linear-gradient(135deg, #ff9a9e 0%, #fecfef 100%)'
  },
  {
    key: 'comprehensive',
    name: '综合训练',
    icon: '⭐',
    gradient: 'linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%)'
  }
]

// 难度选项
const difficultyActions = [
  { name: '简单', value: 'easy', color: '#07c160' },
  { name: '中等', value: 'medium', color: '#ff976a' },
  { name: '困难', value: 'hard', color: '#ee0a24' }
]

// 状态
const statistics = ref({
  totalPractices: 0,
  totalReviewed: 0,
  averageScore: 0,
  totalWords: 0,
  totalTime: 0,
  questionCount: 0
})

const recentActivity = ref([])
const showDifficultySheet = ref(false)
const selectedType = ref(null)

// 格式化数字
const formatNumber = (num) => {
  if (num >= 10000) {
    return (num / 10000).toFixed(1) + 'w'
  }
  return num
}

// 格式化时间（秒转小时）
const formatTime = (seconds) => {
  if (!seconds) return '0m'
  if (seconds >= 3600) {
    return (seconds / 3600).toFixed(1) + 'h'
  }
  return Math.floor(seconds / 60) + 'm'
}

// 开始练习 - 选择难度
const startPractice = (type) => {
  selectedType.value = type
  showDifficultySheet.value = true
}

// 选择难度后跳转
const onDifficultySelect = (action) => {
  showDifficultySheet.value = false
  router.push({
    name: 'WritingPractice',
    query: {
      type: selectedType.value.key,
      difficulty: action.value
    }
  })
}

// 跳转随心练习
const goToFreewrite = () => {
  router.push({ name: 'FreePractice' })
}

// 跳转知识点学习
const goToKnowledge = () => {
  router.push('/knowledge')
}

// 跳转题库
const goToQuestionBank = () => {
  router.push('/practice/questions')
}

// 加载统计数据
const loadStatistics = async () => {
  try {
    // 加载练习历史
    const { value: historyValue } = await Preferences.get({ key: 'practice_history' })
    const history = historyValue ? JSON.parse(historyValue) : []

    // 计算统计数据
    statistics.value.totalPractices = history.length
    statistics.value.totalReviewed = history.filter(p => p.status === 'reviewed').length

    const evaluatedPractices = history.filter(p => p.score)
    if (evaluatedPractices.length > 0) {
      const totalScore = evaluatedPractices.reduce((sum, p) => sum + (p.score || 0), 0)
      statistics.value.averageScore = Math.round(totalScore / evaluatedPractices.length)
    }

    statistics.value.totalWords = history.reduce((sum, p) => sum + (p.wordCount || 0), 0)
    statistics.value.totalTime = history.reduce((sum, p) => sum + (p.timeSpent || 0), 0)

    // 加载题库数量
    const { value: questionsValue } = await Preferences.get({ key: 'question_bank' })
    const questions = questionsValue ? JSON.parse(questionsValue) : []
    statistics.value.questionCount = questions.length

    // 计算最近7天活跃度
    const today = new Date()
    const dayLabels = ['日', '一', '二', '三', '四', '五', '六']
    const activity = []

    for (let i = 6; i >= 0; i--) {
      const date = new Date(today)
      date.setDate(date.getDate() - i)
      const dateStr = date.toISOString().split('T')[0]

      const dayPractices = history.filter(p => {
        const practiceDate = new Date(p.createdAt).toISOString().split('T')[0]
        return practiceDate === dateStr
      })

      const count = dayPractices.length
      activity.push({
        label: dayLabels[date.getDay()],
        count,
        height: Math.min(count * 25, 100) || 8,
        isToday: i === 0
      })
    }

    recentActivity.value = activity
  } catch (error) {
    console.error('加载统计数据失败:', error)
  }
}

onMounted(() => {
  loadStatistics()
})
</script>

<style scoped>
.home-page {
  background-color: #f7f8fa;
  padding-bottom: 70px;
}

.home-content {
  padding: 16px;
}

.stats-overview {
  background: white;
  border-radius: 12px;
  padding: 16px 0;
  margin-bottom: 16px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.05);
}

.stat-value {
  font-size: 24px;
  font-weight: bold;
  color: #323233;
  margin-bottom: 4px;
}

.stat-label {
  font-size: 12px;
  color: #969799;
}

.section-title {
  font-size: 16px;
  font-weight: 600;
  color: #323233;
  margin-bottom: 12px;
  display: flex;
  align-items: center;
  gap: 6px;
}

.quick-start {
  background: white;
  border-radius: 12px;
  padding: 16px;
  margin-bottom: 16px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.05);
}

.practice-icon {
  width: 44px;
  height: 44px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 22px;
  margin-bottom: 8px;
}

.practice-name {
  font-size: 12px;
  color: #646566;
}

.freewrite-entry,
.question-bank-entry,
.knowledge-entry {
  background: white;
  border-radius: 12px;
  margin-bottom: 16px;
  overflow: hidden;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.05);
}

.question-count {
  color: #1989fa;
  font-weight: 500;
}

.recent-stats {
  background: white;
  border-radius: 12px;
  padding: 16px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.05);
}

.chart-placeholder {
  min-height: 150px;
  display: flex;
  align-items: center;
  justify-content: center;
}

/* 活跃度柱状图 */
.activity-bars {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  height: 120px;
  padding: 10px 0;
}

.activity-day {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
}

.activity-bar-wrapper {
  height: 80px;
  width: 100%;
  display: flex;
  align-items: flex-end;
  justify-content: center;
}

.activity-bar {
  width: 24px;
  background: linear-gradient(180deg, #667eea 0%, #764ba2 100%);
  border-radius: 4px 4px 0 0;
  transition: height 0.3s ease;
  min-height: 4px;
}

.activity-bar.today {
  background: linear-gradient(180deg, #07c160 0%, #00b578 100%);
}

.activity-label {
  font-size: 12px;
  color: #969799;
}

.activity-count {
  font-size: 10px;
  color: #667eea;
  font-weight: 600;
}

/* 难度选择弹窗 */
.difficulty-header {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 16px 0;
}

.selected-type-icon {
  font-size: 40px;
  margin-bottom: 8px;
}

.selected-type-name {
  font-size: 18px;
  font-weight: 600;
  color: #323233;
  margin-bottom: 4px;
}

.difficulty-hint {
  font-size: 14px;
  color: #969799;
}
</style>
