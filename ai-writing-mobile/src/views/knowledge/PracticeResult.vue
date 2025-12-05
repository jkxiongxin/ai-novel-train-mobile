<template>
  <div class="practice-result-page page-container">
    <van-nav-bar
      title="评审结果"
      left-arrow
      @click-left="router.back()"
      fixed
      placeholder
    />

    <div v-if="record && evaluation" class="result-content">
      <!-- 分数展示 -->
      <div class="score-card">
        <div class="score-circle" :class="scoreClass">
          <div class="score-value">{{ evaluation.totalScore }}</div>
          <div class="score-label">分</div>
        </div>
        <div class="score-info">
          <div class="grade-badge" :class="scoreClass">
            {{ evaluation.grade || getGrade(evaluation.totalScore) }}级
          </div>
          <div class="pass-status" :class="{ passed: evaluation.passed }">
            {{ evaluation.passed ? '✓ 及格' : '✗ 未及格' }}
          </div>
        </div>
        <div class="knowledge-info">
          <div class="knowledge-name">{{ knowledge?.name }}</div>
          <div class="question-title">{{ question?.title }}</div>
        </div>
      </div>

      <!-- 维度评分 -->
      <div class="section">
        <div class="section-title">
          <van-icon name="chart-trending-o" />
          <span>各维度评分</span>
        </div>
        <div class="dimensions-card">
          <div 
            v-for="(dim, key) in dimensions" 
            :key="key"
            class="dimension-item"
          >
            <div class="dim-header">
              <span class="dim-name">{{ dim.name }}</span>
              <span class="dim-score" :class="getScoreClass(dim.score)">
                {{ dim.score }}/20
              </span>
            </div>
            <van-progress 
              :percentage="dim.score * 5" 
              :color="getScoreColor(dim.score)"
              stroke-width="6"
              :show-pivot="false"
            />
            <div class="dim-comment">{{ dim.comment }}</div>
          </div>
        </div>
      </div>

      <!-- 技巧分析 -->
      <div class="section" v-if="evaluation.techniqueAnalysis">
        <div class="section-title">
          <van-icon name="aim" />
          <span>技巧分析</span>
        </div>
        <div class="analysis-card">
          <div class="analysis-item" v-if="evaluation.techniqueAnalysis.understanding">
            <div class="analysis-label">理解程度</div>
            <div class="analysis-text">{{ evaluation.techniqueAnalysis.understanding }}</div>
          </div>
          <div class="analysis-item" v-if="evaluation.techniqueAnalysis.application">
            <div class="analysis-label">运用情况</div>
            <div class="analysis-text">{{ evaluation.techniqueAnalysis.application }}</div>
          </div>
          <div class="analysis-item" v-if="evaluation.techniqueAnalysis.suggestions?.length">
            <div class="analysis-label">改进建议</div>
            <ul class="suggestion-list">
              <li v-for="(sug, i) in evaluation.techniqueAnalysis.suggestions" :key="i">
                {{ sug }}
              </li>
            </ul>
          </div>
        </div>
      </div>

      <!-- 亮点 -->
      <div class="section" v-if="evaluation.highlights?.length">
        <div class="section-title highlight">
          <van-icon name="like-o" />
          <span>亮点表现</span>
        </div>
        <div class="highlights-card">
          <div 
            v-for="(highlight, index) in evaluation.highlights" 
            :key="index"
            class="highlight-item"
          >
            <van-icon name="star" color="#ffc107" />
            <span>{{ highlight }}</span>
          </div>
        </div>
      </div>

      <!-- 需要改进 -->
      <div class="section" v-if="evaluation.improvements?.length">
        <div class="section-title improvement">
          <van-icon name="warning-o" />
          <span>需要改进</span>
        </div>
        <div class="improvements-card">
          <div 
            v-for="(item, index) in evaluation.improvements" 
            :key="index"
            class="improvement-item"
          >
            <div class="imp-issue">
              <van-icon name="info-o" color="#ee0a24" />
              <span>{{ item.issue }}</span>
            </div>
            <div class="imp-suggestion" v-if="item.suggestion">
              <van-icon name="bulb-o" color="#1989fa" />
              <span>{{ item.suggestion }}</span>
            </div>
            <div class="imp-example" v-if="item.example">
              <div class="example-label">修改示例</div>
              <div class="example-content">{{ item.example }}</div>
            </div>
          </div>
        </div>
      </div>

      <!-- 总体评价 -->
      <div class="section" v-if="evaluation.overallComment">
        <div class="section-title">
          <van-icon name="comment-o" />
          <span>总体评价</span>
        </div>
        <div class="comment-card">
          {{ evaluation.overallComment }}
        </div>
      </div>

      <!-- 下一步建议 -->
      <div class="section" v-if="evaluation.nextStepSuggestion">
        <div class="section-title">
          <van-icon name="guide-o" />
          <span>下一步建议</span>
        </div>
        <div class="suggestion-card">
          {{ evaluation.nextStepSuggestion }}
        </div>
      </div>

      <!-- 练习内容 -->
      <div class="section">
        <div class="section-title">
          <van-icon name="description" />
          <span>我的作品</span>
          <span class="word-info">{{ record.wordCount }}字 · {{ formatTime(record.timeSpent) }}</span>
        </div>
        <div class="content-card">
          <van-collapse v-model="contentExpanded">
            <van-collapse-item name="content" title="查看内容">
              <div class="practice-content">{{ record.content }}</div>
            </van-collapse-item>
          </van-collapse>
        </div>
      </div>
    </div>

    <!-- 底部操作栏 -->
    <div class="bottom-bar">
      <van-button 
        plain 
        type="primary"
        @click="goBack"
      >
        返回知识点
      </van-button>
      <van-button 
        type="primary"
        @click="practiceAgain"
      >
        再练一次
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

