<template>
  <div class="editor-page">
    <van-nav-bar
      :title="question?.title || '写作'"
      left-arrow
      @click-left="onClickLeft"
      fixed
      placeholder
      safe-area-inset-top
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

    <!-- 题目信息（可折叠） -->
    <div v-if="question" class="question-panel">
      <van-collapse v-model="activeNames">
        <van-collapse-item name="question">
          <template #title>
            <div class="collapse-title">
              <van-tag :type="getDifficultyType(question.difficulty)" size="medium">
                {{ getDifficultyLabel(question.difficulty) }}
              </van-tag>
              <span class="question-type">{{ question.typeName }}</span>
              <span class="word-target">目标：{{ question.wordCountRange?.min }}-{{ question.wordCountRange?.max }}字</span>
            </div>
          </template>
          
          <div class="question-content">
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
                    <span v-if="char.speakingStyle">风格：{{ char.speakingStyle }}</span>
                  </div>
                </div>
              </div>
            </div>

            <!-- 写作目标 -->
            <div class="info-block" v-if="question.objective">
              <div class="info-label">写作目标</div>
              <div class="info-text">{{ question.objective }}</div>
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
          </div>
        </van-collapse-item>
      </van-collapse>
    </div>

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
        <div v-if="question" class="stat-item" :class="{ success: isWordCountMet, warning: isWordCountClose }">
          <van-icon :name="isWordCountMet ? 'success' : 'info-o'" />
          <span>{{ wordCountStatus }}</span>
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
        <van-button
          size="small"
          type="primary"
          plain
          icon="guide-o"
          @click="showAIAssistant = true"
        >
          AI助手
        </van-button>
      </div>
    </div>

    <!-- AI 写作助手弹出层 -->
    <van-popup
      v-model:show="showAIAssistant"
      position="bottom"
      round
      :style="{ height: '70%' }"
    >
      <div class="ai-assistant-popup">
        <div class="popup-header">
          <span class="popup-title">AI 写作助手</span>
          <van-icon name="cross" @click="showAIAssistant = false" />
        </div>

        <!-- 快捷操作 -->
        <div class="quick-actions">
          <van-button
            size="small"
            round
            plain
            type="primary"
            @click="handleQuickAction('continue')"
            :loading="aiLoading && currentAction === 'continue'"
          >
            ✍️ 续写
          </van-button>
          <van-button
            size="small"
            round
            plain
            type="primary"
            @click="handleQuickAction('polish')"
            :loading="aiLoading && currentAction === 'polish'"
          >
            ✨ 润色
          </van-button>
          <van-button
            size="small"
            round
            plain
            type="primary"
            @click="handleQuickAction('expand')"
            :loading="aiLoading && currentAction === 'expand'"
          >
            📝 扩写
          </van-button>
          <van-button
            size="small"
            round
            plain
            type="primary"
            @click="handleQuickAction('suggest')"
            :loading="aiLoading && currentAction === 'suggest'"
          >
            💡 建议
          </van-button>
        </div>

        <!-- 自定义请求 -->
        <div class="custom-request">
          <van-field
            v-model="customRequest"
            type="textarea"
            placeholder="输入你的需求，例如：帮我写一个精彩的开头..."
            rows="2"
            autosize
          />
          <van-button
            type="primary"
            size="small"
            :loading="aiLoading && currentAction === 'custom'"
            :disabled="!customRequest.trim()"
            @click="handleCustomRequest"
          >
            发送
          </van-button>
        </div>

        <!-- AI 回复 -->
        <div class="ai-response" v-if="aiResponse || aiLoading">
          <div class="response-header">
            <span>AI 回复</span>
            <van-button
              v-if="aiResponse && !aiLoading"
              size="mini"
              type="primary"
              plain
              @click="insertToContent"
            >
              插入到文章
            </van-button>
          </div>
          <div class="response-content" ref="responseContainer">
            <van-loading v-if="aiLoading && !aiResponse" size="24" />
            <p v-else>{{ aiResponse }}</p>
          </div>
        </div>
      </div>
    </van-popup>

    <!-- 提交评审确认 -->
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
            <span class="label">题目：</span>
            <span class="value">{{ question?.title || '自由创作' }}</span>
          </div>
          <div class="info-item">
            <span class="label">类型：</span>
            <span class="value">{{ question?.typeName || '自由练习' }}</span>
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
          v-if="!isWordCountMet && question"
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
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { showToast, showSuccessToast, showConfirmDialog } from 'vant'
import { Preferences } from '@capacitor/preferences'
import { getWritingAssistanceStream, continueWriting, optimizeParagraph } from '@/utils/aiService'

