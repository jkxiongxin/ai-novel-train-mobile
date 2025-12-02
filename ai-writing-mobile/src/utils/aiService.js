/**
 * AI 服务工具 - 用于调用配置的 AI 接口
 */

import { useAIConfigStore } from '@/stores/aiConfig'

/**
 * 调用 AI 接口
 * @param {string} featureKey - 功能锚点 key
 * @param {Array} messages - 对话消息数组
 * @param {Object} options - 可选配置
 * @returns {Promise<string>} AI 响应内容
 */
export async function callAI(featureKey, messages, options = {}) {
  const aiConfigStore = useAIConfigStore()
  const config = aiConfigStore.getFeatureConfig(featureKey)
  
  if (!config) {
    throw new Error('未找到可用的 AI 配置，请先在设置中配置 AI 接口')
  }

  const {
    apiBaseUrl,
    apiKey,
    modelName,
    maxTokens = 4096,
    temperature = 0.7
  } = config

  // 构建请求体
  const requestBody = {
    model: modelName || 'gpt-3.5-turbo',
    messages,
    max_tokens: options.maxTokens || maxTokens,
    temperature: options.temperature ?? temperature,
    stream: options.stream || false
  }

  try {
    const response = await fetch(`${apiBaseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify(requestBody)
    })

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      throw new Error(errorData.error?.message || `请求失败: ${response.status}`)
    }

    const data = await response.json()
    return data.choices[0]?.message?.content || ''
  } catch (error) {
    console.error('AI 调用失败:', error)
    throw error
  }
}

/**
 * 流式调用 AI 接口
 * @param {string} featureKey - 功能锚点 key
 * @param {Array} messages - 对话消息数组
 * @param {Function} onChunk - 收到内容块时的回调
 * @param {Object} options - 可选配置
 * @returns {Promise<string>} 完整的 AI 响应内容
 */
export async function callAIStream(featureKey, messages, onChunk, options = {}) {
  const aiConfigStore = useAIConfigStore()
  const config = aiConfigStore.getFeatureConfig(featureKey)
  
  if (!config) {
    throw new Error('未找到可用的 AI 配置，请先在设置中配置 AI 接口')
  }

  const {
    apiBaseUrl,
    apiKey,
    modelName,
    maxTokens = 4096,
    temperature = 0.7
  } = config

  // 构建请求体
  const requestBody = {
    model: modelName || 'gpt-3.5-turbo',
    messages,
    max_tokens: options.maxTokens || maxTokens,
    temperature: options.temperature ?? temperature,
    stream: true
  }

  try {
    const response = await fetch(`${apiBaseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify(requestBody)
    })

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      throw new Error(errorData.error?.message || `请求失败: ${response.status}`)
    }

    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    let fullContent = ''

    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      const chunk = decoder.decode(value)
      const lines = chunk.split('\n').filter(line => line.trim() !== '')

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          const data = line.slice(6)
          if (data === '[DONE]') continue

          try {
            const parsed = JSON.parse(data)
            const content = parsed.choices[0]?.delta?.content || ''
            if (content) {
              fullContent += content
              onChunk(content, fullContent)
            }
          } catch (e) {
            // 忽略解析错误
          }
        }
      }
    }

    return fullContent
  } catch (error) {
    console.error('AI 流式调用失败:', error)
    throw error
  }
}

/**
 * 生成写作评审（符合文档定义的5维度评审）
 * @param {Object} practice - 练习数据
 * @returns {Promise<Object>} 评审结果
 */
