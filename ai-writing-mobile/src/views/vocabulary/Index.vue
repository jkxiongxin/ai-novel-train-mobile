<template>
  <div class="vocabulary-page page-container">
    <van-nav-bar title="词汇库" fixed placeholder>
      <template #right>
        <van-icon name="notes-o" size="22" @click="goToPractice" />
      </template>
    </van-nav-bar>

    <!-- Tab 切换 -->
    <van-tabs v-model:active="activeTab" sticky offset-top="46px">
      <!-- 我的词汇 Tab -->
      <van-tab title="我的词汇" name="vocabulary">
        <div class="tab-content">
          <!-- 统计卡片 - 增加练习入口 -->
          <div class="stats-card" @click="goToPractice">
            <div class="stats-main">
              <div class="stat-item">
                <div class="stat-value">{{ vocabularyStore.vocabularyStats.total }}</div>
                <div class="stat-label">总数</div>
              </div>
              <div class="stat-item">
                <div class="stat-value">{{ vocabularyStore.vocabularyStats.idioms }}</div>
                <div class="stat-label">成语</div>
              </div>
              <div class="stat-item">
                <div class="stat-value">{{ vocabularyStore.vocabularyStats.phrases }}</div>
                <div class="stat-label">短语</div>
              </div>
              <div class="stat-item">
                <div class="stat-value">{{ vocabularyStore.vocabularyStats.words }}</div>
                <div class="stat-label">词语</div>
              </div>
            </div>
            <div class="practice-entry">
              <div class="practice-info">
                <span class="practice-label">开始练习</span>
                <span class="practice-hint">{{ vocabularyStore.practiceStats.needReview > 0 ? `${vocabularyStore.practiceStats.needReview}个词汇待复习` : '巩固你的词汇' }}</span>
              </div>
              <van-icon name="arrow" color="rgba(255,255,255,0.8)" />
            </div>
          </div>

          <!-- 搜索和筛选 -->
          <div class="filter-bar">
            <van-search
              v-model="vocabularyStore.searchKeyword"
              placeholder="搜索词汇"
              shape="round"
              :clearable="true"
            />
            <div class="filter-tags">
              <span
                v-for="type in vocabularyStore.wordTypes"
                :key="type.key"
                :class="['filter-tag', { active: vocabularyStore.currentFilter === type.key }]"
                @click="vocabularyStore.currentFilter = type.key"
              >
                {{ type.name }}
              </span>
            </div>
          </div>

          <!-- 词汇列表 -->
          <div class="vocabulary-list">
            <van-empty
              v-if="vocabularyStore.filteredVocabulary.length === 0"
              :description="vocabularyStore.vocabulary.length === 0 ? '还没有词汇，去AI词典添加吧' : '没有找到匹配的词汇'"
            >
              <van-button
                v-if="vocabularyStore.vocabulary.length === 0"
                type="primary"
                round
                @click="activeTab = 'ai-dictionary'"
              >
                去AI词典
              </van-button>
            </van-empty>

            <div
              v-for="word in vocabularyStore.filteredVocabulary"
              :key="word.id"
              class="word-card"
              @click="showWordDetail(word)"
            >
              <div class="word-header">
                <div class="word-title">
                  <h3>{{ word.word }}</h3>
                  <van-tag :type="getTypeTagType(word.type)" size="mini">
                    {{ getTypeName(word.type) }}
                  </van-tag>
                </div>
                <van-icon
                  name="delete-o"
                  color="#ee0a24"
                  size="18"
                  @click.stop="confirmDeleteWord(word)"
                />
              </div>
              <div v-if="word.pronunciation" class="word-pronunciation">
          <van-icon name="volume-o" @click.stop="playPronunciation(word.pronunciation)" />
          {{ word.pronunciation }}
        </div>
              <div class="word-definition">{{ word.definition }}</div>
              <div v-if="word.tags && word.tags.length > 0" class="word-tags">
                <van-tag v-for="tag in word.tags.slice(0, 3)" :key="tag" plain size="mini">
                  {{ tag }}
                </van-tag>
              </div>
            </div>
          </div>
        </div>
      </van-tab>

      <!-- AI词典 Tab -->
      <van-tab title="AI词典" name="ai-dictionary">
        <div class="tab-content">
          <!-- 搜索框 - 按意思查词 -->
          <div class="ai-search-section">
            <div class="search-hint">描述你想表达的意思，AI帮你找词</div>
            <van-field
              v-model="searchMeaning"
              type="textarea"
              placeholder="例如：走得很慢、非常生气、形容人很聪明..."
              :autosize="{ minHeight: 60, maxHeight: 100 }"
              class="meaning-input"
            />
            
            <!-- 搜索设置 -->
            <div class="search-settings">
              <div class="setting-item" @click="showSearchTypePicker = true">
                <span class="setting-label">词汇类型</span>
                <span class="setting-value">{{ getSearchTypeText() }}</span>
                <van-icon name="arrow" />
              </div>
              <div class="setting-item" @click="showCountPicker = true">
                <span class="setting-label">返回数量</span>
                <span class="setting-value">{{ searchOptions.count }}个</span>
                <van-icon name="arrow" />
              </div>
            </div>
            
            <!-- 快捷选择 -->
            <div class="quick-select">
              <div class="quick-title">快捷选择</div>
              <div class="quick-tags">
                <van-tag 
                  v-for="tag in quickSearchTags" 
                  :key="tag.type"
                  :type="tag.type === searchOptions.type ? 'primary' : 'default'"
                  @click="setSearchType(tag.type)"
                >
                  {{ tag.text }}
                </van-tag>
              </div>
            </div>
            
            <van-button
              type="primary"
              block
              round
              :loading="searching"
              @click="searchByMeaning"
            >
              <van-icon name="search" />
              查找词汇
            </van-button>
          </div>

          <!-- 搜索历史 -->
          <div v-if="!searching && searchResults.length === 0 && vocabularyStore.searchHistory.length > 0" class="history-section">
            <div class="section-header">
              <span class="section-title">搜索历史</span>
              <span class="clear-btn" @click="clearHistory">清空</span>
            </div>
            <div class="history-tags">
              <van-tag
                v-for="item in vocabularyStore.searchHistory"
                :key="item.id"
                type="default"
                size="medium"
                closeable
                @click="searchMeaning = item.meaning; searchByMeaning()"
                @close="vocabularyStore.deleteSearchHistory(item.id)"
              >
                {{ item.meaning }}
              </van-tag>
            </div>
          </div>

          <!-- 搜索中状态 -->
          <div v-if="searching" class="searching-status">
            <van-loading type="spinner" color="#1989fa" />
            <p>AI 正在查找相关词汇...</p>
          </div>

          <!-- 搜索结果 -->
          <div v-if="!searching && searchResults.length > 0" class="search-results">
            <div class="section-header">
              <span class="section-title">找到 {{ searchResults.length }} 个相关词汇</span>
              <div class="button-group">
                <van-button type="primary" size="mini" plain @click="addAllWords">
                  一键添加全部
                </van-button>
                <van-button type="primary" size="mini" plain @click="addSelectedWords">
                  添加选中
                </van-button>
              </div>
            </div>
            <div class="results-list">
              <div
                v-for="word in searchResults"
                :key="word.id"
                class="result-card"
              >
                <div class="result-header">
                  <van-checkbox v-model="word.selected" :disabled="vocabularyStore.isWordAdded(word.word)" />
                  <div class="result-word" @click="showWordDetail(word)">
                    <span class="word-text">{{ word.word }}</span>
                    <van-tag :type="getTypeTagType(word.type)" size="mini">
                      {{ getTypeName(word.type) }}
                    </van-tag>
                    <van-tag v-if="vocabularyStore.isWordAdded(word.word)" type="success" size="mini">
                      已添加
                    </van-tag>
                  </div>
                </div>
                <div class="result-definition">{{ word.definition }}</div>
                <div v-if="word.example" class="result-example">
                  <van-icon name="records" size="12" />
                  {{ word.example }}
                </div>
                <div class="result-meta">
                  <span v-if="word.intensity" class="meta-item">{{ word.intensity }}</span>
                  <span v-if="word.formality" class="meta-item">{{ word.formality }}</span>
                </div>
              </div>
            </div>
          </div>

          <!-- 空状态提示 -->
          <div v-if="!searching && searchResults.length === 0 && vocabularyStore.searchHistory.length === 0" class="empty-hint">
            <van-icon name="search" size="48" color="#dcdee0" />
            <p>输入你想表达的意思</p>
            <p class="hint-example">例如："走得很慢"、"非常开心"</p>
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
      @touchstart="handleTouchStart"
      @touchmove="handleTouchMove"
      @touchend="handleTouchEnd"
    >
      <div 
        v-if="selectedWord" 
        class="word-detail"
      >
        <div class="detail-header">
          <div class="swipe-hint">
            <van-icon name="arrow-left" />
            <span>滑动切换</span>
            <van-icon name="arrow" />
          </div>
          <h2>{{ selectedWord.word }}</h2>
          <van-tag :type="getTypeTagType(selectedWord.type)" size="small">
            {{ getTypeName(selectedWord.type) }}
          </van-tag>
        </div>

        <div v-if="selectedWord.pronunciation" class="detail-pronunciation">
          <van-icon name="volume-o" @click="playPronunciation(selectedWord.pronunciation)" />
          {{ selectedWord.pronunciation }}
        </div>

        <div class="detail-section">
          <h3>释义</h3>
          <p>{{ selectedWord.definition }}</p>
        </div>

        <div v-if="selectedWord.examples && selectedWord.examples.length > 0" class="detail-section">
          <h3>例句</h3>
          <div class="examples-list">
            <p v-for="(ex, i) in selectedWord.examples" :key="i" class="example-text">
              {{ ex }}
            </p>
          </div>
        </div>

        <div v-if="selectedWord.synonyms && selectedWord.synonyms.length > 0" class="detail-section">
          <h3>同义词</h3>
          <div class="detail-tags">
            <van-tag v-for="syn in selectedWord.synonyms" :key="syn" type="primary" plain>
              {{ syn }}
            </van-tag>
          </div>
        </div>

        <div v-if="selectedWord.antonyms && selectedWord.antonyms.length > 0" class="detail-section">
          <h3>反义词</h3>
          <div class="detail-tags">
            <van-tag v-for="ant in selectedWord.antonyms" :key="ant" type="danger" plain>
              {{ ant }}
            </van-tag>
          </div>
        </div>

        <div v-if="selectedWord.usage" class="detail-section">
          <h3>用法说明</h3>
          <p>{{ selectedWord.usage }}</p>
        </div>

        <div v-if="selectedWord.tags && selectedWord.tags.length > 0" class="detail-section">
          <h3>标签</h3>
          <div class="detail-tags">
            <van-tag v-for="tag in selectedWord.tags" :key="tag" plain>
              {{ tag }}
            </van-tag>
          </div>
        </div>

        <div class="detail-actions">
          <van-button
            v-if="!vocabularyStore.isWordAdded(selectedWord.word)"
            type="primary"
            block
            round
            @click="addWordFromDetail"
          >
            <van-icon name="plus" />
            添加到词汇库
          </van-button>
          <van-button
            v-else
            type="default"
            block
            round
            disabled
          >
            <van-icon name="success" />
            已添加
          </van-button>
        </div>
      </div>
    </van-popup>

    <!-- 手动添加词汇弹窗 -->
    <van-popup
      v-model:show="showAddPopup"
      position="bottom"
      round
      :style="{ height: '60%' }"
    >
      <div class="add-word-panel">
        <div class="panel-header">
          <span class="cancel-btn" @click="showAddPopup = false">取消</span>
          <span class="panel-title">添加词汇</span>
          <span class="confirm-btn" @click="submitAddWord">添加</span>
        </div>
        <van-form>
          <van-field
            v-model="newWord.word"
            label="词汇"
            placeholder="输入词汇"
            required
          />
          <van-field
            v-model="newWord.type"
            label="类型"
            is-link
            readonly
            :value="getTypeName(newWord.type)"
            @click="showTypePicker = true"
          />
          <van-field
            v-model="newWord.pronunciation"
            label="拼音"
            placeholder="系统自动识别（可选）"
            readonly
            @click="generatePronunciation"
          >
            <template #button>
              <van-button size="mini" type="primary" plain @click="generatePronunciation">
                自动识别
              </van-button>
            </template>
          </van-field>
          <van-field
            v-model="newWord.definition"
            label="释义"
            type="textarea"
            placeholder="输入释义"
            required
            :autosize="{ minHeight: 60 }"
          />
          <van-field
            v-model="newWord.exampleText"
            label="例句"
            type="textarea"
            placeholder="输入例句（可选）"
            :autosize="{ minHeight: 40 }"
          />
        </van-form>
      </div>
    </van-popup>

    <!-- 类型选择器 -->
    <van-popup v-model:show="showTypePicker" position="bottom" round>
      <van-picker
        :columns="typePickerColumns"
        @confirm="onTypeConfirm"
        @cancel="showTypePicker = false"
      />
    </van-popup>

    <!-- 搜索类型选择器 -->
    <van-popup v-model:show="showSearchTypePicker" position="bottom" round>
      <van-picker
        :columns="searchTypeColumns"
        @confirm="onSearchTypeConfirm"
        @cancel="showSearchTypePicker = false"
      />
    </van-popup>

    <!-- 数量选择器 -->
    <van-popup v-model:show="showCountPicker" position="bottom" round>
      <van-picker
        :columns="countColumns"
        @confirm="onCountConfirm"
        @cancel="showCountPicker = false"
      />
    </van-popup>

    <!-- 底部添加按钮 -->
    <div class="float-add-btn" @click="showAddPopup = true">
      <van-icon name="plus" size="24" color="#fff" />
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useVocabularyStore } from '@/stores/vocabulary'
import { showToast, showSuccessToast, showConfirmDialog } from 'vant'
import { searchWordsByMeaning } from '@/utils/aiVocabularyService'
import { Capacitor } from '@capacitor/core'

