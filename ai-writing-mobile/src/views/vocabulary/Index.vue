<template>
  <div class="vocabulary-page">
    <van-nav-bar title="词汇学习" fixed placeholder>
      <template #right>
        <van-icon name="search" size="18" @click="showSearchSheet = true" />
      </template>
    </van-nav-bar>

    <!-- Tab 切换 -->
    <van-tabs v-model:active="activeTab" sticky offset-top="46px" @change="onTabChange">
      <!-- 词汇库 Tab -->
      <van-tab title="词汇库" name="library">
        <div class="tab-content">
          <!-- 分类筛选 -->
          <div class="category-filter">
            <van-tabs v-model:active="vocabularyStore.currentCategory" type="card" @change="onCategoryChange">
              <van-tab
                v-for="cat in vocabularyStore.categories"
                :key="cat.key"
                :title="cat.name"
                :name="cat.key"
              >
                <template #title>
                  <van-icon :name="cat.icon" />
                  <span>{{ cat.name }}</span>
                </template>
              </van-tab>
            </van-tabs>
          </div>

          <!-- 词汇列表 -->
          <div class="vocabulary-list">
            <van-list
              v-model:loading="loading"
              :finished="finished"
              finished-text="没有更多了"
              @load="onLoad"
            >
              <div
                v-for="word in displayWords"
                :key="word.id"
                class="word-card"
                @click="showWordDetail(word)"
              >
                <div class="word-header">
                  <div class="word-title">
                    <h3>{{ word.word }}</h3>
                    <van-tag
                      :type="getDifficultyType(word.difficulty)"
                      size="mini"
                    >
                      {{ getDifficultyLabel(word.difficulty) }}
                    </van-tag>
                  </div>
                  <van-icon
                    :name="vocabularyStore.isInWordBook(word.id) ? 'star' : 'star-o'"
                    :color="vocabularyStore.isInWordBook(word.id) ? '#ff976a' : '#c8c9cc'"
                    size="20"
                    @click.stop="toggleWordBook(word)"
                  />
                </div>
                <div class="word-pronunciation">{{ word.pronunciation }}</div>
                <div class="word-definition">{{ word.definition }}</div>
                <div class="word-tags">
                  <van-tag v-for="tag in word.tags" :key="tag" plain size="mini">
                    {{ tag }}
                  </van-tag>
                </div>
              </div>
            </van-list>
          </div>
        </div>
      </van-tab>

      <!-- 我的单词本 Tab -->
      <van-tab title="单词本" name="wordbook">
        <div class="tab-content">
          <!-- 统计卡片 -->
          <div class="stats-card">
            <div class="stat-item">
              <div class="stat-value">{{ vocabularyStore.wordBookStats.total }}</div>
              <div class="stat-label">总数</div>
            </div>
            <div class="stat-item">
              <div class="stat-value">{{ vocabularyStore.wordBookStats.mastered }}</div>
              <div class="stat-label">已掌握</div>
            </div>
            <div class="stat-item">
              <div class="stat-value">{{ vocabularyStore.wordBookStats.learning }}</div>
              <div class="stat-label">学习中</div>
            </div>
            <div class="stat-item">
              <div class="stat-value">{{ vocabularyStore.wordBookStats.new }}</div>
              <div class="stat-label">未学习</div>
            </div>
          </div>

          <!-- 单词本列表 -->
          <div class="wordbook-list">
            <van-empty
              v-if="vocabularyStore.myWordBook.length === 0"
              description="还没有收藏词汇"
            >
              <van-button type="primary" round @click="activeTab = 'library'">
                去词汇库看看
              </van-button>
            </van-empty>

            <div
              v-for="word in vocabularyStore.myWordBook"
              :key="word.id"
              class="word-card"
              @click="showWordDetail(word)"
            >
              <div class="word-header">
                <div class="word-title">
                  <h3>{{ word.word }}</h3>
                  <van-tag
                    :type="getMasteryType(vocabularyStore.getWordMastery(word.id))"
                    size="mini"
                  >
                    掌握度 {{ vocabularyStore.getWordMastery(word.id) }}%
                  </van-tag>
                </div>
                <van-icon
                  name="star"
                  color="#ff976a"
                  size="20"
                  @click.stop="toggleWordBook(word)"
                />
              </div>
              <div class="word-pronunciation">{{ word.pronunciation }}</div>
              <div class="word-definition">{{ word.definition }}</div>
              <div class="word-meta">
                <span class="added-time">
                  收藏于 {{ formatDate(word.addedAt) }}
                </span>
              </div>
            </div>
          </div>
        </div>
      </van-tab>

      <!-- 词汇练习 Tab -->
      <van-tab title="练习" name="practice">
        <div class="tab-content">
          <!-- 练习模式选择 -->
          <div class="practice-modes">
            <div class="mode-card" @click="startPractice('spelling')">
              <div class="mode-icon" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);">
                <van-icon name="edit" size="28" color="#fff" />
              </div>
              <div class="mode-info">
                <h3>拼写练习</h3>
                <p>根据定义写出词汇</p>
              </div>
              <van-icon name="arrow" />
            </div>

            <div class="mode-card" @click="startPractice('meaning')">
              <div class="mode-icon" style="background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);">
                <van-icon name="orders-o" size="28" color="#fff" />
              </div>
              <div class="mode-info">
                <h3>词义匹配</h3>
                <p>选择正确的词义解释</p>
              </div>
              <van-icon name="arrow" />
            </div>

            <div class="mode-card" @click="startPractice('usage')">
              <div class="mode-icon" style="background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);">
                <van-icon name="records" size="28" color="#fff" />
              </div>
              <div class="mode-info">
                <h3>用法练习</h3>
                <p>在句子中填入合适的词汇</p>
              </div>
              <van-icon name="arrow" />
            </div>

            <div class="mode-card" @click="startPractice('comprehensive')">
              <div class="mode-icon" style="background: linear-gradient(135deg, #fa709a 0%, #fee140 100%);">
                <van-icon name="shield-o" size="28" color="#fff" />
              </div>
              <div class="mode-info">
                <h3>综合测试</h3>
                <p>全面检验词汇掌握情况</p>
              </div>
              <van-icon name="arrow" />
            </div>
          </div>

          <!-- 最近练习记录 -->
          <div class="recent-practice">
            <div class="section-title">最近练习</div>
            <van-empty v-if="recentPractices.length === 0" description="还没有练习记录" />
            <div v-else class="practice-records">
              <div
                v-for="record in recentPractices"
                :key="record.id"
                class="record-item"
              >
                <van-icon :name="record.icon" :color="record.color" />
                <div class="record-info">
                  <div class="record-title">{{ record.title }}</div>
                  <div class="record-time">{{ formatDate(record.time) }}</div>
                </div>
                <div class="record-score">{{ record.score }}分</div>
              </div>
            </div>
          </div>
        </div>
      </van-tab>

      <!-- 写作分析 Tab -->
      <van-tab title="写作分析" name="analysis">
        <div class="tab-content">
          <div class="analysis-intro">
            <van-icon name="bar-chart-o" size="48" color="#1989fa" />
            <h3>写作词汇分析</h3>
            <p>分析你的写作作品，了解词汇使用情况，获得个性化提升建议</p>
          </div>

          <div class="analysis-actions">
            <van-button type="primary" block round @click="showUploadSheet = true">
              <van-icon name="plus" />
              上传作品进行分析
            </van-button>
          </div>

          <!-- 历史分析记录 -->
          <div class="analysis-history">
            <div class="section-title">分析记录</div>
            <van-empty v-if="analysisRecords.length === 0" description="还没有分析记录" />
            <div v-else class="analysis-list">
              <div
                v-for="record in analysisRecords"
                :key="record.id"
                class="analysis-card"
                @click="viewAnalysis(record)"
              >
                <div class="analysis-header">
                  <h4>{{ record.title }}</h4>
                  <van-tag type="success" size="mini">已完成</van-tag>
                </div>
                <div class="analysis-stats">
                  <span>总字数: {{ record.wordCount }}</span>
                  <span>词汇多样性: {{ record.diversity }}%</span>
                  <span>高级词汇: {{ record.advancedWords }}</span>
                </div>
                <div class="analysis-time">{{ formatDate(record.time) }}</div>
              </div>
            </div>
          </div>
        </div>
      </van-tab>
    </van-tabs>

    <!-- 词汇详情弹窗 -->
    <van-popup
      v-model:show="showDetailPopup"
      position="bottom"
      round
      :style="{ height: '70%' }"
    >
      <div v-if="selectedWord" class="word-detail">
        <div class="detail-header">
          <h2>{{ selectedWord.word }}</h2>
          <van-icon
            :name="vocabularyStore.isInWordBook(selectedWord.id) ? 'star' : 'star-o'"
            :color="vocabularyStore.isInWordBook(selectedWord.id) ? '#ff976a' : '#c8c9cc'"
            size="24"
            @click="toggleWordBook(selectedWord)"
          />
        </div>

        <div class="detail-pronunciation">
          <van-icon name="volume-o" />
          {{ selectedWord.pronunciation }}
        </div>

        <div class="detail-section">
          <h3>释义</h3>
          <p>{{ selectedWord.definition }}</p>
        </div>

        <div class="detail-section">
          <h3>例句</h3>
          <p class="example-text">{{ selectedWord.example }}</p>
        </div>

        <div class="detail-section">
          <h3>用法说明</h3>
          <p>{{ selectedWord.usage }}</p>
        </div>

        <div class="detail-section">
          <h3>标签</h3>
          <div class="detail-tags">
            <van-tag v-for="tag in selectedWord.tags" :key="tag" type="primary" plain>
              {{ tag }}
            </van-tag>
          </div>
        </div>

        <div v-if="vocabularyStore.isInWordBook(selectedWord.id)" class="detail-section">
          <h3>学习进度</h3>
          <div class="mastery-progress">
            <van-progress
              :percentage="vocabularyStore.getWordMastery(selectedWord.id)"
              :color="getMasteryColor(vocabularyStore.getWordMastery(selectedWord.id))"
              stroke-width="8"
            />
            <span class="mastery-text">
              掌握度: {{ vocabularyStore.getWordMastery(selectedWord.id) }}%
            </span>
          </div>
        </div>

        <div class="detail-actions">
          <van-button
            v-if="!vocabularyStore.isInWordBook(selectedWord.id)"
            type="primary"
            block
            round
            @click="toggleWordBook(selectedWord)"
          >
            <van-icon name="star-o" />
            加入单词本
          </van-button>
          <van-button
            v-else
            type="default"
            block
            round
            @click="toggleWordBook(selectedWord)"
          >
            <van-icon name="star" />
            移出单词本
          </van-button>
        </div>
      </div>
    </van-popup>

    <!-- 搜索弹窗 -->
    <van-popup
      v-model:show="showSearchSheet"
      position="top"
      :style="{ height: '100%' }"
    >
      <div class="search-panel">
        <van-nav-bar title="搜索词汇" left-arrow @click-left="showSearchSheet = false" />
        <van-search
          v-model="searchKeyword"
          placeholder="输入词汇或拼音"
          autofocus
          @search="onSearch"
        />
        <div v-if="searchResults.length > 0" class="search-results">
          <div
            v-for="word in searchResults"
            :key="word.id"
            class="search-result-item"
            @click="showWordDetail(word); showSearchSheet = false"
          >
            <div class="result-word">{{ word.word }}</div>
            <div class="result-pronunciation">{{ word.pronunciation }}</div>
          </div>
        </div>
        <van-empty v-else-if="searchKeyword" description="未找到匹配的词汇" />
      </div>
    </van-popup>

    <!-- 上传作品弹窗 -->
    <van-popup
      v-model:show="showUploadSheet"
      position="bottom"
      round
      :style="{ height: '60%' }"
    >
      <div class="upload-panel">
        <div class="panel-header">
          <span class="cancel-btn" @click="showUploadSheet = false">取消</span>
          <span class="panel-title">上传作品</span>
          <span class="confirm-btn" @click="startAnalysis">分析</span>
        </div>
        <van-field
          v-model="uploadTitle"
          placeholder="作品标题"
          class="upload-title-input"
        />
        <van-field
          v-model="uploadContent"
          type="textarea"
          placeholder="粘贴或输入你的作品内容..."
          :autosize="{ minHeight: 200 }"
        />
      </div>
    </van-popup>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useVocabularyStore } from '@/stores/vocabulary'
