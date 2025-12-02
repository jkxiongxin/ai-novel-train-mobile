<template>
  <div class="history-page">
    <van-nav-bar
      title="练习历史"
      left-arrow
      @click-left="onClickLeft"
      fixed
      placeholder
      safe-area-inset-top
    >
      <template #right>
        <van-icon v-if="history.length > 0" name="delete-o" size="20" @click="showClearConfirm" />
      </template>
    </van-nav-bar>

    <div class="history-content">
      <!-- 统计概览 -->
      <div v-if="history.length > 0" class="stats-overview">
        <div class="stat-card">
          <div class="stat-value">{{ history.length }}</div>
          <div class="stat-label">总练习次数</div>
        </div>
        <div class="stat-card">
          <div class="stat-value">{{ totalWords }}</div>
          <div class="stat-label">累计字数</div>
        </div>
        <div class="stat-card">
          <div class="stat-value">{{ averageScore || '-' }}</div>
          <div class="stat-label">平均分数</div>
        </div>
      </div>

      <!-- 筛选标签 -->
      <van-tabs v-model:active="activeTab" shrink sticky offset-top="46">
        <van-tab title="全部" name="all" />
        <van-tab title="随心练习" name="freewrite" />
        <van-tab title="命题写作" name="topic_writing" />
      </van-tabs>

      <!-- 历史列表 -->
      <div class="history-list" v-if="filteredHistory.length > 0">
        <van-swipe-cell v-for="item in filteredHistory" :key="item.id">
          <div class="history-card" @click="viewDetail(item)">
            <div class="card-header">
              <van-tag :type="item.type === 'freewrite' ? 'primary' : 'success'" size="small">
                {{ item.typeName }}
              </van-tag>
              <span class="card-time">{{ formatDate(item.createdAt) }}</span>
            </div>
            
            <h3 class="card-title">{{ item.title }}</h3>
            
            <p class="card-preview">{{ item.content?.slice(0, 80) }}...</p>
            
            <div class="card-footer">
              <div class="footer-left">
                <span class="meta-item">
                  <van-icon name="edit" /> {{ item.wordCount }} 字
                </span>
                <span class="meta-item">
                  <van-icon name="clock-o" /> {{ formatTime(item.timeSpent) }}
                </span>
              </div>
              <div class="footer-right">
                <van-tag
                  v-if="item.status === 'reviewed'"
                  :type="getScoreType(item.score)"
                  round
                >
                  {{ item.score }} 分
                </van-tag>
                <van-tag v-else plain round>待评审</van-tag>
              </div>
            </div>
          </div>
          
          <template #right>
            <van-button
              square
              type="danger"
              text="删除"
              style="height: 100%"
              @click="deleteItem(item.id)"
            />
          </template>
        </van-swipe-cell>
      </div>

      <!-- 空状态 -->
      <van-empty
        v-else
        :image="activeTab === 'all' ? 'default' : 'search'"
        :description="activeTab === 'all' ? '暂无练习记录' : '暂无该类型的练习'"
      >
        <van-button v-if="activeTab === 'all'" type="primary" round @click="goToPractice">
          开始练习
        </van-button>
      </van-empty>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { showToast, showSuccessToast, showConfirmDialog } from 'vant'
import { Preferences } from '@capacitor/preferences'

const router = useRouter()

// 数据
const history = ref([])
const activeTab = ref('all')

// 计算属性
const filteredHistory = computed(() => {
  if (activeTab.value === 'all') {
    return history.value
  }
  return history.value.filter(item => item.type === activeTab.value)
})

const totalWords = computed(() => {
  return history.value.reduce((sum, item) => sum + (item.wordCount || 0), 0)
})

const averageScore = computed(() => {
  const reviewed = history.value.filter(item => item.score)
  if (reviewed.length === 0) return null
  const sum = reviewed.reduce((acc, item) => acc + item.score, 0)
  return Math.round(sum / reviewed.length)
})

// 返回
const onClickLeft = () => {
  router.back()
}