const router = useRouter()
const vocabularyStore = useVocabularyStore()

// Tab 状态
const activeTab = ref('vocabulary')

// 跳转到练习页面
const goToPractice = () => {
  router.push('/vocabulary/practice-hub')
}

// 弹窗状态
const showDetailPopup = ref(false)
const showAddPopup = ref(false)
const showTypePicker = ref(false)
const showSearchTypePicker = ref(false)
const showCountPicker = ref(false)

// 选中的词汇
const selectedWord = ref(null)

// 触摸滑动相关
const touchStartX = ref(0)
const touchStartY = ref(0)
const touchEndX = ref(0)
const touchEndY = ref(0)
const isSwiping = ref(false)

// AI 搜索
const searchMeaning = ref('')
const searching = ref(false)
const searchResults = ref([])

// 搜索选项
const searchOptions = ref({
  type: 'all',      // all, idiom, phrase, word
  count: 10         // 返回数量
})

// 搜索类型选择器
const searchTypeColumns = [
  { text: '全部类型', value: 'all' },
  { text: '成语', value: 'idiom' },
  { text: '短语', value: 'phrase' },
  { text: '词语', value: 'word' }
]

// 数量选择器
const countColumns = [
  { text: '1个', value: 1 },
  { text: '3个', value: 3 },
  { text: '5个', value: 5 },
  { text: '8个', value: 8 },
  { text: '10个', value: 10 },
  { text: '15个', value: 15 },
  { text: '20个', value: 20 },
  { text: '30个', value: 30 }
]

