<template>
  <div class="ai-config-edit-page">
    <van-nav-bar
      :title="isEdit ? '编辑配置' : '新增配置'"
      left-arrow
      @click-left="onClickLeft"
      fixed
      placeholder
    >
      <template #right>
        <van-button
          type="primary"
          size="small"
          :loading="saving"
          @click="onSave"
        >
          保存
        </van-button>
      </template>
    </van-nav-bar>

    <div class="ai-config-edit-content">
      <van-form @submit="onSave">
        <!-- 基本信息 -->
        <div class="form-section">
          <div class="section-title">基本信息</div>
          <van-cell-group>
            <van-field
              v-model="form.name"
              label="配置名称"
              placeholder="如：GPT-4、Claude 3.5"
              required
              :rules="[{ required: true, message: '请输入配置名称' }]"
            />

            <van-field
              v-model="form.apiBaseUrl"
              label="API Base URL"
              placeholder="https://api.openai.com/v1"
              required
              :rules="[{ required: true, message: '请输入 API 地址' }]"
              @blur="onApiUrlChange"
            >
              <template #button>
                <van-button
                  size="small"
                  type="primary"
                  plain
                  @click="showPresetUrls"
                >
                  预设
                </van-button>
              </template>
            </van-field>

            <van-field
              v-model="form.apiKey"
              label="API Key"
              placeholder="sk-..."
              :type="showApiKey ? 'text' : 'password'"
              required
              :rules="[{ required: true, message: '请输入 API Key' }]"
              @blur="onApiKeyChange"
            >
              <template #button>
                <van-icon
                  :name="showApiKey ? 'eye-o' : 'closed-eye'"
                  @click="showApiKey = !showApiKey"
                />
              </template>
            </van-field>

            <van-field
              v-model="form.modelName"
              label="模型名称"
              placeholder="点击获取模型列表或手动输入"
              clearable
            >
              <template #button>
                <div class="model-btn-group">
                  <van-button
                    size="small"
                    type="primary"
                    plain
                    @click="loadModelsFromApi"
                    :loading="loadingModels"
                    :disabled="!form.apiBaseUrl || !form.apiKey"
                  >
                    获取列表
                  </van-button>
                  <van-button
                    v-if="availableModels.length > 0"
                    size="small"
                    type="success"
                    plain
                    @click="showModelSheet = true"
                  >
                    选择
                  </van-button>
                </div>
              </template>
            </van-field>

            <!-- 模型加载提示 -->
            <van-cell v-if="modelLoadError" title-class="error-text">
              <template #title>
                <div class="model-hint">
                  <van-icon name="warning-o" color="#ee0a24" />
                  {{ modelLoadError }}
                  <span class="hint-action" @click="loadAndShowModels">重试</span>
                </div>
              </template>
            </van-cell>

            <van-cell v-else-if="!form.apiBaseUrl || !form.apiKey" title-class="hint-text">
              <template #title>
                <div class="model-hint">
                  <van-icon name="info-o" color="#1989fa" />
                  请先填写 API 地址和密钥，然后加载模型列表
                </div>
              </template>
            </van-cell>
          </van-cell-group>
        </div>

        <!-- 高级设置 -->
        <div class="form-section">
          <div class="section-title">高级设置</div>
          <van-cell-group>
            <van-field
              v-model.number="form.maxTokens"
              label="最大 Tokens"
              type="number"
              placeholder="16000"
            >
              <template #extra>
                <van-stepper
                  v-model="form.maxTokens"
                  min="1024"
                  max="128000"
                  step="1024"
                />
              </template>
            </van-field>

            <van-field
              v-model.number="form.temperature"
              label="Temperature"
              type="number"
              placeholder="0.7"
            >
              <template #extra>
                <van-stepper
                  v-model="form.temperature"
                  min="0"
                  max="2"
                  step="0.1"
                />
              </template>
            </van-field>
          </van-cell-group>
        </div>

        <!-- 测试连接 -->
        <div class="form-section">
          <van-button
            block
            type="primary"
            plain
            :loading="testing"
            @click="testConnection"
          >
            <van-icon name="search" />
            测试连接
          </van-button>
        </div>
      </van-form>
    </div>

    <!-- 预设 URL -->
    <van-action-sheet
      v-model:show="showUrlSheet"
      title="选择预设 URL"
      :actions="presetUrls"
      @select="onSelectUrl"
    />

    <!-- 模型选择弹出层 -->
    <van-popup
      v-model:show="showModelSheet"
      position="bottom"
      round
      :style="{ height: '70%' }"
    >
      <div class="model-picker">
        <div class="model-picker-header">
          <span class="cancel-btn" @click="showModelSheet = false">取消</span>
          <span class="picker-title">选择模型</span>
          <span class="confirm-btn" @click="showModelSheet = false">确认</span>
        </div>
        <div class="model-search">
          <van-search
            v-model="modelSearchKey"
            placeholder="输入模型名称筛选"
            shape="round"
          />
        </div>
        <div class="model-count">
          共 {{ filteredModels.length }} / {{ availableModels.length }} 个模型
        </div>
        <div class="model-list">
          <van-cell
            v-for="model in filteredModels"
            :key="model.id"
            :title="model.id"
            :label="model.created ? `创建于 ${new Date(model.created * 1000).toLocaleDateString()}` : ''"
            clickable
            @click="onSelectModel(model)"
          >
            <template #right-icon>
              <van-icon
                v-if="form.modelName === model.id"
                name="success"
                color="#1989fa"
              />
            </template>
          </van-cell>
          <van-empty
            v-if="filteredModels.length === 0"
            description="没有匹配的模型"
          />
        </div>
      </div>
    </van-popup>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAIConfigStore } from '@/stores/aiConfig'
