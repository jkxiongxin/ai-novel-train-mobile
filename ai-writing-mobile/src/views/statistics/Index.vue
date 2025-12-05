<template>
  <div class="statistics-page page-container">
    <van-nav-bar title="数据统计" fixed placeholder />

    <div class="statistics-content">
      <!-- 总览卡片 -->
      <div class="overview-card">
        <div class="overview-header">
          <h3>学习概览</h3>
          <span class="streak-badge" v-if="streakDays > 0">
            🔥 连续{{ streakDays }}天
          </span>
        </div>
        <div class="overview-stats">
          <div class="stat-item">
            <div class="stat-value">{{ totalPracticeDays }}</div>
            <div class="stat-label">练习天数</div>
          </div>
          <div class="stat-item">
            <div class="stat-value">{{ totalPracticeCount }}</div>
            <div class="stat-label">总练习次数</div>
          </div>
          <div class="stat-item">
            <div class="stat-value">{{ formatNumber(totalWords) }}</div>
            <div class="stat-label">累计字数</div>
          </div>
          <div class="stat-item">
            <div class="stat-value">{{ formatTime(totalTime) }}</div>
            <div class="stat-label">学习时长</div>
          </div>
        </div>
      </div>

      <!-- 周练习趋势 -->
      <div class="section-card">
        <div class="section-header">
          <h3>本周趋势</h3>
          <span class="compare-text" :class="weekCompare >= 0 ? 'up' : 'down'">
            {{ weekCompare >= 0 ? '↑' : '↓' }} {{ Math.abs(weekCompare) }}%
          </span>
        </div>
        <div class="week-chart">
          <div 
            v-for="(day, index) in weekData" 
            :key="index" 
            class="day-bar-container"
          >
            <div class="day-bar-wrapper">
              <div 
                class="day-bar" 
                :style="{ height: day.height + '%' }"
                :class="{ today: day.isToday, active: day.count > 0 }"
              >
                <span v-if="day.count > 0" class="bar-value">{{ day.count }}</span>
              </div>
            </div>
            <span class="day-label" :class="{ today: day.isToday }">{{ day.label }}</span>
          </div>
        </div>
      </div>

      <!-- 写作练习统计 -->
      <div class="section-card">
        <div class="section-header">
          <h3>写作练习</h3>
          <van-button type="primary" size="mini" plain round @click="goToHistory">
            查看历史
          </van-button>
        </div>
        
        <div class="writing-stats">
          <div class="writing-stat-row">
            <div class="writing-stat-item">
              <van-icon name="edit" class="stat-icon primary" />
              <div class="stat-info">
                <span class="stat-num">{{ writingStats.total }}</span>
                <span class="stat-text">总练习</span>
              </div>
            </div>
            <div class="writing-stat-item">
              <van-icon name="checked" class="stat-icon success" />
              <div class="stat-info">
                <span class="stat-num">{{ writingStats.reviewed }}</span>
                <span class="stat-text">已评审</span>
              </div>
            </div>
            <div class="writing-stat-item">
              <van-icon name="star" class="stat-icon warning" />
              <div class="stat-info">
                <span class="stat-num">{{ writingStats.avgScore || '-' }}</span>
                <span class="stat-text">平均分</span>
              </div>
            </div>
          </div>

          <!-- 练习类型分布 -->
          <div class="type-distribution">
            <h4>练习类型分布</h4>
            <div class="type-bars">
              <div 
                v-for="type in writingTypeStats" 
                :key="type.key" 
                class="type-bar-item"
              >
                <div class="type-bar-header">
                  <span class="type-name">{{ type.name }}</span>
                  <span class="type-count">{{ type.count }}次</span>
                </div>
                <div class="type-bar-track">
                  <div 
                    class="type-bar-fill" 
                    :style="{ width: type.percent + '%', backgroundColor: type.color }"
                  ></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 词汇学习统计 -->
      <div class="section-card">
        <div class="section-header">
          <h3>词汇学习</h3>
          <van-button type="primary" size="mini" plain round @click="goToVocabulary">
            词汇库
          </van-button>
        </div>

        <div class="vocabulary-stats">
          <!-- 掌握度环形图 -->
          <div class="mastery-ring">
            <van-circle
              v-model:current-rate="masteryRate"
              :rate="vocabularyStore.practiceStats.avgMastery"
              :speed="100"
              :stroke-width="60"
              size="120px"
              layer-color="#ebedf0"
              :color="masteryGradient"
            >
              <template #default>
                <div class="ring-content">
                  <span class="ring-value">{{ vocabularyStore.practiceStats.avgMastery }}%</span>
                  <span class="ring-label">平均掌握度</span>
                </div>
              </template>
            </van-circle>
          </div>

          <!-- 词汇状态分布 -->
          <div class="vocab-status-grid">
            <div class="vocab-status-item">
              <div class="status-value total">{{ vocabularyStore.vocabularyStats.total }}</div>
              <div class="status-label">总词汇</div>
            </div>
            <div class="vocab-status-item">
              <div class="status-value mastered">{{ vocabularyStore.practiceStats.mastered }}</div>
              <div class="status-label">已掌握</div>
            </div>
            <div class="vocab-status-item">
              <div class="status-value learning">{{ vocabularyStore.practiceStats.learning }}</div>
              <div class="status-label">学习中</div>
            </div>
            <div class="vocab-status-item">
              <div class="status-value new">{{ vocabularyStore.practiceStats.new }}</div>
              <div class="status-label">待学习</div>
            </div>
          </div>

          <!-- 词汇类型分布 -->
          <div class="vocab-type-row">
            <div class="vocab-type-item">
              <van-tag type="warning" size="medium">成语</van-tag>
              <span class="type-num">{{ vocabularyStore.vocabularyStats.idioms }}</span>
            </div>
            <div class="vocab-type-item">
              <van-tag type="primary" size="medium">短语</van-tag>
              <span class="type-num">{{ vocabularyStore.vocabularyStats.phrases }}</span>
            </div>
            <div class="vocab-type-item">
              <van-tag type="success" size="medium">词语</van-tag>
              <span class="type-num">{{ vocabularyStore.vocabularyStats.words }}</span>
            </div>
          </div>

          <!-- 练习准确率 -->
          <div v-if="vocabularyStore.practiceStats.totalPracticeCount > 0" class="accuracy-section">
            <div class="accuracy-header">
              <span>练习准确率</span>
              <span class="accuracy-value">{{ vocabularyStore.practiceStats.accuracy }}%</span>
            </div>
            <van-progress 
              :percentage="vocabularyStore.practiceStats.accuracy" 
              :show-pivot="false"
              color="linear-gradient(to right, #667eea, #764ba2)"
              track-color="#ebedf0"
            />
            <div class="accuracy-detail">
              <span>共练习 {{ vocabularyStore.practiceStats.totalPracticeCount }} 次</span>
              <span>正确 {{ vocabularyStore.practiceStats.totalCorrectCount }} 次</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 成就徽章 -->
      <div class="section-card">
        <div class="section-header">
          <h3>成就徽章</h3>
          <span class="badge-count">{{ unlockedBadges.length }}/{{ badges.length }}</span>
        </div>
        <div class="badges-grid">
          <div 
            v-for="badge in badges" 
            :key="badge.id" 
            :class="['badge-item', { locked: !badge.unlocked }]"
            @click="showBadgeDetail(badge)"
          >
            <div class="badge-icon">{{ badge.icon }}</div>
            <div class="badge-name">{{ badge.name }}</div>
            <div class="badge-progress" v-if="!badge.unlocked">
              {{ badge.current }}/{{ badge.target }}
            </div>
          </div>
        </div>
      </div>

      <!-- 学习日历 -->
      <div class="section-card">
        <div class="section-header">
          <h3>学习日历</h3>
          <span class="calendar-month">{{ currentMonthText }}</span>
        </div>
        <div class="calendar-grid">
          <div class="calendar-header">
            <span v-for="day in ['日', '一', '二', '三', '四', '五', '六']" :key="day">
              {{ day }}
            </span>
          </div>
          <div class="calendar-days">
            <div 
              v-for="(day, index) in calendarDays" 
              :key="index"
              :class="['calendar-day', { 
                'has-practice': day.hasPractice,
                'is-today': day.isToday,
                'other-month': day.otherMonth
              }]"
            >
              <span class="day-number">{{ day.date }}</span>
              <span v-if="day.hasPractice" class="practice-dot"></span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 徽章详情弹窗 -->
    <van-popup
      v-model:show="showBadgePopup"
      round
      position="center"
      :style="{ width: '80%', padding: '24px' }"
    >
      <div v-if="selectedBadge" class="badge-detail">
        <div class="badge-detail-icon" :class="{ locked: !selectedBadge.unlocked }">
          {{ selectedBadge.icon }}
        </div>
        <h3>{{ selectedBadge.name }}</h3>
        <p class="badge-desc">{{ selectedBadge.description }}</p>
        <div v-if="!selectedBadge.unlocked" class="badge-requirement">
          <van-progress 
            :percentage="(selectedBadge.current / selectedBadge.target) * 100" 
            :show-pivot="false"
            color="#667eea"
          />
          <p>进度：{{ selectedBadge.current }} / {{ selectedBadge.target }}</p>
        </div>
        <div v-else class="badge-unlocked-time">
          解锁时间：{{ formatUnlockTime(selectedBadge.unlockedAt) }}
        </div>
      </div>
    </van-popup>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useVocabularyStore } from '@/stores/vocabulary'