const router = useRouter()
const route = useRoute()

// 题目数据
const question = ref(null)
const activeNames = ref(['question'])

// 写作内容
const content = ref('')
const wordCount = ref(0)

// 时间统计
const startTime = ref(null)
const timeSpent = ref(0)
let timer = null

// 自动保存
let autoSaveTimer = null

// 提交
const submitting = ref(false)
const showSubmitDialog = ref(false)

// AI 助手
const showAIAssistant = ref(false)
const aiLoading = ref(false)
const aiResponse = ref('')
const customRequest = ref('')
const currentAction = ref('')
const responseContainer = ref(null)

// 计算属性
const targetMinWords = computed(() => question.value?.wordCountRange?.min || 0)
const targetMaxWords = computed(() => question.value?.wordCountRange?.max || 0)

const isWordCountMet = computed(() => {
  return wordCount.value >= targetMinWords.value
})

const isWordCountClose = computed(() => {
  return wordCount.value > 0 && wordCount.value < targetMinWords.value && wordCount.value >= targetMinWords.value * 0.8
})

const wordCountStatus = computed(() => {
  if (wordCount.value >= targetMinWords.value) {
    return `已达标 ${targetMinWords.value}字`
  }
  const remaining = targetMinWords.value - wordCount.value
  return `还差 ${remaining} 字`
})

// 难度标签
const getDifficultyType = (difficulty) => {
  const types = { easy: 'success', medium: 'warning', hard: 'danger' }
  return types[difficulty] || 'default'
}

const getDifficultyLabel = (difficulty) => {
  const labels = { easy: '简单', medium: '中等', hard: '困难' }
  return labels[difficulty] || '未知'
}

// 返回
const onClickLeft = async () => {
  if (content.value.trim()) {
    try {
      await showConfirmDialog({
        title: '确认离开',
        message: '当前内容尚未保存，是否保存为草稿？',
        confirmButtonText: '保存并离开',
        cancelButtonText: '直接离开'
      })
      await saveDraft()
    } catch {
      // 用户选择直接离开
    }
  }
  router.back()
}

// 内容变化
const onContentChange = () => {
  wordCount.value = content.value.length

  // 开始计时
  if (!startTime.value && content.value.trim()) {
    startTime.value = Date.now()
    startTimer()
  }

  // 重置自动保存计时器
  if (autoSaveTimer) {
    clearTimeout(autoSaveTimer)
  }
  autoSaveTimer = setTimeout(() => {
    if (content.value.trim()) {
      autoSaveDraft()
    }
  }, 30000) // 30秒自动保存
}

// 开始计时器
const startTimer = () => {
  if (timer) return
  timer = setInterval(() => {
    if (startTime.value) {
      timeSpent.value = Math.floor((Date.now() - startTime.value) / 1000)
    }
  }, 1000)
}

// 格式化时间
const formatTime = (seconds) => {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60

  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  }
  return `${m}:${String(s).padStart(2, '0')}`
}

// 清空内容
const clearContent = async () => {
  try {
    await showConfirmDialog({
      title: '确认清空',
      message: '确定要清空当前内容吗？此操作不可恢复。'
    })
    content.value = ''
    wordCount.value = 0
    showToast('已清空')
  } catch {
    // 用户取消
  }
}

