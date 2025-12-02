<template>
  <div class="practice-page">
    <van-nav-bar title="写作练习" left-arrow @click-left="onClickLeft" fixed placeholder />

    <div class="practice-content">
      <!-- 统计概览 -->
      <div class="stats-overview">
        <div class="stats-grid">
          <div class="stat-item">
            <div class="stat-value">{{ stats.totalPractices }}</div>
            <div class="stat-label">总练习</div>
          </div>
          <div class="stat-item">
            <div class="stat-value">{{ stats.evaluatedCount }}</div>
            <div class="stat-label">已评审</div>
          </div>
          <div class="stat-item">
            <div class="stat-value">{{ stats.avgScore }}</div>
            <div class="stat-label">平均分</div>
          </div>
          <div class="stat-item">
            <div class="stat-value">{{ stats.totalWords }}</div>
            <div class="stat-label">累计字数</div>
          </div>
        </div>
      </div>

      <!-- 快速开始 - 8种练习类型 -->
      <div class="practice-types">
        <div class="section-title">
          <span>专项练习</span>
          <span class="subtitle">针对网文写作的各个细分能力进行专项训练</span>
        </div>

        <div class="type-grid">
          <div
            v-for="type in practiceTypes"
            :key="type.key"
            class="type-item"
            @click="startPractice(type)"
          >
            <div class="type-icon" :style="{ background: type.gradient }">
              <span>{{ type.icon }}</span>
            </div>
            <div class="type-name">{{ type.name }}</div>
          </div>
        </div>
      </div>

      <!-- 随心练习入口 -->
      <div class="free-practice-card" @click="navigateTo('/practice/free')">
        <div class="card-content">
          <div class="card-icon">🍅</div>
          <div class="card-info">
            <h3>随心练习</h3>
            <p>自由写作模式，支持番茄时间法，无固定题目限制</p>
          </div>
          <van-icon name="arrow" class="card-arrow" />
        </div>
      </div>

      <!-- 题库管理入口 -->
      <div class="question-bank-card" @click="navigateTo('/practice/questions')">
        <div class="card-content">
          <div class="card-icon">📚</div>
          <div class="card-info">
            <h3>题库管理</h3>
            <p>管理 AI 生成的所有练习题目，{{ stats.questionCount }} 道题目</p>
          </div>
          <van-icon name="arrow" class="card-arrow" />
        </div>
      </div>

      <!-- 最近7天统计 -->
      <div class="recent-stats">
        <div class="section-title">
          <span>最近 7 天</span>
        </div>
        <div class="activity-bars">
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
          </div>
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

// 练习类型（文档定义的8种）
const practiceTypes = [
  {
    key: 'dialogue',
    name: '人物对白',
    icon: '💬',
    gradient: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    description: '角色对话写作',
    trainingGoal: '语气、性格体现、潜台词'
  },
  {
    key: 'emotion',
    name: '情绪渲染',
    icon: '❤️',
    gradient: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
    description: '情绪氛围传达',
    trainingGoal: '文字感染力、氛围营造'
  },
  {
    key: 'battle',
    name: '战斗场景',
    icon: '⚔️',
    gradient: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
    description: '动作打斗描写',
    trainingGoal: '节奏感、画面感'
  },
  {
    key: 'psychology',
    name: '心理活动',
    icon: '🧠',
    gradient: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
    description: '内心独白描写',
    trainingGoal: '心理刻画深度'
  },
  {
    key: 'environment',
    name: '环境描写',
    icon: '🌄',
    gradient: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
    description: '场景环境描写',
    trainingGoal: '环境烘托、氛围渲染'
  },
  {
    key: 'twist',
    name: '情节转折',
    icon: '🔄',
    gradient: 'linear-gradient(135deg, #a18cd1 0%, #fbc2eb 100%)',
    description: '转折设计呈现',
    trainingGoal: '情节张力、意外感'
  },
  {
    key: 'chapter',
    name: '章节创作',
    icon: '📖',
    gradient: 'linear-gradient(135deg, #ff9a9e 0%, #fecfef 100%)',
    description: '完整章节创作',
    trainingGoal: '综合能力、结构把控'
  },
  {
    key: 'comprehensive',
    name: '综合训练',
    icon: '⭐',
    gradient: 'linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%)',
    description: '多元素融合',
    trainingGoal: '全面能力提升'
  }
]

// 难度选项
const difficultyActions = [
  { name: '简单', value: 'easy', color: '#07c160' },
  { name: '中等', value: 'medium', color: '#ff976a' },
  { name: '困难', value: 'hard', color: '#ee0a24' }
]

// 统计数据
const stats = ref({
  totalPractices: 0,
  evaluatedCount: 0,
  avgScore: 0,
  totalWords: 0,
  questionCount: 0
})

