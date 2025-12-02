import request from './request'

// 统计相关 API
export const statisticsAPI = {
  // 获取概览数据
  getOverview() {
    return request.get('/statistics/overview')
  },

  // 获取趋势数据
  getTrends(days = 7) {
    return request.get('/statistics/trends', { params: { days } })
  },

  // 获取维度数据
  getDimensions() {
    return request.get('/statistics/dimensions')
  }
}

// 题目相关 API
export const questionAPI = {
  // 生成题目
  generate(data) {
    return request.post('/questions/generate', data)
  },

  // 获取题目列表
  getList(params) {
    return request.get('/questions', { params })
  },

  // 获取题目详情
  getDetail(id) {
    return request.get(`/questions/${id}`)
  },

  // 删除题目
  delete(id) {
    return request.delete(`/questions/${id}`)
  },

  // 收藏/取消收藏
  toggleFavorite(id) {
    return request.put(`/questions/${id}/favorite`)
  }
}

// 练习相关 API
export const practiceAPI = {
  // 创建练习
  create(data) {
    return request.post('/practices', data)
  },

  // 获取练习列表
  getList(params) {
    return request.get('/practices', { params })
  },

  // 获取练习详情
  getDetail(id) {
    return request.get(`/practices/${id}`)
  },

  // 更新练习
  update(id, data) {
    return request.put(`/practices/${id}`, data)
  },

  // 提交练习
  submit(id) {
    return request.post(`/practices/${id}/submit`)
  },

  // 删除练习
  delete(id) {
    return request.delete(`/practices/${id}`)
  }
}

// 评审相关 API
export const evaluationAPI = {
  // 请求 AI 评审
  create(data) {
    return request.post('/evaluations', data)
  },

  // 获取评审结果
  getByPracticeId(practiceId) {
    return request.get(`/evaluations/${practiceId}`)
  }
}

// 词典相关 API
export const dictionaryAPI = {
  // 获取词汇列表
  getList(params) {
    return request.get('/dictionary', { params })
  },

  // 添加词汇
  add(data) {
    return request.post('/dictionary', data)
  },

  // 更新词汇
  update(id, data) {
    return request.put(`/dictionary/${id}`, data)
  },

  // 删除词汇
  delete(id) {
    return request.delete(`/dictionary/${id}`)
  },

  // 获取分类列表
  getCategories() {
    return request.get('/dictionary/categories')
  },

  // AI 生成词典
  aiGenerate(data) {
    return request.post('/dictionary/ai/generate', data)
  }
}

// AI 配置相关 API
export const aiConfigAPI = {
  // 获取配置列表
  getList() {
    return request.get('/ai-config/list')
  },

  // 保存配置
  save(data) {
    return request.post('/ai-config', data)
  },

  // 删除配置
  delete(id) {
    return request.delete(`/ai-config/${id}`)
  },

  // 测试连接
  test(data) {
    return request.post('/ai-config/test', data)
  }
}
