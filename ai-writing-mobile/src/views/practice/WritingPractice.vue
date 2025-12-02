<template>
  <div class="writing-practice-page">
    <van-nav-bar
      :title="currentType?.name || '写作练习'"
      left-arrow
      @click-left="onClickLeft"
      fixed
      placeholder
      safe-area-inset-top
    />

    <div class="practice-content">
      <!-- 当前类型信息 -->
      <div class="type-info-card" :style="{ background: currentType?.gradient }">
        <div class="type-icon">{{ currentType?.icon }}</div>
        <div class="type-details">
          <h2>{{ currentType?.name }}</h2>
          <p>{{ currentType?.description }}</p>
          <p class="training-goal">训练目标：{{ currentType?.trainingGoal }}</p>
        </div>
        <van-tag
          :type="getDifficultyType(currentDifficulty)"
          size="large"
          class="difficulty-tag"
        >
          {{ getDifficultyLabel(currentDifficulty) }}
        </van-tag>
      </div>

      <!-- 生成题目区域 -->
      <div class="generate-section" v-if="!currentQuestion && !generating">
        <div class="generate-card">
          <van-icon name="guide-o" size="48" color="#667eea" />
          <h3>生成专项练习题目</h3>
          <p>AI 将根据您选择的练习类型和难度等级生成专项训练题目</p>
          
          <!-- 题目设置 -->
          <div class="question-settings" v-if="showSettings">
            <van-field
              v-model="customSettings.theme"
              label="情景主题"
              placeholder="输入您想要的情景主题（可选）"
              clearable
            />
            <div class="character-settings">
              <div class="settings-title">自定义角色</div>
              <div
                v-for="(char, index) in customSettings.characters"
                :key="index"
                class="character-item"
              >
                <van-field
                  v-model="char.name"
                  label="角色名"
                  placeholder="输入角色名"
                  clearable
                />
                <van-field
                  v-model="char.identity"
                  label="身份"
                  placeholder="如：剑客、商人、学生等"
                  clearable
                />
                <van-field
                  v-model="char.personality"
                  label="性格"
                  placeholder="如：豪爽、谨慎、活泼等"
                  clearable
                />
                <van-button
                  v-if="customSettings.characters.length > 1"
                  size="small"
                  type="danger"
                  plain
                  @click="removeCharacter(index)"
                >
                  删除角色
                </van-button>
              </div>
              <van-button
                type="primary"
                size="small"
                plain
                @click="addCharacter"
                style="margin-top: 8px;"
              >
                添加角色
              </van-button>
            </div>
          </div>
          
          <div class="button-group">
            <van-button
              plain
              type="primary"
              @click="toggleSettings"
            >
              {{ showSettings ? '收起设置' : '题目设置' }}
            </van-button>
            <van-button
              type="primary"
              round
              block
              icon="magic-stick"
              @click="generateQuestion"
              style="flex: 1;"
            >
              生成题目
            </van-button>
          </div>
        </div>
      </div>

      <!-- 生成中 -->
      <div class="generating-section" v-if="generating">
        <van-loading type="spinner" size="48" color="#667eea" />
        <p class="generating-text">AI 正在生成题目...</p>
        <p class="generating-hint">{{ generatingHint }}</p>
      </div>

      <!-- 题目展示 -->
      <div class="question-section" v-if="currentQuestion && !generating">
        <div class="question-card">
          <div class="question-header">
            <h3>{{ currentQuestion.title }}</h3>
            <van-button
              size="small"
              plain
              type="primary"
              icon="replay"
              @click="generateQuestion"
            >
              换一题
            </van-button>
          </div>

          <!-- 场景背景 -->
          <div class="question-block">
            <div class="block-title">
              <van-icon name="description" />
              <span>场景背景</span>
            </div>
            <p class="block-content">{{ currentQuestion.background }}</p>
          </div>

          <!-- 角色信息 -->
          <div class="question-block" v-if="currentQuestion.characters?.length">
            <div class="block-title">
              <van-icon name="friends-o" />
              <span>角色信息</span>
            </div>
            <div class="characters-list">
              <div
                v-for="(char, index) in currentQuestion.characters"
                :key="index"
                class="character-item"
              >
                <div class="char-name">{{ char.name }}</div>
                <div class="char-info">
                  <span v-if="char.identity">身份：{{ char.identity }}</span>
                  <span v-if="char.personality">性格：{{ char.personality }}</span>
                  <span v-if="char.currentEmotion">情绪：{{ char.currentEmotion }}</span>
                  <span v-if="char.speakingStyle">说话风格：{{ char.speakingStyle }}</span>
                </div>
              </div>
            </div>
          </div>

          <!-- 写作目标 -->
          <div class="question-block">
            <div class="block-title">
              <van-icon name="aim" />
              <span>写作目标</span>
            </div>
            <p class="block-content">{{ currentQuestion.objective }}</p>
          </div>

          <!-- 字数要求 -->
          <div class="question-meta">
            <div class="meta-item">
              <van-icon name="edit" />
              <span>字数：{{ currentQuestion.wordCountRange?.min }}-{{ currentQuestion.wordCountRange?.max }}字</span>
            </div>
          </div>

          <!-- 评审重点 -->
          <div class="question-block" v-if="currentQuestion.evaluationFocus?.length">
            <div class="block-title">
              <van-icon name="medal-o" />
              <span>评审重点</span>
            </div>
            <div class="focus-tags">
              <van-tag
                v-for="(focus, index) in currentQuestion.evaluationFocus"
                :key="index"
                type="primary"
                plain
                size="medium"
              >
                {{ focus }}
              </van-tag>
            </div>
          </div>

          <!-- 写作提示 -->
          <van-collapse v-model="activeCollapse">
            <van-collapse-item title="写作提示" name="hints" v-if="currentQuestion.hints?.length">
              <ul class="hints-list">
                <li v-for="(hint, index) in currentQuestion.hints" :key="index">{{ hint }}</li>
              </ul>
            </van-collapse-item>
          </van-collapse>
        </div>

        <!-- 开始写作按钮 -->
        <div class="action-buttons">
          <van-button
            plain
            type="primary"
            icon="star-o"
            @click="saveToQuestionBank"
          >
            保存到题库
          </van-button>
          <van-button
            type="primary"
            icon="edit"
            @click="startWriting"
          >
            开始写作
          </van-button>
        </div>
      </div>

      <!-- 题库入口 -->
      <div class="question-bank-entry" v-if="!generating">
        <van-cell
          title="从题库选择"
          is-link
          icon="notes-o"
          :value="`${questionBankCount} 道题`"
          @click="goToQuestionBank"
        />
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { showToast, showSuccessToast, showLoadingToast, closeToast } from 'vant'
import { Preferences } from '@capacitor/preferences'
import { generatePracticeQuestion } from '@/utils/aiService'

