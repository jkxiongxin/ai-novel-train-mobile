<template>
  <div class="free-practice-page" :class="{ 'keyboard-visible': isInputFocused }">
    <!-- 固定顶部导航栏 -->
    <div class="fixed-header">
      <van-nav-bar
        title="随心练习"
        left-arrow
        @click-left="onClickLeft"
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
    </div>

    <!-- 番茄时间设置弹窗 -->
    <van-popup
      v-model:show="showPomodoroSetup"
      position="center"
      round
      :close-on-click-overlay="false"
      :style="{ width: '85%', maxWidth: '320px' }"
    >
      <div class="pomodoro-setup">
        <div class="setup-header">
          <span class="setup-icon">🍅</span>
          <h3>设置心流时间</h3>
          <p>选择本次写作的专注时长</p>
        </div>
        
        <div class="duration-options">
          <div 
            v-for="option in pomodoroOptions" 
            :key="option.value"
            class="duration-option"
            :class="{ active: selectedPomodoro === option.value }"
            @click="selectedPomodoro = option.value"
          >
            <span class="duration-icon">{{ option.icon }}</span>
            <span class="duration-label">{{ option.label }}</span>
            <span class="duration-desc">{{ option.desc }}</span>
          </div>
        </div>

        <div class="setup-actions">
          <van-button 
            type="primary" 
            block 
            round
            @click="startPractice"
          >
            开始写作
          </van-button>
          <van-button 
            plain 
            block 
            round
            @click="skipSetup"
            style="margin-top: 12px;"
          >
            跳过设置
          </van-button>
        </div>
      </div>
    </van-popup>

    <!-- 中间写作区域 - 自动填充剩余空间 -->
    <div class="writing-area">
      <van-field
        v-model="title"
        placeholder="输入标题（可选）"
        class="title-input"
        :border="false"
        @focus="onInputFocus"
        @blur="onInputBlur"
      />
      <div class="content-wrapper">
        <van-field
          ref="contentInputRef"
          v-model="content"
          type="textarea"
          placeholder="开始你的创作...&#10;&#10;随心所欲地写下你的想法，可以是故事片段、人物描写、情感抒发或任何你想表达的内容。"
          class="content-input"
          :border="false"
          :autosize="false"
          @input="onContentChange"
          @focus="onInputFocus"
          @blur="onInputBlur"
        />
      </div>
    </div>

    <!-- 固定底部工具栏 -->
    <div class="fixed-footer">
      <!-- 番茄钟倒计时显示 -->
      <div class="pomodoro-timer" v-if="pomodoroDuration > 0 && !isPomodoroFinished">
        <div class="timer-content">
          <span class="timer-icon">🍅</span>
          <span class="timer-label">心流时间</span>
          <span class="timer-value" :class="{ 'warning': remainingTime <= 60 }">
            {{ formatTime(remainingTime) }}
          </span>
          <van-button 
            v-if="isPomodoroRunning"
            size="mini" 
            plain 
            type="warning"
            @click="pausePomodoro"
          >
            暂停
          </van-button>
          <van-button 
            v-else
            size="mini" 
            plain 
            type="primary"
            @click="resumePomodoro"
          >
            继续
          </van-button>
        </div>
        <van-progress 
          :percentage="pomodoroProgress" 
          :show-pivot="false"
          color="linear-gradient(to right, #ff6034, #ee0a24)"
          track-color="#f5f5f5"
          :stroke-width="3"
        />
      </div>

      <!-- 番茄钟完成提示 -->
      <div class="pomodoro-finished" v-if="isPomodoroFinished">
        <span class="finish-icon">🎉</span>
        <span class="finish-text">心流时间已结束！</span>
        <van-button size="mini" type="primary" @click="resetPomodoro">
          重新开始
        </van-button>
      </div>

      <div class="stats-bar">
        <div class="stat-item">
          <van-icon name="edit" />
          <span>{{ wordCount }} 字</span>
        </div>
        <div class="stat-item">
          <van-icon name="clock-o" />
          <span>{{ formatTime(timeSpent) }}</span>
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
          草稿
        </van-button>
        <van-button
          size="small"
          plain
          icon="records"
          @click="showDrafts"
        >
          草稿箱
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
            @click="handleQuickAction('继续写作')"
            :loading="aiLoading && currentAction === '继续写作'"
          >
            ✍️ 续写
          </van-button>
          <van-button
            size="small"
            round
            plain
            type="primary"
            @click="handleQuickAction('优化语言')"
            :loading="aiLoading && currentAction === '优化语言'"
          >
            ✨ 润色
          </van-button>
          <van-button
            size="small"
            round
            plain
            type="primary"
            @click="handleQuickAction('扩展内容')"
            :loading="aiLoading && currentAction === '扩展内容'"
          >
            📝 扩写
          </van-button>
          <van-button
            size="small"
            round
            plain
            type="primary"
            @click="handleQuickAction('写作建议')"
            :loading="aiLoading && currentAction === '写作建议'"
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

    <!-- 草稿箱弹出层 -->
    <van-popup
      v-model:show="showDraftPopup"
      position="bottom"
      round
      :style="{ height: '60%' }"
    >
      <div class="draft-popup">
        <div class="popup-header">
          <span class="popup-title">草稿箱</span>
          <van-icon name="cross" @click="showDraftPopup = false" />
        </div>

        <div class="draft-list" v-if="drafts.length > 0">
          <van-swipe-cell v-for="draft in drafts" :key="draft.id">
            <van-cell
              :title="draft.title || '无标题'"
              :label="`${draft.wordCount} 字 · ${formatDate(draft.updatedAt)}`"
              clickable
              @click="loadDraft(draft)"
            >
              <template #value>
                <span class="draft-preview">{{ draft.preview }}</span>
              </template>
            </van-cell>
            <template #right>
              <van-button
                square
                type="danger"
                text="删除"
                style="height: 100%"
                @click="deleteDraft(draft.id)"
              />
            </template>
          </van-swipe-cell>
        </div>

        <van-empty v-else description="暂无草稿" />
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
            <span class="label">标题：</span>
            <span class="value">{{ title || '无标题' }}</span>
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
      </div>
    </van-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { showToast, showSuccessToast, showConfirmDialog } from 'vant'