// 快捷搜索标签
const quickSearchTags = [
  { text: '全部', type: 'all' },
  { text: '成语', type: 'idiom' },
  { text: '短语', type: 'phrase' },
  { text: '词语', type: 'word' }
]

// 新词汇表单
const newWord = ref({
  word: '',
  type: 'word',
  pronunciation: '',
  definition: '',
  exampleText: ''
})

// 类型选择器
const typePickerColumns = [
  { text: '成语', value: 'idiom' },
  { text: '短语', value: 'phrase' },
  { text: '词语', value: 'word' }
]

// 初始化
onMounted(async () => {
  await vocabularyStore.init()
})

// 按意思搜索词汇
const searchByMeaning = async () => {
  if (!searchMeaning.value.trim()) {
    showToast('请输入你想表达的意思')
    return
  }

  searching.value = true
  searchResults.value = []

  try {
    // 添加到搜索历史
    await vocabularyStore.addSearchHistory(searchMeaning.value.trim())
    
    // 构建搜索选项
    const options = {
      count: searchOptions.value.count,
      includeIdioms: searchOptions.value.type === 'all' || searchOptions.value.type === 'idiom',
      includePhrases: searchOptions.value.type === 'all' || searchOptions.value.type === 'phrase',
      includeWords: searchOptions.value.type === 'all' || searchOptions.value.type === 'word',
      type: searchOptions.value.type
    }
    
    // 调用 AI 搜索
    const results = await searchWordsByMeaning(searchMeaning.value.trim(), options)
    searchResults.value = results.map(r => ({ ...r, selected: false }))
  } catch (error) {
    console.error('搜索失败:', error)
    showToast('搜索失败，请检查 AI 配置')
  } finally {
    searching.value = false
  }
}