import { usePracticeStore } from '@/stores/practice'
import { Preferences } from '@capacitor/preferences'

const router = useRouter()
const vocabularyStore = useVocabularyStore()
const practiceStore = usePracticeStore()

// 状态
const practiceHistory = ref([])
const masteryRate = ref(0)
const showBadgePopup = ref(false)
const selectedBadge = ref(null)

// 写作练习统计
const writingStats = computed(() => {
  const total = practiceHistory.value.length
  const reviewed = practiceHistory.value.filter(p => p.status === 'reviewed').length
  const scores = practiceHistory.value.filter(p => p.score).map(p => p.score)
  const avgScore = scores.length > 0 
    ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
    : null

  return { total, reviewed, avgScore }
})

// 写作类型统计
const writingTypeStats = computed(() => {
  const types = [
    { key: 'freewrite', name: '随心练习', color: '#667eea' },
    { key: 'topic_writing', name: '命题写作', color: '#07c160' },
    { key: 'dialogue', name: '人物对白', color: '#ff6b6b' },
    { key: 'emotion', name: '情绪渲染', color: '#ee5a6f' },
    { key: 'battle', name: '战斗场景', color: '#4ecdc4' },
    { key: 'environment', name: '环境描写', color: '#f38181' }
  ]

  const total = practiceHistory.value.length || 1
  return types.map(type => {
    const count = practiceHistory.value.filter(p => p.type === type.key).length
    return {
      ...type,
      count,
      percent: Math.round((count / total) * 100)
    }
  }).filter(t => t.count > 0)
})