// 保存草稿
const saveDraft = async () => {
  if (!content.value.trim()) {
    showToast('内容不能为空')
    return
  }

  try {
    const draft = {
      id: Date.now().toString(),
      questionId: question.value?.id,
      question: question.value,
      content: content.value,
      wordCount: wordCount.value,
      timeSpent: timeSpent.value,
      preview: content.value.slice(0, 50),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }

    const { value } = await Preferences.get({ key: 'writing_practice_drafts' })
    const drafts = value ? JSON.parse(value) : []
    drafts.unshift(draft)
    await Preferences.set({
      key: 'writing_practice_drafts',
      value: JSON.stringify(drafts)
    })

    showSuccessToast('已保存草稿')
  } catch (error) {
    console.error('保存草稿失败:', error)
    showToast('保存失败')
  }
}

// 自动保存草稿（静默）
const autoSaveDraft = async () => {
  if (!content.value.trim()) return

  try {
    const draft = {
      id: `autosave_${question.value?.id || 'free'}`,
      questionId: question.value?.id,
      question: question.value,
      content: content.value,
      wordCount: wordCount.value,
      timeSpent: timeSpent.value,
      preview: content.value.slice(0, 50),
      isAutoSave: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }

    await Preferences.set({
      key: `autosave_${question.value?.id || 'free'}`,
      value: JSON.stringify(draft)
    })
  } catch (error) {
    console.error('自动保存失败:', error)
  }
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

  try {
    const practiceId = Date.now().toString()
    const practice = {
      id: practiceId,
      type: question.value?.type || 'freewrite',
      typeName: question.value?.typeName || '自由练习',
      questionId: question.value?.id,
      question: question.value,
      title: question.value?.title || '无标题',
      content: content.value,
      wordCount: wordCount.value,
      timeSpent: timeSpent.value,
      createdAt: new Date().toISOString(),
      status: 'pending'
    }

    // 保存到练习历史
    const { value } = await Preferences.get({ key: 'practice_history' })
    const history = value ? JSON.parse(value) : []
    history.unshift(practice)
    await Preferences.set({
      key: 'practice_history',
      value: JSON.stringify(history)
    })

    // 删除自动保存
    await Preferences.remove({ key: `autosave_${question.value?.id || 'free'}` })

    showSuccessToast('已提交评审')

    // 跳转到评审页面
    router.replace({
      name: 'Evaluation',
      params: { id: practiceId }
    })
  } catch (error) {
    console.error('提交失败:', error)
    showToast('提交失败')
  } finally {
    submitting.value = false
  }
}

// 加载题目
const loadQuestion = async () => {
  const questionId = route.params.id
  if (!questionId) return

  try {
    // 先从临时存储加载当前题目
    const { value: currentValue } = await Preferences.get({ key: 'current_question' })
    if (currentValue) {
      const currentQuestion = JSON.parse(currentValue)
      if (currentQuestion.id === questionId) {
        question.value = currentQuestion
        // 清除临时存储
        await Preferences.remove({ key: 'current_question' })
        return
      }
    }

    // 从题库加载
    const { value: bankValue } = await Preferences.get({ key: 'question_bank' })
    if (bankValue) {
      const questions = JSON.parse(bankValue)
      const found = questions.find(q => q.id === questionId)
      if (found) {
        question.value = found
        return
      }
    }
  } catch (error) {
    console.error('加载题目失败:', error)
  }
}

