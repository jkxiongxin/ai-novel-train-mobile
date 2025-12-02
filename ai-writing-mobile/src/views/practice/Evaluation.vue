<template>
  <div class="evaluation-page">
    <van-nav-bar
      title="评审结果"
      left-arrow
      @click-left="onClickLeft"
      fixed
      placeholder
      safe-area-inset-top
    >
      <template #right>
        <van-icon
          v-if="evaluation"
          name="share-o"
          size="20"
          @click="shareResult"
        />
      </template>
    </van-nav-bar>

    <div class="evaluation-content">
      <!-- 加载中 -->
      <div v-if="loading" class="loading-container">
        <van-loading type="spinner" size="48" color="#1989fa" />
        <p class="loading-text">AI 正在评审您的作品...</p>
        <p class="loading-hint">{{ loadingHint }}</p>
      </div>

      <!-- 评审失败 -->
      <div v-else-if="error" class="error-container">
        <van-empty image="error" :description="error" />
        <van-button type="primary" @click="retryEvaluation">重新评审</van-button>
      </div>

      <!-- 评审结果 -->
      <template v-else-if="evaluation">
        <!-- 总分卡片 -->
        <div class="score-card">
          <div class="score-main">
            <div class="score-circle" :class="gradeColorClass">
              <div class="score-value">{{ evaluation.totalScore }}</div>
              <div class="score-max">/100</div>
            </div>
            <div class="score-grade-badge" :class="gradeColorClass">
              {{ evaluation.grade || getGrade(evaluation.totalScore) }}
            </div>
          </div>
          <div class="score-info">
            <h3 class="practice-title">{{ practice?.title || '无标题' }}</h3>
            <p class="practice-meta">
              <span>{{ practice?.typeName || '自由练习' }}</span>
              <span class="dot">·</span>
              <span>{{ practice?.wordCount }} 字</span>
              <span class="dot">·</span>
              <span>{{ formatTime(practice?.timeSpent || 0) }}</span>
            </p>
          </div>
        </div>

        <!-- 五维雷达概览 -->
        <div class="radar-section">
          <div class="section-header">
            <div class="section-title">
              <van-icon name="chart-trending-o" />
              <span>五维评分</span>
            </div>
            <div class="total-hint">每项满分20分</div>
          </div>
          <div class="dimension-bars">
            <div class="dimension-bar" v-for="(dim, key) in dimensionData" :key="key">
              <div class="bar-label">
                <span class="label-icon">{{ dim.icon }}</span>
                <span class="label-name">{{ dim.name }}</span>
              </div>
              <div class="bar-wrapper">
                <div class="bar-track">
                  <div 
                    class="bar-fill" 
                    :style="{ width: `${(dim.score / 20) * 100}%`, background: dim.color }"
                  ></div>
                </div>
                <span class="bar-score">{{ dim.score }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- 维度详细评语 -->
        <div class="dimension-detail-section">
          <div class="section-title">
            <van-icon name="notes-o" />
            <span>详细评语</span>
          </div>
          <div class="dimension-cards">
            <div 
              class="dimension-card" 
              v-for="(dim, key) in dimensionData" 
              :key="key"
              :style="{ borderLeftColor: dim.color }"
            >
              <div class="card-header">
                <span class="card-icon">{{ dim.icon }}</span>
                <span class="card-name">{{ dim.name }}</span>
                <span class="card-score" :style="{ color: dim.color }">{{ dim.score }}/20</span>
              </div>
              <p class="card-comment">{{ dim.comment }}</p>
            </div>
          </div>
        </div>

        <!-- 亮点展示 -->
        <div class="highlights-section" v-if="evaluation.highlights?.length">
          <div class="section-title">
            <van-icon name="like-o" />
            <span>作品亮点</span>
          </div>
          <div class="highlights-list">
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

        <!-- 金句收藏 -->
        <div class="quotable-section" v-if="evaluation.quotableLines?.length">
          <div class="section-title">
            <van-icon name="bookmark-o" />
            <span>值得保留的好句</span>
          </div>
          <div class="quotable-list">
            <div 
              v-for="(line, index) in evaluation.quotableLines"
              :key="index"
              class="quotable-item"
            >
              <span class="quote-mark">"</span>
              <span class="quote-text">{{ line }}</span>
              <span class="quote-mark">"</span>
            </div>
          </div>
        </div>

        <!-- 改进建议 -->
        <div class="improvements-section" v-if="evaluation.improvements?.length">
          <div class="section-title">
            <van-icon name="bulb-o" />
            <span>改进建议</span>
          </div>
          <div class="improvements-list">
            <div 
              v-for="(item, index) in evaluation.improvements"
              :key="index"
              class="improvement-item"
            >
              <div class="improvement-header">
                <van-icon name="warning-o" color="#ff976a" />
                <span class="improvement-issue">{{ item.issue }}</span>
              </div>
              <div class="improvement-suggestion">
                <strong>建议：</strong>{{ item.suggestion }}
              </div>
              <div class="improvement-example" v-if="item.example">
                <strong>示例：</strong>
                <span class="example-text">{{ item.example }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- 总体评价 -->
        <div class="overall-section">
          <div class="section-title">
            <van-icon name="comment-o" />
            <span>总体评价</span>
          </div>
          <div class="overall-comment">
            {{ evaluation.overallComment }}
          </div>
        </div>

        <!-- 下一步建议 -->
        <div class="next-step-section" v-if="evaluation.nextStepSuggestion">
          <div class="section-title">
            <van-icon name="guide-o" />
            <span>下一步训练建议</span>
          </div>
          <div class="next-step-content">
            <van-icon name="arrow" color="#1989fa" />
            <span>{{ evaluation.nextStepSuggestion }}</span>
          </div>
        </div>

        <!-- 原文查看 -->
        <van-collapse v-model="showOriginal" class="original-collapse">
          <van-collapse-item title="查看原文" name="original">
            <div class="original-content">
              <h4>{{ practice?.title }}</h4>
              <p>{{ practice?.content }}</p>
            </div>
          </van-collapse-item>
        </van-collapse>

        <!-- 操作按钮 -->
        <div class="action-buttons">
          <van-button plain type="primary" icon="replay" @click="retryEvaluation">
            重新评审
          </van-button>
          <van-button type="primary" icon="edit" @click="continuePractice">
            继续练习
          </van-button>
        </div>
      </template>

      <!-- 未找到练习 -->
      <van-empty v-else description="未找到练习记录" />
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { showToast, showSuccessToast } from 'vant'
import { Preferences } from '@capacitor/preferences'
import { generateEvaluation } from '@/utils/aiService'
import { useAIConfigStore } from '@/stores/aiConfig'

const router = useRouter()
const route = useRoute()
const aiConfigStore = useAIConfigStore()

// 状态
const loading = ref(true)
const error = ref(null)
const loadingHint = ref('正在分析文章结构...')
const practice = ref(null)
const evaluation = ref(null)
const showOriginal = ref([])

// 加载提示
const loadingHints = [
  '正在分析文章结构...',
  '正在评估语言表达...',
  '正在检查写作技巧...',
  '正在评估创意表现...',
  '正在生成详细评语...',
  '正在汇总评审结果...'
]

// 五维评分数据
const dimensionData = computed(() => {
  if (!evaluation.value?.dimensions) return {}
  return {
    completion: {
      name: '完成度',
      icon: '✅',
      score: evaluation.value.dimensions.completion?.score || 0,
      comment: evaluation.value.dimensions.completion?.comment || '',
      color: '#667eea'
    },
    writing: {
      name: '文笔表现',
      icon: '✍️',
      score: evaluation.value.dimensions.writing?.score || 0,
      comment: evaluation.value.dimensions.writing?.comment || '',
      color: '#f093fb'
    },
    technique: {
      name: '技巧运用',
      icon: '🎯',
      score: evaluation.value.dimensions.technique?.score || 0,
      comment: evaluation.value.dimensions.technique?.comment || '',
      color: '#4facfe'
    },
    creativity: {
      name: '创意表现',
      icon: '💡',
      score: evaluation.value.dimensions.creativity?.score || 0,
      comment: evaluation.value.dimensions.creativity?.comment || '',
      color: '#fa709a'
    },
    overall: {
      name: '整体效果',
      icon: '🌟',
      score: evaluation.value.dimensions.overall?.score || 0,
      comment: evaluation.value.dimensions.overall?.comment || '',
      color: '#07c160'
    }
  }
})

// 等级颜色
const gradeColorClass = computed(() => {
  const score = evaluation.value?.totalScore || 0
  if (score >= 90) return 'grade-s'
  if (score >= 80) return 'grade-a'
  if (score >= 70) return 'grade-b'
  if (score >= 60) return 'grade-c'
  return 'grade-d'
})

// 返回
const onClickLeft = () => {
  router.back()
}

// 格式化时间
const formatTime = (seconds) => {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${m}分${s}秒`
}

// 获取等级
const getGrade = (score) => {
  if (score >= 90) return 'S'
  if (score >= 80) return 'A'
  if (score >= 70) return 'B'
  if (score >= 60) return 'C'
  return 'D'
}

// 加载练习
const loadPractice = async () => {
  const practiceId = route.params.id
  if (!practiceId) {
    error.value = '无效的练习 ID'
    loading.value = false
    return
  }

  try {
    const { value } = await Preferences.get({ key: 'practice_history' })
    if (value) {
      const history = JSON.parse(value)
      practice.value = history.find(p => p.id === practiceId)
    }

    if (!practice.value) {
      error.value = '未找到练习记录'
      loading.value = false
      return
    }

    // 检查是否已有评审结果
    const { value: evalValue } = await Preferences.get({ key: `evaluation_${practiceId}` })
    if (evalValue) {
      evaluation.value = JSON.parse(evalValue)
      loading.value = false
      return
    }

    // 开始评审
    await startEvaluation()
  } catch (err) {
    console.error('加载练习失败:', err)
    error.value = '加载练习失败'
    loading.value = false
  }
}

// 开始评审
const startEvaluation = async () => {
  // 检查 AI 配置
  await aiConfigStore.loadConfigs()
  const config = aiConfigStore.getFeatureConfig('evaluation')

  if (!config) {
    error.value = '未配置 AI 接口，请先在设置中添加 AI 配置'
    loading.value = false
    return
  }

  // 更新加载提示
  let hintIndex = 0
  const hintTimer = setInterval(() => {
    hintIndex = (hintIndex + 1) % loadingHints.length
    loadingHint.value = loadingHints[hintIndex]
  }, 2000)

  try {
    const result = await generateEvaluation(practice.value)
    evaluation.value = result

    // 保存评审结果
    await Preferences.set({
      key: `evaluation_${practice.value.id}`,
      value: JSON.stringify(result)
    })

    // 更新练习状态
    const { value } = await Preferences.get({ key: 'practice_history' })
    if (value) {
      const history = JSON.parse(value)
      const index = history.findIndex(p => p.id === practice.value.id)
      if (index !== -1) {
        history[index].status = 'reviewed'
        history[index].score = result.totalScore
        history[index].grade = result.grade || getGrade(result.totalScore)
        await Preferences.set({
          key: 'practice_history',
          value: JSON.stringify(history)
        })
      }
    }

    loading.value = false
  } catch (err) {
    console.error('评审失败:', err)
    error.value = err.message || '评审失败，请稍后重试'
    loading.value = false
  } finally {
    clearInterval(hintTimer)
  }
}

// 重新评审
const retryEvaluation = async () => {
  error.value = null
  loading.value = true
  loadingHint.value = loadingHints[0]

  // 删除旧的评审结果
  if (practice.value) {
    await Preferences.remove({ key: `evaluation_${practice.value.id}` })
  }

  await startEvaluation()
}

// 分享结果
const shareResult = () => {
  showToast('分享功能开发中')
}

// 继续练习
const continuePractice = () => {
  router.push('/practice')
}

onMounted(() => {
  loadPractice()
})
</script>

<style scoped>
.evaluation-page {
  min-height: 100vh;
  background-color: #f7f8fa;
  padding-bottom: env(safe-area-inset-bottom);
}

.evaluation-page :deep(.van-nav-bar) {
  padding-top: env(safe-area-inset-top);
}

.evaluation-content {
  padding: 16px;
}

/* 加载状态 */
.loading-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 80px 20px;
}

.loading-text {
  margin-top: 24px;
  font-size: 16px;
  color: #323233;
  font-weight: 500;
}

.loading-hint {
  margin-top: 8px;
  font-size: 14px;
  color: #969799;
}

/* 错误状态 */
.error-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 40px 20px;
}

.error-container .van-button {
  margin-top: 20px;
}

/* 总分卡片 */
.score-card {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 16px;
  padding: 24px;
  color: white;
  margin-bottom: 16px;
}

.score-main {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 20px;
}

.score-circle {
  width: 88px;
  height: 88px;
  border-radius: 50%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: rgba(255, 255, 255, 0.2);
  flex-shrink: 0;
}

.score-circle.grade-s { background: linear-gradient(135deg, #ffd700 0%, #ffb347 100%); }
.score-circle.grade-a { background: linear-gradient(135deg, #07c160 0%, #00b578 100%); }
.score-circle.grade-b { background: linear-gradient(135deg, #1989fa 0%, #0070f3 100%); }
.score-circle.grade-c { background: rgba(255, 255, 255, 0.25); }
.score-circle.grade-d { background: rgba(255, 255, 255, 0.15); }

.score-value {
  font-size: 32px;
  font-weight: 700;
  line-height: 1;
}

.score-max {
  font-size: 12px;
  opacity: 0.8;
  margin-top: 2px;
}

.score-grade-badge {
  padding: 8px 20px;
  border-radius: 24px;
  font-size: 24px;
  font-weight: 700;
  background: rgba(255, 255, 255, 0.2);
}

.score-grade-badge.grade-s { background: linear-gradient(135deg, #ffd700 0%, #ffb347 100%); color: #333; }
.score-grade-badge.grade-a { background: linear-gradient(135deg, #07c160 0%, #00b578 100%); }
.score-grade-badge.grade-b { background: linear-gradient(135deg, #1989fa 0%, #0070f3 100%); }

.score-info {
  flex: 1;
}

.practice-title {
  font-size: 18px;
  font-weight: 600;
  margin: 0 0 8px;
  line-height: 1.4;
}

.practice-meta {
  font-size: 13px;
  opacity: 0.9;
  margin: 0;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px;
}

.dot {
  opacity: 0.6;
}

/* 五维评分 */
.radar-section {
  background: white;
  border-radius: 12px;
  padding: 20px;
  margin-bottom: 16px;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.section-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 16px;
  font-weight: 600;
  color: #323233;
}

.section-title .van-icon {
  color: #1989fa;
}

.total-hint {
  font-size: 12px;
  color: #969799;
}

.dimension-bars {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.dimension-bar {
  display: flex;
  align-items: center;
  gap: 12px;
}

.bar-label {
  width: 80px;
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}

.label-icon {
  font-size: 14px;
}

.label-name {
  font-size: 13px;
  color: #646566;
}

.bar-wrapper {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 10px;
}

.bar-track {
  flex: 1;
  height: 8px;
  background: #f0f0f0;
  border-radius: 4px;
  overflow: hidden;
}

.bar-fill {
  height: 100%;
  border-radius: 4px;
  transition: width 0.5s ease;
}

.bar-score {
  width: 24px;
  font-size: 14px;
  font-weight: 600;
  color: #323233;
  text-align: right;
}

/* 维度详细评语 */
.dimension-detail-section {
  background: white;
  border-radius: 12px;
  padding: 20px;
  margin-bottom: 16px;
}

.dimension-detail-section .section-title {
  margin-bottom: 16px;
}

.dimension-cards {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.dimension-card {
  padding: 14px;
  background: #f7f8fa;
  border-radius: 8px;
  border-left: 4px solid #667eea;
}

.card-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}

.card-icon {
  font-size: 16px;
}

.card-name {
  font-size: 14px;
  font-weight: 600;
  color: #323233;
  flex: 1;
}

.card-score {
  font-size: 14px;
  font-weight: 700;
}

.card-comment {
  font-size: 13px;
  color: #646566;
  line-height: 1.6;
  margin: 0;
}

/* 亮点展示 */
.highlights-section {
  background: white;
  border-radius: 12px;
  padding: 20px;
  margin-bottom: 16px;
}

.highlights-section .section-title {
  margin-bottom: 16px;
}

.highlights-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.highlight-item {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 12px;
  background: linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%);
  border-radius: 8px;
  font-size: 14px;
  color: #92400e;
  line-height: 1.5;
}

.highlight-item .van-icon {
  flex-shrink: 0;
  margin-top: 2px;
}

/* 金句收藏 */
.quotable-section {
  background: white;
  border-radius: 12px;
  padding: 20px;
  margin-bottom: 16px;
}

.quotable-section .section-title {
  margin-bottom: 16px;
}

.quotable-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.quotable-item {
  padding: 14px 16px;
  background: linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%);
  border-radius: 8px;
  font-size: 14px;
  color: #0369a1;
  line-height: 1.6;
  font-style: italic;
}

.quote-mark {
  font-size: 18px;
  color: #0284c7;
  font-weight: 600;
}

/* 改进建议 */
.improvements-section {
  background: white;
  border-radius: 12px;
  padding: 20px;
  margin-bottom: 16px;
}

.improvements-section .section-title {
  margin-bottom: 16px;
}

.improvements-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.improvement-item {
  padding: 14px;
  background: #fff7ed;
  border-radius: 8px;
  border-left: 4px solid #fb923c;
}

.improvement-header {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin-bottom: 10px;
}

.improvement-header .van-icon {
  flex-shrink: 0;
  margin-top: 2px;
}

.improvement-issue {
  font-size: 14px;
  font-weight: 600;
  color: #c2410c;
  line-height: 1.4;
}

.improvement-suggestion {
  font-size: 13px;
  color: #9a3412;
  line-height: 1.6;
  margin-bottom: 8px;
}

.improvement-example {
  font-size: 13px;
  color: #78350f;
  line-height: 1.6;
  padding: 10px;
  background: rgba(255, 255, 255, 0.5);
  border-radius: 6px;
}

.example-text {
  color: #166534;
  font-style: italic;
}

/* 总体评价 */
.overall-section {
  background: white;
  border-radius: 12px;
  padding: 20px;
  margin-bottom: 16px;
}

.overall-section .section-title {
  margin-bottom: 16px;
}

.overall-comment {
  font-size: 14px;
  color: #323233;
  line-height: 1.8;
  background: #f7f8fa;
  padding: 16px;
  border-radius: 8px;
}

/* 下一步建议 */
.next-step-section {
  background: white;
  border-radius: 12px;
  padding: 20px;
  margin-bottom: 16px;
}

.next-step-section .section-title {
  margin-bottom: 16px;
}

.next-step-content {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 14px;
  background: linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%);
  border-radius: 8px;
  font-size: 14px;
  color: #1e40af;
  line-height: 1.6;
}

.next-step-content .van-icon {
  flex-shrink: 0;
  margin-top: 3px;
}

/* 原文折叠 */
.original-collapse {
  margin-bottom: 16px;
}

.original-content {
  padding: 12px;
}

.original-content h4 {
  font-size: 16px;
  margin: 0 0 12px;
  color: #323233;
}

.original-content p {
  font-size: 14px;
  color: #646566;
  line-height: 1.8;
  white-space: pre-wrap;
  margin: 0;
}

/* 操作按钮 */
.action-buttons {
  display: flex;
  gap: 16px;
  margin-top: 8px;
  padding-bottom: 20px;
}

.action-buttons .van-button {
  flex: 1;
}
</style>