// 总练习次数
const totalPracticeCount = computed(() => {
  return practiceHistory.value.length + vocabularyStore.practiceSessions.length
})

// 总练习天数
const totalPracticeDays = computed(() => {
  const days = new Set()
  
  practiceHistory.value.forEach(p => {
    const date = new Date(p.createdAt).toDateString()
    days.add(date)
  })
  
  vocabularyStore.practiceSessions.forEach(s => {
    const date = new Date(s.createdAt).toDateString()
    days.add(date)
  })
  
  return days.size
})

// 累计字数
const totalWords = computed(() => {
  return practiceHistory.value.reduce((sum, p) => sum + (p.wordCount || 0), 0)
})

// 总学习时长（秒）
const totalTime = computed(() => {
  const writingTime = practiceHistory.value.reduce((sum, p) => sum + (p.timeSpent || 0), 0)
  const vocabTime = vocabularyStore.practiceSessions.reduce((sum, s) => sum + (s.totalTime || 0), 0)
  return writingTime + vocabTime
})

// 连续天数
const streakDays = computed(() => {
  const allDates = [
    ...practiceHistory.value.map(p => new Date(p.createdAt)),
    ...vocabularyStore.practiceSessions.map(s => new Date(s.createdAt))
  ].sort((a, b) => b - a)

  if (allDates.length === 0) return 0

  let streak = 0
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  
  let checkDate = new Date(today)
  
  // 检查今天是否有练习
  const hasToday = allDates.some(d => {
    const date = new Date(d)
    date.setHours(0, 0, 0, 0)
    return date.getTime() === today.getTime()
  })
  
  if (!hasToday) {
    // 检查昨天
    checkDate.setDate(checkDate.getDate() - 1)
  }
  
  while (true) {
    const hasPractice = allDates.some(d => {
      const date = new Date(d)
      date.setHours(0, 0, 0, 0)
      return date.getTime() === checkDate.getTime()
    })
    
    if (hasPractice) {
      streak++
      checkDate.setDate(checkDate.getDate() - 1)
    } else {
      break
    }
  }
  
  return streak
})

