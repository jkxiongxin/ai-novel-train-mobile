<template>
  <div class="practice-select-page page-container">
    <van-nav-bar
      :title="knowledge?.name || '选择练习'"
      left-arrow
      @click-left="router.back()"
      fixed
      placeholder
    />

    <div v-if="knowledge" class="select-content">
      <!-- 题目来源选择 -->
      <div class="source-tabs">
        <div 
          class="source-tab" 
          :class="{ active: questionSource === 'existing' }"
          @click="questionSource = 'existing'"
        >
          <van-icon name="orders-o" size="24" />
          <span>现有题目</span>
          <span class="count" v-if="existingQuestions.length">{{ existingQuestions.length }}题</span>
        </div>
        <div 
          class="source-tab" 
          :class="{ active: questionSource === 'ai' }"
          @click="questionSource = 'ai'"
        >
          <van-icon name="smile-o" size="24" />
          <span>AI生成</span>
          <span class="badge">智能</span>
        </div>
      </div>

      <!-- 现有题目列表 -->
      <div v-if="questionSource === 'existing'" class="existing-section">
        <van-empty v-if="existingQuestions.length === 0" description="暂无题目">
          <van-button type="primary" round size="small" @click="questionSource = 'ai'">
            去AI生成
          </van-button>
        </van-empty>
        
        <div v-else class="question-list">
          <div 
            v-for="question in existingQuestions" 
            :key="question.id"
            class="question-card"
            :class="{ selected: selectedQuestion?.id === question.id }"
            @click="selectExistingQuestion(question)"
          >
            <div class="question-check">
              <van-icon 
                :name="selectedQuestion?.id === question.id ? 'checked' : 'circle'" 
                :color="selectedQuestion?.id === question.id ? '#1989fa' : '#ddd'"
                size="20"
              />
            </div>
            <div class="question-info">
              <div class="question-title">{{ question.title }}</div>
              <div class="question-desc">{{ question.description }}</div>
              <div class="question-meta">
                <van-tag :type="getDifficultyTagType(question.difficulty)" size="mini">
                  {{ getDifficultyLabel(question.difficulty) }}
                </van-tag>
                <span>{{ question.wordCountRange?.min }}-{{ question.wordCountRange?.max }}字</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- AI 生成设置 -->
      <div v-if="questionSource === 'ai'" class="ai-section">
        <div class="setting-card">
          <div class="setting-title">
            <van-icon name="setting-o" />
            <span>生成设置</span>
          </div>

          <!-- 关键描述 -->
          <div class="setting-item">
            <div class="item-label">关键描述（可选）</div>
            <van-field
              v-model="aiSettings.keywords"
              type="textarea"
              placeholder="描述你想要练习的场景或内容，例如：校园恋爱、误会冲突、久别重逢..."
              :autosize="{ minHeight: 60, maxHeight: 100 }"
              class="keywords-input"
            />
          </div>

          <!-- 难度选择 -->
          <div class="setting-item">
            <div class="item-label">难度等级</div>
            <div class="difficulty-options">
              <div 
                v-for="level in difficultyLevels" 
                :key="level.value"
                class="difficulty-option"
                :class="{ active: aiSettings.difficulty === level.value }"
                @click="aiSettings.difficulty = level.value"
              >
                <van-icon :name="level.icon" :color="level.color" size="24" />
                <span class="level-name">{{ level.label }}</span>
                <span class="level-desc">{{ level.desc }}</span>
              </div>
            </div>
          </div>

          <!-- 字数范围 -->
          <div class="setting-item">
            <div class="item-label">字数要求</div>
            <div class="word-count-setting">
              <div class="count-row">
                <div class="count-input">
                  <span class="count-label">最少</span>
                  <van-stepper 
                    v-model="aiSettings.minWords" 
                    :min="50" 
                    :max="aiSettings.maxWords - 50"
                    :step="50"
                    input-width="60px"
                    button-size="28px"
                  />
                  <span>字</span>
                </div>
              </div>

              <div class="count-row">
                <div class="count-input">
                  <span class="count-label">最多</span>
                  <van-stepper 
                    v-model="aiSettings.maxWords" 
                    :min="aiSettings.minWords + 50" 
                    :max="10000"
                    :step="100"
                    input-width="60px"
                    button-size="28px"
                  />
                  <span>字</span>
                </div>
              </div>
            
              <div class="count-note">（请确保“最少”小于“最多”，步长为 50/100）</div>
            </div>
            <div class="preset-counts">
              <span 
                v-for="preset in wordCountPresets" 
                :key="preset.label"
                class="preset-tag"
                @click="applyPreset(preset)"
              >
                {{ preset.label }}
              </span>
            </div>
          </div>
        </div>

        <!-- 生成预览 -->
        <div class="preview-card" v-if="generatedQuestion">
          <div class="preview-title">
            <van-icon name="eye-o" />
            <span>生成预览</span>
            <van-button 
              size="mini" 
              plain 
              type="primary"
              @click="regenerateQuestion"
              :loading="generating"
            >
              重新生成
            </van-button>
          </div>
          <div class="preview-content">
            <h4>{{ generatedQuestion.title }}</h4>
            <p class="preview-desc">{{ generatedQuestion.description }}</p>
            <div class="preview-meta">
              <van-tag :type="getDifficultyTagType(generatedQuestion.difficulty)" size="mini">
                {{ getDifficultyLabel(generatedQuestion.difficulty) }}
              </van-tag>
              <span>{{ generatedQuestion.wordCountRange?.min }}-{{ generatedQuestion.wordCountRange?.max }}字</span>
            </div>
            
            <!-- 详情展开 -->
            <van-collapse v-model="previewExpanded">
              <van-collapse-item name="detail" title="查看详情">
                <div class="preview-detail">
                  <div v-if="generatedQuestion.background" class="detail-item">
                    <div class="detail-label">场景背景</div>
                    <div class="detail-text">{{ generatedQuestion.background }}</div>
                  </div>
                  <div v-if="generatedQuestion.objective" class="detail-item">
                    <div class="detail-label">写作目标</div>
                    <div class="detail-text">{{ generatedQuestion.objective }}</div>
                  </div>
                  <div v-if="generatedQuestion.requirements?.length" class="detail-item">
                    <div class="detail-label">具体要求</div>
                    <ul class="detail-list">
                      <li v-for="(req, i) in generatedQuestion.requirements" :key="i">{{ req }}</li>
                    </ul>
                  </div>
                </div>
              </van-collapse-item>
            </van-collapse>
          </div>
        </div>
      </div>
    </div>

    <!-- 底部操作栏 -->
    <div class="bottom-bar">
      <van-button 
        v-if="questionSource === 'ai' && !generatedQuestion"
        type="primary" 
        block 
        round
        size="large"
        :loading="generating"
        @click="generateQuestion"
      >
        <van-icon name="smile-o" />
        生成题目
      </van-button>
      <van-button 
        v-else
        type="primary" 
        block 
        round
        size="large"
        :disabled="!canStart"
        @click="startPractice"
      >
        <van-icon name="edit" />
        开始练习
      </van-button>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useKnowledgeStore } from '@/stores/knowledge'
