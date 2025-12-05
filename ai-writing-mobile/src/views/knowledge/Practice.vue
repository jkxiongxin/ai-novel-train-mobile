<template>
  <div class="knowledge-practice-page page-container">
    <van-nav-bar
      :title="knowledge?.name || '练习'"
      left-arrow
      @click-left="onClickLeft"
      fixed
      placeholder
    >
      <template #right>
        <van-button
          type="primary"
          size="small"
          :loading="submitting"
          :disabled="!content.trim()"
          @click="submitForReview"
        >
          提交评审
        </van-button>
      </template>
    </van-nav-bar>

    <!-- 写作区域 -->
    <div class="writing-area">
      <van-field
        v-model="content"
        type="textarea"
        placeholder="开始你的创作..."
        class="content-input"
        :border="false"
        autosize
        rows="20"
        @input="onContentChange"
      />
    </div>

    <!-- 底部工具栏 -->
    <div class="bottom-toolbar">
      <div class="stats-bar">
        <div class="stat-item">
          <van-icon name="edit" />
          <span>{{ wordCount }} 字</span>
        </div>
        <div class="stat-item">
          <van-icon name="clock-o" />
          <span>{{ formatTime(timeSpent) }}</span>
        </div>
        <div 
          class="stat-item question-trigger" 
          @click="showQuestionDrawer = true"
        >
          <van-icon name="orders-o" />
          <span>题目信息</span>
        </div>
      </div>

      <div class="action-bar">
        <van-button
          size="small"
          plain
          icon="delete-o"
          @click="clearContent"
          :disabled="!content.trim()"
        >
          清空
        </van-button>
        <van-button
          size="small"
          plain
          icon="down"
          @click="saveDraft"
          :disabled="!content.trim()"
        >
          保存草稿
        </van-button>
      </div>
    </div>

    <!-- 题目信息抽屉 -->
    <van-popup
      v-model:show="showQuestionDrawer"
      position="bottom"
      round
      :style="{ maxHeight: '70%' }"
    >
      <div class="question-drawer" v-if="question">
        <div class="drawer-header">
          <span class="drawer-title">题目信息</span>
          <van-icon name="cross" @click="showQuestionDrawer = false" />
        </div>

        <div class="drawer-content">
          <!-- 题目标题和难度 -->
          <div class="question-header">
            <h3 class="question-title">{{ question.title }}</h3>
            <div class="question-tags">
              <van-tag :type="getDifficultyTagType(question.difficulty)" size="medium">
                {{ getDifficultyLabel(question.difficulty) }}
              </van-tag>
              <van-tag type="primary" plain size="medium">
                {{ question.wordCountRange?.min }}-{{ question.wordCountRange?.max }}字
              </van-tag>
            </div>
          </div>

          <!-- 题目描述 -->
          <div class="info-block" v-if="question.description">
            <div class="info-label">题目描述</div>
            <div class="info-text">{{ question.description }}</div>
          </div>

          <!-- 场景背景 -->
          <div class="info-block" v-if="question.background">
            <div class="info-label">场景背景</div>
            <div class="info-text">{{ question.background }}</div>
          </div>

          <!-- 角色信息 -->
          <div class="info-block" v-if="question.characters?.length">
            <div class="info-label">角色信息</div>
            <div class="characters-list">
              <div
                v-for="(char, index) in question.characters"
                :key="index"
                class="character-item"
              >
                <strong>{{ char.name }}</strong>
                <span v-if="char.identity">（{{ char.identity }}）</span>
                <div class="char-details">
                  <span v-if="char.personality">性格：{{ char.personality }}</span>
                  <span v-if="char.currentEmotion">情绪：{{ char.currentEmotion }}</span>
                </div>
              </div>
            </div>
          </div>

          <!-- 写作目标 -->
          <div class="info-block" v-if="question.objective">
            <div class="info-label">写作目标</div>
            <div class="info-text">{{ question.objective }}</div>
          </div>

          <!-- 具体要求 -->
          <div class="info-block" v-if="question.requirements?.length">
            <div class="info-label">具体要求</div>
            <ul class="requirements-list">
              <li v-for="(req, index) in question.requirements" :key="index">{{ req }}</li>
            </ul>
          </div>

          <!-- 评审重点 -->
          <div class="info-block" v-if="question.evaluationFocus?.length">
            <div class="info-label">评审重点</div>
            <div class="focus-tags">
              <van-tag
                v-for="(focus, index) in question.evaluationFocus"
                :key="index"
                type="primary"
                plain
                size="small"
              >
                {{ focus }}
              </van-tag>
            </div>
          </div>

          <!-- 写作提示 -->
          <div class="info-block" v-if="question.hints?.length">
            <div class="info-label">写作提示</div>
            <ul class="hints-list">
              <li v-for="(hint, index) in question.hints" :key="index">{{ hint }}</li>
            </ul>
          </div>

          <!-- 字数进度 -->
          <div class="word-progress">
            <div class="progress-label">
              <span>字数进度</span>
              <span :class="wordCountStatusClass">{{ wordCount }}/{{ question.wordCountRange?.min }}-{{ question.wordCountRange?.max }}</span>
            </div>
            <van-progress 
              :percentage="wordCountPercentage" 
              :color="wordCountColor"
              stroke-width="6"
            />
          </div>
        </div>
      </div>
    </van-popup>

    <!-- 提交确认弹窗 -->
    <van-dialog
      v-model:show="showSubmitDialog"
      title="提交评审"
      show-cancel-button
      @confirm="confirmSubmit"
    >
      <div class="submit-dialog-content">
        <p>确定要提交当前作品进行 AI 评审吗？</p>
        <div class="submit-info">
          <div class="info-item">
            <span class="label">知识点：</span>
            <span class="value">{{ knowledge?.name }}</span>
          </div>
          <div class="info-item">
            <span class="label">题目：</span>
            <span class="value">{{ question?.title }}</span>
          </div>
          <div class="info-item">
            <span class="label">字数：</span>
            <span class="value">{{ wordCount }} 字</span>
          </div>
          <div class="info-item">
            <span class="label">用时：</span>
            <span class="value">{{ formatTime(timeSpent) }}</span>
          </div>
        </div>
        <van-notice-bar
          v-if="!isWordCountMet"
          color="#ed6a0c"
          background="#fffbe8"
          left-icon="info-o"
        >
          当前字数未达到目标要求，建议继续完善后再提交
        </van-notice-bar>
      </div>
    </van-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useKnowledgeStore } from '@/stores/knowledge'