export async function generateEvaluation(practice) {
  // 构建评审重点提示
  const evaluationFocusHint = practice.question?.evaluationFocus?.length
    ? `\n特别关注以下评审重点：${practice.question.evaluationFocus.join('、')}`
    : ''

  const systemPrompt = `你是一位专业的网络小说写作导师，擅长对网文作品进行多维度评审和指导。

请根据以下5个维度对作品进行评审，每个维度满分20分，总分100分：

1. 完成度（0-20分）：是否完成题目要求、字数是否达标、任务完成情况
2. 文笔表现（0-20分）：语言流畅度、用词准确性、画面感、文字感染力
3. 技巧运用（0-20分）：写作技巧、细节描写、节奏把控、结构安排
4. 创意表现（0-20分）：独特构思、亮点表达、避免俗套、新颖性
5. 整体效果（0-20分）：完整性、阅读体验、情感效果、整体印象
${evaluationFocusHint}

请以 JSON 格式返回评审结果，格式如下：
{
  "totalScore": 总分(0-100),
  "grade": "等级(S/A/B/C/D)",
  "dimensions": {
    "completion": { "score": 分数(0-20), "comment": "详细评语" },
    "writing": { "score": 分数(0-20), "comment": "详细评语" },
    "technique": { "score": 分数(0-20), "comment": "详细评语" },
    "creativity": { "score": 分数(0-20), "comment": "详细评语" },
    "overall": { "score": 分数(0-20), "comment": "详细评语" }
  },
  "highlights": ["亮点1", "亮点2", "亮点3"],
  "improvements": [
    { "issue": "问题描述", "suggestion": "改进建议", "example": "修改示例" }
  ],
  "quotableLines": ["值得保留的好句子1", "好句子2"],
  "overallComment": "总体评价（100-150字）",
  "nextStepSuggestion": "下一步训练建议"
}`

  // 构建用户提示词
  let userPrompt = `请评审以下作品：

【练习类型】${practice.typeName || '自由练习'}
【题目】${practice.title || '无标题'}
【字数】${practice.wordCount} 字`

  // 如果有题目详情，加入更多上下文
  if (practice.question) {
    if (practice.question.objective) {
      userPrompt += `\n【写作目标】${practice.question.objective}`
    }
    if (practice.question.wordCountRange) {
      userPrompt += `\n【字数要求】${practice.question.wordCountRange.min}-${practice.question.wordCountRange.max}字`
    }
  }

  userPrompt += `

【正文】
${practice.content}

请按照要求的 JSON 格式返回详细的评审结果。`

  try {
    const response = await callAI('evaluation', [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ])

    // 尝试解析 JSON
    const jsonMatch = response.match(/\{[\s\S]*\}/)
    if (jsonMatch) {
      const result = JSON.parse(jsonMatch[0])
      // 计算等级
      if (!result.grade) {
        const score = result.totalScore
        if (score >= 90) result.grade = 'S'
        else if (score >= 80) result.grade = 'A'
        else if (score >= 70) result.grade = 'B'
        else if (score >= 60) result.grade = 'C'
        else result.grade = 'D'
      }
      return result
    }
    throw new Error('AI 返回格式错误')
  } catch (error) {
    console.error('生成评审失败:', error)
    throw error
  }
}

/**
 * 生成专项练习题目（符合文档定义的题目结构）
 * @param {Object} params - 生成参数
 * @returns {Promise<Object>} 生成的题目
 */
export async function generatePracticeQuestion(params) {
  const { type, typeName, difficulty, trainingGoal, customSettings = {} } = params

  // 根据类型定义不同的生成提示
  const typePrompts = {
    dialogue: '生成一个需要写人物对话的场景，要求体现角色性格、情绪变化和潜台词',
    emotion: '生成一个需要渲染情绪氛围的场景，要求通过文字传达强烈的情感',
    battle: '生成一个战斗打斗场景，要求有节奏感和画面感',
    psychology: '生成一个需要描写人物内心活动的场景，要求心理刻画深入',
    environment: '生成一个需要描写环境场景的情境，要求能烘托氛围',
    twist: '生成一个需要设计情节转折的场景，要求有张力和意外感',
    chapter: '生成一个完整章节的创作任务，包含多个场景和情节发展',
    comprehensive: '生成一个融合多种写作元素的综合场景'
  }

  // 构建自定义设置提示
  let customPrompt = ''
  if (customSettings.theme) {
    customPrompt += `\n- 情景主题：${customSettings.theme}`
  }
  if (customSettings.characters && customSettings.characters.length > 0) {
    const validCharacters = customSettings.characters.filter(char => char.name || char.identity || char.personality)
    if (validCharacters.length > 0) {
      customPrompt += `\n- 自定义角色：`
      validCharacters.forEach((char, index) => {
        const charInfo = []
        if (char.name) charInfo.push(`名字：${char.name}`)
        if (char.identity) charInfo.push(`身份：${char.identity}`)
        if (char.personality) charInfo.push(`性格：${char.personality}`)
        if (charInfo.length > 0) {
          customPrompt += `\n  ${index + 1}. ${charInfo.join('，')}`
        }
      })
    }
  }

  const difficultyConfig = {
    easy: { minWords: 300, maxWords: 500, characterCount: 2 },
    medium: { minWords: 500, maxWords: 800, characterCount: 3 },
    hard: { minWords: 800, maxWords: 1200, characterCount: 4 }
  }

  const config = difficultyConfig[difficulty] || difficultyConfig.medium

  const systemPrompt = `你是一位专业的网络小说写作培训师，擅长设计各类写作训练题目。

请生成一个${typeName}的专项练习题目，难度为${difficulty === 'easy' ? '简单' : difficulty === 'medium' ? '中等' : '困难'}。

要求：
- ${typePrompts[type] || typePrompts.comprehensive}
- 训练目标：${trainingGoal}
- 字数范围：${config.minWords}-${config.maxWords}字
- 场景要具体、有画面感
- 角色设定要立体、有特点${customPrompt}

请以 JSON 格式返回，格式如下：
{
  "title": "题目标题（简洁有力）",
  "background": "场景背景描述（100-200字，要具体生动）",
  "characters": [
    {
      "name": "角色名",
      "identity": "身份背景",
      "personality": "性格特点",
      "currentEmotion": "当前情绪状态",
      "speakingStyle": "说话风格（如有）"
    }
  ],
  "objective": "写作目标（明确的任务要求）",
  "wordCountRange": { "min": ${config.minWords}, "max": ${config.maxWords} },
  "evaluationFocus": ["评审重点1", "评审重点2", "评审重点3"],
  "hints": ["写作提示1", "写作提示2", "写作提示3"]
}`

  const userPrompt = `请生成一个${typeName}专项练习题目。

练习类型：${typeName}
难度等级：${difficulty === 'easy' ? '简单' : difficulty === 'medium' ? '中等' : '困难'}
训练目标：${trainingGoal}

请设计一个有趣且有挑战性的写作题目。`

  try {
    const response = await callAI('question_generate', [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ])

    const jsonMatch = response.match(/\{[\s\S]*\}/)
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0])
    }
    throw new Error('AI 返回格式错误')
  } catch (error) {
    console.error('生成题目失败:', error)
    throw error
  }
}

