<template>
  <div class="free-practice-page">
    <van-nav-bar
      title="随心练习"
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

    <div class="practice-container">
      <!-- 写作区域 -->
      <div class="writing-area">
        <van-field
          v-model="title"
          placeholder="输入标题（可选）"
          class="title-input"
          :border="false"
        />
        <van-field
          v-model="content"
          type="textarea"
          placeholder="开始你的创作...&#10;&#10;随心所欲地写下你的想法，可以是故事片段、人物描写、情感抒发或任何你想表达的内容。"
          class="content-input"
          :border="false"
          autosize
          rows="15"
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
  min-height: 100vh;
  background-color: #fff;
  display: flex;
  flex-direction: column;
}

/* 确保导航栏不会被状态栏遮挡 */
.free-practice-page :deep(.van-nav-bar) {
  padding-top: env(safe-area-inset-top);
}

.practice-container {
  flex: 1;
  display: flex;
  flex-direction: column;
  padding-bottom: 120px;
}

.writing-area {
  flex: 1;
  padding: 16px;
}

.title-input {
  font-size: 20px;
  font-weight: 600;
  padding: 8px 0;
  margin-bottom: 8px;
}

.title-input :deep(.van-field__control) {
  font-size: 20px;
  font-weight: 600;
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