// 添加选中的词汇
const addSelectedWords = async () => {
  const selected = searchResults.value.filter(w => w.selected && !vocabularyStore.isWordAdded(w.word))
  
  if (selected.length === 0) {
    showToast('请选择要添加的词汇')
    return
  }

  const results = await vocabularyStore.addWords(selected)
  const successCount = results.filter(r => r.success).length
  
  if (successCount > 0) {
    showSuccessToast(`成功添加 ${successCount} 个词汇`)
    // 更新选中状态
    searchResults.value = searchResults.value.map(w => ({
      ...w,
      selected: false
    }))
  }
}

// 一键添加全部词汇
const addAllWords = async () => {
  const unaddedWords = searchResults.value.filter(w => !vocabularyStore.isWordAdded(w.word))
  
  if (unaddedWords.length === 0) {
    showToast('所有词汇都已添加')
    return
  }

  const results = await vocabularyStore.addWords(unaddedWords)
  const successCount = results.filter(r => r.success).length
  
  if (successCount > 0) {
    showSuccessToast(`成功添加 ${successCount} 个词汇`)
  }
}

// 显示词汇详情
const showWordDetail = (word) => {
  selectedWord.value = word
  showDetailPopup.value = true
}

// 触摸开始
const handleTouchStart = (event) => {
  touchStartX.value = event.touches[0].clientX
  touchStartY.value = event.touches[0].clientY
  isSwiping.value = false
}