const contentExpanded = ref([])

// 练习记录
const record = computed(() => {
  return knowledgeStore.getPracticeRecord(route.params.id)
})

// 评审结果
const evaluation = computed(() => {
  return record.value?.evaluation
})

// 知识点
const knowledge = computed(() => {
  if (!record.value) return null
  return knowledgeStore.getKnowledgeById(record.value.knowledgeId)
})

// 题目
const question = computed(() => {
  if (!record.value) return null
  const questions = knowledgeStore.getKnowledgeQuestions(record.value.knowledgeId)
  return questions.find(q => q.id === record.value.questionId)
})

// 分数等级样式
const scoreClass = computed(() => {
  const score = evaluation.value?.totalScore || 0
  if (score >= 90) return 'excellent'
  if (score >= 80) return 'good'
  if (score >= 60) return 'passed'
  return 'failed'
})

// 维度数据
const dimensions = computed(() => {
  if (!evaluation.value?.dimensions) return {}
  
  const names = {
    technique: '技巧掌握',
    completion: '完成度',
    writing: '文笔表现',
    creativity: '创意表现',
    overall: '整体效果'
  }
  
  const result = {}
  for (const [key, value] of Object.entries(evaluation.value.dimensions)) {
    result[key] = {
      name: names[key] || key,
      score: value.score,
      comment: value.comment
    }
  }
  return result
})

// 获取等级
const getGrade = (score) => {
  if (score >= 90) return 'S'
  if (score >= 80) return 'A'
  if (score >= 70) return 'B'
  if (score >= 60) return 'C'
  return 'D'
}

// 获取分数样式
const getScoreClass = (score) => {
  if (score >= 18) return 'excellent'
  if (score >= 16) return 'good'
  if (score >= 12) return 'passed'
  return 'failed'
}

// 获取分数颜色
const getScoreColor = (score) => {
  if (score >= 18) return '#07c160'
  if (score >= 16) return '#1989fa'
  if (score >= 12) return '#ff976a'
  return '#ee0a24'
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

// 返回知识点
const goBack = () => {
  router.push(`/knowledge/detail/${record.value?.knowledgeId}`)
}

// 再练一次
const practiceAgain = () => {
  router.push(`/knowledge/practice-select/${record.value?.knowledgeId}`)
}

// 初始化
onMounted(async () => {
  await knowledgeStore.loadData()
  
  if (!record.value) {
    showToast('记录不存在')
    router.back()
  }
})
</script>

<style scoped>
.practice-result-page {
  min-height: 100vh;
  background: #f7f8fa;
  padding-bottom: calc(80px + env(safe-area-inset-bottom));
}

.score-card {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 24px;
  color: #fff;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
}

.score-circle {
  width: 120px;
  height: 120px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.2);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  border: 4px solid rgba(255, 255, 255, 0.5);
}

.score-circle.excellent {
  border-color: #07c160;
  background: rgba(7, 193, 96, 0.3);
}

.score-circle.good {
  border-color: #1989fa;
  background: rgba(25, 137, 250, 0.3);
}

.score-circle.passed {
  border-color: #ff976a;
  background: rgba(255, 151, 106, 0.3);
}

