/**
 * AI 知识点服务 - 用于生成知识点相关内容和练习题目
 */

import { callAI, callAIStream } from './aiService'

/**
 * AI 生成知识点详情
 * @param {string} name - 知识点名称
 * @param {string} description - 用户提供的描述（可选）
 * @returns {Promise<Object>} 生成的知识点详情
 */
export async function generateKnowledgeDetail(name, description = '') {
  const systemPrompt = `你是一位资深的网络小说写作导师，擅长讲解各种写作技巧和知识点。

请根据用户提供的知识点名称和描述，生成该写作技巧/知识点的详细信息。

请以 JSON 格式返回，格式如下：
{
  "name": "知识点名称",
  "category": "分类（基础技巧/进阶技巧/高级技巧/特殊技巧）",
  "description": "简短描述（50字以内）",
  "details": "详细说明（200-500字，包含定义、作用、应用场景等）",
  "keyPoints": ["要点1", "要点2", "要点3", "要点4", "要点5"],
  "examples": [
    {
      "title": "示例标题",
      "content": "示例内容（展示正确用法）",
      "analysis": "分析说明"
    }
  ],
  "badExamples": [
    {
      "title": "错误示例标题",
      "content": "错误示例内容",
      "problem": "问题说明"
    }
  ],
  "difficulty": 难度等级(1-5的整数)
}

请确保内容专业、实用，示例要贴近网络小说创作实际。`

  const userPrompt = description
    ? `请生成关于「${name}」这个写作技巧/知识点的详细信息。\n\n用户补充描述：${description}`
    : `请生成关于「${name}」这个写作技巧/知识点的详细信息。`

  try {
    const response = await callAI('writing_evaluation', [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ])

    // 解析 JSON 响应
    const jsonMatch = response.match(/\{[\s\S]*\}/)
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0])
    }
    throw new Error('无法解析 AI 响应')
  } catch (error) {
    console.error('生成知识点详情失败:', error)
    throw error
  }
}

/**
 * AI 生成练习题目
 * @param {Object} knowledge - 知识点信息
 * @param {Object} options - 生成选项
 * @returns {Promise<Object>} 生成的题目
 */
export async function generateQuestion(knowledge, options = {}) {
  const {
    difficulty = 'medium', // easy / medium / hard
    minWords = 200,
    maxWords = 1000,
    keywords = ''
  } = options

  const difficultyMap = {
    easy: '简单（适合初学者，场景清晰，要求明确）',
    medium: '中等（需要一定技巧，有一些挑战）',
    hard: '困难（复杂场景，高要求，需要综合运用多种技巧）'
  }

  const systemPrompt = `你是一位专业的网络小说写作教练，擅长设计针对性的写作练习题目。

请根据给定的知识点，生成一道写作练习题目。

知识点信息：
- 名称：${knowledge.name}
- 描述：${knowledge.description}
- 要点：${knowledge.keyPoints?.join('、') || '无'}

题目要求：
- 难度：${difficultyMap[difficulty]}
- 字数范围：${minWords}-${maxWords}字
${keywords ? `- 用户关键描述：${keywords}` : ''}

请以 JSON 格式返回，格式如下：
{
  "title": "题目标题（简洁明了，10-20字）",
  "description": "题目描述（详细说明写作任务）",
  "background": "场景背景（为写作提供具体情境）",
  "characters": [
    {
      "name": "角色名",
      "identity": "身份",
      "personality": "性格特点",
      "currentEmotion": "当前情绪状态"
    }
  ],
  "objective": "写作目标（明确说明要展现什么）",
  "requirements": ["具体要求1", "具体要求2", "具体要求3"],
  "hints": ["写作提示1", "写作提示2"],
  "evaluationFocus": ["评审重点1", "评审重点2", "评审重点3"],
  "difficulty": "${difficulty}",
  "wordCountRange": {
    "min": ${minWords},
    "max": ${maxWords}
  }
}

请确保题目：
1. 紧密围绕该知识点设计
2. 场景具体、可操作
3. 难度适中，能够检验学习效果
4. 有明确的评判标准`

  try {
    const response = await callAI('writing_evaluation', [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: '请生成一道练习题目。' }
    ])

    // 解析 JSON 响应
    const jsonMatch = response.match(/\{[\s\S]*\}/)
    if (jsonMatch) {
      const question = JSON.parse(jsonMatch[0])
      question.knowledgeId = knowledge.id
      question.knowledgeName = knowledge.name
      question.source = 'ai'
      return question
    }
    throw new Error('无法解析 AI 响应')
  } catch (error) {
    console.error('生成题目失败:', error)
    throw error
  }
}

/**
 * AI 评审练习作品（知识点专项评审）
 * @param {Object} practice - 练习数据
 * @param {Object} knowledge - 知识点信息
 * @param {Object} question - 题目信息
 * @returns {Promise<Object>} 评审结果
 */
