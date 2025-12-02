/**
 * 词汇练习服务 - 提供各种练习题目生成和评估功能
 */

import { callAI } from './aiService'

/**
 * 生成拼写练习题目
 * @param {Array} words - 词汇列表
 * @param {Object} options - 配置选项
 * @returns {Array} 练习题目列表
 */
export function generateSpellingQuestions(words, options = {}) {
  const {
    count = 10,
    difficulty = 'medium', // easy, medium, hard
    mode = 'definition'    // definition, example, audio
  } = options

  // 随机选择词汇
  const selectedWords = shuffleArray([...words]).slice(0, Math.min(count, words.length))
  
  return selectedWords.map((word, index) => {
    const question = {
      id: `spelling_${Date.now()}_${index}`,
      type: 'spelling',
      wordId: word.id,
      word: word.word,
      pronunciation: word.pronunciation || '',
      definition: word.definition,
      example: word.examples?.[0] || '',
      mode,
      difficulty,
      correctAnswer: word.word,
      hint: generateSpellingHint(word.word, difficulty),
      userAnswer: '',
      isCorrect: null,
      timeSpent: 0
    }
    return question
  })
}

/**
 * 生成拼写提示
 */
function generateSpellingHint(word, difficulty) {
  const chars = word.split('')
  switch (difficulty) {
    case 'easy':
      // 显示首字母和字数
      return `${word.length}字，首字母：${word[0]}`
    case 'medium':
      // 显示部分字符
      const showCount = Math.ceil(word.length / 3)
      const hiddenCount = word.length - showCount
      return `${word.substring(0, showCount)}${'*'.repeat(hiddenCount)}`
    case 'hard':
      // 只显示字数
      return `${word.length}字`
    default:
      return ''
  }
}

/**
 * 生成词义匹配题目
 * @param {Array} words - 词汇列表
 * @param {Object} options - 配置选项
 * @returns {Array} 练习题目列表
 */
export function generateMatchingQuestions(words, options = {}) {
  const {
    count = 5,
    difficulty = 'medium'
  } = options

  // 随机选择词汇，至少需要4个
  const selectedWords = shuffleArray([...words]).slice(0, Math.max(4, Math.min(count, words.length)))
  
  return selectedWords.map((word, index) => {
    // 生成3个错误选项
    const wrongOptions = generateWrongOptions(word, selectedWords, 3)
    const allOptions = shuffleArray([
      { id: word.id, text: word.definition, isCorrect: true },
      ...wrongOptions
    ])

    return {
      id: `matching_${Date.now()}_${index}`,
      type: 'matching',
      wordId: word.id,
      word: word.word,
      pronunciation: word.pronunciation || '',
      correctWordId: word.id,
      options: allOptions,
      userAnswer: '',
      isCorrect: null,
      timeSpent: 0
    }
  })
}

/**
 * 生成错误选项
 */
function generateWrongOptions(correctWord, allWords, count) {
  const wrongWords = allWords.filter(w => w.id !== correctWord.id)
  const selected = shuffleArray(wrongWords).slice(0, count)
  
  return selected.map(word => ({
    id: word.id,
    text: word.definition,
    isCorrect: false
  }))
}

/**
 * 生成用法练习题目
 * @param {Array} words - 词汇列表
 * @param {Object} options - 配置选项
 * @returns {Array} 练习题目列表
 */
export function generateUsageQuestions(words, options = {}) {
  const {
    count = 5,
    mode = 'compose' // 只支持compose模式，不需要AI
  } = options

  const selectedWords = shuffleArray([...words]).slice(0, Math.min(count, words.length))
  const questions = []

  for (let i = 0; i < selectedWords.length; i++) {
    const word = selectedWords[i]
    
    // 只生成造句题，不需要AI参与
    const question = {
      id: `usage_compose_${Date.now()}_${i}`,
      type: 'usage',
      mode: 'compose',
      wordId: word.id,
      word: word.word,
      definition: word.definition,
      prompt: `请用"${word.word}"造一个句子，体现其含义。`,
      hint: word.usage || `提示：${word.definition}`,
      example: word.examples?.[0] || '',
      userAnswer: '',
      isCorrect: null,
      aiEvaluation: null,
      timeSpent: 0
    }
    
    questions.push(question)
  }

  return questions
}