import { showToast, showSuccessToast, showLoadingToast, closeToast } from 'vant'

const vocabularyStore = useVocabularyStore()

// Tab 状态
const activeTab = ref('library')

// 词汇列表状态
const loading = ref(false)
const finished = ref(false)
const displayWords = ref([])

// 弹窗状态
const showDetailPopup = ref(false)
const showSearchSheet = ref(false)
const showUploadSheet = ref(false)

// 选中的词汇
const selectedWord = ref(null)

// 搜索
const searchKeyword = ref('')
const searchResults = ref([])

// 上传分析
const uploadTitle = ref('')
const uploadContent = ref('')

// 练习记录（模拟数据）
const recentPractices = ref([
  {
    id: 1,
    title: '拼写练习',
    icon: 'edit',
    color: '#667eea',
    score: 85,
    time: Date.now() - 86400000
  },
  {
    id: 2,
    title: '词义匹配',
    icon: 'orders-o',
    color: '#f093fb',
    score: 92,
    time: Date.now() - 172800000
  }
])

// 分析记录（模拟数据）
const analysisRecords = ref([
  {
    id: 1,
    title: '我的暑假生活',
    wordCount: 523,
    diversity: 78,
    advancedWords: 15,
    time: Date.now() - 259200000
  }
])

// 初始化
onMounted(async () => {
  await vocabularyStore.init()
  loadVocabularyList()
})