export async function evaluateKnowledgePractice(practice, knowledge, question) {
  const systemPrompt = `你是一位专业的网络小说写作导师，正在评审学生针对「${knowledge.name}」这个知识点的练习作品。

知识点信息：
- 名称：${knowledge.name}
- 描述：${knowledge.description}
- 要点：${knowledge.keyPoints?.join('、') || '无'}

题目信息：
- 标题：${question.title}
- 目标：${question.objective}
- 要求：${question.requirements?.join('、') || '无'}
- 评审重点：${question.evaluationFocus?.join('、') || '无'}
- 字数要求：${question.wordCountRange?.min}-${question.wordCountRange?.max}字

请从以下5个维度评审作品，每个维度满分20分，总分100分：

1. 技巧掌握（0-20分）：是否正确运用了该知识点的技巧，理解是否到位
2. 完成度（0-20分）：是否完成题目要求，字数是否达标
3. 文笔表现（0-20分）：语言流畅度、用词准确性、表达效果
4. 创意表现（0-20分）：独特构思、亮点表达、避免俗套
5. 整体效果（0-20分）：完整性、阅读体验、整体印象

请以 JSON 格式返回评审结果：
{
  "totalScore": 总分(0-100),
  "grade": "等级(S/A/B/C/D)",
  "passed": 是否及格(true/false，60分及格),
  "dimensions": {
    "technique": { "score": 分数(0-20), "comment": "评语" },
    "completion": { "score": 分数(0-20), "comment": "评语" },
    "writing": { "score": 分数(0-20), "comment": "评语" },
    "creativity": { "score": 分数(0-20), "comment": "评语" },
    "overall": { "score": 分数(0-20), "comment": "评语" }
  },
  "techniqueAnalysis": {
    "understanding": "对知识点的理解程度",
    "application": "技巧运用情况",
    "suggestions": ["改进建议1", "改进建议2"]
  },
  "highlights": ["亮点1", "亮点2"],
  "improvements": [
    { "issue": "问题描述", "suggestion": "改进建议", "example": "修改示例" }
  ],
  "overallComment": "总体评价（100-150字）",
  "nextStepSuggestion": "下一步学习建议"
}`

  const userPrompt = `请评审以下作品：

【字数】${practice.wordCount} 字
【用时】${Math.floor(practice.timeSpent / 60)}分钟

【作品内容】
${practice.content}`

  try {
    const response = await callAI('writing_evaluation', [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ], { maxTokens: 2000 })

    // 解析 JSON 响应
    const jsonMatch = response.match(/\{[\s\S]*\}/)
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0])
    }
    throw new Error('无法解析 AI 响应')
  } catch (error) {
    console.error('评审失败:', error)
    throw error
  }
}

/**
 * 流式评审练习作品
 */
export async function evaluateKnowledgePracticeStream(practice, knowledge, question, onChunk) {
  const systemPrompt = `你是一位专业的网络小说写作导师，正在评审学生针对「${knowledge.name}」这个知识点的练习作品。

知识点信息：
- 名称：${knowledge.name}
- 描述：${knowledge.description}
- 要点：${knowledge.keyPoints?.join('、') || '无'}

题目信息：
- 标题：${question.title}
- 目标：${question.objective}
- 要求：${question.requirements?.join('、') || '无'}
- 评审重点：${question.evaluationFocus?.join('、') || '无'}
- 字数要求：${question.wordCountRange?.min}-${question.wordCountRange?.max}字

请从以下5个维度评审作品，每个维度满分20分，总分100分：

1. 技巧掌握（0-20分）
2. 完成度（0-20分）
3. 文笔表现（0-20分）
4. 创意表现（0-20分）
5. 整体效果（0-20分）

请按以下格式返回（不要使用JSON）：

## 评审结果

**总分：XX分（X级）**
${practice.wordCount >= (question.wordCountRange?.min || 0) ? '' : '⚠️ 字数未达标'}

### 各维度评分

**技巧掌握：XX/20分**
评语...

**完成度：XX/20分**
评语...

**文笔表现：XX/20分**
评语...

**创意表现：XX/20分**
评语...

**整体效果：XX/20分**
评语...

### 技巧分析

**理解程度：** ...
**运用情况：** ...

### 亮点
- 亮点1
- 亮点2

### 需要改进
1. **问题：** ...
   **建议：** ...
   **示例：** ...

### 总体评价
...

### 下一步建议
...`

  const userPrompt = `请评审以下作品：

【字数】${practice.wordCount} 字
【用时】${Math.floor(practice.timeSpent / 60)}分钟

【作品内容】
${practice.content}`

  try {
    const fullContent = await callAIStream('writing_evaluation', [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ], onChunk, { maxTokens: 2000 })

    // 从文本中提取分数
    const scoreMatch = fullContent.match(/总分[：:]\s*(\d+)/i)
    const score = scoreMatch ? parseInt(scoreMatch[1]) : 0

    return {
      content: fullContent,
      totalScore: score,
      passed: score >= 60
    }
  } catch (error) {
    console.error('流式评审失败:', error)
    throw error
  }
}

/**
 * 解析评审文本中的分数
 */
export function parseEvaluationScore(text) {
  const scoreMatch = text.match(/总分[：:]\s*(\d+)/i)
  return scoreMatch ? parseInt(scoreMatch[1]) : 0
}

/**
 * 获取等级
 */
export function getGradeFromScore(score) {
  if (score >= 90) return 'S'
  if (score >= 80) return 'A'
  if (score >= 70) return 'B'
  if (score >= 60) return 'C'
  return 'D'
}