import { Preferences } from '@capacitor/preferences'
import { getWritingAssistanceStream, continueWriting, optimizeParagraph } from '@/utils/aiService'

const router = useRouter()

// 番茄时间选项
const pomodoroOptions = [
  { value: 15, label: '15 分钟', desc: '快速练习', icon: '⚡' },
  { value: 25, label: '25 分钟', desc: '经典番茄钟', icon: '🍅' },
  { value: 45, label: '45 分钟', desc: '深度写作', icon: '🔥' },
  { value: 60, label: '60 分钟', desc: '长篇创作', icon: '🚀' },
  { value: 0, label: '不限时', desc: '自由模式', icon: '♾️' }
]

// 番茄钟相关状态
const showPomodoroSetup = ref(true)
const selectedPomodoro = ref(25) // 默认25分钟
const pomodoroDuration = ref(0) // 设定的时长（秒）
const remainingTime = ref(0) // 剩余时间（秒）
const isPomodoroRunning = ref(false)
const isPomodoroFinished = ref(false)
let pomodoroTimer = null

// 番茄钟进度
const pomodoroProgress = computed(() => {
  if (pomodoroDuration.value === 0) return 0
  return Math.round(((pomodoroDuration.value - remainingTime.value) / pomodoroDuration.value) * 100)
})

// 输入框聚焦状态
const isInputFocused = ref(false)
const contentInputRef = ref(null)

// 写作内容
const title = ref('')
const content = ref('')
const wordCount = ref(0)