// 加载自动保存的内容
const loadAutoSave = async () => {
  try {
    const key = `autosave_${question.value?.id || 'free'}`
    const { value } = await Preferences.get({ key })
    if (value) {
      const draft = JSON.parse(value)
      // 询问是否恢复
      try {
        await showConfirmDialog({
          title: '发现自动保存',
          message: `上次编辑的内容（${draft.wordCount}字）是否恢复？`,
          confirmButtonText: '恢复',
          cancelButtonText: '丢弃'
        })
        content.value = draft.content
        wordCount.value = draft.wordCount
        timeSpent.value = draft.timeSpent || 0
        if (timeSpent.value > 0) {
          startTime.value = Date.now() - timeSpent.value * 1000
          startTimer()
        }
      } catch {
        // 用户选择丢弃
        await Preferences.remove({ key })
      }
    }
  } catch (error) {
    console.error('加载自动保存失败:', error)
  }
}

onMounted(async () => {
  await loadQuestion()
  await loadAutoSave()
})

onUnmounted(() => {
  if (timer) {
    clearInterval(timer)
    timer = null
  }
  if (autoSaveTimer) {
    clearTimeout(autoSaveTimer)
    autoSaveTimer = null
  }
})

// AI 助手快捷操作
const handleQuickAction = async (action) => {
  if (!content.value.trim()) {
    showToast('请先输入一些内容')
    return
  }

  aiLoading.value = true
  aiResponse.value = ''
  currentAction.value = action

  try {
    if (action === 'continue') {
      await continueWriting({
        content: content.value,
        type: question.value?.typeName,
        topic: question.value?.title,
        wordCount: 150
      }, (chunk, full) => {
        aiResponse.value = full
        scrollToBottom()
      })
    } else if (action === 'polish') {
      // 取最后一段进行优化
      const paragraphs = content.value.split('\n').filter(p => p.trim())
      const lastParagraph = paragraphs[paragraphs.length - 1] || content.value.slice(-200)
      const result = await optimizeParagraph({
        paragraph: lastParagraph,
        style: '更加生动形象、语言更加优美'
      })
      aiResponse.value = result
    } else if (action === 'expand') {
      await getWritingAssistanceStream({
        content: content.value.slice(-500),
        type: question.value?.typeName,
        request: '请帮我扩展最后一段的内容，增加更多细节和描写'
      }, (chunk, full) => {
        aiResponse.value = full
        scrollToBottom()
      })
    } else if (action === 'suggest') {
      await getWritingAssistanceStream({
        content: content.value.slice(-500),
        type: question.value?.typeName,
        request: '请针对当前的写作内容，给出3-5条改进建议'
      }, (chunk, full) => {
        aiResponse.value = full
        scrollToBottom()
      })
    }
  } catch (error) {
    showToast(error.message || 'AI 服务暂时不可用')
    aiResponse.value = ''
  } finally {
    aiLoading.value = false
    currentAction.value = ''
  }
}

// 自定义请求
const handleCustomRequest = async () => {
  if (!customRequest.value.trim()) return

  aiLoading.value = true
  aiResponse.value = ''
  currentAction.value = 'custom'

  try {
    await getWritingAssistanceStream({
      content: content.value.slice(-500),
      type: question.value?.typeName,
      request: customRequest.value
    }, (chunk, full) => {
      aiResponse.value = full
      scrollToBottom()
    })
  } catch (error) {
    showToast(error.message || 'AI 服务暂时不可用')
    aiResponse.value = ''
  } finally {
    aiLoading.value = false
    currentAction.value = ''
  }
}

// 插入到文章
const insertToContent = () => {
  if (!aiResponse.value) return
  
  content.value = content.value.trimEnd() + '\n\n' + aiResponse.value
  wordCount.value = content.value.length
  showAIAssistant.value = false
  showSuccessToast('已插入')
  aiResponse.value = ''
  customRequest.value = ''
}

// 滚动到底部
const scrollToBottom = () => {
  if (responseContainer.value) {
    responseContainer.value.scrollTop = responseContainer.value.scrollHeight
  }
}
</script>

<style scoped>
.editor-page {
  min-height: 100vh;
  background-color: #fff;
  display: flex;
  flex-direction: column;
}