// 加载词汇列表
const loadVocabularyList = () => {
  loading.value = true
  setTimeout(() => {
    displayWords.value = vocabularyStore.getVocabularyByCategory
    loading.value = false
    finished.value = true
  }, 500)
}

// 列表加载更多
const onLoad = () => {
  // 在实际应用中这里会加载更多数据
  finished.value = true
}

// Tab 切换
const onTabChange = (name) => {
  console.log('切换到', name)
}

// 分类切换
const onCategoryChange = () => {
  displayWords.value = []
  finished.value = false
  loadVocabularyList()
}

// 显示词汇详情
const showWordDetail = (word) => {
  selectedWord.value = word
  showDetailPopup.value = true
}

// 切换单词本状态
const toggleWordBook = async (word) => {
  if (vocabularyStore.isInWordBook(word.id)) {
    await vocabularyStore.removeFromWordBook(word.id)
    showToast('已移出单词本')
  } else {
    const success = await vocabularyStore.addToWordBook(word)
    if (success) {
      showSuccessToast('已加入单词本')
    } else {
      showToast('该词已在单词本中')
    }
  }
}

// 搜索
const onSearch = () => {
  if (!searchKeyword.value.trim()) {
    searchResults.value = []
    return
  }

  const keyword = searchKeyword.value.toLowerCase()
  searchResults.value = vocabularyStore.systemVocabulary.filter(
    word =>
      word.word.toLowerCase().includes(keyword) ||
      word.pronunciation.toLowerCase().includes(keyword) ||
      word.definition.toLowerCase().includes(keyword)
  )
}