// 最近7天活跃度
const recentActivity = ref([])

// 难度选择弹窗
const showDifficultySheet = ref(false)
const selectedType = ref(null)

// 加载统计数据
const loadStats = async () => {
  try {
    // 加载练习历史
    const { value: historyValue } = await Preferences.get({ key: 'practice_history' })
    const history = historyValue ? JSON.parse(historyValue) : []

    // 计算统计数据
    stats.value.totalPractices = history.length
    stats.value.evaluatedCount = history.filter(p => p.status === 'reviewed').length

    const evaluatedPractices = history.filter(p => p.score)
    if (evaluatedPractices.length > 0) {
      const totalScore = evaluatedPractices.reduce((sum, p) => sum + (p.score || 0), 0)
      stats.value.avgScore = Math.round(totalScore / evaluatedPractices.length)
    }

    stats.value.totalWords = history.reduce((sum, p) => sum + (p.wordCount || 0), 0)

    // 加载题库数量
    const { value: questionsValue } = await Preferences.get({ key: 'question_bank' })
    const questions = questionsValue ? JSON.parse(questionsValue) : []
    stats.value.questionCount = questions.length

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
        height: Math.min(count * 20, 100) || 5,
        isToday: i === 0
      })
    }

    recentActivity.value = activity
  } catch (error) {
    console.error('加载统计数据失败:', error)
  }
}

const onClickLeft = () => {
  router.back()
}

const navigateTo = (path) => {
  router.push(path)
}

// 开始练习 - 选择难度
const startPractice = (type) => {
  selectedType.value = type
  showDifficultySheet.value = true
}

// 选择难度后生成题目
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

onMounted(() => {
  loadStats()
})
</script>

<style scoped>
.practice-page {
  min-height: 100vh;
  background-color: #f7f8fa;
  padding-bottom: 20px;
}

.practice-content {
  padding: 16px;
}

/* 统计概览 */
.stats-overview {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 16px;
  padding: 20px;
  margin-bottom: 20px;
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
}

.stat-item {
  text-align: center;
  color: white;
}

.stat-value {
  font-size: 24px;
  font-weight: 700;
  margin-bottom: 4px;
}

.stat-label {
  font-size: 12px;
  opacity: 0.9;
}

/* 专项练习 */
.practice-types {
  margin-bottom: 20px;
}

.section-title {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-bottom: 16px;
}

.section-title > span:first-child {
  font-size: 18px;
  font-weight: 600;
  color: #323233;
}

.subtitle {
  font-size: 13px;
  color: #969799;
}

.type-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
  background: white;
  border-radius: 16px;
  padding: 20px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
}

.type-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  cursor: pointer;
  transition: transform 0.2s;
}

.type-item:active {
  transform: scale(0.95);
}

.type-icon {
  width: 56px;
  height: 56px;
  border-radius: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 28px;
  margin-bottom: 8px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.type-name {
  font-size: 12px;
  color: #323233;
  font-weight: 500;
  text-align: center;
}

/* 随心练习卡片 */
.free-practice-card,
.question-bank-card {
  background: white;
  border-radius: 12px;
  padding: 16px;
  margin-bottom: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  cursor: pointer;
  transition: all 0.3s ease;
}

.free-practice-card:active,
.question-bank-card:active {
  transform: scale(0.98);
}

.card-content {
  display: flex;
  align-items: center;
  gap: 16px;
}

.card-icon {
  width: 48px;
  height: 48px;
  font-size: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.card-info {
  flex: 1;
  min-width: 0;
}

.card-info h3 {
  font-size: 16px;
  font-weight: 600;
  color: #323233;
  margin: 0 0 4px 0;
}

.card-info p {
  font-size: 13px;
  color: #969799;
  margin: 0;
  line-height: 1.4;
}

.card-arrow {
  color: #c8c9cc;
  flex-shrink: 0;
}

/* 最近7天统计 */
.recent-stats {
  background: white;
  border-radius: 12px;
  padding: 20px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
}

.activity-bars {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  height: 80px;
  padding-top: 10px;
}

.activity-day {
  display: flex;
  flex-direction: column;
  align-items: center;
  flex: 1;
}

.activity-bar-wrapper {
  height: 60px;
  display: flex;
  align-items: flex-end;
  margin-bottom: 8px;
}

.activity-bar {
  width: 24px;
  background: linear-gradient(180deg, #667eea 0%, #764ba2 100%);
  border-radius: 4px 4px 0 0;
  min-height: 4px;
  transition: height 0.3s ease;
}

.activity-bar.today {
  background: linear-gradient(180deg, #07c160 0%, #38f9d7 100%);
}

.activity-label {
  font-size: 12px;
  color: #969799;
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