// 时间统计
const startTime = ref(null)
const timeSpent = ref(0)
let timer = null

// 草稿
const drafts = ref([])
const showDraftPopup = ref(false)
const currentDraftId = ref(null)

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

// 番茄钟相关方法
const startPractice = () => {
  if (selectedPomodoro.value > 0) {
    pomodoroDuration.value = selectedPomodoro.value * 60
    remainingTime.value = pomodoroDuration.value
    isPomodoroRunning.value = true
    isPomodoroFinished.value = false
    startPomodoroTimer()
  }
  showPomodoroSetup.value = false
}

const skipSetup = () => {
  pomodoroDuration.value = 0
  remainingTime.value = 0
  showPomodoroSetup.value = false
}

const startPomodoroTimer = () => {
  if (pomodoroTimer) {
    clearInterval(pomodoroTimer)
  }
  pomodoroTimer = setInterval(() => {
    if (remainingTime.value > 0 && isPomodoroRunning.value) {
      remainingTime.value--
      if (remainingTime.value === 0) {
        isPomodoroFinished.value = true
        isPomodoroRunning.value = false
        showToast({
          message: '🎉 心流时间结束！',
          duration: 3000
        })
      }
    }
  }, 1000)
}

const pausePomodoro = () => {
  isPomodoroRunning.value = false
}

const resumePomodoro = () => {
  isPomodoroRunning.value = true
}

const resetPomodoro = () => {
  showPomodoroSetup.value = true
  isPomodoroFinished.value = false
  isPomodoroRunning.value = false
  remainingTime.value = 0
  pomodoroDuration.value = 0
  if (pomodoroTimer) {
    clearInterval(pomodoroTimer)
    pomodoroTimer = null
  }
}

// 输入框聚焦/失焦处理
const onInputFocus = () => {
  isInputFocused.value = true
}

const onInputBlur = () => {
  // 延迟一下再取消聚焦状态，避免点击其他按钮时闪烁
  setTimeout(() => {
    isInputFocused.value = false
  }, 150)
}

// 格式化日期
const formatDate = (dateStr) => {
  const date = new Date(dateStr)
  const now = new Date()
  const diff = now - date

  if (diff < 60000) return '刚刚'
  if (diff < 3600000) return `${Math.floor(diff / 60000)} 分钟前`
  if (diff < 86400000) return `${Math.floor(diff / 3600000)} 小时前`

  return date.toLocaleDateString()
}

// 清空内容
const clearContent = async () => {
  try {
    await showConfirmDialog({
      title: '确认清空',
      message: '确定要清空当前内容吗？此操作不可恢复。'
    })
    title.value = ''
    content.value = ''
    wordCount.value = 0
    startTime.value = null
    timeSpent.value = 0
    currentDraftId.value = null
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
      id: currentDraftId.value || Date.now().toString(),
      title: title.value,
      content: content.value,
      wordCount: wordCount.value,
      timeSpent: timeSpent.value,
      preview: content.value.slice(0, 50),
      createdAt: currentDraftId.value ? drafts.value.find(d => d.id === currentDraftId.value)?.createdAt : new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }

    // 更新或添加草稿
    const index = drafts.value.findIndex(d => d.id === draft.id)
    if (index !== -1) {
      drafts.value[index] = draft
    } else {
      drafts.value.unshift(draft)
    }

    currentDraftId.value = draft.id
    await saveDraftsToStorage()
    showSuccessToast('已保存草稿')
  } catch (error) {
    console.error('保存草稿失败:', error)
    showToast('保存失败')
  }
}

// 显示草稿箱
const showDrafts = () => {
  showDraftPopup.value = true
}

