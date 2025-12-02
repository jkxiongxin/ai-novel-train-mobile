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
      return `${chars[0]}${'_'.repeat(chars.length - 1)} (${chars.length}字)`
    case 'medium':
      // 只显示字数
      return `${'_'.repeat(chars.length)} (${chars.length}字)`
    case 'hard':
      // 无提示
      return ''
    default:
      return `(${chars.length}字)`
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
    count = 10,
    mode = 'single', // single, multiple, drag
    optionCount = 4  // 选项数量
  } = options

  if (words.length < optionCount) {
    throw new Error('词汇数量不足，无法生成匹配题目')
  }

  const selectedWords = shuffleArray([...words]).slice(0, Math.min(count, words.length))
  
  return selectedWords.map((word, index) => {
    // 获取干扰选项
    const otherWords = words.filter(w => w.id !== word.id)
    const distractors = shuffleArray(otherWords)
      .slice(0, optionCount - 1)
      .map(w => ({
        id: w.id,
        text: w.definition,
        word: w.word
      }))
    
    // 构建选项
    const options = shuffleArray([
      { id: word.id, text: word.definition, word: word.word, isCorrect: true },
      ...distractors.map(d => ({ ...d, isCorrect: false }))
    ])

    return {
      id: `matching_${Date.now()}_${index}`,
      type: 'matching',
      mode,
      wordId: word.id,
      word: word.word,
      pronunciation: word.pronunciation || '',
      correctAnswer: word.definition,
      correctWordId: word.id,
      options,
      userAnswer: null,
      isCorrect: null,
      timeSpent: 0
    }
  })
}

/**
 * 生成用法练习题目
 * @param {Array} words - 词汇列表
 * @param {Object} options - 配置选项
 * @returns {Promise<Array>} 练习题目列表
 */
export async function generateUsageQuestions(words, options = {}) {
  const {
    count = 5,
    mode = 'fill' // fill, compose, correct
  } = options

  const selectedWords = shuffleArray([...words]).slice(0, Math.min(count, words.length))
  const questions = []

  for (let i = 0; i < selectedWords.length; i++) {
    const word = selectedWords[i]
    
    try {
      let question
      
      if (mode === 'fill') {
        // 生成填空题
        question = await generateFillBlankQuestion(word, i)
      } else if (mode === 'compose') {
        // 生成造句题
        question = {
          id: `usage_compose_${Date.now()}_${i}`,
          type: 'usage',
          mode: 'compose',
          wordId: word.id,
          word: word.word,
          definition: word.definition,
          prompt: `请用"${word.word}"造一个句子，体现其含义。`,
          hint: word.usage || `提示：${word.definition}`,
          userAnswer: '',
          isCorrect: null,
          aiEvaluation: null,
          timeSpent: 0
        }
      } else if (mode === 'correct') {
        // 生成改错题
        question = await generateCorrectionQuestion(word, i)
      }
      
      if (question) {
        questions.push(question)
      }
    } catch (error) {
      console.error(`生成用法题目失败:`, error)
      // 继续处理下一个词汇
    }
  }

  return questions
}

/**
 * 生成填空题
 */
