import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { Preferences } from '@capacitor/preferences'

export const useVocabularyStore = defineStore('vocabulary', () => {
  // ==================== 状态定义 ====================
  
  // 用户词汇库（用户自己添加的词汇）
  const vocabulary = ref([])

  // 搜索历史（按意思查词的历史）
  const searchHistory = ref([])

  // 搜索关键词
  const searchKeyword = ref('')

  // 当前筛选类型
  const currentFilter = ref('all') // all / idiom / phrase / word

  // 词汇分类配置
  const wordTypes = [
    { key: 'all', name: '全部' },
    { key: 'idiom', name: '成语' },
    { key: 'phrase', name: '短语' },
    { key: 'word', name: '词语' }
  ]

  // ==================== 数据持久化 ====================

  // 加载词汇库
  const loadVocabulary = async () => {
    try {
      const { value } = await Preferences.get({ key: 'user_vocabulary' })
      if (value) {
        vocabulary.value = JSON.parse(value)
      }
    } catch (error) {
      console.error('加载词汇库失败:', error)
    }
  }

  // 保存词汇库
  const saveVocabulary = async () => {
    try {
      await Preferences.set({
        key: 'user_vocabulary',
        value: JSON.stringify(vocabulary.value)
      })
    } catch (error) {
      console.error('保存词汇库失败:', error)
    }
  }

  // 加载搜索历史
  const loadSearchHistory = async () => {
    try {
      const { value } = await Preferences.get({ key: 'search_history' })
      if (value) {
        searchHistory.value = JSON.parse(value)
      }
    } catch (error) {
      console.error('加载搜索历史失败:', error)
    }
  }

  // 保存搜索历史
  const saveSearchHistory = async () => {
    try {
      await Preferences.set({
        key: 'search_history',
        value: JSON.stringify(searchHistory.value)
      })
    } catch (error) {
      console.error('保存搜索历史失败:', error)
    }
  }

  // ==================== 词汇管理 ====================

  // 添加词汇
  const addWord = async (wordData) => {
    // 检查是否已存在
    const exists = vocabulary.value.some(w => w.word === wordData.word)
    if (exists) {
      return { success: false, message: '该词汇已存在' }
    }

    const newWord = {
      id: `word_${Date.now()}`,
      word: wordData.word,
      type: wordData.type || 'word',
      pronunciation: wordData.pronunciation || '',
      definition: wordData.definition || '',
      examples: wordData.examples || (wordData.example ? [wordData.example] : []),
      synonyms: wordData.synonyms || [],
      antonyms: wordData.antonyms || [],
      usage: wordData.usage || '',
      tags: wordData.tags || [],
      source: wordData.source || 'manual', // manual / ai_search / ai_lookup
      searchMeaning: wordData.searchMeaning || '', // 如果是通过搜索添加的，记录搜索词
      createdAt: Date.now()
    }

    vocabulary.value.unshift(newWord)
    await saveVocabulary()
    return { success: true, word: newWord }
  }

  // 批量添加词汇
  const addWords = async (wordsData) => {
    const results = []
    for (const wordData of wordsData) {
      const result = await addWord(wordData)
      results.push(result)
    }
    return results
  }

  // 更新词汇
  const updateWord = async (wordId, updates) => {
    const index = vocabulary.value.findIndex(w => w.id === wordId)
    if (index !== -1) {
      vocabulary.value[index] = {
        ...vocabulary.value[index],
        ...updates,
        updatedAt: Date.now()
      }
      await saveVocabulary()
      return true
    }
    return false
  }

  // 删除词汇
  const deleteWord = async (wordId) => {
    vocabulary.value = vocabulary.value.filter(w => w.id !== wordId)
    await saveVocabulary()
  }

  // 检查词汇是否已添加
  const isWordAdded = (word) => {
    return vocabulary.value.some(w => w.word === word)
  }

  // ==================== 搜索历史管理 ====================

  // 添加搜索历史
  const addSearchHistory = async (meaning) => {
    // 移除重复项
    searchHistory.value = searchHistory.value.filter(h => h.meaning !== meaning)
    
    // 添加到开头
    searchHistory.value.unshift({
      id: `sh_${Date.now()}`,
      meaning,
      createdAt: Date.now()
    })

    // 最多保留20条
    if (searchHistory.value.length > 20) {
      searchHistory.value = searchHistory.value.slice(0, 20)
    }

    await saveSearchHistory()
  }

  // 清空搜索历史
  const clearSearchHistory = async () => {
    searchHistory.value = []
    await saveSearchHistory()
  }

  // 删除单条搜索历史
  const deleteSearchHistory = async (id) => {
    searchHistory.value = searchHistory.value.filter(h => h.id !== id)
    await saveSearchHistory()
  }

  // ==================== 计算属性 ====================

  // 筛选后的词汇列表
  const filteredVocabulary = computed(() => {
    let words = vocabulary.value

    // 按类型筛选
    if (currentFilter.value !== 'all') {
      words = words.filter(w => w.type === currentFilter.value)
    }

    // 按关键词搜索
    if (searchKeyword.value.trim()) {
      const keyword = searchKeyword.value.toLowerCase()
      words = words.filter(w =>
        w.word.toLowerCase().includes(keyword) ||
        w.definition.toLowerCase().includes(keyword) ||
        w.pronunciation.toLowerCase().includes(keyword) ||
        (w.tags && w.tags.some(t => t.toLowerCase().includes(keyword)))
      )
    }

    return words
  })

  // 词汇统计
  const vocabularyStats = computed(() => {
    const total = vocabulary.value.length
    const idioms = vocabulary.value.filter(w => w.type === 'idiom').length
    const phrases = vocabulary.value.filter(w => w.type === 'phrase').length
    const words = vocabulary.value.filter(w => w.type === 'word').length

    return { total, idioms, phrases, words }
  })

  // ==================== 初始化 ====================

  const init = async () => {
    await Promise.all([
      loadVocabulary(),
      loadSearchHistory()
    ])
  }

  // ==================== 导出 ====================

  return {
    // 状态
    vocabulary,
    searchHistory,
    searchKeyword,
    currentFilter,
    
    // 配置
    wordTypes,
    
    // 计算属性
    filteredVocabulary,
    vocabularyStats,
    
    // 方法
    init,
    addWord,
    addWords,
    updateWord,
    deleteWord,
    isWordAdded,
    addSearchHistory,
    clearSearchHistory,
    deleteSearchHistory
  }
})
