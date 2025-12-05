<template>
  <div class="knowledge-detail-page page-container">
    <van-nav-bar
      :title="knowledge?.name || '知识点详情'"
      left-arrow
      @click-left="router.back()"
      fixed
      placeholder
    />

    <div v-if="knowledge" class="detail-content">
      <!-- 头部信息 -->
      <div class="header-card">
        <div class="header-top">
          <van-tag :type="getCategoryTagType(knowledge.category)" size="medium">
            {{ knowledge.category }}
          </van-tag>
          <div class="difficulty-stars">
            <van-icon 
              v-for="i in 5" 
              :key="i" 
              :name="i <= knowledge.difficulty ? 'star' : 'star-o'"
              :color="i <= knowledge.difficulty ? '#ffc107' : '#ddd'"
              size="16"
            />
          </div>
        </div>
        <h1 class="title">{{ knowledge.name }}</h1>
        <p class="description">{{ knowledge.description }}</p>
        
        <!-- 学习进度 -->
        <div class="progress-section">
          <div class="progress-header">
            <span>学习进度</span>
            <span class="score">最高分：{{ bestScore }}分</span>
          </div>
          <van-progress 
            :percentage="Math.min(bestScore, 100)" 
            :pivot-text="bestScore >= 60 ? '已及格' : '未及格'"
            :color="bestScore >= 80 ? '#07c160' : bestScore >= 60 ? '#1989fa' : '#ee0a24'"
            stroke-width="8"
          />
        </div>
      </div>

      <!-- Tab 切换 -->
      <van-tabs v-model:active="activeTab" sticky offset-top="46px" animated>
        <!-- 详情 Tab -->
        <van-tab title="详情" name="detail">
          <div class="tab-content">
            <!-- 详细说明 -->
            <div class="section">
              <div class="section-title">
                <van-icon name="description" />
                <span>详细说明</span>
              </div>
              <div class="section-content details-text">
                {{ knowledge.details }}
              </div>
            </div>

            <!-- 要点 -->
            <div class="section" v-if="knowledge.keyPoints?.length">
              <div class="section-title">
                <van-icon name="todo-list-o" />
                <span>核心要点</span>
              </div>
              <div class="section-content">
                <ul class="key-points">
                  <li v-for="(point, index) in knowledge.keyPoints" :key="index">
                    <van-icon name="checked" color="#07c160" />
                    {{ point }}
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </van-tab>

        <!-- 示例 Tab -->
        <van-tab title="示例" name="examples">
          <div class="tab-content">
            <!-- 正确示例 -->
            <div class="section" v-if="knowledge.examples?.length">
              <div class="section-title success">
                <van-icon name="like-o" />
                <span>正确示例</span>
              </div>
              <div class="section-content">
                <div 
                  v-for="(example, index) in knowledge.examples" 
                  :key="index" 
                  class="example-card success"
                >
                  <div class="example-title">{{ example.title }}</div>
                  <div class="example-content">{{ example.content }}</div>
                  <div class="example-analysis">
                    <van-icon name="bulb-o" />
                    <span>{{ example.analysis }}</span>
                  </div>
                </div>
              </div>
            </div>

            <!-- 错误示例 -->
            <div class="section" v-if="knowledge.badExamples?.length">
              <div class="section-title danger">
                <van-icon name="warning-o" />
                <span>错误示例</span>
              </div>
              <div class="section-content">
                <div 
                  v-for="(example, index) in knowledge.badExamples" 
                  :key="index" 
                  class="example-card danger"
                >
                  <div class="example-title">{{ example.title }}</div>
                  <div class="example-content">{{ example.content }}</div>
                  <div class="example-problem">
                    <van-icon name="info-o" />
                    <span>问题：{{ example.problem }}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </van-tab>

        <!-- 练习 Tab -->
        <van-tab title="练习" name="practice">
          <div class="tab-content">
            <!-- 练习记录 -->
            <div class="section">
              <div class="section-title">
                <van-icon name="records" />
                <span>练习记录</span>
                <span class="record-count">{{ practiceRecords.length }}次</span>
              </div>
              <div class="section-content">
                <van-empty v-if="practiceRecords.length === 0" description="还没有练习记录" />
                <div v-else class="record-list">
                  <div 
                    v-for="record in practiceRecords" 
                    :key="record.id" 
                    class="record-card"
                    @click="handleRecordClick(record)"
                  >
                    <div class="record-main">
                      <div class="record-title">
                        {{ getQuestionTitle(record.questionId) }}
                      </div>
                      <div class="record-meta">
                        <span>{{ record.wordCount }}字</span>
                        <span>{{ formatTime(record.timeSpent) }}</span>
                        <span>{{ formatDate(record.createdAt) }}</span>
                      </div>
                    </div>
                    <div class="record-status">
                      <van-tag v-if="record.status === 'draft'" type="warning">草稿</van-tag>
                      <van-tag v-else-if="record.status === 'submitted'" type="primary">审核中</van-tag>
                      <template v-else-if="record.status === 'reviewed'">
                        <div class="score-badge" :class="getScoreClass(record.score)">
                          {{ record.score }}分
                        </div>
                      </template>
                    </div>
                    <van-icon name="arrow" class="record-arrow" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </van-tab>

        <!-- 题库 Tab -->
        <van-tab title="题库" name="questions">
          <div class="tab-content">
            <div class="section">
              <div class="section-title">
                <van-icon name="orders-o" />
                <span>题目列表</span>
                <span class="record-count">{{ questions.length }}题</span>
              </div>
              <div class="section-content">
                <van-empty v-if="questions.length === 0" description="暂无题目，去练习时可以AI生成" />
                <div v-else class="question-list">
                  <div 
                    v-for="question in questions" 
                    :key="question.id" 
                    class="question-card"
                    @click="selectQuestion(question)"
                  >
                    <div class="question-main">
                      <div class="question-title">{{ question.title }}</div>
                      <div class="question-desc">{{ question.description }}</div>
                      <div class="question-meta">
                        <van-tag :type="getDifficultyTagType(question.difficulty)" size="mini">
                          {{ getDifficultyLabel(question.difficulty) }}
                        </van-tag>
                        <span>{{ question.wordCountRange?.min }}-{{ question.wordCountRange?.max }}字</span>
                        <span v-if="question.source === 'ai'">
                          <van-icon name="smile-o" /> AI生成
                        </span>
                      </div>
                    </div>
                    <van-icon name="arrow" class="question-arrow" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </van-tab>
      </van-tabs>
    </div>

    <!-- 底部操作栏 -->
    <div class="bottom-bar">
      <van-button 
        type="primary" 
        block 
        round
        size="large"
        @click="startPractice"
      >
        <van-icon name="edit" />
        开始练习
      </van-button>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useKnowledgeStore } from '@/stores/knowledge'