import { showToast, showConfirmDialog, showLoadingToast, closeToast } from 'vant'
import { evaluateKnowledgePractice } from '@/utils/aiKnowledgeService'

const router = useRouter()
const route = useRoute()
const knowledgeStore = useKnowledgeStore()

// 状态
const content = ref('')
const wordCount = ref(0)
const timeSpent = ref(0)
const showQuestionDrawer = ref(true) // 默认显示题目信息
const showSubmitDialog = ref(false)
const submitting = ref(false)
const practiceRecord = ref(null)

// 计时器
let timer = null

// 知识点
const knowledge = computed(() => {
  return knowledgeStore.getKnowledgeById(route.params.id)
})

// 题目
const question = computed(() => {
  const questionId = route.query.questionId
  const questions = knowledgeStore.getKnowledgeQuestions(route.params.id)
  return questions.find(q => q.id === questionId)
})

// 字数相关计算
const isWordCountMet = computed(() => {
  if (!question.value?.wordCountRange) return true
  return wordCount.value >= question.value.wordCountRange.min
})

const wordCountPercentage = computed(() => {
  if (!question.value?.wordCountRange) return 0
  const min = question.value.wordCountRange.min
  return Math.min(Math.round((wordCount.value / min) * 100), 100)
})

const wordCountColor = computed(() => {
  if (!question.value?.wordCountRange) return '#1989fa'
  const { min, max } = question.value.wordCountRange
  if (wordCount.value < min) return '#ee0a24'
  if (wordCount.value > max) return '#ff976a'
  return '#07c160'
})

const wordCountStatusClass = computed(() => {
  if (!question.value?.wordCountRange) return ''
  const { min, max } = question.value.wordCountRange
  if (wordCount.value < min) return 'status-low'
  if (wordCount.value > max) return 'status-over'
  return 'status-ok'
})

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

