<template>
  <div class="knowledge-page page-container">
    <van-nav-bar title="知识点学习" fixed placeholder>
      <template #right>
        <van-icon name="plus" size="22" @click="goToAdd" />
      </template>
    </van-nav-bar>

    <!-- 学习模式切换 -->
    <div class="mode-switcher">
      <div class="mode-card" :class="{ active: learningMode === 'browse' }" @click="switchMode('browse')">
        <van-icon name="browsing-history-o" size="24" />
        <div class="mode-info">
          <div class="mode-name">浏览模式</div>
          <div class="mode-desc">自由学习所有知识点</div>
        </div>
        <van-icon v-if="learningMode === 'browse'" name="success" class="mode-check" color="#07c160" />
      </div>
      <div class="mode-card" :class="{ active: learningMode === 'challenge' }" @click="switchMode('challenge')">
        <van-icon name="fire-o" size="24" />
        <div class="mode-info">
          <div class="mode-name">挑战模式</div>
          <div class="mode-desc">通关解锁，循序渐进</div>
        </div>
        <van-icon v-if="learningMode === 'challenge'" name="success" class="mode-check" color="#07c160" />
      </div>
    </div>

    <!-- 学习统计 -->
    <div class="stats-card">
      <div class="stat-item">
        <div class="stat-value">{{ knowledgeStore.stats.total }}</div>
        <div class="stat-label">知识点</div>
      </div>
      <div class="stat-item">
        <div class="stat-value">{{ knowledgeStore.stats.practiced }}</div>
        <div class="stat-label">已练习</div>
      </div>
      <div class="stat-item">
        <div class="stat-value">{{ knowledgeStore.stats.mastered }}</div>
        <div class="stat-label">已掌握</div>
      </div>
      <div class="stat-item">
        <div class="stat-value">{{ knowledgeStore.stats.totalPractices }}</div>
        <div class="stat-label">练习次数</div>
      </div>
    </div>

    <!-- 分类筛选 -->
    <div class="category-filter">
      <span 
        v-for="cat in categories" 
        :key="cat.key"
        :class="['filter-tag', { active: currentCategory === cat.key }]"
        @click="currentCategory = cat.key"
      >
        {{ cat.name }}
      </span>
    </div>

    <!-- 知识点卡片列表 -->
    <div class="knowledge-list">
      <van-empty v-if="filteredKnowledge.length === 0" description="暂无知识点" />
      
      <div 
        v-for="(knowledge, index) in filteredKnowledge" 
        :key="knowledge.id"
        class="knowledge-card"
        :class="{ locked: isLocked(knowledge) }"
        @click="goToDetail(knowledge)"
      >
        <!-- 序号 -->
        <div class="card-index" :class="getDifficultyClass(knowledge.difficulty)">
          {{ index + 1 }}
        </div>
        
        <!-- 内容 -->
        <div class="card-content">
          <div class="card-header">
            <h3 class="card-title">{{ knowledge.name }}</h3>
            <van-tag :type="getCategoryTagType(knowledge.category)" size="mini">
              {{ knowledge.category }}
            </van-tag>
          </div>
          <p class="card-desc">{{ knowledge.description }}</p>
          <div class="card-footer">
            <div class="card-stats">
              <span class="stat">
                <van-icon name="star-o" />
                难度 {{ knowledge.difficulty }}
              </span>
              <span class="stat" v-if="getBestScore(knowledge.id) > 0">
                <van-icon name="medal-o" />
                最高 {{ getBestScore(knowledge.id) }}分
              </span>
              <span class="stat">
                <van-icon name="notes-o" />
                {{ getPracticeCount(knowledge.id) }}次练习
              </span>
            </div>
            <van-icon v-if="isLocked(knowledge)" name="lock" class="lock-icon" />
            <van-icon v-else-if="getBestScore(knowledge.id) >= 80" name="success" class="success-icon" color="#07c160" />
          </div>
        </div>
        
        <!-- 进度指示器 -->
        <div class="progress-indicator" v-if="!isLocked(knowledge)">
          <div 
            class="progress-bar" 
            :style="{ width: getProgressWidth(knowledge.id) }"
            :class="getProgressClass(knowledge.id)"
          ></div>
        </div>
      </div>
    </div>

    <!-- 添加知识点浮动按钮 -->
    <div class="fab-button" @click="goToAdd">
      <van-icon name="plus" size="24" />
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useKnowledgeStore } from '@/stores/knowledge'
import { showToast, showConfirmDialog } from 'vant'

const router = useRouter()
const knowledgeStore = useKnowledgeStore()

// 学习模式
const learningMode = computed(() => knowledgeStore.learningMode)

// 分类
const categories = [
  { key: 'all', name: '全部' },
  { key: '基础技巧', name: '基础技巧' },
  { key: '进阶技巧', name: '进阶技巧' },
  { key: '高级技巧', name: '高级技巧' },
  { key: '用户添加', name: '我添加的' }
]

const currentCategory = ref('all')

// 筛选后的知识点
const filteredKnowledge = computed(() => {
  let list = knowledgeStore.availableKnowledge
  if (currentCategory.value !== 'all') {
    list = list.filter(k => k.category === currentCategory.value)
  }
  return list
})

// 判断是否锁定
const isLocked = (knowledge) => {
  return knowledgeStore.getKnowledgeStatus(knowledge.id) === 'locked'
}

// 获取最高分
const getBestScore = (knowledgeId) => {
  return knowledgeStore.getBestScore(knowledgeId)
}