// 加载草稿
const loadDraft = async (draft) => {
  if (content.value.trim() && content.value !== draft.content) {
    try {
      await showConfirmDialog({
        title: '确认加载',
        message: '当前内容将被替换，是否继续？'
      })
    } catch {
      return
    }
  }

  title.value = draft.title
  content.value = draft.content
  wordCount.value = draft.wordCount
  timeSpent.value = draft.timeSpent || 0
  currentDraftId.value = draft.id
  startTime.value = Date.now() - timeSpent.value * 1000
  showDraftPopup.value = false
  startTimer()
  showToast('已加载草稿')
}

// 删除草稿
const deleteDraft = async (id) => {
  try {
    await showConfirmDialog({
      title: '确认删除',
      message: '确定要删除这个草稿吗？'
    })

    drafts.value = drafts.value.filter(d => d.id !== id)
    await saveDraftsToStorage()

    if (currentDraftId.value === id) {
      currentDraftId.value = null
    }

    showToast('已删除')
  } catch {
    // 用户取消
  }
}

// 保存草稿到存储
const saveDraftsToStorage = async () => {
  await Preferences.set({
    key: 'free_practice_drafts',
    value: JSON.stringify(drafts.value)
  })
}

// 从存储加载草稿
const loadDraftsFromStorage = async () => {
  try {
    const { value } = await Preferences.get({ key: 'free_practice_drafts' })
    if (value) {
      drafts.value = JSON.parse(value)
    }
  } catch (error) {
    console.error('加载草稿失败:', error)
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
    // 保存练习记录
    const practiceId = Date.now().toString()
    const practice = {
      id: practiceId,
      type: 'freewrite',
      typeName: '随心练习',
      title: title.value || '无标题',
      content: content.value,
      wordCount: wordCount.value,
      timeSpent: timeSpent.value,
      createdAt: new Date().toISOString(),
      status: 'pending' // pending, reviewed
    }

    // 保存到练习历史
    const { value } = await Preferences.get({ key: 'practice_history' })
    const history = value ? JSON.parse(value) : []
    history.unshift(practice)
    await Preferences.set({
      key: 'practice_history',
      value: JSON.stringify(history)
    })

    // 如果是草稿，删除草稿
    if (currentDraftId.value) {
      drafts.value = drafts.value.filter(d => d.id !== currentDraftId.value)
      await saveDraftsToStorage()
    }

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

onMounted(() => {
  loadDraftsFromStorage()
})

onUnmounted(() => {
  if (timer) {
    clearInterval(timer)
    timer = null
  }
  if (pomodoroTimer) {
    clearInterval(pomodoroTimer)
    pomodoroTimer = null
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
    if (action === '继续写作') {
      await continueWriting({
        content: content.value,
        wordCount: 150
      }, (chunk, full) => {
        aiResponse.value = full
        scrollToBottom()
      })
    } else if (action === '优化语言') {
      const paragraphs = content.value.split('\n').filter(p => p.trim())
      const lastParagraph = paragraphs[paragraphs.length - 1] || content.value.slice(-200)
      const result = await optimizeParagraph({
        paragraph: lastParagraph,
        style: '更加生动形象、语言更加优美'
      })
      aiResponse.value = result
    } else {
      await getWritingAssistanceStream({
        content: content.value.slice(-500),
        request: action === '扩展内容' 
          ? '请帮我扩展最后一段的内容，增加更多细节和描写'
          : '请针对当前的写作内容，给出3-5条改进建议'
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
.free-practice-page {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: #fff;
  display: flex;
  flex-direction: column;
}

/* 固定顶部导航栏 */
.fixed-header {
  flex-shrink: 0;
  background: #fff;
  padding-top: env(safe-area-inset-top);
  z-index: 100;
}

.fixed-header :deep(.van-nav-bar) {
  background: #fff;
}

/* 中间写作区域 - 自动填充剩余空间 */
.writing-area {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  padding: 0 16px;
}

.title-input {
  flex-shrink: 0;
  font-size: 20px;
  font-weight: 600;
  padding: 12px 0 8px 0;
}

.title-input :deep(.van-field__control) {
  font-size: 20px;
  font-weight: 600;
}

.content-wrapper {
  flex: 1;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
}

.content-input {
  font-size: 16px;
  line-height: 1.8;
  height: 100%;
}

.content-input :deep(.van-field__control) {
  font-size: 16px;
  line-height: 1.8;
  height: 100% !important;
  min-height: 100%;
}

/* 固定底部工具栏 */
.fixed-footer {
  flex-shrink: 0;
  background: #fff;
  border-top: 1px solid #ebedf0;
  padding: 8px 16px;
  padding-bottom: calc(8px + env(safe-area-inset-bottom));
  z-index: 100;
}

/* 番茄时间设置弹窗 */
.pomodoro-setup {
  padding: 24px 20px;
}

.setup-header {
  text-align: center;
  margin-bottom: 24px;
}

.setup-icon {
  font-size: 48px;
  display: block;
  margin-bottom: 12px;
}

.setup-header h3 {
  font-size: 20px;
  font-weight: 600;
  color: #323233;
  margin: 0 0 8px 0;
}

.setup-header p {
  font-size: 14px;
  color: #969799;
  margin: 0;
}

.duration-options {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-bottom: 24px;
}

.duration-option {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 16px;
  border: 2px solid #ebedf0;
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.duration-option:active {
  transform: scale(0.98);
}

.duration-option.active {
  border-color: #667eea;
  background: linear-gradient(135deg, rgba(102, 126, 234, 0.08) 0%, rgba(118, 75, 162, 0.08) 100%);
}

.duration-icon {
  font-size: 24px;
  width: 36px;
  height: 36px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f7f8fa;
  border-radius: 8px;
}

.duration-option.active .duration-icon {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.duration-label {
  font-size: 16px;
  font-weight: 600;
  color: #323233;
  flex: 1;
}

.duration-desc {
  font-size: 12px;
  color: #969799;
}

.duration-option.active .duration-label {
  color: #667eea;
}

.setup-actions {
  margin-top: 8px;
}

/* 番茄钟计时器显示 */
.pomodoro-timer {
  background: linear-gradient(135deg, #fff5f5 0%, #fff0f0 100%);
  border-radius: 12px;
  padding: 12px 16px;
  margin-bottom: 12px;
}

.timer-content {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}

.timer-icon {
  font-size: 20px;
}

.timer-label {
  font-size: 13px;
  color: #969799;
}

.timer-value {
  flex: 1;
  font-size: 20px;
  font-weight: 600;
  color: #323233;
  font-family: 'SF Mono', Monaco, monospace;
}

.timer-value.warning {
  color: #ee0a24;
  animation: pulse 1s ease-in-out infinite;
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.6; }
}

/* 番茄钟完成提示 */
.pomodoro-finished {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  background: linear-gradient(135deg, #e8f8e8 0%, #d4f4d4 100%);
  border-radius: 12px;
  padding: 12px 16px;
  margin-bottom: 12px;
}

.finish-icon {
  font-size: 24px;
}

.finish-text {
  font-size: 15px;
  font-weight: 500;
  color: #07c160;
}

.stats-bar {
  display: flex;
  gap: 24px;
  margin-bottom: 12px;
}

.stat-item {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: #646566;
}

.action-bar {
  display: flex;
  gap: 12px;
}

/* 草稿弹出层 */
.draft-popup {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.popup-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px;
  border-bottom: 1px solid #ebedf0;
}

.popup-title {
  font-size: 16px;
  font-weight: 600;
  color: #323233;
}

.draft-list {
  flex: 1;
  overflow-y: auto;
}

.draft-preview {
  font-size: 12px;
  color: #969799;
  max-width: 100px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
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
}

.info-item {
  display: flex;
  margin-bottom: 8px;
}

.info-item:last-child {
  margin-bottom: 0;
}

.info-item .label {
  color: #969799;
  width: 60px;
}

.info-item .value {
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

.ai-assistant-popup .popup-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.ai-assistant-popup .popup-title {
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