/**
 * 生成写作题目（旧版兼容）
 * @param {Object} params - 生成参数
 * @returns {Promise<Object>} 生成的题目
 */
export async function generateWritingTopic(params) {
  const { type, theme, keywords, difficulty } = params

  const systemPrompt = `你是一位专业的写作教师，擅长设计各类写作题目。请根据用户的需求生成一个写作题目。

请以 JSON 格式返回，格式如下：
{
  "title": "题目标题",
  "description": "题目要求和说明",
  "type": "文体类型",
  "difficulty": "easy/medium/hard",
  "wordCount": "建议字数范围",
  "timeLimit": "建议用时",
  "tags": ["标签1", "标签2"],
  "hints": ["写作提示1", "写作提示2"]
}`

  const userPrompt = `请生成一个写作题目：
${type ? `- 文体类型：${type}` : ''}
${theme ? `- 主题方向：${theme}` : ''}
${keywords ? `- 关键词：${keywords}` : ''}
${difficulty ? `- 难度：${difficulty}` : ''}

请设计一个有意义、有启发性的写作题目。`

  try {
    const response = await callAI('question_generate', [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ])

    const jsonMatch = response.match(/\{[\s\S]*\}/)
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0])
    }
    throw new Error('AI 返回格式错误')
  } catch (error) {
    console.error('生成题目失败:', error)
    throw error
  }
}

/**
 * 流式生成写作评审
 * @param {Object} practice - 练习数据
 * @param {Function} onChunk - 收到内容块时的回调
 * @returns {Promise<Object>} 评审结果
 */
export async function generateEvaluationStream(practice, onChunk) {
  const systemPrompt = `你是一位专业的写作导师，擅长对中文写作作品进行评审和指导。请根据以下标准对学生的作品进行评审：

1. 内容与主题（25分）：主题是否明确，内容是否切题，是否有深度
2. 结构与逻辑（25分）：文章结构是否清晰，段落之间是否连贯，逻辑是否通顺
3. 语言表达（25分）：用词是否准确，句式是否多样，语言是否流畅
4. 创意与亮点（25分）：是否有独特的观点或表达，是否有打动人心的地方

请以 JSON 格式返回评审结果，格式如下：
{
  "totalScore": 总分(0-100),
  "dimensions": {
    "content": { "score": 分数, "comment": "评语" },
    "structure": { "score": 分数, "comment": "评语" },
    "language": { "score": 分数, "comment": "评语" },
    "creativity": { "score": 分数, "comment": "评语" }
  },
  "highlights": ["亮点1", "亮点2"],
  "suggestions": ["建议1", "建议2", "建议3"],
  "overallComment": "总体评价",
  "improvedParagraph": "选取一个可以改进的段落，提供修改示例"
}`

  const userPrompt = `请评审以下作品：

标题：${practice.title || '无标题'}
类型：${practice.typeName || '自由写作'}
字数：${practice.wordCount} 字

正文：
${practice.content}

请按照要求的 JSON 格式返回评审结果。`

  try {
    const response = await callAIStream('evaluation', [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ], onChunk)

    // 尝试解析 JSON
    const jsonMatch = response.match(/\{[\s\S]*\}/)
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0])
    }
    throw new Error('AI 返回格式错误')
  } catch (error) {
    console.error('生成评审失败:', error)
    throw error
  }
}

