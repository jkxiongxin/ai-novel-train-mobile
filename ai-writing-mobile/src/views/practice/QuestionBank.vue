<template>
  <div class="question-bank-page">
    <van-nav-bar
      title="题库"
      left-arrow
      @click-left="$router.back()"
      fixed
      placeholder
      safe-area-inset-top
    />

    <div class="page-content">
      <!-- 筛选区 -->
      <div class="filter-section">
        <van-dropdown-menu>
          <van-dropdown-item v-model="filterType" :options="typeOptions" />
          <van-dropdown-item v-model="filterDifficulty" :options="difficultyOptions" />
        </van-dropdown-menu>
      </div>

      <!-- 题目列表 -->
      <div class="questions-list" v-if="filteredQuestions.length">
        <div 
          class="question-card" 
          v-for="item in filteredQuestions" 
          :key="item.id"
          @click="viewQuestion(item)"
        >
          <div class="card-header">
            <div class="type-tag" :style="{ background: getTypeColor(item.type) }">
              {{ item.typeName }}
            </div>
            <div class="difficulty-tag" :class="item.difficulty">
              {{ getDifficultyText(item.difficulty) }}
            </div>
          </div>
          <h3 class="card-title">{{ item.title }}</h3>
          <p class="card-desc">{{ item.objective }}</p>
          <div class="card-footer">
            <span class="word-range">
              <van-icon name="edit" />
              {{ item.wordCountRange?.min }}-{{ item.wordCountRange?.max }}字
            </span>
            <span class="save-time">{{ formatTime(item.savedAt) }}</span>
          </div>
        </div>
      </div>

      <!-- 空状态 -->
      <van-empty 
        v-else 
        image="search"
        description="暂无保存的题目"
      >
        <van-button type="primary" size="small" @click="$router.push('/practice')">
          去练习
        </van-button>
      </van-empty>
    </div>

    <!-- 题目详情弹窗 -->
    <van-action-sheet v-model:show="showDetail" title="题目详情">
      <div class="detail-content" v-if="selectedQuestion">
        <div class="detail-header">
          <div class="type-tag" :style="{ background: getTypeColor(selectedQuestion.type) }">
            {{ selectedQuestion.typeName }}
          </div>
          <div class="difficulty-tag" :class="selectedQuestion.difficulty">
            {{ getDifficultyText(selectedQuestion.difficulty) }}
          </div>
        </div>

        <h2 class="detail-title">{{ selectedQuestion.title }}</h2>

        <div class="detail-section">
          <h4>场景背景</h4>
          <p>{{ selectedQuestion.background }}</p>
        </div>

        <div class="detail-section" v-if="selectedQuestion.characters?.length">
          <h4>角色设定</h4>
          <div 
            class="character-card" 
            v-for="(char, index) in selectedQuestion.characters" 
            :key="index"
          >
            <div class="char-name">{{ char.name }}</div>
            <div class="char-info">{{ char.identity }} · {{ char.personality }}</div>
            <div class="char-emotion" v-if="char.currentEmotion">
              当前情绪：{{ char.currentEmotion }}
            </div>
          </div>
        </div>

        <div class="detail-section">
          <h4>写作目标</h4>
          <p>{{ selectedQuestion.objective }}</p>
        </div>

        <div class="detail-section" v-if="selectedQuestion.hints?.length">
          <h4>写作提示</h4>
          <ul class="hints-list">
            <li v-for="(hint, index) in selectedQuestion.hints" :key="index">
              {{ hint }}
            </li>
          </ul>
        </div>

        <div class="detail-actions">
          <van-button plain type="danger" @click="deleteQuestion(selectedQuestion.id)">
            删除题目
          </van-button>
          <van-button type="primary" @click="startWriting(selectedQuestion)">
            开始写作
          </van-button>
        </div>
      </div>
    </van-action-sheet>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { Preferences } from '@capacitor/preferences'
import { showConfirmDialog, showSuccessToast } from 'vant'

const router = useRouter()

// 状态
const questions = ref([])
const filterType = ref('')
const filterDifficulty = ref('')
const showDetail = ref(false)
const selectedQuestion = ref(null)

// 类型选项
const typeOptions = [
  { text: '全部类型', value: '' },
  { text: '对话练习', value: 'dialogue' },
  { text: '情绪渲染', value: 'emotion' },
  { text: '战斗描写', value: 'battle' },
  { text: '心理活动', value: 'psychology' },
  { text: '场景描写', value: 'environment' },
  { text: '情节转折', value: 'twist' },
  { text: '章节创作', value: 'chapter' },
  { text: '综合练习', value: 'comprehensive' }
]

// 难度选项
const difficultyOptions = [
  { text: '全部难度', value: '' },
  { text: '简单', value: 'easy' },
  { text: '中等', value: 'medium' },
  { text: '困难', value: 'hard' }
]

// 类型颜色
const typeColors = {
  dialogue: '#667eea',
  emotion: '#f093fb',
  battle: '#ff6b6b',
  psychology: '#4facfe',
  environment: '#07c160',
  twist: '#ffa502',
  chapter: '#a55eea',
  comprehensive: '#1989fa'
}

// 筛选后的题目
const filteredQuestions = computed(() => {
  return questions.value.filter(q => {
    if (filterType.value && q.type !== filterType.value) return false
    if (filterDifficulty.value && q.difficulty !== filterDifficulty.value) return false
    return true
  })
})

// 获取类型颜色
const getTypeColor = (type) => typeColors[type] || '#1989fa'