// 加载历史
const loadHistory = async () => {
  try {
    const { value } = await Preferences.get({ key: 'practice_history' })
    if (value) {
      history.value = JSON.parse(value)
    }
  } catch (error) {
    console.error('加载历史失败:', error)
    showToast('加载失败')
  }
}

// 格式化日期
const formatDate = (dateStr) => {
  const date = new Date(dateStr)
  const now = new Date()
  const diff = now - date

  if (diff < 60000) return '刚刚'
  if (diff < 3600000) return `${Math.floor(diff / 60000)} 分钟前`
  if (diff < 86400000) return `${Math.floor(diff / 3600000)} 小时前`
  if (diff < 604800000) return `${Math.floor(diff / 86400000)} 天前`

  return date.toLocaleDateString('zh-CN', {
    month: 'short',
    day: 'numeric'
  })
}

// 格式化时间
const formatTime = (seconds) => {
  if (!seconds) return '0分钟'
  const m = Math.floor(seconds / 60)
  if (m < 60) return `${m}分钟`
  const h = Math.floor(m / 60)
  return `${h}小时${m % 60}分钟`
}

// 获取分数类型
const getScoreType = (score) => {
  if (score >= 90) return 'success'
  if (score >= 80) return 'primary'
  if (score >= 60) return 'warning'
  return 'danger'
}

// 查看详情
const viewDetail = (item) => {
  if (item.status === 'reviewed') {
    // 已评审，查看评审结果
    router.push({
      name: 'Evaluation',
      params: { id: item.id }
    })
  } else {
    // 未评审，进入评审
    router.push({
      name: 'Evaluation',
      params: { id: item.id }
    })
  }
}

// 删除项目
const deleteItem = async (id) => {
  try {
    await showConfirmDialog({
      title: '确认删除',
      message: '删除后无法恢复，确定要删除这条记录吗？'
    })

    history.value = history.value.filter(item => item.id !== id)
    await Preferences.set({
      key: 'practice_history',
      value: JSON.stringify(history.value)
    })

    // 同时删除对应的评审结果
    await Preferences.remove({ key: `evaluation_${id}` })

    showToast('已删除')
  } catch {
    // 用户取消
  }
}

// 清空所有
const showClearConfirm = async () => {
  try {
    await showConfirmDialog({
      title: '清空历史',
      message: '确定要清空所有练习历史吗？此操作不可恢复。'
    })

    // 删除所有评审结果
    for (const item of history.value) {
      await Preferences.remove({ key: `evaluation_${item.id}` })
    }

    history.value = []
    await Preferences.set({
      key: 'practice_history',
      value: JSON.stringify([])
    })

    showSuccessToast('已清空')
  } catch {
    // 用户取消
  }
}

// 开始练习
const goToPractice = () => {
  router.push('/practice')
}

onMounted(() => {
  loadHistory()
})
</script>

<style scoped>
.history-page {
  min-height: 100vh;
  background-color: #f7f8fa;
  padding-bottom: env(safe-area-inset-bottom);
}

.history-page :deep(.van-nav-bar) {
  padding-top: env(safe-area-inset-top);
}

.history-content {
  padding-bottom: 20px;
}

/* 统计概览 */
.stats-overview {
  display: flex;
  gap: 12px;
  padding: 16px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.stat-card {
  flex: 1;
  background: rgba(255, 255, 255, 0.15);
  border-radius: 12px;
  padding: 16px;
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

/* 历史列表 */
.history-list {
  padding: 16px;
}

.history-card {
  background: white;
  border-radius: 12px;
  padding: 16px;
  margin-bottom: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}

.card-time {
  font-size: 12px;
  color: #969799;
}

.card-title {
  font-size: 16px;
  font-weight: 600;
  color: #323233;
  margin: 0 0 8px;
  line-height: 1.4;
}

.card-preview {
  font-size: 14px;
  color: #646566;
  line-height: 1.5;
  margin: 0 0 12px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.card-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.footer-left {
  display: flex;
  gap: 16px;
}

.meta-item {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: #969799;
}

.footer-right .van-tag {
  font-weight: 600;
}
</style>