// 开始练习
const startPractice = (mode) => {
  if (vocabularyStore.myWordBook.length === 0) {
    showToast('请先收藏一些词汇')
    return
  }
  showToast(`${getModeTitle(mode)}功能开发中`)
}

const getModeTitle = (mode) => {
  const titles = {
    spelling: '拼写练习',
    meaning: '词义匹配',
    usage: '用法练习',
    comprehensive: '综合测试'
  }
  return titles[mode]
}

// 开始分析
const startAnalysis = () => {
  if (!uploadTitle.value.trim() || !uploadContent.value.trim()) {
    showToast('请填写标题和内容')
    return
  }

  showLoadingToast({
    message: '分析中...',
    forbidClick: true,
    duration: 2000
  })

  setTimeout(() => {
    closeToast()
    showSuccessToast('分析完成')
    showUploadSheet.value = false
    uploadTitle.value = ''
    uploadContent.value = ''
  }, 2000)
}

// 查看分析结果
const viewAnalysis = (record) => {
  showToast('查看详细分析功能开发中')
}

// 难度标签
const getDifficultyType = (difficulty) => {
  const types = { easy: 'success', medium: 'warning', hard: 'danger' }
  return types[difficulty] || 'default'
}

const getDifficultyLabel = (difficulty) => {
  const labels = { easy: '简单', medium: '中等', hard: '困难' }
  return labels[difficulty] || '未知'
}