// 获取练习次数
const getPracticeCount = (knowledgeId) => {
  return knowledgeStore.getKnowledgePracticeRecords(knowledgeId).length
}

// 获取进度宽度
const getProgressWidth = (knowledgeId) => {
  const score = getBestScore(knowledgeId)
  return `${Math.min(score, 100)}%`
}

// 获取进度样式类
const getProgressClass = (knowledgeId) => {
  const score = getBestScore(knowledgeId)
  if (score >= 80) return 'excellent'
  if (score >= 60) return 'passed'
  if (score > 0) return 'started'
  return ''
}

// 获取难度样式类
const getDifficultyClass = (difficulty) => {
  if (difficulty <= 2) return 'easy'
  if (difficulty <= 3) return 'medium'
  return 'hard'
}

// 获取分类标签类型
const getCategoryTagType = (category) => {
  switch (category) {
    case '基础技巧': return 'success'
    case '进阶技巧': return 'primary'
    case '高级技巧': return 'danger'
    default: return 'default'
  }
}

// 切换学习模式
const switchMode = async (mode) => {
  if (mode === 'challenge' && learningMode.value !== 'challenge') {
    await showConfirmDialog({
      title: '切换到挑战模式',
      message: '挑战模式下，你需要在每个知识点的练习中达到60分及格，才能解锁下一个知识点。确定切换吗？'
    })
  }
  await knowledgeStore.setLearningMode(mode)
  showToast(`已切换到${mode === 'browse' ? '浏览' : '挑战'}模式`)
}

// 跳转到详情页
const goToDetail = (knowledge) => {
  if (isLocked(knowledge)) {
    showToast('请先完成前面的知识点练习')
    return
  }
  router.push(`/knowledge/detail/${knowledge.id}`)
}

// 跳转到添加页
const goToAdd = () => {
  router.push('/knowledge/add')
}

// 初始化
onMounted(async () => {
  await knowledgeStore.loadData()
})
</script>

<style scoped>
.knowledge-page {
  padding-bottom: calc(80px + env(safe-area-inset-bottom));
}

.mode-switcher {
  display: flex;
  gap: 12px;
  padding: 16px;
  background: #fff;
}

.mode-card {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px;
  border-radius: 12px;
  background: #f7f8fa;
  border: 2px solid transparent;
  transition: all 0.3s;
}

.mode-card.active {
  background: #e8f5e9;
  border-color: #07c160;
}

.mode-info {
  flex: 1;
}

.mode-name {
  font-size: 14px;
  font-weight: 600;
  color: #323233;
}

.mode-desc {
  font-size: 11px;
  color: #969799;
  margin-top: 2px;
}

.mode-check {
  font-size: 20px;
}

.stats-card {
  display: flex;
  justify-content: space-around;
  padding: 20px 16px;
  margin: 0 16px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 12px;
  color: #fff;
}

.stat-item {
  text-align: center;
}

.stat-value {
  font-size: 24px;
  font-weight: 700;
}

.stat-label {
  font-size: 12px;
  opacity: 0.8;
  margin-top: 4px;
}

.category-filter {
  display: flex;
  gap: 8px;
  padding: 16px;
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
}

.category-filter::-webkit-scrollbar {
  display: none;
}

.filter-tag {
  flex-shrink: 0;
  padding: 6px 14px;
  border-radius: 16px;
  font-size: 13px;
  color: #646566;
  background: #f2f3f5;
  transition: all 0.3s;
}

.filter-tag.active {
  color: #fff;
  background: #1989fa;
}

.knowledge-list {
  padding: 0 16px;
}

.knowledge-card {
  display: flex;
  gap: 12px;
  padding: 16px;
  margin-bottom: 12px;
  background: #fff;
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
  position: relative;
  overflow: hidden;
  transition: all 0.3s;
}

.knowledge-card.locked {
  opacity: 0.6;
}

.knowledge-card:active {
  transform: scale(0.98);
}

.card-index {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  font-weight: 700;
  color: #fff;
  flex-shrink: 0;
}

.card-index.easy {
  background: linear-gradient(135deg, #67c23a, #95d475);
}

.card-index.medium {
  background: linear-gradient(135deg, #e6a23c, #f0c78a);
}

.card-index.hard {
  background: linear-gradient(135deg, #f56c6c, #fab6b6);
}

.card-content {
  flex: 1;
  min-width: 0;
}

.card-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 6px;
}

.card-title {
  font-size: 16px;
  font-weight: 600;
  color: #323233;
  margin: 0;
}

.card-desc {
  font-size: 13px;
  color: #969799;
  margin: 0 0 10px;
  line-height: 1.5;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.card-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.card-stats {
  display: flex;
  gap: 12px;
}

.card-stats .stat {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: #969799;
}

.lock-icon {
  font-size: 18px;
  color: #c8c9cc;
}

.success-icon {
  font-size: 18px;
}

.progress-indicator {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  height: 3px;
  background: #f2f3f5;
}

.progress-bar {
  height: 100%;
  border-radius: 2px;
  transition: width 0.3s;
}

.progress-bar.started {
  background: #909399;
}

.progress-bar.passed {
  background: #67c23a;
}

.progress-bar.excellent {
  background: linear-gradient(90deg, #67c23a, #07c160);
}

.fab-button {
  position: fixed;
  right: 20px;
  bottom: 100px;
  width: 56px;
  height: 56px;
  border-radius: 50%;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
  z-index: 100;
}

.fab-button:active {
  transform: scale(0.95);
}
</style>