// 获取难度文本
const getDifficultyText = (difficulty) => {
  const map = { easy: '简单', medium: '中等', hard: '困难' }
  return map[difficulty] || difficulty
}

// 格式化时间
const formatTime = (timestamp) => {
  if (!timestamp) return ''
  const date = new Date(timestamp)
  const now = new Date()
  const diff = now - date
  
  if (diff < 60000) return '刚刚'
  if (diff < 3600000) return `${Math.floor(diff / 60000)}分钟前`
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}小时前`
  if (diff < 604800000) return `${Math.floor(diff / 86400000)}天前`
  
  return `${date.getMonth() + 1}月${date.getDate()}日`
}

// 加载题目
const loadQuestions = async () => {
  try {
    const { value } = await Preferences.get({ key: 'question_bank' })
    if (value) {
      questions.value = JSON.parse(value).sort((a, b) => b.savedAt - a.savedAt)
    }
  } catch (err) {
    console.error('加载题库失败:', err)
  }
}

// 查看题目详情
const viewQuestion = (question) => {
  selectedQuestion.value = question
  showDetail.value = true
}

// 删除题目
const deleteQuestion = async (id) => {
  try {
    await showConfirmDialog({
      title: '确认删除',
      message: '删除后无法恢复，确定要删除这道题目吗？'
    })

    const index = questions.value.findIndex(q => q.id === id)
    if (index !== -1) {
      questions.value.splice(index, 1)
      await Preferences.set({
        key: 'question_bank',
        value: JSON.stringify(questions.value)
      })
      showSuccessToast('删除成功')
      showDetail.value = false
    }
  } catch (err) {
    // 用户取消
  }
}

// 开始写作
const startWriting = async (question) => {
  // 保存当前题目到临时存储
  await Preferences.set({
    key: 'current_question',
    value: JSON.stringify(question)
  })
  
  showDetail.value = false
  router.push('/practice/editor/new')
}

onMounted(() => {
  loadQuestions()
})
</script>

<style scoped>
.question-bank-page {
  min-height: 100vh;
  background: #f7f8fa;
  padding-bottom: env(safe-area-inset-bottom);
}

.question-bank-page :deep(.van-nav-bar) {
  padding-top: env(safe-area-inset-top);
}

.page-content {
  padding: 0 16px 16px;
}

/* 筛选区 */
.filter-section {
  margin: 12px -16px;
  background: white;
}

/* 题目列表 */
.questions-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding-top: 4px;
}

.question-card {
  background: white;
  border-radius: 12px;
  padding: 16px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
}

.card-header {
  display: flex;
  gap: 8px;
  margin-bottom: 12px;
}

.type-tag {
  padding: 4px 10px;
  border-radius: 12px;
  font-size: 12px;
  color: white;
  font-weight: 500;
}

.difficulty-tag {
  padding: 4px 10px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 500;
}

.difficulty-tag.easy {
  background: #e8f5e9;
  color: #2e7d32;
}

.difficulty-tag.medium {
  background: #fff3e0;
  color: #ef6c00;
}

.difficulty-tag.hard {
  background: #ffebee;
  color: #c62828;
}

.card-title {
  font-size: 16px;
  font-weight: 600;
  color: #323233;
  margin: 0 0 8px;
  line-height: 1.4;
}

.card-desc {
  font-size: 14px;
  color: #646566;
  margin: 0 0 12px;
  line-height: 1.5;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.card-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 12px;
  color: #969799;
}

.word-range {
  display: flex;
  align-items: center;
  gap: 4px;
}

/* 详情弹窗 */
.detail-content {
  padding: 16px 20px 30px;
  max-height: 70vh;
  overflow-y: auto;
}

.detail-header {
  display: flex;
  gap: 8px;
  margin-bottom: 16px;
}

.detail-title {
  font-size: 20px;
  font-weight: 600;
  color: #323233;
  margin: 0 0 20px;
  line-height: 1.4;
}

.detail-section {
  margin-bottom: 20px;
}

.detail-section h4 {
  font-size: 14px;
  font-weight: 600;
  color: #323233;
  margin: 0 0 10px;
  padding-left: 10px;
  border-left: 3px solid #1989fa;
}

.detail-section p {
  font-size: 14px;
  color: #646566;
  line-height: 1.7;
  margin: 0;
  background: #f7f8fa;
  padding: 12px;
  border-radius: 8px;
}

.character-card {
  background: #f7f8fa;
  padding: 12px;
  border-radius: 8px;
  margin-bottom: 10px;
}

.character-card:last-child {
  margin-bottom: 0;
}

.char-name {
  font-size: 15px;
  font-weight: 600;
  color: #323233;
  margin-bottom: 6px;
}

.char-info {
  font-size: 13px;
  color: #646566;
  margin-bottom: 4px;
}

.char-emotion {
  font-size: 13px;
  color: #1989fa;
  font-style: italic;
}

.hints-list {
  margin: 0;
  padding-left: 20px;
  background: #f7f8fa;
  border-radius: 8px;
  padding: 12px 12px 12px 32px;
}

.hints-list li {
  font-size: 14px;
  color: #646566;
  line-height: 1.7;
  margin-bottom: 6px;
}

.hints-list li:last-child {
  margin-bottom: 0;
}

.detail-actions {
  display: flex;
  gap: 12px;
  margin-top: 24px;
}

.detail-actions .van-button {
  flex: 1;
}
</style>