// 掌握度标签
const getMasteryType = (mastery) => {
  if (mastery >= 80) return 'success'
  if (mastery >= 50) return 'warning'
  return 'danger'
}

const getMasteryColor = (mastery) => {
  if (mastery >= 80) return '#07c160'
  if (mastery >= 50) return '#ff976a'
  return '#ee0a24'
}

// 格式化日期
const formatDate = (timestamp) => {
  const date = new Date(timestamp)
  const now = new Date()
  const diff = now - date

  if (diff < 86400000) {
    return '今天'
  } else if (diff < 172800000) {
    return '昨天'
  } else if (diff < 604800000) {
    return Math.floor(diff / 86400000) + '天前'
  } else {
    return `${date.getMonth() + 1}月${date.getDate()}日`
  }
}
</script>

<style scoped>
.vocabulary-page {
  min-height: 100vh;
  background-color: #f7f8fa;
}

.tab-content {
  padding: 16px;
  padding-bottom: 60px;
}

/* 分类筛选 */
.category-filter {
  margin: -16px -16px 16px;
  background: white;
}

/* 词汇列表 */
.vocabulary-list {
  margin: -8px -16px 0;
  padding: 0 16px;
}

.word-card {
  background: white;
  border-radius: 12px;
  padding: 16px;
  margin-bottom: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  transition: all 0.3s ease;
}

.word-card:active {
  transform: scale(0.98);
}

.word-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 8px;
}

.word-title {
  display: flex;
  align-items: center;
  gap: 8px;
}

.word-title h3 {
  font-size: 18px;
  font-weight: 600;
  color: #323233;
  margin: 0;
}

.word-pronunciation {
  font-size: 13px;
  color: #969799;
  margin-bottom: 8px;
}

.word-definition {
  font-size: 14px;
  color: #646566;
  line-height: 1.6;
  margin-bottom: 12px;
}