/**
 * AI 写作助手 - 提供写作建议
 * @param {Object} params - 参数
 * @returns {Promise<string>} AI 建议
 */
export async function getWritingAssistance(params) {
  const { content, type, request } = params

  const systemPrompt = `你是一位专业的写作助手，擅长帮助用户改进写作。你可以：
1. 提供写作思路和灵感
2. 帮助扩展段落内容
3. 优化语言表达
4. 提供过渡句建议
5. 检查并修正语法错误

请根据用户的请求，提供简洁有效的帮助。回复应该直接、实用，不要过于冗长。`

  const userPrompt = `${request}

${content ? `当前内容：
${content}` : ''}

${type ? `写作类型：${type}` : ''}`

  try {
    const response = await callAI('evaluation', [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ], { maxTokens: 1000 })

    return response
  } catch (error) {
    console.error('获取写作帮助失败:', error)
    throw error
  }
}

/**
 * AI 写作助手 - 流式提供写作建议
 * @param {Object} params - 参数
 * @param {Function} onChunk - 收到内容块时的回调
 * @returns {Promise<string>} AI 建议
 */
export async function getWritingAssistanceStream(params, onChunk) {
  const { content, type, request } = params

  const systemPrompt = `你是一位专业的写作助手，擅长帮助用户改进写作。你可以：
1. 提供写作思路和灵感
2. 帮助扩展段落内容
3. 优化语言表达
4. 提供过渡句建议
5. 检查并修正语法错误

请根据用户的请求，提供简洁有效的帮助。回复应该直接、实用，不要过于冗长。`

  const userPrompt = `${request}

${content ? `当前内容：
${content}` : ''}

${type ? `写作类型：${type}` : ''}`

  try {
    const response = await callAIStream('evaluation', [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ], onChunk, { maxTokens: 1000 })

    return response
  } catch (error) {
    console.error('获取写作帮助失败:', error)
    throw error
  }
}

/**
 * 续写内容
 * @param {Object} params - 参数
 * @param {Function} onChunk - 收到内容块时的回调
 * @returns {Promise<string>} 续写内容
 */
export async function continueWriting(params, onChunk) {
  const { content, type, topic, wordCount = 100 } = params

  const systemPrompt = `你是一位专业的写作助手。请根据用户已写的内容，自然流畅地续写下去。
要求：
1. 保持与原文一致的风格和语气
2. 内容要连贯、通顺
3. 续写约 ${wordCount} 字
4. 直接输出续写内容，不要有任何解释或标记`

  const userPrompt = `请续写以下内容：

${topic ? `题目：${topic}\n` : ''}${type ? `类型：${type}\n` : ''}
已写内容：
${content}

请直接续写：`

  try {
    const response = await callAIStream('evaluation', [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ], onChunk, { maxTokens: wordCount * 2, temperature: 0.8 })

    return response
  } catch (error) {
    console.error('续写失败:', error)
    throw error
  }
}

/**
 * 优化段落
 * @param {Object} params - 参数
 * @returns {Promise<string>} 优化后的段落
 */
export async function optimizeParagraph(params) {
  const { paragraph, style = '更加生动形象' } = params

  const systemPrompt = `你是一位专业的文字编辑，擅长优化和润色文章。请根据用户的要求优化给定的段落。
要求：
1. 保持原意不变
2. 按照用户指定的风格进行优化
3. 只输出优化后的段落，不要有任何解释`

  const userPrompt = `请优化以下段落，使其${style}：

${paragraph}

优化后的段落：`

  try {
    const response = await callAI('evaluation', [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ], { maxTokens: 500 })

    return response.trim()
  } catch (error) {
    console.error('优化段落失败:', error)
    throw error
  }
}