async function generateFillBlankQuestion(word, index) {
  const systemPrompt = `你是一位中文教育专家，请根据给定的词汇生成一道填空题。

要求：
1. 句子要自然流畅，适合该词汇的使用场景
2. 空格处只能填入该词汇
3. 句子不要太长，15-30字为宜

请以JSON格式返回：
{
  "sentence": "含有空格的句子，用____表示空格位置",
  "context": "简短的场景说明（可选）"
}

只返回JSON，不要其他内容。`

  const userPrompt = `词汇：${word.word}
释义：${word.definition}
${word.examples?.length ? `参考例句：${word.examples[0]}` : ''}

请生成一道填空题。`

  try {
    const response = await callAI('dictionary_search', [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ], { maxTokens: 500 })

    const jsonMatch = response.match(/\{[\s\S]*\}/)
    if (jsonMatch) {
      const result = JSON.parse(jsonMatch[0])
      return {
        id: `usage_fill_${Date.now()}_${index}`,
        type: 'usage',
        mode: 'fill',
        wordId: word.id,
        word: word.word,
        definition: word.definition,
        sentence: result.sentence,
        context: result.context || '',
        correctAnswer: word.word,
        userAnswer: '',
        isCorrect: null,
        timeSpent: 0
      }
    }
  } catch (error) {
    console.error('生成填空题失败:', error)
  }

  // 如果AI生成失败，使用简单的模板
  return {
    id: `usage_fill_${Date.now()}_${index}`,
    type: 'usage',
    mode: 'fill',
    wordId: word.id,
    word: word.word,
    definition: word.definition,
    sentence: word.examples?.[0]?.replace(word.word, '____') || `这个情况可以用"____"来形容。`,
    context: '',
    correctAnswer: word.word,
    userAnswer: '',
    isCorrect: null,
    timeSpent: 0
  }
}

/**
 * 生成改错题
 */
async function generateCorrectionQuestion(word, index) {
  const systemPrompt = `你是一位中文教育专家，请生成一道词汇用法改错题。

要求：
1. 生成一个使用该词汇但用法错误的句子
2. 错误可以是：词义理解错误、搭配不当、语境不合适
3. 错误要有一定迷惑性但能被识别

请以JSON格式返回：
{
  "wrongSentence": "包含错误用法的句子",
  "errorType": "错误类型说明",
  "correctSentence": "正确的句子",
  "explanation": "错误原因解释"
}

只返回JSON，不要其他内容。`

  const userPrompt = `词汇：${word.word}
释义：${word.definition}
正确用法示例：${word.examples?.[0] || '无'}

请生成一道改错题。`

  try {
    const response = await callAI('dictionary_search', [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ], { maxTokens: 500 })

    const jsonMatch = response.match(/\{[\s\S]*\}/)
    if (jsonMatch) {
      const result = JSON.parse(jsonMatch[0])
      return {
        id: `usage_correct_${Date.now()}_${index}`,
        type: 'usage',
        mode: 'correct',
        wordId: word.id,
        word: word.word,
        definition: word.definition,
        wrongSentence: result.wrongSentence,
        errorType: result.errorType,
        correctAnswer: result.correctSentence,
        explanation: result.explanation,
        userAnswer: '',
        isCorrect: null,
        timeSpent: 0
      }
    }
  } catch (error) {
    console.error('生成改错题失败:', error)
  }

  return null
}

/**
 * 评估造句答案
 * @param {Object} question - 题目
 * @param {string} userAnswer - 用户答案
 * @returns {Promise<Object>} 评估结果
 */
export async function evaluateComposition(question, userAnswer) {
  const systemPrompt = `你是一位中文教育专家，请评估学生的造句是否正确使用了指定词汇。

评估标准：
1. 词汇使用是否正确
2. 句子是否通顺
3. 是否体现了词汇的含义

请以JSON格式返回：
{
  "isCorrect": true/false,
  "score": 0-100,
  "feedback": "详细评语",
  "suggestion": "改进建议（如果需要）"
}

只返回JSON，不要其他内容。`

  const userPrompt = `词汇：${question.word}
释义：${question.definition}
学生造句：${userAnswer}

请评估这个造句。`

  try {
    const response = await callAI('dictionary_search', [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ], { maxTokens: 500 })

    const jsonMatch = response.match(/\{[\s\S]*\}/)
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0])
    }
  } catch (error) {
    console.error('评估造句失败:', error)
  }

  return {
    isCorrect: userAnswer.includes(question.word),
    score: userAnswer.includes(question.word) ? 60 : 0,
    feedback: userAnswer.includes(question.word) ? '包含了目标词汇' : '句子中未使用目标词汇',
    suggestion: ''
  }
}

/**
 * 生成综合测试
 * @param {Array} words - 词汇列表
 * @param {Object} options - 配置选项
 * @returns {Promise<Object>} 测试数据
 */