import { showToast, showLoadingToast, closeToast, showSuccessToast } from 'vant'
import axios from 'axios'

const router = useRouter()
const route = useRoute()
const aiConfigStore = useAIConfigStore()

const isEdit = ref(false)
const saving = ref(false)
const testing = ref(false)
const loadingModels = ref(false)
const showApiKey = ref(false)
const showUrlSheet = ref(false)
const showModelSheet = ref(false)

// 可用模型列表
const availableModels = ref([])
const modelLoadError = ref('')
const modelSearchKey = ref('')

// 筛选后的模型列表
const filteredModels = computed(() => {
  if (!modelSearchKey.value) {
    return availableModels.value
  }
  const keyword = modelSearchKey.value.toLowerCase()
  return availableModels.value.filter(model =>
    model.id.toLowerCase().includes(keyword)
  )
})

// 表单数据
const form = reactive({
  name: '',
  apiBaseUrl: '',
  apiKey: '',
  modelName: '',
  maxTokens: 16000,
  temperature: 0.7
})

// 预设 URL
const presetUrls = [
  { name: 'OpenAI 官方', url: 'https://api.openai.com/v1' },
  { name: 'OpenAI 代理', url: 'https://api.openai-proxy.com/v1' },
  { name: 'Claude (Anthropic)', url: 'https://api.anthropic.com/v1' },
  { name: '本地 Ollama', url: 'http://localhost:11434/v1' },
  { name: 'Azure OpenAI', url: 'https://YOUR_RESOURCE.openai.azure.com' },
  { name: 'DeepSeek', url: 'https://api.deepseek.com/v1' },
  { name: 'Moonshot AI', url: 'https://api.moonshot.cn/v1' },
  { name: 'Cerebras', url: 'https://api.cerebras.ai/v1' },
  { name: '魔搭 ModelScope', url: 'https://api-inference.modelscope.cn/v1' }
]



// 返回
const onClickLeft = () => {
  router.back()
}

// API URL 变化
const onApiUrlChange = () => {
  // 清空已加载的模型
  availableModels.value = []
  modelLoadError.value = ''
}

// API Key 变化
const onApiKeyChange = () => {
  // 清空已加载的模型
  availableModels.value = []
  modelLoadError.value = ''
}

// 加载模型列表
const loadModels = async () => {
  if (!form.apiBaseUrl || !form.apiKey) {
    showToast('请先填写 API 地址和密钥')
    return false
  }

  loadingModels.value = true
  modelLoadError.value = ''

  try {
    // 构建请求 URL
    let modelsUrl = form.apiBaseUrl

    // 处理不同的 API 格式
    if (modelsUrl.endsWith('/v1')) {
      modelsUrl = `${modelsUrl}/models`
    } else if (modelsUrl.endsWith('/v1/')) {
      modelsUrl = `${modelsUrl}models`
    } else if (!modelsUrl.includes('/models')) {
      modelsUrl = `${modelsUrl}/models`
    }

    // 调用 API
    const response = await axios.get(modelsUrl, {
      headers: {
        'Authorization': `Bearer ${form.apiKey}`,
        'Content-Type': 'application/json'
      },
      timeout: 10000
    })

    // 解析响应
    if (response.data && response.data.data) {
      availableModels.value = response.data.data
      showSuccessToast(`成功加载 ${availableModels.value.length} 个模型`)
      return true
    } else if (response.data && Array.isArray(response.data)) {
      availableModels.value = response.data
      showSuccessToast(`成功加载 ${availableModels.value.length} 个模型`)
      return true
    } else {
      throw new Error('响应格式不正确')
    }
  } catch (error) {
    console.error('加载模型失败:', error)

    let errorMsg = '加载模型失败'
    if (error.response) {
      if (error.response.status === 401) {
        errorMsg = 'API Key 无效'
      } else if (error.response.status === 404) {
        errorMsg = 'API 地址不正确'
      } else {
        errorMsg = `错误: ${error.response.status}`
      }
    } else if (error.message.includes('timeout')) {
      errorMsg = '请求超时'
    } else if (error.message.includes('Network')) {
      errorMsg = '网络连接失败'
    }

    modelLoadError.value = errorMsg
    showToast(errorMsg)
    return false
  } finally {
    loadingModels.value = false
  }
}