import { generateQuestion as aiGenerateQuestion } from '@/utils/aiKnowledgeService'
import { showToast, showLoadingToast, closeToast } from 'vant'

const router = useRouter()
const route = useRoute()
const knowledgeStore = useKnowledgeStore()

// 知识点
const knowledge = computed(() => {
  return knowledgeStore.getKnowledgeById(route.params.id)
})

// 题目来源: existing / ai
const questionSource = ref('existing')

// 现有题目
const existingQuestions = computed(() => {
  return knowledgeStore.getKnowledgeQuestions(route.params.id)
})

// 选中的现有题目
const selectedQuestion = ref(null)

// AI 生成设置
const aiSettings = ref({
  keywords: '',
  difficulty: 'medium',
  minWords: 200,
  maxWords: 1000
})

// 生成的题目
const generatedQuestion = ref(null)
const generating = ref(false)
const previewExpanded = ref([])

// 难度选项
const difficultyLevels = [
  { value: 'easy', label: '简单', desc: '适合初学者', icon: 'smile-o', color: '#67c23a' },
  { value: 'medium', label: '中等', desc: '有一定挑战', icon: 'fire-o', color: '#e6a23c' },
  { value: 'hard', label: '困难', desc: '高难度挑战', icon: 'hot-o', color: '#f56c6c' }
]