export async function generateComprehensiveTest(words, options = {}) {
  const {
    totalQuestions = 20,
    spellingRatio = 0.25,
    matchingRatio = 0.40,
    usageRatio = 0.25,
    comprehensiveRatio = 0.10
  } = options

  const spellingCount = Math.floor(totalQuestions * spellingRatio)
  const matchingCount = Math.floor(totalQuestions * matchingRatio)
  const usageCount = Math.floor(totalQuestions * usageRatio)
  const comprehensiveCount = totalQuestions - spellingCount - matchingCount - usageCount

  // 确保有足够的词汇
  if (words.length < totalQuestions) {
    throw new Error(`词汇数量不足，需要至少${totalQuestions}个词汇`)
  }

  // 分配词汇给不同题型
  const shuffledWords = shuffleArray([...words])
  let wordIndex = 0

  const spellingWords = shuffledWords.slice(wordIndex, wordIndex + spellingCount)
  wordIndex += spellingCount

  const matchingWords = shuffledWords.slice(wordIndex, wordIndex + matchingCount)
  wordIndex += matchingCount

  const usageWords = shuffledWords.slice(wordIndex, wordIndex + usageCount)
  wordIndex += usageCount

  const comprehensiveWords = shuffledWords.slice(wordIndex, wordIndex + comprehensiveCount)

  // 生成各类题目
  const [spellingQuestions, matchingQuestions, usageQuestions] = await Promise.all([
    Promise.resolve(generateSpellingQuestions(spellingWords, { count: spellingCount, difficulty: 'medium' })),
    Promise.resolve(generateMatchingQuestions(matchingWords, { count: matchingCount })),
    generateUsageQuestions(usageWords, { count: usageCount, mode: 'fill' })
  ])

  // 生成综合应用题
  const comprehensiveQuestions = comprehensiveWords.map((word, index) => ({
    id: `comprehensive_${Date.now()}_${index}`,
    type: 'comprehensive',
    wordId: word.id,
    word: word.word,
    definition: word.definition,
    prompt: `请简要说明"${word.word}"的含义，并举一个使用例子。`,
    userAnswer: '',
    isCorrect: null,
    aiEvaluation: null,
    timeSpent: 0,
    maxScore: 10
  }))

  // 合并所有题目
  const allQuestions = [
    ...spellingQuestions.map(q => ({ ...q, section: 'spelling', maxScore: 5 })),
    ...matchingQuestions.map(q => ({ ...q, section: 'matching', maxScore: 5 })),
    ...usageQuestions.map(q => ({ ...q, section: 'usage', maxScore: 5 })),
    ...comprehensiveQuestions.map(q => ({ ...q, section: 'comprehensive' }))
  ]

  return {
    id: `test_${Date.now()}`,
    title: '词汇综合测试',
    totalQuestions: allQuestions.length,
    questions: allQuestions,
    sections: {
      spelling: { count: spellingQuestions.length, maxScore: spellingQuestions.length * 5 },
      matching: { count: matchingQuestions.length, maxScore: matchingQuestions.length * 5 },
      usage: { count: usageQuestions.length, maxScore: usageQuestions.length * 5 },
      comprehensive: { count: comprehensiveQuestions.length, maxScore: comprehensiveQuestions.length * 10 }
    },
    maxScore: spellingQuestions.length * 5 + matchingQuestions.length * 5 + 
              usageQuestions.length * 5 + comprehensiveQuestions.length * 10,
    createdAt: Date.now()
  }
}

/**
 * 计算练习结果
 * @param {Array} questions - 题目列表
 * @returns {Object} 结果统计
 */
