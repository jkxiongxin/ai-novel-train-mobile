import { defineStore } from 'pinia'
import { ref } from 'vue'
import { Preferences } from '@capacitor/preferences'

export const useAIConfigStore = defineStore('aiConfig', () => {
  // AI 配置列表
  const configs = ref([])

  // 当前激活的配置 ID
  const activeConfigId = ref(null)

  // 功能锚点配置映射
  const featureConfigMap = ref({
    question_generate: null,   // 题目生成
    evaluation: null,           // 作品评审
    prompt_test: null,          // Prompt 测试
    dictionary_search: null,    // 词典查词
    dictionary_generate: null,  // 词典生成
    chapter_analyze: null       // 章节分析
  })

  // 功能锚点列表
  const features = [
    { key: 'question_generate', name: '题目生成', description: '为写作练习生成题目' },
    { key: 'evaluation', name: '作品评审', description: 'AI 评审用户作品' },
    { key: 'prompt_test', name: 'Prompt 测试', description: '测试 Prompt 效果' },
    { key: 'dictionary_search', name: '词典查词', description: '在词典中搜索词汇' },
    { key: 'dictionary_generate', name: '词典生成', description: 'AI 批量生成词汇' },
    { key: 'chapter_analyze', name: '章节分析', description: '分析章节并拆分片段' }
  ]

  // 加载配置
  const loadConfigs = async () => {
    try {
      const { value } = await Preferences.get({ key: 'ai_configs' })
      if (value) {
        configs.value = JSON.parse(value)
      }
    } catch (error) {
      console.error('加载 AI 配置失败:', error)
    }
  }

  // 保存配置
  const saveConfigs = async () => {
    try {
      await Preferences.set({
        key: 'ai_configs',
        value: JSON.stringify(configs.value)
      })
    } catch (error) {
      console.error('保存 AI 配置失败:', error)
      throw error
    }
  }

  // 添加配置
  const addConfig = async (config) => {
    const newConfig = {
      id: Date.now().toString(),
      name: config.name,
      apiBaseUrl: config.apiBaseUrl,
      apiKey: config.apiKey,
      modelName: config.modelName || '',
      maxTokens: config.maxTokens || 4096,
      temperature: config.temperature || 0.7,
      isActive: configs.value.length === 0, // 第一个配置默认激活
      createdAt: new Date().toISOString()
    }

    configs.value.push(newConfig)

    if (newConfig.isActive) {
      activeConfigId.value = newConfig.id
    }

    await saveConfigs()
    return newConfig
  }

  // 更新配置
  const updateConfig = async (id, updates) => {
    const index = configs.value.findIndex(c => c.id === id)
    if (index !== -1) {
      configs.value[index] = {
        ...configs.value[index],
        ...updates,
        updatedAt: new Date().toISOString()
      }
      await saveConfigs()
      return configs.value[index]
    }
    throw new Error('配置不存在')
  }

  // 删除配置
  const deleteConfig = async (id) => {
    const index = configs.value.findIndex(c => c.id === id)
    if (index !== -1) {
      // 如果删除的是激活配置，需要激活另一个
      if (configs.value[index].isActive && configs.value.length > 1) {
        const nextConfig = configs.value.find((c, i) => i !== index)
        if (nextConfig) {
          nextConfig.isActive = true
          activeConfigId.value = nextConfig.id
        }
      }

      configs.value.splice(index, 1)
      await saveConfigs()

      // 清理功能映射中的引用
      Object.keys(featureConfigMap.value).forEach(key => {
        if (featureConfigMap.value[key] === id) {
          featureConfigMap.value[key] = null
        }
      })
      await saveFeatureConfigMap()
    }
  }

  // 设置激活配置
  const setActiveConfig = async (id) => {
    configs.value.forEach(config => {
      config.isActive = config.id === id
    })
    activeConfigId.value = id
    await saveConfigs()
  }

  // 获取配置
  const getConfig = (id) => {
    return configs.value.find(c => c.id === id)
  }

  // 获取激活配置
  const getActiveConfig = () => {
    return configs.value.find(c => c.isActive)
  }

  // 加载功能配置映射
  const loadFeatureConfigMap = async () => {
    try {
      const { value } = await Preferences.get({ key: 'feature_config_map' })
      if (value) {
        featureConfigMap.value = JSON.parse(value)
      }
    } catch (error) {
      console.error('加载功能配置映射失败:', error)
    }
  }

  // 保存功能配置映射
  const saveFeatureConfigMap = async () => {
    try {
      await Preferences.set({
        key: 'feature_config_map',
        value: JSON.stringify(featureConfigMap.value)
      })
    } catch (error) {
      console.error('保存功能配置映射失败:', error)
      throw error
    }
  }

  // 设置功能配置
  const setFeatureConfig = async (featureKey, configId) => {
    featureConfigMap.value[featureKey] = configId
    await saveFeatureConfigMap()
  }

  // 获取功能配置
  const getFeatureConfig = (featureKey) => {
    const configId = featureConfigMap.value[featureKey]
    if (configId) {
      return getConfig(configId)
    }
    // 如果没有指定配置，返回激活的配置
    return getActiveConfig()
  }

  return {
    configs,
    activeConfigId,
    featureConfigMap,
    features,
    loadConfigs,
    saveConfigs,
    addConfig,
    updateConfig,
    deleteConfig,
    setActiveConfig,
    getConfig,
    getActiveConfig,
    loadFeatureConfigMap,
    saveFeatureConfigMap,
    setFeatureConfig,
    getFeatureConfig
  }
})