const router = useRouter()
const route = useRoute()

// 练习类型定义
const practiceTypes = {
  dialogue: {
    key: 'dialogue',
    name: '人物对白',
    icon: '💬',
    gradient: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    description: '角色对话写作训练',
    trainingGoal: '语气、性格体现、潜台词'
  },
  emotion: {
    key: 'emotion',
    name: '情绪渲染',
    icon: '❤️',
    gradient: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
    description: '情绪氛围传达训练',
    trainingGoal: '文字感染力、氛围营造'
  },
  battle: {
    key: 'battle',
    name: '战斗场景',
    icon: '⚔️',
    gradient: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
    description: '动作打斗描写训练',
    trainingGoal: '节奏感、画面感'
  },
  psychology: {
    key: 'psychology',
    name: '心理活动',
    icon: '🧠',
    gradient: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
    description: '内心独白描写训练',
    trainingGoal: '心理刻画深度'
  },
  environment: {
    key: 'environment',
    name: '环境描写',
    icon: '🌄',
    gradient: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
    description: '场景环境描写训练',
    trainingGoal: '环境烘托、氛围渲染'
  },
  twist: {
    key: 'twist',
    name: '情节转折',
    icon: '🔄',
    gradient: 'linear-gradient(135deg, #a18cd1 0%, #fbc2eb 100%)',
    description: '转折设计呈现训练',
    trainingGoal: '情节张力、意外感'
  },
  chapter: {
    key: 'chapter',
    name: '章节创作',
    icon: '📖',
    gradient: 'linear-gradient(135deg, #ff9a9e 0%, #fecfef 100%)',
    description: '完整章节创作训练',
    trainingGoal: '综合能力、结构把控'
  },
  comprehensive: {
    key: 'comprehensive',
    name: '综合训练',
    icon: '⭐',
    gradient: 'linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%)',
    description: '多元素融合训练',
    trainingGoal: '全面能力提升'
  }
}