import { showToast } from 'vant'

const router = useRouter()
const route = useRoute()
const knowledgeStore = useKnowledgeStore()

const activeTab = ref('detail')

// 获取知识点
const knowledge = computed(() => {
  return knowledgeStore.getKnowledgeById(route.params.id)
})

// 最高分
const bestScore = computed(() => {
  return knowledgeStore.getBestScore(route.params.id)
})

// 练习记录
const practiceRecords = computed(() => {
  return knowledgeStore.getKnowledgePracticeRecords(route.params.id)
})

// 题目列表
const questions = computed(() => {
  return knowledgeStore.getKnowledgeQuestions(route.params.id)
})

// 获取分类标签类型
const getCategoryTagType = (category) => {
  switch (category) {
    case '基础技巧': return 'success'
    case '进阶技巧': return 'primary'
    case '高级技巧': return 'danger'
    default: return 'default'
  }
}

// 获取难度标签
const getDifficultyLabel = (difficulty) => {
  switch (difficulty) {
    case 'easy': return '简单'
    case 'medium': return '中等'
    case 'hard': return '困难'
    default: return difficulty
  }
}

// 获取难度标签类型
const getDifficultyTagType = (difficulty) => {
  switch (difficulty) {
    case 'easy': return 'success'
    case 'medium': return 'warning'
    case 'hard': return 'danger'
    default: return 'default'
  }
}

// 获取题目标题
const getQuestionTitle = (questionId) => {
  const question = questions.value.find(q => q.id === questionId)
  return question?.title || '未知题目'
}

// 格式化时间
const formatTime = (seconds) => {
  if (!seconds) return '0分钟'
  const minutes = Math.floor(seconds / 60)
  const secs = seconds % 60
  if (minutes > 0) {
    return secs > 0 ? `${minutes}分${secs}秒` : `${minutes}分钟`
  }
  return `${secs}秒`
}