.score-circle.failed {
  border-color: #ee0a24;
  background: rgba(238, 10, 36, 0.3);
}

.score-value {
  font-size: 48px;
  font-weight: 700;
  line-height: 1;
}

.score-label {
  font-size: 14px;
  opacity: 0.8;
}

.score-info {
  display: flex;
  align-items: center;
  gap: 16px;
}

.grade-badge {
  padding: 6px 16px;
  border-radius: 20px;
  font-size: 16px;
  font-weight: 700;
  background: rgba(255, 255, 255, 0.2);
}

.grade-badge.excellent {
  background: #07c160;
}

.grade-badge.good {
  background: #1989fa;
}

.grade-badge.passed {
  background: #ff976a;
}

.grade-badge.failed {
  background: #ee0a24;
}

.pass-status {
  font-size: 14px;
  color: rgba(255, 255, 255, 0.8);
}

.pass-status.passed {
  color: #90ee90;
}

.knowledge-info {
  text-align: center;
}

.knowledge-name {
  font-size: 16px;
  font-weight: 600;
}

.question-title {
  font-size: 13px;
  opacity: 0.8;
  margin-top: 4px;
}

.section {
  margin: 16px;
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

.section-title.highlight {
  color: #07c160;
}

.section-title.improvement {
  color: #ee0a24;
}

.section-title .word-info {
  font-size: 12px;
  font-weight: normal;
  color: #969799;
  margin-left: auto;
}

.dimensions-card {
  background: #fff;
  border-radius: 12px;
  padding: 16px;
}

.dimension-item {
  padding: 12px 0;
  border-bottom: 1px solid #f2f3f5;
}

.dimension-item:last-child {
  border-bottom: none;
}

.dim-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.dim-name {
  font-size: 14px;
  font-weight: 500;
  color: #323233;
}

.dim-score {
  font-size: 14px;
  font-weight: 600;
}

.dim-score.excellent {
  color: #07c160;
}

.dim-score.good {
  color: #1989fa;
}

.dim-score.passed {
  color: #ff976a;
}

.dim-score.failed {
  color: #ee0a24;
}

.dim-comment {
  font-size: 13px;
  color: #646566;
  line-height: 1.5;
  margin-top: 8px;
}

.analysis-card,
.highlights-card,
.improvements-card,
.comment-card,
.suggestion-card,
.content-card {
  background: #fff;
  border-radius: 12px;
  padding: 16px;
}

.analysis-item {
  margin-bottom: 16px;
}

.analysis-item:last-child {
  margin-bottom: 0;
}

.analysis-label {
  font-size: 13px;
  font-weight: 500;
  color: #323233;
  margin-bottom: 6px;
}

.analysis-text {
  font-size: 14px;
  color: #646566;
  line-height: 1.6;
}

.suggestion-list {
  margin: 0;
  padding-left: 20px;
  font-size: 14px;
  color: #646566;
  line-height: 1.6;
}

.highlight-item {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 10px 0;
  font-size: 14px;
  color: #323233;
  line-height: 1.5;
  border-bottom: 1px solid #f2f3f5;
}

.highlight-item:last-child {
  border-bottom: none;
}

.improvement-item {
  padding: 12px 0;
  border-bottom: 1px solid #f2f3f5;
}

.improvement-item:last-child {
  border-bottom: none;
}

.imp-issue,
.imp-suggestion {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  font-size: 14px;
  line-height: 1.5;
  margin-bottom: 8px;
}

.imp-issue {
  color: #323233;
}

.imp-suggestion {
  color: #1989fa;
}

.imp-example {
  background: #f7f8fa;
  border-radius: 8px;
  padding: 10px;
  margin-top: 8px;
}

.example-label {
  font-size: 12px;
  color: #969799;
  margin-bottom: 4px;
}

.example-content {
  font-size: 13px;
  color: #323233;
  line-height: 1.6;
}

.comment-card,
.suggestion-card {
  font-size: 14px;
  color: #323233;
  line-height: 1.8;
}

.practice-content {
  font-size: 14px;
  color: #323233;
  line-height: 1.8;
  white-space: pre-wrap;
}

.bottom-bar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  display: flex;
  gap: 12px;
  padding: 12px 16px;
  padding-bottom: calc(12px + env(safe-area-inset-bottom));
  background: #fff;
  box-shadow: 0 -2px 12px rgba(0, 0, 0, 0.05);
  z-index: 100;
}

.bottom-bar .van-button {
  flex: 1;
  height: 44px;
}
</style>