// 格式化时间
const formatTime = (seconds) => {
  const hours = Math.floor(seconds / 3600)
  const mins = Math.floor((seconds % 3600) / 60)
  const secs = seconds % 60
  
  if (hours > 0) {
    return `${hours}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }
  return `${mins}:${secs.toString().padStart(2, '0')}`
}

// 内容变化
const onContentChange = () => {
  wordCount.value = content.value.length
  // 自动保存
  if (practiceRecord.value) {
    debouncedSave()
  }
}

// 防抖保存
let saveTimeout = null
const debouncedSave = () => {
  if (saveTimeout) clearTimeout(saveTimeout)
  saveTimeout = setTimeout(async () => {
    await saveDraftSilently()
  }, 2000)
}

// 静默保存草稿
const saveDraftSilently = async () => {
  if (!practiceRecord.value || !content.value.trim()) return
  
  await knowledgeStore.updatePracticeRecord(practiceRecord.value.id, {
    content: content.value,
    wordCount: wordCount.value,
    timeSpent: timeSpent.value
  })
}

// 清空内容
const clearContent = async () => {
  await showConfirmDialog({
    title: '确认清空',
    message: '确定要清空当前内容吗？此操作不可恢复。'
  })
  content.value = ''
  wordCount.value = 0
}

// 保存草稿
const saveDraft = async () => {
  if (!content.value.trim()) {
    showToast('请先输入内容')
    return
  }
  
  await knowledgeStore.updatePracticeRecord(practiceRecord.value.id, {
    content: content.value,
    wordCount: wordCount.value,
    timeSpent: timeSpent.value,
    status: 'draft'
  })
  
  showToast('草稿已保存')
}

// 提交评审
const submitForReview = () => {
  if (!content.value.trim()) {
    showToast('请先输入内容')
    return
  }
  showSubmitDialog.value = true
}

// 确认提交
const confirmSubmit = async () => {
  submitting.value = true
  const toast = showLoadingToast({
    message: 'AI 正在评审...',
    forbidClick: true,
    duration: 0
  })
  
  try {
    // 更新练习记录状态
    await knowledgeStore.updatePracticeRecord(practiceRecord.value.id, {
      content: content.value,
      wordCount: wordCount.value,
      timeSpent: timeSpent.value,
      status: 'submitted'
    })
    
    // 调用 AI 评审
    const evaluation = await evaluateKnowledgePractice(
      {
        content: content.value,
        wordCount: wordCount.value,
        timeSpent: timeSpent.value
      },
      knowledge.value,
      question.value
    )
    
    // 保存评审结果
    await knowledgeStore.updatePracticeRecord(practiceRecord.value.id, {
      status: 'reviewed',
      score: evaluation.totalScore,
      evaluation
    })
    
    // 检查是否解锁下一个知识点
    const unlockedKnowledge = await knowledgeStore.checkUnlock(
      knowledge.value.id, 
      evaluation.totalScore
    )
    
    closeToast()
    
    if (unlockedKnowledge) {
      showToast(`恭喜！已解锁「${unlockedKnowledge.name}」`)
    }
    
    // 跳转到结果页面
    router.replace(`/knowledge/result/${practiceRecord.value.id}`)
  } catch (error) {
    closeToast()
    showToast('评审失败：' + error.message)
    
    // 回滚状态
    await knowledgeStore.updatePracticeRecord(practiceRecord.value.id, {
      status: 'draft'
    })
  } finally {
    submitting.value = false
  }
}

// 返回处理
const onClickLeft = async () => {
  if (content.value.trim()) {
    try {
      await showConfirmDialog({
        title: '保存草稿',
        message: '是否保存当前内容为草稿？',
        confirmButtonText: '保存并离开',
        cancelButtonText: '不保存'
      })
      await saveDraft()
    } catch {
      // 不保存，直接离开
    }
  }
  router.back()
}

// 初始化
onMounted(async () => {
  await knowledgeStore.loadData()
  
  if (!knowledge.value) {
    showToast('知识点不存在')
    router.back()
    return
  }
  
  if (!question.value) {
    showToast('题目不存在')
    router.back()
    return
  }
  
  // 检查是否有现有记录
  const recordId = route.query.recordId
  if (recordId) {
    practiceRecord.value = knowledgeStore.getPracticeRecord(recordId)
    if (practiceRecord.value) {
      content.value = practiceRecord.value.content || ''
      wordCount.value = practiceRecord.value.wordCount || 0
      timeSpent.value = practiceRecord.value.timeSpent || 0
    }
  }
  
  // 如果没有记录，创建新记录
  if (!practiceRecord.value) {
    practiceRecord.value = await knowledgeStore.createPracticeRecord(
      knowledge.value.id,
      question.value.id
    )
  }
  
  // 开始计时
  timer = setInterval(() => {
    timeSpent.value++
  }, 1000)
})

// 清理
onUnmounted(() => {
  if (timer) {
    clearInterval(timer)
  }
  if (saveTimeout) {
    clearTimeout(saveTimeout)
  }
})
</script>

<style scoped>
.knowledge-practice-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: #fff;
  /* 给页面预留底部空间以避免固定工具栏遮挡同时兼容刘海/圆角屏 */
  padding-bottom: calc(120px + env(safe-area-inset-bottom));
}

.writing-area {
  flex: 1;
  /* 预留顶部空间，避免被 fixed nav-bar 覆盖（包含安全区） */
  padding-top: calc(56px + env(safe-area-inset-top));
  padding-left: 16px;
  padding-right: 16px;
  padding-bottom: 120px;
}

.content-input {
  font-size: 16px;
  line-height: 1.8;
}

.content-input :deep(.van-field__body) {
  padding: 0;
}

  /* 不强制占满视窗高度，让页面/容器自然滚动 */
  .content-input :deep(textarea) {
    min-height: 240px !important;
    max-height: calc(100vh - 240px);
  }

.bottom-toolbar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  background: #fff;
  border-top: 1px solid #ebedf0;
  padding: 8px 16px;
  padding-bottom: calc(8px + env(safe-area-inset-bottom));
  z-index: 100;
}

.stats-bar {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 8px 0;
  border-bottom: 1px solid #f2f3f5;
  margin-bottom: 8px;
}

.stat-item {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 13px;
  color: #646566;
}

.question-trigger {
  margin-left: auto;
  color: #1989fa;
  cursor: pointer;
}

.action-bar {
  display: flex;
  gap: 8px;
}

.question-drawer {
  display: flex;
  flex-direction: column;
  max-height: 70vh;
}

.drawer-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px;
  border-bottom: 1px solid #ebedf0;
}

.drawer-title {
  font-size: 16px;
  font-weight: 600;
  color: #323233;
}

.drawer-content {
  flex: 1;
  overflow-y: auto;
  padding: 16px;
}

.question-header {
  margin-bottom: 16px;
}

.question-title {
  font-size: 18px;
  font-weight: 600;
  color: #323233;
  margin: 0 0 10px;
}

.question-tags {
  display: flex;
  gap: 8px;
}

.info-block {
  margin-bottom: 16px;
}

.info-label {
  font-size: 13px;
  font-weight: 600;
  color: #323233;
  margin-bottom: 6px;
}

.info-text {
  font-size: 14px;
  color: #646566;
  line-height: 1.6;
}

.characters-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.character-item {
  padding: 10px;
  background: #f7f8fa;
  border-radius: 8px;
  font-size: 14px;
  color: #323233;
}

.char-details {
  display: flex;
  gap: 12px;
  margin-top: 4px;
  font-size: 13px;
  color: #969799;
}

.requirements-list,
.hints-list {
  margin: 0;
  padding-left: 20px;
  font-size: 14px;
  color: #646566;
  line-height: 1.6;
}

.focus-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.word-progress {
  margin-top: 16px;
  padding: 12px;
  background: #f7f8fa;
  border-radius: 8px;
}

.progress-label {
  display: flex;
  justify-content: space-between;
  font-size: 13px;
  color: #646566;
  margin-bottom: 8px;
}

.status-low {
  color: #ee0a24;
}

.status-ok {
  color: #07c160;
}

.status-over {
  color: #ff976a;
}

.submit-dialog-content {
  padding: 16px;
}

.submit-dialog-content p {
  margin: 0 0 16px;
  font-size: 14px;
  color: #323233;
}

.submit-info {
  background: #f7f8fa;
  border-radius: 8px;
  padding: 12px;
  margin-bottom: 12px;
}

.submit-info .info-item {
  display: flex;
  padding: 6px 0;
  font-size: 13px;
}

.submit-info .label {
  color: #969799;
  width: 70px;
}

.submit-info .value {
  color: #323233;
  flex: 1;
}
</style>