.editor-page :deep(.van-nav-bar) {
  padding-top: env(safe-area-inset-top);
}

/* 题目信息面板 */
.question-panel {
  border-bottom: 1px solid #ebedf0;
}

.collapse-title {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 14px;
}

.question-type {
  color: #323233;
  font-weight: 500;
}

.word-target {
  color: #969799;
  font-size: 12px;
}

.question-content {
  padding: 8px 0;
}

.info-block {
  margin-bottom: 16px;
}

.info-block:last-child {
  margin-bottom: 0;
}

.info-label {
  font-size: 13px;
  font-weight: 600;
  color: #323233;
  margin-bottom: 8px;
}

.info-text {
  font-size: 14px;
  color: #646566;
  line-height: 1.6;
  background: #f7f8fa;
  padding: 10px 12px;
  border-radius: 8px;
}

.characters-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.character-item {
  background: #f7f8fa;
  padding: 10px 12px;
  border-radius: 8px;
  font-size: 14px;
  color: #323233;
}

.char-details {
  margin-top: 6px;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  font-size: 12px;
  color: #969799;
}

.focus-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.hints-list {
  margin: 0;
  padding-left: 18px;
  font-size: 14px;
  color: #646566;
  line-height: 1.8;
}

/* 写作区域 */
.writing-area {
  flex: 1;
  padding: 16px;
  padding-bottom: 120px;
}

.content-input {
  font-size: 16px;
  line-height: 1.8;
}

.content-input :deep(.van-field__control) {
  font-size: 16px;
  line-height: 1.8;
  min-height: 400px;
}

/* 底部工具栏 */
.bottom-toolbar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  background: #fff;
  border-top: 1px solid #ebedf0;
  padding: 12px 16px;
  padding-bottom: calc(12px + env(safe-area-inset-bottom));
  z-index: 999;
}

.stats-bar {
  display: flex;
  gap: 20px;
  margin-bottom: 12px;
}

.stat-item {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: #646566;
}

.stat-item.success {
  color: #07c160;
}

.stat-item.warning {
  color: #ff976a;
}

.action-bar {
  display: flex;
  gap: 12px;
}

/* 提交对话框 */
.submit-dialog-content {
  padding: 16px;
}

.submit-dialog-content p {
  margin-bottom: 16px;
  color: #646566;
}

.submit-info {
  background: #f7f8fa;
  border-radius: 8px;
  padding: 12px;
  margin-bottom: 12px;
}

.submit-info .info-item {
  display: flex;
  margin-bottom: 8px;
}

.submit-info .info-item:last-child {
  margin-bottom: 0;
}

.submit-info .info-item .label {
  color: #969799;
  width: 60px;
}

.submit-info .info-item .value {
  color: #323233;
  flex: 1;
}

/* AI 写作助手弹出层 */
.ai-assistant-popup {
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: 16px;
}

.popup-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.popup-title {
  font-size: 18px;
  font-weight: 600;
  color: #323233;
}

.quick-actions {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  margin-bottom: 16px;
}

.quick-actions .van-button {
  flex: 1;
  min-width: calc(50% - 5px);
}

.custom-request {
  display: flex;
  gap: 12px;
  align-items: flex-end;
  margin-bottom: 16px;
}

.custom-request .van-field {
  flex: 1;
  background: #f7f8fa;
  border-radius: 8px;
}

.ai-response {
  flex: 1;
  display: flex;
  flex-direction: column;
  background: #f7f8fa;
  border-radius: 12px;
  overflow: hidden;
}

.response-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  font-weight: 500;
}

.response-header .van-button {
  color: white;
  border-color: rgba(255, 255, 255, 0.5);
}

.response-content {
  flex: 1;
  padding: 16px;
  overflow-y: auto;
  font-size: 15px;
  line-height: 1.8;
  color: #323233;
}

.response-content p {
  margin: 0;
  white-space: pre-wrap;
}
</style>