// 本周数据
const weekData = computed(() => {
  const days = ['日', '一', '二', '三', '四', '五', '六']
  const today = new Date()
  const result = []
  
  // 获取本周数据（周日到周六）
  const startOfWeek = new Date(today)
  startOfWeek.setDate(today.getDate() - today.getDay())
  startOfWeek.setHours(0, 0, 0, 0)
  
  for (let i = 0; i < 7; i++) {
    const date = new Date(startOfWeek)
    date.setDate(startOfWeek.getDate() + i)
    
    // 计算当天的练习次数
    const count = [
      ...practiceHistory.value,
      ...vocabularyStore.practiceSessions
    ].filter(p => {
      const pDate = new Date(p.createdAt)
      pDate.setHours(0, 0, 0, 0)
      return pDate.getTime() === date.getTime()
    }).length
    
    result.push({
      label: days[i],
      count,
      height: 0,
      isToday: date.toDateString() === today.toDateString()
    })
  }
  
  // 计算高度百分比
  const maxCount = Math.max(...result.map(d => d.count), 1)
  result.forEach(d => {
    d.height = (d.count / maxCount) * 100
  })
  
  return result
})

// 周同比
const weekCompare = computed(() => {
  const thisWeekCount = weekData.value.reduce((sum, d) => sum + d.count, 0)
  
  // 计算上周数据
  const today = new Date()
  const startOfLastWeek = new Date(today)
  startOfLastWeek.setDate(today.getDate() - today.getDay() - 7)
  startOfLastWeek.setHours(0, 0, 0, 0)
  
  const endOfLastWeek = new Date(startOfLastWeek)
  endOfLastWeek.setDate(startOfLastWeek.getDate() + 7)
  
  const lastWeekCount = [
    ...practiceHistory.value,
    ...vocabularyStore.practiceSessions
  ].filter(p => {
    const pDate = new Date(p.createdAt)
    return pDate >= startOfLastWeek && pDate < endOfLastWeek
  }).length
  
  if (lastWeekCount === 0) return thisWeekCount > 0 ? 100 : 0
  return Math.round(((thisWeekCount - lastWeekCount) / lastWeekCount) * 100)
})

// 掌握度渐变色
const masteryGradient = {
  '0%': '#667eea',
  '100%': '#764ba2'
}

// 成就徽章
const badges = computed(() => {
  const totalPractices = totalPracticeCount.value
  const streak = streakDays.value
  const words = totalWords.value
  const vocabCount = vocabularyStore.vocabularyStats.total
  const masteredCount = vocabularyStore.practiceStats.mastered

  return [
    {
      id: 'first_practice',
      icon: '🎯',
      name: '初次练习',
      description: '完成第一次练习',
      target: 1,
      current: Math.min(totalPractices, 1),
      unlocked: totalPractices >= 1,
      unlockedAt: totalPractices >= 1 ? Date.now() : null
    },
    {
      id: 'ten_practices',
      icon: '🌟',
      name: '小试牛刀',
      description: '累计完成10次练习',
      target: 10,
      current: Math.min(totalPractices, 10),
      unlocked: totalPractices >= 10,
      unlockedAt: totalPractices >= 10 ? Date.now() : null
    },
    {
      id: 'hundred_practices',
      icon: '💪',
      name: '练习达人',
      description: '累计完成100次练习',
      target: 100,
      current: Math.min(totalPractices, 100),
      unlocked: totalPractices >= 100,
      unlockedAt: totalPractices >= 100 ? Date.now() : null
    },
    {
      id: 'streak_3',
      icon: '🔥',
      name: '三天打鱼',
      description: '连续练习3天',
      target: 3,
      current: Math.min(streak, 3),
      unlocked: streak >= 3,
      unlockedAt: streak >= 3 ? Date.now() : null
    },
    {
      id: 'streak_7',
      icon: '⚡',
      name: '持之以恒',
      description: '连续练习7天',
      target: 7,
      current: Math.min(streak, 7),
      unlocked: streak >= 7,
      unlockedAt: streak >= 7 ? Date.now() : null
    },
    {
      id: 'streak_30',
      icon: '👑',
      name: '练习王者',
      description: '连续练习30天',
      target: 30,
      current: Math.min(streak, 30),
      unlocked: streak >= 30,
      unlockedAt: streak >= 30 ? Date.now() : null
    },
    {
      id: 'words_1000',
      icon: '📝',
      name: '千字文',
      description: '累计写作1000字',
      target: 1000,
      current: Math.min(words, 1000),
      unlocked: words >= 1000,
      unlockedAt: words >= 1000 ? Date.now() : null
    },
    {
      id: 'words_10000',
      icon: '📚',
      name: '万字书',
      description: '累计写作10000字',
      target: 10000,
      current: Math.min(words, 10000),
      unlocked: words >= 10000,
      unlockedAt: words >= 10000 ? Date.now() : null
    },
    {
      id: 'vocab_50',
      icon: '📖',
      name: '词汇新手',
      description: '词汇库达到50个词汇',
      target: 50,
      current: Math.min(vocabCount, 50),
      unlocked: vocabCount >= 50,
      unlockedAt: vocabCount >= 50 ? Date.now() : null
    },
    {
      id: 'vocab_master_20',
      icon: '🏆',
      name: '词汇大师',
      description: '掌握20个词汇',
      target: 20,
      current: Math.min(masteredCount, 20),
      unlocked: masteredCount >= 20,
      unlockedAt: masteredCount >= 20 ? Date.now() : null
    }
  ]
})