// 触摸移动
const handleTouchMove = (event) => {
  if (!touchStartX.value || !touchStartY.value) return
  
  const touchCurrentX = event.touches[0].clientX
  const touchCurrentY = event.touches[0].clientY
  const diffX = touchStartX.value - touchCurrentX
  const diffY = touchStartY.value - touchCurrentY
  
  // 判断是否为水平滑动
  if (Math.abs(diffX) > Math.abs(diffY)) {
    isSwiping.value = true
  }
}

// 触摸结束
const handleTouchEnd = (event) => {
  touchEndX.value = event.changedTouches[0].clientX
  touchEndY.value = event.changedTouches[0].clientY
  
  const diffX = touchStartX.value - touchEndX.value
  const diffY = touchStartY.value - touchEndY.value
  
  // 判断滑动方向和距离（水平滑动距离大于50px，且水平滑动距离大于垂直滑动距离）
  if (Math.abs(diffX) > 50 && Math.abs(diffX) > Math.abs(diffY)) {
    if (diffX > 0) {
      // 向左滑动，显示下一个词汇
      showNextWord()
    } else {
      // 向右滑动，显示上一个词汇
      showPrevWord()
    }
  }
  
  // 重置状态
  isSwiping.value = false
  touchStartX.value = 0
  touchStartY.value = 0
}