// 格式化日期
const formatDate = (timestamp) => {
  if (!timestamp) return ''
  const date = new Date(timestamp)
  const now = new Date()
  const diff = now - date
  
  if (diff < 60000) return '刚刚'
  if (diff < 3600000) return `${Math.floor(diff / 60000)}分钟前`
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}小时前`
  if (diff < 604800000) return `${Math.floor(diff / 86400000)}天前`
  
  return `${date.getMonth() + 1}/${date.getDate()}`
}

// 获取分数样式类
const getScoreClass = (score) => {
  if (score >= 80) return 'excellent'
  if (score >= 60) return 'passed'
  return 'failed'
}

// 处理记录点击
const handleRecordClick = (record) => {
  if (record.status === 'draft') {
    // 继续练习
    router.push(`/knowledge/practice/${record.knowledgeId}?recordId=${record.id}`)
  } else if (record.status === 'reviewed') {
    // 查看结果
    router.push(`/knowledge/result/${record.id}`)
  }
}

// 选择题目练习
const selectQuestion = (question) => {
  router.push(`/knowledge/practice/${knowledge.value.id}?questionId=${question.id}`)
}

// 开始练习
const startPractice = () => {
  router.push(`/knowledge/practice-select/${knowledge.value.id}`)
}

// 初始化
onMounted(async () => {
  await knowledgeStore.loadData()
  
  if (!knowledge.value) {
    showToast('知识点不存在')
    router.back()
  }
})
</script>

<style scoped>
.knowledge-detail-page {
  min-height: 100vh;
  background: #f7f8fa;
  /* 留出底部固定操作栏和安全区空间，避免被遮挡 */
  padding-bottom: calc(80px + env(safe-area-inset-bottom));
}

.header-card {
  padding: 20px 16px;
  background: #fff;
  margin-bottom: 12px;
}

.header-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.difficulty-stars {
  display: flex;
  gap: 2px;
}

.title {
  font-size: 22px;
  font-weight: 700;
  color: #323233;
  margin: 0 0 8px;
}

.description {
  font-size: 14px;
  color: #646566;
  line-height: 1.6;
  margin: 0 0 16px;
}

.progress-section {
  padding: 12px;
  background: #f7f8fa;
  border-radius: 8px;
}

.progress-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
  font-size: 13px;
  color: #646566;
}

.score {
  font-weight: 600;
  color: #323233;
}

.tab-content {
  padding: 16px;
}

.section {
  margin-bottom: 20px;
}

.section-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 16px;
  font-weight: 600;
  color: #323233;
  margin-bottom: 12px;
}

.section-title.success {
  color: #07c160;
}

.section-title.danger {
  color: #ee0a24;
}

.record-count {
  font-size: 12px;
  font-weight: normal;
  color: #969799;
  margin-left: auto;
}

.section-content {
  background: #fff;
  border-radius: 12px;
  padding: 16px;
}

.details-text {
  font-size: 14px;
  color: #323233;
  line-height: 1.8;
  white-space: pre-wrap;
}

.key-points {
  list-style: none;
  padding: 0;
  margin: 0;
}

.key-points li {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 8px 0;
  font-size: 14px;
  color: #323233;
  line-height: 1.5;
  border-bottom: 1px solid #f2f3f5;
}

.key-points li:last-child {
  border-bottom: none;
}

.example-card {
  padding: 16px;
  border-radius: 8px;
  margin-bottom: 12px;
}

.example-card:last-child {
  margin-bottom: 0;
}

.example-card.success {
  background: #f0fdf4;
  border: 1px solid #bbf7d0;
}

.example-card.danger {
  background: #fef2f2;
  border: 1px solid #fecaca;
}

.example-title {
  font-size: 15px;
  font-weight: 600;
  color: #323233;
  margin-bottom: 8px;
}

.example-content {
  font-size: 14px;
  color: #323233;
  line-height: 1.8;
  padding: 12px;
  background: rgba(255, 255, 255, 0.8);
  border-radius: 6px;
  margin-bottom: 8px;
  white-space: pre-wrap;
}

.example-analysis,
.example-problem {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  font-size: 13px;
  line-height: 1.5;
}

.example-analysis {
  color: #07c160;
}

.example-problem {
  color: #ee0a24;
}

.record-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.record-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  background: #f7f8fa;
  border-radius: 8px;
}

.record-main {
  flex: 1;
  min-width: 0;
}

.record-title {
  font-size: 14px;
  font-weight: 600;
  color: #323233;
  margin-bottom: 4px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.record-meta {
  display: flex;
  gap: 12px;
  font-size: 12px;
  color: #969799;
}

.record-status {
  flex-shrink: 0;
}

.score-badge {
  padding: 4px 10px;
  border-radius: 12px;
  font-size: 13px;
  font-weight: 600;
  color: #fff;
}

.score-badge.excellent {
  background: linear-gradient(135deg, #07c160, #10b981);
}

.score-badge.passed {
  background: linear-gradient(135deg, #1989fa, #3b82f6);
}

.score-badge.failed {
  background: linear-gradient(135deg, #ee0a24, #ef4444);
}

.record-arrow {
  color: #c8c9cc;
}

.question-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.question-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  background: #f7f8fa;
  border-radius: 8px;
}

.question-main {
  flex: 1;
  min-width: 0;
}

.question-title {
  font-size: 14px;
  font-weight: 600;
  color: #323233;
  margin-bottom: 4px;
}

.question-desc {
  font-size: 13px;
  color: #646566;
  line-height: 1.4;
  margin-bottom: 8px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.question-meta {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 12px;
  color: #969799;
}

.question-arrow {
  color: #c8c9cc;
}

.bottom-bar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  padding: 12px 16px;
  padding-bottom: calc(12px + env(safe-area-inset-bottom));
  background: #fff;
  box-shadow: 0 -2px 12px rgba(0, 0, 0, 0.05);
  z-index: 100;
}

.bottom-bar .van-button {
  height: 50px;
  font-size: 16px;
}
</style>