// 已解锁徽章
const unlockedBadges = computed(() => {
  return badges.value.filter(b => b.unlocked)
})

// 日历数据
const currentMonthText = computed(() => {
  const now = new Date()
  return `${now.getFullYear()}年${now.getMonth() + 1}月`
})

const calendarDays = computed(() => {
  const now = new Date()
  const year = now.getFullYear()
  const month = now.getMonth()
  
  // 本月第一天
  const firstDay = new Date(year, month, 1)
  // 本月最后一天
  const lastDay = new Date(year, month + 1, 0)
  
  const days = []
  
  // 补齐上月日期
  for (let i = 0; i < firstDay.getDay(); i++) {
    const date = new Date(year, month, -i)
    days.unshift({
      date: date.getDate(),
      hasPractice: hasPracticeOnDate(date),
      isToday: false,
      otherMonth: true
    })
  }
  
  // 本月日期
  for (let i = 1; i <= lastDay.getDate(); i++) {
    const date = new Date(year, month, i)
    days.push({
      date: i,
      hasPractice: hasPracticeOnDate(date),
      isToday: date.toDateString() === now.toDateString(),
      otherMonth: false
    })
  }
  
  // 补齐下月日期
  const remaining = 42 - days.length // 6行7列
  for (let i = 1; i <= remaining; i++) {
    const date = new Date(year, month + 1, i)
    days.push({
      date: i,
      hasPractice: hasPracticeOnDate(date),
      isToday: false,
      otherMonth: true
    })
  }
  
  return days
})

// 检查某天是否有练习
const hasPracticeOnDate = (date) => {
  const dateStr = date.toDateString()
  return [
    ...practiceHistory.value,
    ...vocabularyStore.practiceSessions
  ].some(p => {
    return new Date(p.createdAt).toDateString() === dateStr
  })
}

// 格式化数字
const formatNumber = (num) => {
  if (num >= 10000) {
    return (num / 10000).toFixed(1) + '万'
  }
  return num
}

// 格式化时间
const formatTime = (seconds) => {
  if (seconds < 60) return seconds + '秒'
  if (seconds < 3600) return Math.floor(seconds / 60) + '分钟'
  const hours = Math.floor(seconds / 3600)
  const mins = Math.floor((seconds % 3600) / 60)
  return hours + '小时' + (mins > 0 ? mins + '分' : '')
}