// 显示下一个词汇
const showNextWord = () => {
  const words = vocabularyStore.filteredVocabulary
  const currentIndex = words.findIndex(w => w.id === selectedWord.value?.id)
  
  if (currentIndex !== -1 && currentIndex < words.length - 1) {
    selectedWord.value = words[currentIndex + 1]
  }
}

// 显示上一个词汇
const showPrevWord = () => {
  const words = vocabularyStore.filteredVocabulary
  const currentIndex = words.findIndex(w => w.id === selectedWord.value?.id)
  
  if (currentIndex > 0) {
    selectedWord.value = words[currentIndex - 1]
  }
}

// 从详情页添加词汇
const addWordFromDetail = async () => {
  if (!selectedWord.value) return
  
  const result = await vocabularyStore.addWord(selectedWord.value)
  if (result.success) {
    showSuccessToast('添加成功')
  } else {
    showToast(result.message)
  }
}

// 确认删除词汇
const confirmDeleteWord = (word) => {
  showConfirmDialog({
    title: '删除词汇',
    message: `确定要删除「${word.word}」吗？`
  }).then(async () => {
    await vocabularyStore.deleteWord(word.id)
    showSuccessToast('已删除')
  }).catch(() => {})
}

// 清空搜索历史
const clearHistory = () => {
  showConfirmDialog({
    title: '清空历史',
    message: '确定要清空搜索历史吗？'
  }).then(async () => {
    await vocabularyStore.clearSearchHistory()
  }).catch(() => {})
}

// 生成拼音（简单实现）
const generatePronunciation = async () => {
  if (!newWord.value.word.trim()) {
    showToast('请先输入词汇')
    return
  }
  
  try {
    // 使用AI生成拼音
    const prompt = `请为以下中文词汇生成拼音，只返回拼音，不要其他内容：${newWord.value.word}`
    
    // 调用AI服务
    const { callAI } = await import('@/utils/aiService')
    const pronunciation = await callAI('dictionary_search', [
      { role: 'user', content: prompt }
    ])
    
    // 清理返回结果，只保留拼音
    const cleanPronunciation = pronunciation.replace(/[^\s\w\u4e00-\u9fa5]/g, '').trim()
    newWord.value.pronunciation = cleanPronunciation || pronunciation.trim()
    
    if (newWord.value.pronunciation) {
      showToast('拼音已生成')
    }
  } catch (error) {
    console.error('生成拼音失败:', error)
    showToast('生成拼音失败，请手动输入')
    // 允许手动输入
    newWord.value.pronunciation = ''
  }
}

// 手动添加词汇
const submitAddWord = async () => {
  if (!newWord.value.word.trim()) {
    showToast('请输入词汇')
    return
  }
  if (!newWord.value.definition.trim()) {
    showToast('请输入释义')
    return
  }

  const wordData = {
    ...newWord.value,
    examples: newWord.value.exampleText ? [newWord.value.exampleText] : [],
    source: 'manual'
  }
  
  // 如果没有拼音，尝试自动生成
  if (!wordData.pronunciation && wordData.word) {
    try {
      const prompt = `请为以下中文词汇生成拼音，只返回拼音，不要其他内容：${wordData.word}`
      const { callAI } = await import('@/utils/aiService')
      const pronunciation = await callAI('dictionary_search', [
        { role: 'user', content: prompt }
      ])
      
      const cleanPronunciation = pronunciation.replace(/[^\s\w\u4e00-\u9fa5]/g, '').trim()
      wordData.pronunciation = cleanPronunciation || pronunciation.trim()
    } catch (error) {
      console.error('自动生成拼音失败:', error)
      // 拼音生成失败不影响词汇添加
    }
  }
  
  const result = await vocabularyStore.addWord(wordData)
  if (result.success) {
    showSuccessToast('添加成功')
    showAddPopup.value = false
    // 重置表单
    newWord.value = {
      word: '',
      type: 'word',
      pronunciation: '',
      definition: '',
      exampleText: ''
    }
  } else {
    showToast(result.message)
  }
}