// 字数预设
const wordCountPresets = [
  { label: '短篇', min: 50, max: 200 },
  { label: '中篇', min: 200, max: 500 },
  { label: '长篇', min: 500, max: 1000 },
  { label: '超长', min: 1000, max: 3000 }
]

// 是否可以开始
const canStart = computed(() => {
  if (questionSource.value === 'existing') {
    return selectedQuestion.value !== null
  }
  return generatedQuestion.value !== null
})

// 初始化
onMounted(async () => {
  await knowledgeStore.loadData()
  
  if (!knowledge.value) {
    showToast('知识点不存在')
    router.back()
    return
  }
  
  // 如果没有现有题目，默认选择 AI 生成
  if (existingQuestions.value.length === 0) {
    questionSource.value = 'ai'
  }
})

// 切换来源时清空选择
watch(questionSource, () => {
  selectedQuestion.value = null
})

// 选择现有题目
const selectExistingQuestion = (question) => {
  selectedQuestion.value = question
}

// 应用字数预设
const applyPreset = (preset) => {
  aiSettings.value.minWords = preset.min
  aiSettings.value.maxWords = preset.max
}

// 获取难度标签
const getDifficultyLabel = (difficulty) => {
  const level = difficultyLevels.find(l => l.value === difficulty)
  return level?.label || difficulty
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

// 生成题目
const generateQuestion = async () => {
  generating.value = true
  const toast = showLoadingToast({
    message: 'AI 正在生成题目...',
    forbidClick: true,
    duration: 0
  })
  
  try {
    const question = await aiGenerateQuestion(knowledge.value, {
      difficulty: aiSettings.value.difficulty,
      minWords: aiSettings.value.minWords,
      maxWords: aiSettings.value.maxWords,
      keywords: aiSettings.value.keywords
    })
    
    generatedQuestion.value = question
    closeToast()
    showToast('题目生成成功')
  } catch (error) {
    closeToast()
    showToast('生成失败：' + error.message)
  } finally {
    generating.value = false
  }
}

// 重新生成
const regenerateQuestion = async () => {
  generatedQuestion.value = null
  await generateQuestion()
}

// 开始练习
const startPractice = async () => {
  let question
  
  if (questionSource.value === 'existing') {
    question = selectedQuestion.value
  } else {
    // AI 生成的题目需要保存到题库
    question = await knowledgeStore.addQuestion(knowledge.value.id, generatedQuestion.value)
    showToast('题目已保存到题库')
  }
  
  // 跳转到练习页面
  router.push(`/knowledge/practice/${knowledge.value.id}?questionId=${question.id}`)
}
</script>

<style scoped>
.practice-select-page {
  min-height: 100vh;
  background: #f7f8fa;
  padding-bottom: calc(80px + env(safe-area-inset-bottom));
}

.source-tabs {
  display: flex;
  gap: 12px;
  padding: 16px;
  background: #fff;
}

.source-tab {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 16px;
  border-radius: 12px;
  background: #f7f8fa;
  border: 2px solid transparent;
  transition: all 0.3s;
  position: relative;
}

.source-tab.active {
  background: #e8f4ff;
  border-color: #1989fa;
}

.source-tab span {
  font-size: 14px;
  color: #323233;
}

.source-tab .count {
  font-size: 12px;
  color: #969799;
}

.source-tab .badge {
  position: absolute;
  top: 8px;
  right: 8px;
  padding: 2px 6px;
  font-size: 10px;
  color: #fff;
  background: linear-gradient(135deg, #667eea, #764ba2);
  border-radius: 8px;
}

.existing-section,
.ai-section {
  padding: 16px;
}

.question-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.question-card {
  display: flex;
  gap: 12px;
  padding: 16px;
  background: #fff;
  border-radius: 12px;
  border: 2px solid transparent;
  transition: all 0.3s;
}

.question-card.selected {
  border-color: #1989fa;
  background: #f0f9ff;
}

.question-check {
  flex-shrink: 0;
  padding-top: 2px;
}

.question-info {
  flex: 1;
  min-width: 0;
}

.question-title {
  font-size: 15px;
  font-weight: 600;
  color: #323233;
  margin-bottom: 6px;
}

.question-desc {
  font-size: 13px;
  color: #646566;
  line-height: 1.5;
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

.setting-card {
  background: #fff;
  border-radius: 12px;
  padding: 16px;
  margin-bottom: 16px;
}

.setting-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 16px;
  font-weight: 600;
  color: #323233;
  margin-bottom: 16px;
}

.setting-item {
  margin-bottom: 20px;
}

.setting-item:last-child {
  margin-bottom: 0;
}

.item-label {
  font-size: 14px;
  font-weight: 500;
  color: #323233;
  margin-bottom: 10px;
}

.keywords-input {
  background: #f7f8fa;
  border-radius: 8px;
}

.keywords-input :deep(.van-field__body) {
  padding: 8px;
}

.difficulty-options {
  display: flex;
  gap: 10px;
}

.difficulty-option {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 12px 8px;
  background: #f7f8fa;
  border-radius: 10px;
  border: 2px solid transparent;
  transition: all 0.3s;
}

.difficulty-option.active {
  background: #fff;
  border-color: currentColor;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.level-name {
  font-size: 14px;
  font-weight: 600;
  color: #323233;
}

.level-desc {
  font-size: 11px;
  color: #969799;
}

.word-count-setting {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.count-input {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  color: #323233;
}

.count-row {
  display: flex;
  align-items: center;
  gap: 12px;
}

.count-label {
  font-weight: 600;
  width: 48px;
}

.count-note {
  font-size: 12px;
  color: #969799;
  margin-top: 6px;
}

.count-separator {
  color: #969799;
}

.preset-counts {
  display: flex;
  gap: 8px;
  margin-top: 12px;
}

.preset-tag {
  padding: 6px 12px;
  font-size: 12px;
  color: #646566;
  background: #f2f3f5;
  border-radius: 14px;
}

.preset-tag:active {
  background: #e8f4ff;
  color: #1989fa;
}

.preview-card {
  background: #fff;
  border-radius: 12px;
  padding: 16px;
}

.preview-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 16px;
  font-weight: 600;
  color: #323233;
  margin-bottom: 12px;
}

.preview-title .van-button {
  margin-left: auto;
}

.preview-content h4 {
  font-size: 15px;
  color: #323233;
  margin: 0 0 8px;
}

.preview-desc {
  font-size: 13px;
  color: #646566;
  line-height: 1.5;
  margin: 0 0 10px;
}

.preview-meta {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 12px;
  color: #969799;
  margin-bottom: 12px;
}

.preview-detail {
  padding-top: 12px;
}

.detail-item {
  margin-bottom: 12px;
}

.detail-item:last-child {
  margin-bottom: 0;
}

.detail-label {
  font-size: 13px;
  font-weight: 500;
  color: #323233;
  margin-bottom: 4px;
}

.detail-text {
  font-size: 13px;
  color: #646566;
  line-height: 1.5;
}

.detail-list {
  margin: 0;
  padding-left: 20px;
  font-size: 13px;
  color: #646566;
  line-height: 1.6;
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
