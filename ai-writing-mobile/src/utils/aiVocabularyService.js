/**
 * AI 词汇服务 - 按意思查词功能
 */

import { callAI } from './aiService'

/**
 * 按意思查询相关词汇
 * @param {string} meaning - 用户想表达的意思（如：走得很慢、非常生气等）
 * @param {Object} options - 可选配置
 * @returns {Promise<Array>} 相关词汇列表
 */
export async function searchWordsByMeaning(meaning, options = {}) {
  const {
    count = 10,           // 返回数量
    includeIdioms = true, // 是否包含成语
    includePhrases = true, // 是否包含短语
    includeWords = true,  // 是否包含词语
    type = 'all'          // 指定类型：all/idiom/phrase/word
  } = options

  const wordTypes = []
  if (type === 'all') {
    if (includeIdioms) wordTypes.push('成语')
    if (includePhrases) wordTypes.push('短语')
    if (includeWords) wordTypes.push('词语')
  } else if (type === 'idiom' && includeIdioms) {
    wordTypes.push('成语')
  } else if (type === 'phrase' && includePhrases) {
    wordTypes.push('短语')
  } else if (type === 'word' && includeWords) {
    wordTypes.push('词语')
  }

  const systemPrompt = `你是一位专业的中文写作词汇专家，擅长根据用户想要表达的意思，推荐合适的词汇、成语或短语。

用户会描述他想表达的意思或场景，你需要推荐最贴切、最有表现力的词汇。

要求：
1. 推荐的词汇要准确贴合用户描述的意思
2. 包含常用词和文学性较强的词汇，给用户多种选择
3. 按照贴合程度和使用频率排序
4. 每个词汇都要有清晰的释义和例句

请以 JSON 数组格式返回，格式如下：
[
  {
    "word": "词汇/成语/短语",
    "type": "idiom/phrase/word",
    "pronunciation": "拼音（用空格分隔）",
    "definition": "释义",
    "example": "一个贴合场景的例句",
    "intensity": "表达强度：轻微/中等/强烈",
    "formality": "正式程度：口语/中性/书面",
    "tags": ["标签1", "标签2"]
  }
]

只返回 JSON 数组，不要其他内容。`

  const userPrompt = `我想表达的意思是：${meaning}

请推荐 ${count} 个合适的${wordTypes.join('、')}（所有类型为，词语，短语，成语），从最贴切的开始排序。

重要：只返回${wordTypes.join('或')}类型的词汇，不要返回其他类型的词汇。`

  try {
    const response = await callAI('dictionary_search', [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ], { maxTokens: 3000 })

    // 解析 JSON
    const jsonMatch = response.match(/\[[\s\S]*\]/)
    if (jsonMatch) {
      const words = JSON.parse(jsonMatch[0])
      // 添加额外字段
      return words.map((word, index) => ({
        ...word,
        id: `search_${Date.now()}_${index}`,
        searchMeaning: meaning,
        source: 'ai_search',
        createdAt: Date.now()
      }))
    }
    throw new Error('AI 返回格式错误')
  } catch (error) {
    console.error('按意思查词失败:', error)
    throw error
  }
}

/**
 * AI 智能查词 - 获取单个词汇的详细解释
 * @param {string} word - 要查询的词汇
 * @returns {Promise<Object>} 词汇详情
 */
export async function lookupWord(word) {
  const systemPrompt = `你是一位专业的中文词汇专家，擅长解释词汇的含义和用法。

请对词汇提供详细解释，包括：
1. 准确的读音（拼音）
2. 完整的释义
3. 2-3个实用例句（适合网络小说写作）
4. 同义词和反义词
5. 使用注意事项

请以 JSON 格式返回：
{
  "word": "词汇",
  "type": "idiom/phrase/word",
  "pronunciation": "拼音",
  "definition": "详细释义",
  "examples": ["例句1", "例句2"],
  "synonyms": ["同义词1", "同义词2"],
  "antonyms": ["反义词1", "反义词2"],
  "usage": "使用说明和注意事项",
  "tags": ["标签1", "标签2"]
}

只返回 JSON，不要其他内容。`

  const userPrompt = `请详细解释这个词汇：${word}`

  try {
    const response = await callAI('dictionary_search', [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ], { maxTokens: 1500 })

    const jsonMatch = response.match(/\{[\s\S]*\}/)
    if (jsonMatch) {
      const result = JSON.parse(jsonMatch[0])
      return {
        ...result,
        id: `lookup_${Date.now()}`,
        source: 'ai_lookup',
        createdAt: Date.now()
      }
    }
    throw new Error('AI 返回格式错误')
  } catch (error) {
    console.error('查词失败:', error)
    throw error
  }
}
