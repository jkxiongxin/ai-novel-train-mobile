import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { Preferences } from '@capacitor/preferences'

export const useVocabularyStore = defineStore('vocabulary', () => {
  // 词汇库 - 系统预置词汇
  const systemVocabulary = ref([])

  // 我的单词本 - 用户收藏的词汇
  const myWordBook = ref([])

  // 词汇学习记录
  const learningRecords = ref({})

  // 当前选中的分类
  const currentCategory = ref('all')

  // 词汇分类
  const categories = [
    { key: 'all', name: '全部', icon: 'apps-o' },
    { key: 'writing', name: '写作词汇', icon: 'edit' },
    { key: 'reading', name: '阅读词汇', icon: 'notes-o' },
    { key: 'advanced', name: '高级词汇', icon: 'fire' },
    { key: 'idiom', name: '成语', icon: 'certificate' },
    { key: 'phrase', name: '短语', icon: 'column' }
  ]

  // 初始化系统词汇库（示例数据）
  const initSystemVocabulary = () => {
    systemVocabulary.value = [
      {
        id: '1',
        word: '栩栩如生',
        type: 'idiom',
        category: 'writing',
        pronunciation: 'xǔ xǔ rú shēng',
        definition: '形容艺术形象非常逼真，如同活的一样。',
        example: '画家笔下的人物栩栩如生，令人叹为观止。',
        usage: '常用于描写绘画、雕塑等艺术作品',
        difficulty: 'medium',
        tags: ['描写', '艺术']
      },
      {
        id: '2',
        word: '惟妙惟肖',
        type: 'idiom',
        category: 'writing',
        pronunciation: 'wéi miào wéi xiào',
        definition: '形容描写或模仿得非常逼真。',
        example: '他的口技表演惟妙惟肖，引得观众阵阵喝彩。',
        usage: '用于描述模仿、表演、描写等方面',
        difficulty: 'medium',
        tags: ['描写', '表演']
      },
      {
        id: '3',
        word: '跌宕起伏',
        type: 'idiom',
        category: 'writing',
        pronunciation: 'diē dàng qǐ fú',
        definition: '形容事物多变，不稳定。也指文章、音乐等富于变化，不单调。',
        example: '这部小说情节跌宕起伏，扣人心弦。',
        usage: '常用于描述情节发展、音乐变化等',
        difficulty: 'hard',
        tags: ['情节', '变化']
      },
      {
        id: '4',
        word: '波澜壮阔',
        type: 'idiom',
        category: 'writing',
        pronunciation: 'bō lán zhuàng kuò',
        definition: '比喻声势浩大，规模宏伟。原形容水面辽阔。',
        example: '这段历史波澜壮阔，值得我们铭记。',
        usage: '用于形容场面宏大、气势磅礴',
        difficulty: 'medium',
        tags: ['场面', '气势']
      },
      {
        id: '5',
        word: '别具匠心',
        type: 'idiom',
        category: 'writing',
        pronunciation: 'bié jù jiàng xīn',
        definition: '指在技巧和艺术方面具有与众不同的巧妙构思。',
        example: '建筑师的设计别具匠心，将传统与现代完美融合。',
        usage: '常用于评价作品的独特性和创意',
        difficulty: 'medium',
        tags: ['创意', '独特']
      },
      {
        id: '6',
        word: '细致入微',
        type: 'idiom',
        category: 'writing',
        pronunciation: 'xì zhì rù wēi',
        definition: '形容办事细心周到，照顾到很小的细节。',
        example: '她的观察细致入微，捕捉到了许多别人忽略的细节。',
        usage: '用于描述细心、周到的态度',
        difficulty: 'easy',
        tags: ['细节', '观察']
      },
      {
        id: '7',
        word: '引人入胜',
        type: 'idiom',
        category: 'reading',
        pronunciation: 'yǐn rén rù shèng',
        definition: '形容风景或文艺作品十分吸引人。',
        example: '这本书的开头就引人入胜，让人欲罢不能。',
        usage: '常用于评价作品的吸引力',
        difficulty: 'easy',
        tags: ['吸引', '作品']
      },
      {
        id: '8',
        word: '扣人心弦',
        type: 'idiom',
        category: 'reading',
        pronunciation: 'kòu rén xīn xián',
        definition: '形容诗文、表演等有感染力，使人心情激动。',
        example: '这场演出扣人心弦，观众都看得入了迷。',
        usage: '用于形容具有强烈感染力',
        difficulty: 'medium',
        tags: ['感染力', '情感']
      },
      {
        id: '9',
        word: '光怪陆离',
        type: 'idiom',
        category: 'advanced',
        pronunciation: 'guāng guài lù lí',
        definition: '形容奇形怪状，五颜六色。也形容事物离奇多变。',
        example: '都市的夜晚光怪陆离，霓虹灯闪烁不停。',
        usage: '用于形容事物奇特、多变',
        difficulty: 'hard',
        tags: ['奇特', '多变']
      },
      {
        id: '10',
        word: '潜移默化',
        type: 'idiom',
        category: 'advanced',
        pronunciation: 'qián yí mò huà',
        definition: '指人的思想或性格在不知不觉中受到感染、影响而发生变化。',
        example: '父母的言行潜移默化地影响着孩子的成长。',
        usage: '用于描述长期的、隐性的影响',
        difficulty: 'medium',
        tags: ['影响', '教育']
      },
      {
        id: '11',
        word: '画龙点睛',
        type: 'idiom',
        category: 'writing',
        pronunciation: 'huà lóng diǎn jīng',
        definition: '比喻写文章或讲话时，在关键处用几句话点明实质，使内容生动有力。',
        example: '结尾的这句话画龙点睛，升华了文章的主题。',
        usage: '用于表示关键性的点睛之笔',
        difficulty: 'easy',
        tags: ['关键', '升华']
      },
      {
        id: '12',
        word: '锦上添花',
        type: 'idiom',
        category: 'writing',
        pronunciation: 'jǐn shàng tiān huā',
        definition: '比喻好上加好，美上添美。',
        example: '这些优美的比喻为文章锦上添花。',
        usage: '用于形容使好事更加完美',
        difficulty: 'easy',
        tags: ['完善', '美化']
      },
      {
        id: '13',
        word: '抽丝剥茧',
        type: 'phrase',
        category: 'advanced',
        pronunciation: 'chōu sī bō jiǎn',
        definition: '形容分析事物极为细致，层层深入。',
        example: '侦探抽丝剥茧，终于找出了真相。',
        usage: '常用于描述深入分析、调查',
        difficulty: 'hard',
        tags: ['分析', '深入']
      },
      {
        id: '14',
        word: '娓娓道来',
        type: 'phrase',
        category: 'writing',
        pronunciation: 'wěi wěi dào lái',
        definition: '连续不断地说，说得很有条理。',
        example: '老教师娓娓道来，将复杂的知识讲得浅显易懂。',
        usage: '用于形容说话有条理、生动',
        difficulty: 'medium',
        tags: ['叙述', '条理']
      },
      {
        id: '15',
        word: '余音绕梁',
        type: 'idiom',
        category: 'advanced',
        pronunciation: 'yú yīn rào liáng',
        definition: '形容歌声优美，给人留下深刻印象。',
        example: '她的歌声余音绕梁，三日不绝。',
        usage: '用于形容音乐、声音的美妙',
        difficulty: 'medium',
        tags: ['音乐', '美妙']
      }
    ]
  }

  // 加载我的单词本
  const loadMyWordBook = async () => {
    try {
      const { value } = await Preferences.get({ key: 'my_word_book' })
      if (value) {
        myWordBook.value = JSON.parse(value)
      }
    } catch (error) {
      console.error('加载单词本失败:', error)
    }
  }

  // 保存我的单词本
  const saveMyWordBook = async () => {
    try {
      await Preferences.set({
        key: 'my_word_book',
        value: JSON.stringify(myWordBook.value)
      })
    } catch (error) {
      console.error('保存单词本失败:', error)
    }
  }

  // 加载学习记录
  const loadLearningRecords = async () => {
    try {
      const { value } = await Preferences.get({ key: 'learning_records' })
      if (value) {
        learningRecords.value = JSON.parse(value)
      }
    } catch (error) {
      console.error('加载学习记录失败:', error)
    }
  }

  // 保存学习记录
  const saveLearningRecords = async () => {
    try {
      await Preferences.set({
        key: 'learning_records',
        value: JSON.stringify(learningRecords.value)
      })
    } catch (error) {
      console.error('保存学习记录失败:', error)
    }
  }

  // 添加到单词本
  const addToWordBook = async (word) => {
    const exists = myWordBook.value.find(w => w.id === word.id)
    if (!exists) {
      myWordBook.value.unshift({
        ...word,
        addedAt: Date.now()
      })
      await saveMyWordBook()
      return true
    }
    return false
  }

  // 从单词本移除
  const removeFromWordBook = async (wordId) => {
    myWordBook.value = myWordBook.value.filter(w => w.id !== wordId)
    await saveMyWordBook()
  }

  // 检查是否已收藏
  const isInWordBook = (wordId) => {
    return myWordBook.value.some(w => w.id === wordId)
  }

  // 记录学习进度
  const recordLearning = async (wordId, correct) => {
    if (!learningRecords.value[wordId]) {
      learningRecords.value[wordId] = {
        totalPractice: 0,
        correctCount: 0,
        lastPractice: null,
        mastery: 0
      }
    }

    const record = learningRecords.value[wordId]
    record.totalPractice++
    if (correct) {
      record.correctCount++
    }
    record.lastPractice = Date.now()
    record.mastery = Math.round((record.correctCount / record.totalPractice) * 100)

    await saveLearningRecords()
  }

  // 获取词汇掌握度
  const getWordMastery = (wordId) => {
    return learningRecords.value[wordId]?.mastery || 0
  }

  // 根据分类过滤词汇
  const getVocabularyByCategory = computed(() => {
    if (currentCategory.value === 'all') {
      return systemVocabulary.value
    }
    return systemVocabulary.value.filter(word => word.category === currentCategory.value)
  })

  // 获取单词本统计
  const wordBookStats = computed(() => {
    return {
      total: myWordBook.value.length,
      mastered: myWordBook.value.filter(w => getWordMastery(w.id) >= 80).length,
      learning: myWordBook.value.filter(w => {
        const mastery = getWordMastery(w.id)
        return mastery > 0 && mastery < 80
      }).length,
      new: myWordBook.value.filter(w => getWordMastery(w.id) === 0).length
    }
  })

  // 初始化
  const init = async () => {
    initSystemVocabulary()
    await loadMyWordBook()
    await loadLearningRecords()
  }

  return {
    systemVocabulary,
    myWordBook,
    learningRecords,
    currentCategory,
    categories,
    getVocabularyByCategory,
    wordBookStats,
    init,
    addToWordBook,
    removeFromWordBook,
    isInWordBook,
    recordLearning,
    getWordMastery
  }
})