// 类型选择确认
const onTypeConfirm = ({ selectedOptions }) => {
  newWord.value.type = selectedOptions[0].value
  showTypePicker.value = false
}

// 获取类型名称
const getTypeName = (type) => {
  const names = { idiom: '成语', phrase: '短语', word: '词语' }
  return names[type] || '词语'
}

// 获取类型标签样式
const getTypeTagType = (type) => {
  const types = { idiom: 'warning', phrase: 'primary', word: 'success' }
  return types[type] || 'default'
}

// 获取搜索类型文本
const getSearchTypeText = () => {
  const type = searchOptions.value.type
  const texts = {
    all: '全部类型',
    idiom: '成语',
    phrase: '短语',
    word: '词语'
  }
  return texts[type] || '全部类型'
}

// 设置搜索类型
const setSearchType = (type) => {
  searchOptions.value.type = type
}

// 搜索类型选择确认
const onSearchTypeConfirm = ({ selectedOptions }) => {
  searchOptions.value.type = selectedOptions[0].value
  showSearchTypePicker.value = false
}

// 数量选择确认
const onCountConfirm = ({ selectedOptions }) => {
  searchOptions.value.count = selectedOptions[0].value
  showCountPicker.value = false
}

// 朗读拼音
const playPronunciation = async (pronunciation) => {
  if (!pronunciation) {
    showToast('没有可朗读的拼音')
    return
  }

  try {
    if (Capacitor.isNativePlatform()) {
      // 在原生平台上使用TTS插件
      const { TextToSpeech } = await import('@capacitor-community/text-to-speech')
      
      await TextToSpeech.speak({
        text: pronunciation,
        lang: 'zh-CN',
        rate: 0.8,
        pitch: 1.0
      })
    } else if ('speechSynthesis' in window) {
      // 在Web上使用Web Speech API
      // 取消之前的朗读
      window.speechSynthesis.cancel()
      
      // 创建朗读实例
      const utterance = new SpeechSynthesisUtterance(pronunciation)
      
      // 设置语言为中文
      utterance.lang = 'zh-CN'
      utterance.rate = 0.8 // 稍微慢一点
      utterance.pitch = 1.0
      utterance.volume = 1.0
      
      // 开始朗读
      window.speechSynthesis.speak(utterance)
    } else {
      showToast('当前环境不支持语音朗读')
    }
  } catch (error) {
    console.error('朗读失败:', error)
    showToast('朗读失败')
  }
}
</script>

<style scoped>
.vocabulary-page {
  background-color: #f7f8fa;
  padding-bottom: calc(80px + env(safe-area-inset-bottom));
}

.tab-content {
  padding: 16px;
}

/* 统计卡片 */
.stats-card {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 12px;
  padding: 20px;
  margin-bottom: 16px;
  color: white;
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
  cursor: pointer;
  transition: transform 0.3s ease;
}

.stats-card:active {
  transform: scale(0.98);
}