.word-tags {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.word-meta {
  margin-top: 8px;
  padding-top: 8px;
  border-top: 1px solid #ebedf0;
}

.added-time {
  font-size: 12px;
  color: #969799;
}

/* 统计卡片 */
.stats-card {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 12px;
  padding: 20px;
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
  margin-bottom: 16px;
  color: white;
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
}

.stat-item {
  text-align: center;
}

.stat-value {
  font-size: 24px;
  font-weight: 600;
  margin-bottom: 4px;
}

.stat-label {
  font-size: 12px;
  opacity: 0.9;
}

/* 单词本列表 */
.wordbook-list {
  margin: 0 -16px;
  padding: 0 16px;
}

/* 练习模式 */
.practice-modes {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-bottom: 24px;
}

.mode-card {
  background: white;
  border-radius: 12px;
  padding: 16px;
  display: flex;
  align-items: center;
  gap: 16px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  transition: all 0.3s ease;
}

.mode-card:active {
  transform: scale(0.98);
}

.mode-icon {
  width: 56px;
  height: 56px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.mode-info {
  flex: 1;
}

.mode-info h3 {
  font-size: 16px;
  font-weight: 600;
  color: #323233;
  margin: 0 0 4px 0;
}

.mode-info p {
  font-size: 13px;
  color: #969799;
  margin: 0;
}

/* 最近练习 */
.recent-practice {
  margin-top: 24px;
}

.section-title {
  font-size: 16px;
  font-weight: 600;
  color: #323233;
  margin-bottom: 12px;
}

.practice-records {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.record-item {
  background: white;
  border-radius: 12px;
  padding: 16px;
  display: flex;
  align-items: center;
  gap: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
}

.record-info {
  flex: 1;
}

.record-title {
  font-size: 14px;
  font-weight: 500;
  color: #323233;
  margin-bottom: 4px;
}

.record-time {
  font-size: 12px;
  color: #969799;
}

.record-score {
  font-size: 18px;
  font-weight: 600;
  color: #1989fa;
}

/* 写作分析 */
.analysis-intro {
  text-align: center;
  padding: 40px 20px;
}

.analysis-intro h3 {
  font-size: 18px;
  font-weight: 600;
  color: #323233;
  margin: 16px 0 8px;
}

.analysis-intro p {
  font-size: 14px;
  color: #969799;
  line-height: 1.6;
}

.analysis-actions {
  margin-bottom: 24px;
}

.analysis-history {
  margin-top: 24px;
}

.analysis-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.analysis-card {
  background: white;
  border-radius: 12px;
  padding: 16px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  transition: all 0.3s ease;
}

.analysis-card:active {
  transform: scale(0.98);
}

.analysis-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.analysis-header h4 {
  font-size: 16px;
  font-weight: 600;
  color: #323233;
  margin: 0;
}

.analysis-stats {
  display: flex;
  gap: 16px;
  font-size: 13px;
  color: #646566;
  margin-bottom: 8px;
}

.analysis-time {
  font-size: 12px;
  color: #969799;
}

/* 词汇详情 */
.word-detail {
  padding: 20px;
  height: 100%;
  overflow-y: auto;
}

.detail-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.detail-header h2 {
  font-size: 24px;
  font-weight: 600;
  color: #323233;
  margin: 0;
}

.detail-pronunciation {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 16px;
  color: #1989fa;
  margin-bottom: 24px;
}

.detail-section {
  margin-bottom: 24px;
}

.detail-section h3 {
  font-size: 14px;
  font-weight: 600;
  color: #646566;
  margin-bottom: 8px;
}

.detail-section p {
  font-size: 15px;
  color: #323233;
  line-height: 1.6;
  margin: 0;
}

.example-text {
  background: #f7f8fa;
  padding: 12px;
  border-radius: 8px;
  border-left: 3px solid #1989fa;
}

.detail-tags {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.mastery-progress {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.mastery-text {
  font-size: 14px;
  color: #646566;
  text-align: center;
}

.detail-actions {
  margin-top: 24px;
}

/* 搜索面板 */
.search-panel {
  height: 100%;
  display: flex;
  flex-direction: column;
  background: #f7f8fa;
}

.search-results {
  flex: 1;
  overflow-y: auto;
  padding: 16px;
}

.search-result-item {
  background: white;
  border-radius: 12px;
  padding: 16px;
  margin-bottom: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
}

.result-word {
  font-size: 18px;
  font-weight: 600;
  color: #323233;
  margin-bottom: 4px;
}

.result-pronunciation {
  font-size: 13px;
  color: #969799;
}

/* 上传面板 */
.upload-panel {
  padding: 16px;
  height: 100%;
  display: flex;
  flex-direction: column;
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
  padding-bottom: 16px;
  border-bottom: 1px solid #ebedf0;
}

.panel-title {
  font-size: 16px;
  font-weight: 600;
  color: #323233;
}

.cancel-btn {
  color: #969799;
  font-size: 14px;
}

.confirm-btn {
  color: #1989fa;
  font-size: 14px;
  font-weight: 600;
}

.upload-title-input {
  margin-bottom: 12px;
}
</style>