// 加载并显示模型列表
const loadAndShowModels = async () => {
  // 如果已有模型，直接显示
  if (availableModels.value.length > 0) {
    showModelSheet.value = true
    return
  }

  // 否则先加载
  const success = await loadModels()
  if (success && availableModels.value.length > 0) {
    showModelSheet.value = true
  }
}

// 从 API 获取模型列表
const loadModelsFromApi = async () => {
  const success = await loadModels()
  if (success && availableModels.value.length > 0) {
    showModelSheet.value = true
  }
}

// 显示预设 URL
const showPresetUrls = () => {
  showUrlSheet.value = true
}

// 选择预设 URL
const onSelectUrl = (action) => {
  form.apiBaseUrl = action.url
  showUrlSheet.value = false
  // 清空模型列表
  availableModels.value = []
  modelLoadError.value = ''
}

// 选择模型
const onSelectModel = (model) => {
  form.modelName = model.id
  showModelSheet.value = false
  modelSearchKey.value = ''
}

// 测试连接
const testConnection = async () => {
  if (!form.apiBaseUrl || !form.apiKey) {
    showToast('请先填写 API 地址和密钥')
    return
  }

  testing.value = true
  showLoadingToast({
    message: '测试中...',
    forbidClick: true,
    duration: 0
  })

  try {
    // 尝试加载模型列表作为连接测试
    await loadModels()
    closeToast()

    if (availableModels.value.length > 0) {
      showSuccessToast('连接成功')
    }
  } catch (error) {
    closeToast()
    showToast('连接失败')
  } finally {
    testing.value = false
  }
}

// 保存
const onSave = async () => {
  if (!form.name || !form.apiBaseUrl || !form.apiKey) {
    showToast('请填写必填项')
    return
  }

  saving.value = true

  try {
    if (isEdit.value) {
      await aiConfigStore.updateConfig(route.params.id, form)
      showToast('更新成功')
    } else {
      await aiConfigStore.addConfig(form)
      showToast('添加成功')
    }
    router.back()
  } catch (error) {
    showToast('保存失败')
  } finally {
    saving.value = false
  }
}

// 加载配置
const loadConfig = () => {
  if (route.params.id) {
    isEdit.value = true
    const config = aiConfigStore.getConfig(route.params.id)
    if (config) {
      Object.assign(form, config)
    }
  }
}

onMounted(() => {
  loadConfig()
})
</script>

<style scoped>
.ai-config-edit-page {
  min-height: 100vh;
  background-color: #f7f8fa;
  padding-bottom: 20px;
}

.ai-config-edit-content {
  padding: 16px;
}

.form-section {
  margin-bottom: 16px;
}

.section-title {
  font-size: 14px;
  font-weight: 600;
  color: #646566;
  padding: 8px 16px;
  margin-bottom: 8px;
}

.model-hint {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: #646566;
  line-height: 1.5;
}

.hint-action {
  color: #1989fa;
  text-decoration: underline;
  cursor: pointer;
  margin-left: 4px;
}

.error-text {
  color: #ee0a24;
}

.hint-text {
  color: #969799;
}

.model-sheet-desc {
  padding: 16px;
  font-size: 14px;
  color: #969799;
  text-align: center;
}

.model-btn-group {
  display: flex;
  gap: 8px;
}

.model-picker {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.model-picker-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px;
  border-bottom: 1px solid #ebedf0;
}

.picker-title {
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
}

.model-search {
  padding: 8px 16px 0;
}

.model-count {
  padding: 8px 16px;
  font-size: 12px;
  color: #969799;
}

.model-list {
  flex: 1;
  overflow-y: auto;
}
</style>