/**
 * 生成综合测试题目
 * @param {Array} words - 词汇列表
 * @param {Object} options - 配置选项
 * @returns {Object} 测试套件
 */
export async function generateComprehensiveTest(words, options = {}) {
  const {
    totalQuestions = 20,
    distribution = {
      spelling: 0.3,
      matching: 0.3,
      usage: 0.4
    }
  } = options

  const questions = []
  const wordPool = shuffleArray([...words])

  // 计算各类型题目数量
  const spellingCount = Math.floor(totalQuestions * distribution.spelling)
  const matchingCount = Math.floor(totalQuestions * distribution.matching)
  const usageCount = totalQuestions - spellingCount - matchingCount

  // 生成拼写题
  if (spellingCount > 0) {
    const spellingWords = wordPool.splice(0, spellingCount)
    questions.push(...generateSpellingQuestions(spellingWords, { count: spellingCount }))
  }

  // 生成匹配题
  if (matchingCount > 0) {
    const matchingWords = wordPool.splice(0, matchingCount)
    questions.push(...generateMatchingQuestions(matchingWords, { count: matchingCount }))
  }

  // 生成用法题
  if (usageCount > 0) {
    const usageWords = wordPool.splice(0, usageCount)
    questions.push(...await generateUsageQuestions(usageWords, { count: usageCount }))
  }

  return {
    questions: shuffleArray(questions),
    totalTime: questions.length * 60, // 每题60秒
    passScore: 60
  }
}

/**
 * AI评估造句答案
 * @param {Object} question - 题目信息
 * @param {string} answer - 用户答案
 * @returns {Object} 评估结果
 */
export async function evaluateUsageAnswer(question, answer) {
  const systemPrompt = `你是一位专业的中文教育专家，擅长评估学生的造句能力。

请根据以下信息评估学生的造句：

1. 词汇使用是否正确
2. 句子是否通顺自然
3. 是否体现了词汇的含义
4. 语法是否正确

请以JSON格式返回评估结果：
{
  "score": 0-100,
  "isCorrect": true/false,
  "feedback": "具体的反馈意见",
  "suggestions": ["改进建议1", "改进建议2"],
  "highlights": ["做得好的地方1", "做得好的地方2"]
}

只返回JSON，不要其他内容。`

  const userPrompt = `目标词汇：${question.word}
词汇释义：${question.definition}
${question.example ? `参考例句：${question.example}` : ''}
学生造句：${answer}

请评估这个造句。`

  try {
    const response = await callAI('dictionary_search', [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ], { maxTokens: 800 })

    const jsonMatch = response.match(/\{[\s\S]*\}/)
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0])
    }
    
    // 如果AI返回格式错误，返回默认评估
    return {
      score: answer.includes(question.word) ? 60 : 30,
      isCorrect: answer.includes(question.word),
      feedback: '系统评估中出现问题，请稍后再试。',
      suggestions: ['确保句子包含目标词汇', '检查句子是否通顺'],
      highlights: []
    }
  } catch (error) {
    console.error('AI评估失败:', error)
    
    // 如果AI调用失败，返回简单评估
    return {
      score: answer.includes(question.word) ? 60 : 30,
      isCorrect: answer.includes(question.word),
      feedback: '评估服务暂时不可用。',
      suggestions: ['确保句子包含目标词汇'],
      highlights: []
    }
  }
}

/**
 * 计算练习结果
 * @param {Array} questions - 题目列表
 * @returns {Object} 练习结果
 */
export function calculatePracticeResult(questions) {
  const total = questions.length
  const correct = questions.filter(q => q.isCorrect).length
  const incorrect = total - correct
  const score = Math.round((correct / total) * 100)
  
  // 计算平均答题时间
  const totalTime = questions.reduce((sum, q) => sum + (q.timeSpent || 0), 0)
  const avgTime = Math.round(totalTime / total)
  
  // 按类型统计
  const typeStats = {}
  questions.forEach(q => {
    const type = q.type
    if (!typeStats[type]) {
      typeStats[type] = { total: 0, correct: 0 }
    }
    typeStats[type].total++
    if (q.isCorrect) {
      typeStats[type].correct++
    }
  })
  
  // 生成评语
  let comment = ''
  if (score >= 90) {
    comment = '非常棒！你的词汇掌握得很好！'
  } else if (score >= 80) {
    comment = '很好！继续保持！'
  } else if (score >= 70) {
    comment = '不错！还有进步空间。'
  } else if (score >= 60) {
    comment = '及格了，但还需要更多练习。'
  } else {
    comment = '需要加强练习，不要灰心！'
  }
  
  return {
    total,
    correct,
    incorrect,
    score,
    avgTime,
    typeStats,
    comment,
    questions: questions.map(q => ({
      id: q.id,
      type: q.type,
      word: q.word,
      userAnswer: q.userAnswer,
      isCorrect: q.isCorrect,
      timeSpent: q.timeSpent,
      aiEvaluation: q.aiEvaluation
    }))
  }
}