export function calculatePracticeResult(questions) {
  const total = questions.length
  const correct = questions.filter(q => q.isCorrect === true).length
  const wrong = questions.filter(q => q.isCorrect === false).length
  const unanswered = total - correct - wrong
  
  const totalTime = questions.reduce((sum, q) => sum + (q.timeSpent || 0), 0)
  const accuracy = total > 0 ? Math.round((correct / total) * 100) : 0

  // 计算得分
  let score = 0
  let maxScore = 0
  questions.forEach(q => {
    const qMaxScore = q.maxScore || 5
    maxScore += qMaxScore
    if (q.isCorrect) {
      score += qMaxScore
    }
  })

  // 计算等级
  let grade = 'D'
  if (accuracy >= 90) grade = 'S'
  else if (accuracy >= 80) grade = 'A'
  else if (accuracy >= 70) grade = 'B'
  else if (accuracy >= 60) grade = 'C'

  return {
    total,
    correct,
    wrong,
    unanswered,
    accuracy,
    score,
    maxScore,
    grade,
    totalTime,
    averageTime: total > 0 ? Math.round(totalTime / total) : 0
  }
}

/**
 * 计算艾宾浩斯复习时间
 * @param {Date} lastReview - 上次复习时间
 * @param {number} stage - 当前阶段 (1-5)
 * @returns {Date} 下次复习时间
 */
export function calculateNextReview(lastReview, stage) {
  const intervals = [1, 3, 7, 14, 30] // 复习间隔天数
  const days = intervals[Math.min(stage - 1, intervals.length - 1)]
  
  const nextReview = new Date(lastReview)
  nextReview.setDate(nextReview.getDate() + days)
  
  return nextReview
}

/**
 * 判断词汇是否需要复习
 * @param {Object} wordProgress - 词汇学习进度
 * @returns {boolean} 是否需要复习
 */
export function needsReview(wordProgress) {
  if (!wordProgress.nextReview) return true
  return new Date() >= new Date(wordProgress.nextReview)
}

/**
 * 获取需要复习的词汇
 * @param {Array} wordProgress - 词汇进度列表
 * @returns {Array} 需要复习的词汇ID列表
 */
export function getWordsNeedingReview(wordProgress) {
  const now = new Date()
  return wordProgress
    .filter(wp => !wp.nextReview || new Date(wp.nextReview) <= now)
    .sort((a, b) => {
      // 优先复习掌握度低的
      return (a.masteryLevel || 0) - (b.masteryLevel || 0)
    })
}

/**
 * 更新掌握度
 * @param {Object} progress - 当前进度
 * @param {boolean} isCorrect - 是否回答正确
 * @returns {Object} 更新后的进度
 */
export function updateMasteryLevel(progress, isCorrect) {
  const practiceCount = (progress.practiceCount || 0) + 1
  const correctCount = (progress.correctCount || 0) + (isCorrect ? 1 : 0)
  
  // 基础掌握度
  let masteryLevel = Math.round((correctCount / practiceCount) * 100)
  
  // 连续正确/错误调整
  if (isCorrect) {
    progress.consecutiveCorrect = (progress.consecutiveCorrect || 0) + 1
    progress.consecutiveWrong = 0
    // 连续正确加分
    if (progress.consecutiveCorrect >= 3) {
      masteryLevel = Math.min(100, masteryLevel + 5)
    }
  } else {
    progress.consecutiveWrong = (progress.consecutiveWrong || 0) + 1
    progress.consecutiveCorrect = 0
    // 连续错误扣分
    if (progress.consecutiveWrong >= 2) {
      masteryLevel = Math.max(0, masteryLevel - 10)
    }
  }

  // 确定学习状态
  let status = 'learning'
  if (masteryLevel === 0) status = 'new'
  else if (masteryLevel >= 80) status = 'mastered'

  // 计算复习阶段
  let reviewStage = progress.reviewStage || 1
  if (isCorrect && masteryLevel >= 60) {
    reviewStage = Math.min(5, reviewStage + 1)
  } else if (!isCorrect) {
    reviewStage = Math.max(1, reviewStage - 1)
  }

  return {
    ...progress,
    practiceCount,
    correctCount,
    masteryLevel,
    status,
    reviewStage,
    lastReview: new Date().toISOString(),
    nextReview: calculateNextReview(new Date(), reviewStage).toISOString()
  }
}

/**
 * 数组随机排序
 */
function shuffleArray(array) {
  const result = [...array]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]]
  }
  return result
}