// 格式化解锁时间
const formatUnlockTime = (timestamp) => {
  if (!timestamp) return ''
  const date = new Date(timestamp)
  return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`
}

// 显示徽章详情
const showBadgeDetail = (badge) => {
  selectedBadge.value = badge
  showBadgePopup.value = true
}

// 跳转到历史
const goToHistory = () => {
  router.push('/history')
}

// 跳转到词汇库
const goToVocabulary = () => {
  router.push('/vocabulary')
}

// 加载练习历史
const loadPracticeHistory = async () => {
  try {
    const { value } = await Preferences.get({ key: 'practice_history' })
    if (value) {
      practiceHistory.value = JSON.parse(value)
    }
  } catch (error) {
    console.error('加载练习历史失败:', error)
  }
}

// 初始化
onMounted(async () => {
  await Promise.all([
    loadPracticeHistory(),
    vocabularyStore.init()
  ])
  
  // 动画显示掌握度
  setTimeout(() => {
    masteryRate.value = vocabularyStore.practiceStats.avgMastery
  }, 300)
})
</script>

<style scoped>
.statistics-page {
  background-color: #f7f8fa;
  padding-bottom: calc(80px + env(safe-area-inset-bottom));
}

.statistics-content {
  padding: 16px;
}

/* 总览卡片 */
.overview-card {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 16px;
  padding: 20px;
  margin-bottom: 16px;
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

.streak-badge {
  background: rgba(255, 255, 255, 0.2);
  padding: 4px 12px;
  border-radius: 12px;
  font-size: 13px;
}

.overview-stats {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
}

.stat-item {
  text-align: center;
}

.stat-value {
  font-size: 22px;
  font-weight: 700;
  margin-bottom: 4px;
}

.stat-label {
  font-size: 12px;
  opacity: 0.9;
}

/* 通用卡片样式 */
.section-card {
  background: white;
  border-radius: 16px;
  padding: 20px;
  margin-bottom: 16px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.section-header h3 {
  font-size: 16px;
  font-weight: 600;
  color: #323233;
  margin: 0;
}

.compare-text {
  font-size: 13px;
  font-weight: 500;
}

.compare-text.up {
  color: #07c160;
}

.compare-text.down {
  color: #ee0a24;
}

/* 周趋势图 */
.week-chart {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  height: 120px;
  padding-top: 20px;
}

.day-bar-container {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.day-bar-wrapper {
  height: 80px;
  width: 24px;
  display: flex;
  align-items: flex-end;
  justify-content: center;
}

.day-bar {
  width: 100%;
  min-height: 4px;
  background: #ebedf0;
  border-radius: 4px 4px 0 0;
  position: relative;
  transition: height 0.3s ease;
}

.day-bar.active {
  background: linear-gradient(to top, #667eea, #764ba2);
}

.day-bar.today {
  background: linear-gradient(to top, #ff6b6b, #ee5a6f);
}

.bar-value {
  position: absolute;
  top: -20px;
  left: 50%;
  transform: translateX(-50%);
  font-size: 11px;
  color: #646566;
  font-weight: 500;
}

.day-label {
  margin-top: 8px;
  font-size: 12px;
  color: #969799;
}

.day-label.today {
  color: #667eea;
  font-weight: 600;
}

/* 写作统计 */
.writing-stats {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.writing-stat-row {
  display: flex;
  justify-content: space-around;
}

.writing-stat-item {
  display: flex;
  align-items: center;
  gap: 12px;
}

.stat-icon {
  font-size: 28px;
  padding: 10px;
  border-radius: 12px;
  background: #f7f8fa;
}

.stat-icon.primary {
  color: #667eea;
  background: rgba(102, 126, 234, 0.1);
}

.stat-icon.success {
  color: #07c160;
  background: rgba(7, 193, 96, 0.1);
}

.stat-icon.warning {
  color: #ff976a;
  background: rgba(255, 151, 106, 0.1);
}

.stat-info {
  display: flex;
  flex-direction: column;
}

.stat-num {
  font-size: 20px;
  font-weight: 600;
  color: #323233;
}

.stat-text {
  font-size: 12px;
  color: #969799;
}

/* 类型分布 */
.type-distribution h4 {
  font-size: 14px;
  color: #646566;
  margin: 0 0 12px 0;
}

.type-bars {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.type-bar-item {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.type-bar-header {
  display: flex;
  justify-content: space-between;
  font-size: 13px;
}

.type-name {
  color: #323233;
}

.type-count {
  color: #969799;
}

.type-bar-track {
  height: 8px;
  background: #f2f3f5;
  border-radius: 4px;
  overflow: hidden;
}

.type-bar-fill {
  height: 100%;
  border-radius: 4px;
  transition: width 0.3s ease;
}

/* 词汇统计 */
.vocabulary-stats {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.mastery-ring {
  display: flex;
  justify-content: center;
  padding: 10px 0;
}

.ring-content {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.ring-value {
  font-size: 24px;
  font-weight: 700;
  color: #323233;
}

.ring-label {
  font-size: 12px;
  color: #969799;
}

.vocab-status-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
}

.vocab-status-item {
  text-align: center;
  padding: 12px 8px;
  background: #f7f8fa;
  border-radius: 12px;
}

.status-value {
  font-size: 20px;
  font-weight: 600;
  margin-bottom: 4px;
}

.status-value.total { color: #323233; }
.status-value.mastered { color: #07c160; }
.status-value.learning { color: #ff976a; }
.status-value.new { color: #1989fa; }

.status-label {
  font-size: 11px;
  color: #969799;
}

.vocab-type-row {
  display: flex;
  justify-content: center;
  gap: 24px;
}

.vocab-type-item {
  display: flex;
  align-items: center;
  gap: 8px;
}

.type-num {
  font-size: 16px;
  font-weight: 600;
  color: #323233;
}

/* 准确率 */
.accuracy-section {
  padding: 16px;
  background: #f7f8fa;
  border-radius: 12px;
}

.accuracy-header {
  display: flex;
  justify-content: space-between;
  margin-bottom: 12px;
  font-size: 14px;
}

.accuracy-value {
  font-weight: 600;
  color: #667eea;
}

.accuracy-detail {
  display: flex;
  justify-content: space-between;
  margin-top: 8px;
  font-size: 12px;
  color: #969799;
}

/* 徽章 */
.badge-count {
  font-size: 13px;
  color: #969799;
}

.badges-grid {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 12px;
}

.badge-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 12px 4px;
  border-radius: 12px;
  background: #f7f8fa;
  cursor: pointer;
  transition: all 0.3s ease;
}

.badge-item:active {
  transform: scale(0.95);
}

.badge-item.locked {
  opacity: 0.5;
}

.badge-item.locked .badge-icon {
  filter: grayscale(100%);
}

.badge-icon {
  font-size: 28px;
  margin-bottom: 6px;
}

.badge-name {
  font-size: 10px;
  color: #323233;
  text-align: center;
  line-height: 1.2;
}

.badge-progress {
  font-size: 9px;
  color: #969799;
  margin-top: 2px;
}

/* 日历 */
.calendar-month {
  font-size: 14px;
  color: #646566;
}

.calendar-grid {
  display: flex;
  flex-direction: column;
}

.calendar-header {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  text-align: center;
  font-size: 12px;
  color: #969799;
  padding-bottom: 8px;
  border-bottom: 1px solid #f2f3f5;
  margin-bottom: 8px;
}

.calendar-days {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 4px;
}

.calendar-day {
  aspect-ratio: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  border-radius: 8px;
  position: relative;
  font-size: 13px;
  color: #323233;
}

.calendar-day.other-month {
  color: #c8c9cc;
}

.calendar-day.is-today {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
}

.calendar-day.has-practice:not(.is-today) {
  background: rgba(102, 126, 234, 0.1);
}

.day-number {
  font-weight: 500;
}

.practice-dot {
  position: absolute;
  bottom: 4px;
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: #667eea;
}

.calendar-day.is-today .practice-dot {
  background: white;
}

/* 徽章详情弹窗 */
.badge-detail {
  text-align: center;
}

.badge-detail-icon {
  font-size: 64px;
  margin-bottom: 16px;
}

.badge-detail-icon.locked {
  filter: grayscale(100%);
  opacity: 0.5;
}

.badge-detail h3 {
  font-size: 20px;
  font-weight: 600;
  color: #323233;
  margin: 0 0 8px 0;
}

.badge-desc {
  font-size: 14px;
  color: #646566;
  margin: 0 0 16px 0;
}

.badge-requirement {
  padding: 16px;
  background: #f7f8fa;
  border-radius: 12px;
}

.badge-requirement p {
  margin: 8px 0 0 0;
  font-size: 13px;
  color: #969799;
}

.badge-unlocked-time {
  font-size: 13px;
  color: #07c160;
}
</style>