.stats-main {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
  margin-bottom: 16px;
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

.practice-entry {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-top: 16px;
  border-top: 1px solid rgba(255, 255, 255, 0.2);
}

.practice-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.practice-label {
  font-size: 15px;
  font-weight: 600;
}

.practice-hint {
  font-size: 12px;
  opacity: 0.8;
}

/* 筛选栏 */
.filter-bar {
  margin-bottom: 16px;
}

.filter-tags {
  display: flex;
  gap: 12px;
  margin-top: 12px;
  padding: 0 4px;
}

.filter-tag {
  padding: 6px 16px;
  border-radius: 16px;
  font-size: 13px;
  color: #646566;
  background: white;
  border: 1px solid #ebedf0;
  transition: all 0.3s ease;
}

.filter-tag.active {
  color: white;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-color: #667eea;
}

/* 词汇卡片 */
.vocabulary-list {
  margin: 0 -16px;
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
  color: #1989fa;
  margin-bottom: 8px;
}

.word-definition {
  font-size: 14px;
  color: #646566;
  line-height: 1.6;
  margin-bottom: 8px;
}

.word-tags {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

/* AI 搜索区域 */
.ai-search-section {
  background: white;
  border-radius: 12px;
  padding: 16px;
  margin-bottom: 16px;
}

.search-hint {
  font-size: 14px;
  color: #646566;
  margin-bottom: 12px;
}

.meaning-input {
  margin-bottom: 12px;
  background: #f7f8fa;
  border-radius: 8px;
}

/* 搜索历史 */
.history-section {
  background: white;
  border-radius: 12px;
  padding: 16px;
  margin-bottom: 16px;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.section-title {
  font-size: 14px;
  font-weight: 600;
  color: #323233;
}

.clear-btn {
  font-size: 13px;
  color: #969799;
}

.history-tags {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

/* 搜索状态 */
.searching-status {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 0;
  gap: 16px;
  color: #969799;
}

/* 搜索设置 */
.search-settings {
  margin: 16px 0;
  background: white;
  border-radius: 8px;
  padding: 4px 0;
}

.setting-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  cursor: pointer;
  transition: background-color 0.3s;
}

.setting-item:active {
  background-color: #f2f3f5;
}

.setting-item:not(:last-child) {
  border-bottom: 1px solid #ebedf0;
}

.setting-label {
  font-size: 14px;
  color: #323233;
}

.setting-value {
  font-size: 14px;
  color: #969799;
  margin-right: 4px;
}

/* 快捷选择 */
.quick-select {
  margin: 16px 0;
}

.quick-title {
  font-size: 14px;
  color: #646566;
  margin-bottom: 8px;
}

.quick-tags {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.quick-tags .van-tag {
  cursor: pointer;
}

/* 搜索结果 */
.search-results {
  background: white;
  border-radius: 12px;
  padding: 16px;
}

.results-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.result-card {
  background: #f7f8fa;
  border-radius: 8px;
  padding: 12px;
}

.result-header {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 8px;
}

.result-word {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 8px;
}

.word-text {
  font-size: 16px;
  font-weight: 600;
  color: #323233;
}

.result-definition {
  font-size: 14px;
  color: #646566;
  line-height: 1.5;
  margin-bottom: 8px;
  padding-left: 32px;
}

.result-example {
  font-size: 13px;
  color: #969799;
  padding-left: 32px;
  display: flex;
  align-items: flex-start;
  gap: 4px;
  margin-bottom: 8px;
}

.result-meta {
  display: flex;
  gap: 8px;
  padding-left: 32px;
}

.meta-item {
  font-size: 12px;
  color: #969799;
  padding: 2px 8px;
  background: white;
  border-radius: 4px;
}

/* 空状态提示 */
.empty-hint {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 0;
  color: #969799;
}

.empty-hint p {
  margin: 8px 0 0;
  font-size: 14px;
}

.hint-example {
  font-size: 12px;
  color: #c8c9cc;
}

/* 词汇详情 */
.word-detail {
  padding: 20px;
  height: 100%;
  overflow-y: auto;
  touch-action: pan-y; /* 允许垂直滚动，但让水平滑动事件传递给JS处理 */
}

.detail-header {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 16px;
}

.swipe-hint {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  font-size: 12px;
  color: #969799;
  padding: 4px 0;
}

.swipe-hint .van-icon {
  font-size: 14px;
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
  margin-bottom: 20px;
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

.examples-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.example-text {
  background: #f7f8fa;
  padding: 12px;
  border-radius: 8px;
  border-left: 3px solid #1989fa;
  font-size: 14px;
}

.detail-tags {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.detail-actions {
  margin-top: 24px;
}

/* 添加词汇面板 */
.add-word-panel {
  padding: 16px;
  height: 100%;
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

/* 浮动添加按钮 */
.float-add-btn {
  position: fixed;
  right: 20px;
  bottom: 80px;
  width: 56px;
  height: 56px;
  border-radius: 50%;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
  z-index: 100;
  transition: all 0.3s ease;
}

.float-add-btn:active {
  transform: scale(0.9);
}
</style>