/**
 * 更新词汇掌握度
 * @param {Object} progress - 当前进度
 * @param {boolean} isCorrect - 是否回答正确
 * @returns {Object} 更新后的进度
 */
export function updateMasteryLevel(progress, isCorrect) {
  const updated = { ...progress }
  
  // 更新练习次数和正确次数
  updated.practiceCount = (updated.practiceCount || 0) + 1
  if (isCorrect) {
    updated.correctCount = (updated.correctCount || 0) + 1
    updated.consecutiveCorrect = (updated.consecutiveCorrect || 0) + 1
    updated.consecutiveWrong = 0
  } else {
    updated.consecutiveWrong = (updated.consecutiveWrong || 0) + 1
    updated.consecutiveCorrect = 0
  }
  
  // 计算准确率
  const accuracy = updated.correctCount / updated.practiceCount
  
  // 更新掌握度（0-100）
  if (isCorrect) {
    // 正确时增加掌握度
    const increase = Math.min(10, 5 + updated.consecutiveCorrect * 2)
    updated.masteryLevel = Math.min(100, (updated.masteryLevel || 0) + increase)
  } else {
    // 错误时降低掌握度
    const decrease = Math.min(15, 5 + updated.consecutiveWrong * 3)
    updated.masteryLevel = Math.max(0, (updated.masteryLevel || 0) - decrease)
  }
  
  // 更新状态
  if (updated.masteryLevel >= 80) {
    updated.status = 'mastered'
  } else if (updated.masteryLevel > 0) {
    updated.status = 'learning'
  } else {
    updated.status = 'new'
  }
  
  // 更新复习阶段
  if (isCorrect) {
    updated.reviewStage = Math.min(5, (updated.reviewStage || 1) + 1)
  } else {
    updated.reviewStage = Math.max(1, (updated.reviewStage || 1) - 1)
  }
  
  // 计算下次复习时间
  updated.nextReview = calculateNextReview(updated)
  updated.lastReview = new Date().toISOString()
  
  return updated
}

/**
 * 计算下次复习时间
 * @param {Object} progress - 学习进度
 * @returns {string} 下次复习时间的ISO字符串
 */
export function calculateNextReview(progress) {
  const now = new Date()
  const stage = progress.reviewStage || 1
  const mastery = progress.masteryLevel || 0
  
  // 根据复习阶段和掌握度计算间隔
  let hours = 0
  
  if (mastery >= 80) {
    // 已掌握：间隔较长
    hours = stage * 24 * 3 // 每阶段3天
  } else if (mastery >= 60) {
    // 熟悉：中等间隔
    hours = stage * 24 // 每阶段1天
  } else if (mastery >= 30) {
    // 学习中：较短间隔
    hours = stage * 12 // 每阶段12小时
  } else {
    // 新词汇：很短间隔
    hours = stage * 4 // 每阶段4小时
  }
  
  // 如果连续错误，缩短间隔
  if (progress.consecutiveWrong > 0) {
    hours = Math.max(2, hours / (progress.consecutiveWrong + 1))
  }
  
  // 如果连续正确，延长间隔
  if (progress.consecutiveCorrect > 2) {
    hours = hours * (1 + progress.consecutiveCorrect * 0.2)
  }
  
  const nextReview = new Date(now.getTime() + hours * 60 * 60 * 1000)
  return nextReview.toISOString()
}

/**
 * 工具函数：随机打乱数组
 */
function shuffleArray(array) {
  const newArray = [...array]
  for (let i = newArray.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[newArray[i], newArray[j]] = [newArray[j], newArray[i]]
  }
  return newArray
}