// 当前类型和难度
const currentType = computed(() => {
  const typeKey = route.query.type || route.params.type || 'dialogue'
  return practiceTypes[typeKey] || practiceTypes.dialogue
})
const currentDifficulty = computed(() => route.query.difficulty || route.params.difficulty || 'medium')

// 状态
const generating = ref(false)
const generatingHint = ref('正在构思题目...')
const currentQuestion = ref(null)
const activeCollapse = ref([])
const questionBankCount = ref(0)

// 生成提示
const generatingHints = [
  '正在构思题目...',
  '正在设计场景背景...',
  '正在创建角色...',
  '正在设置写作目标...',
  '正在完善题目细节...'
]

// 自定义设置
const showSettings = ref(false)
const customSettings = ref({
  theme: '',
  characters: [
    { name: '', identity: '', personality: '' }
  ]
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
const onClickLeft = () => {
  router.back()
}

// 切换设置面板
const toggleSettings = () => {
  showSettings.value = !showSettings.value
}

// 添加角色
const addCharacter = () => {
  customSettings.value.characters.push({
    name: '',
    identity: '',
    personality: ''
  })
}

// 删除角色
const removeCharacter = (index) => {
  if (customSettings.value.characters.length > 1) {
    customSettings.value.characters.splice(index, 1)
  }
}

// 生成题目
const generateQuestion = async () => {
  generating.value = true
  currentQuestion.value = null

  // 更新生成提示
  let hintIndex = 0
  const hintTimer = setInterval(() => {
    hintIndex = (hintIndex + 1) % generatingHints.length
    generatingHint.value = generatingHints[hintIndex]
  }, 1500)

  try {
    const result = await generatePracticeQuestion({
      type: currentType.value.key,
      typeName: currentType.value.name,
      difficulty: currentDifficulty.value,
      trainingGoal: currentType.value.trainingGoal,
      customSettings: customSettings.value
    })

    currentQuestion.value = {
      id: Date.now().toString(),
      type: currentType.value.key,
      typeName: currentType.value.name,
      difficulty: currentDifficulty.value,
      ...result,
      createdAt: new Date().toISOString()
    }
  } catch (error) {
    console.error('生成题目失败:', error)
    showToast(error.message || '生成失败，请检查 AI 配置')
  } finally {
    clearInterval(hintTimer)
    generating.value = false
  }
}

// 保存到题库
const saveToQuestionBank = async () => {
  if (!currentQuestion.value) return

  try {
    const { value } = await Preferences.get({ key: 'question_bank' })
    const questions = value ? JSON.parse(value) : []

    // 检查是否已存在
    if (questions.find(q => q.id === currentQuestion.value.id)) {
      showToast('题目已在题库中')
      return
    }

    questions.unshift({
      ...currentQuestion.value,
      isFavorite: false,
      useCount: 0
    })

    await Preferences.set({
      key: 'question_bank',
      value: JSON.stringify(questions)
    })

    questionBankCount.value = questions.length
    showSuccessToast('已保存到题库')
  } catch (error) {
    console.error('保存失败:', error)
    showToast('保存失败')
  }
}

// 开始写作
const startWriting = async () => {
  if (!currentQuestion.value) return

  // 先保存题目到临时存储
  await Preferences.set({
    key: 'current_question',
    value: JSON.stringify(currentQuestion.value)
  })

  router.replace({
    name: 'PracticeEditor',
    params: { id: currentQuestion.value.id }
  })
}

// 跳转到题库
const goToQuestionBank = () => {
  router.push({
    path: '/practice/questions',
    query: { type: currentType.value.key }
  })
}

// 加载题库数量
const loadQuestionBankCount = async () => {
  try {
    const { value } = await Preferences.get({ key: 'question_bank' })
    const questions = value ? JSON.parse(value) : []
    questionBankCount.value = questions.filter(
      q => q.type === currentType.value.key
    ).length
  } catch (error) {
    console.error('加载题库失败:', error)
  }
}

// 页面加载时自动生成题目
onMounted(() => {
  loadQuestionBankCount()
  // 自动开始生成题目
  generateQuestion()
})
</script>

<style scoped>
.writing-practice-page {
  min-height: 100vh;
  background-color: #f7f8fa;
  padding-bottom: 20px;
}

.practice-content {
  padding: 16px;
}

/* 类型信息卡片 */
.type-info-card {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 20px;
  border-radius: 16px;
  color: white;
  margin-bottom: 20px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  position: relative;
}

.type-icon {
  font-size: 48px;
  flex-shrink: 0;
}

.type-details {
  flex: 1;
  min-width: 0;
}

.type-details h2 {
  font-size: 20px;
  font-weight: 600;
  margin: 0 0 4px 0;
}

.type-details p {
  font-size: 14px;
  margin: 0;
  opacity: 0.9;
}

.training-goal {
  margin-top: 8px !important;
  font-size: 12px !important;
  opacity: 0.85;
}

.difficulty-tag {
  position: absolute;
  top: 12px;
  right: 12px;
}

/* 生成区域 */
.generate-section {
  margin-bottom: 20px;
}

.generate-card {
  background: white;
  border-radius: 16px;
  padding: 40px 24px;
  text-align: center;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
}

.generate-card h3 {
  font-size: 18px;
  font-weight: 600;
  color: #323233;
  margin: 16px 0 8px;
}

.generate-card p {
  font-size: 14px;
  color: #969799;
  margin: 0 0 24px;
  line-height: 1.6;
}

/* 生成中 */
.generating-section {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 20px;
  background: white;
  border-radius: 16px;
  margin-bottom: 20px;
}

.generating-text {
  margin-top: 24px;
  font-size: 16px;
  color: #323233;
  font-weight: 500;
}

.generating-hint {
  margin-top: 8px;
  font-size: 14px;
  color: #969799;
}

/* 题目展示 */
.question-section {
  margin-bottom: 20px;
}

.question-card {
  background: white;
  border-radius: 16px;
  padding: 20px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
}

.question-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 20px;
}

.question-header h3 {
  font-size: 18px;
  font-weight: 600;
  color: #323233;
  margin: 0;
  flex: 1;
  line-height: 1.4;
}

.question-block {
  margin-bottom: 20px;
}

.block-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 15px;
  font-weight: 600;
  color: #323233;
  margin-bottom: 10px;
}

.block-title .van-icon {
  color: #667eea;
}

.block-content {
  font-size: 14px;
  color: #646566;
  line-height: 1.8;
  margin: 0;
  background: #f7f8fa;
  padding: 12px;
  border-radius: 8px;
}

/* 角色列表 */
.characters-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.character-item {
  background: #f7f8fa;
  padding: 12px;
  border-radius: 8px;
}

.char-name {
  font-size: 15px;
  font-weight: 600;
  color: #323233;
  margin-bottom: 8px;
}

.char-info {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  font-size: 13px;
  color: #646566;
}

.char-info span {
  background: white;
  padding: 4px 8px;
  border-radius: 4px;
}

/* 元信息 */
.question-meta {
  display: flex;
  gap: 20px;
  margin-bottom: 20px;
  padding: 12px;
  background: #f7f8fa;
  border-radius: 8px;
}

.meta-item {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 14px;
  color: #646566;
}

.meta-item .van-icon {
  color: #667eea;
}

/* 评审重点标签 */
.focus-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

/* 写作提示 */
.hints-list {
  margin: 0;
  padding-left: 20px;
  font-size: 14px;
  color: #646566;
  line-height: 1.8;
}

/* 操作按钮 */
.action-buttons {
  display: flex;
  gap: 12px;
  margin-top: 20px;
}

.action-buttons .van-button {
  flex: 1;
}

/* 题库入口 */
.question-bank-entry {
  background: white;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
}
</style>
