<template>
  <div class="ai-config-page">
    <van-nav-bar
      title="AI 配置管理"
      left-arrow
      @click-left="onClickLeft"
      fixed
      placeholder
    >
      <template #right>
        <van-icon name="plus" size="20" @click="addConfig" />
      </template>
    </van-nav-bar>

    <div class="ai-config-content">
      <!-- 配置列表 -->
      <div v-if="aiConfigStore.configs.length > 0">
        <van-swipe-cell
          v-for="config in aiConfigStore.configs"
          :key="config.id"
        >
          <van-cell
            :title="config.name"
            :label="config.modelName || config.apiBaseUrl"
            :value="config.isActive ? '当前使用' : ''"
            is-link
            @click="editConfig(config.id)"
          >
            <template #icon>
              <van-icon name="fire" color="#ff6b6b" v-if="config.isActive" style="margin-right: 8px;" />
              <van-icon name="setting-o" v-else style="margin-right: 8px;" />
            </template>
          </van-cell>

          <template #right>
            <van-button
              square
              type="primary"
              text="激活"
              style="height: 100%"
              @click="activateConfig(config.id)"
              v-if="!config.isActive"
            />
            <van-button
              square
              type="danger"
              text="删除"
              style="height: 100%"
              @click="deleteConfig(config.id)"
            />
          </template>
        </van-swipe-cell>

        <!-- 功能锚点配置 -->
        <div class="feature-config-section">
          <div class="section-header">
            <div class="section-title">
              <van-icon name="apps-o" />
              功能配置
            </div>
            <van-button
              size="small"
              type="primary"
              plain
              @click="showBatchConfigSheet = true"
            >
              批量设置
            </van-button>
          </div>
          <div class="section-desc">
            为不同功能指定专用的 AI 配置，未指定时使用当前激活的配置
          </div>

          <van-cell-group>
            <van-cell
              v-for="feature in aiConfigStore.features"
              :key="feature.key"
              :title="feature.name"
              :label="feature.description"
              is-link
              @click="selectFeatureConfig(feature)"
            >
              <template #value>
                <span class="feature-config-value">
                  {{ getFeatureConfigName(feature.key) }}
                </span>
              </template>
            </van-cell>
          </van-cell-group>
        </div>
      </div>

      <!-- 空状态 -->
      <van-empty
        v-else
        description="还没有 AI 配置"
        image="search"
      >
        <van-button
          type="primary"
          round
          @click="addConfig"
        >
          添加第一个配置
        </van-button>
      </van-empty>
    </div>

    <!-- 功能配置选择弹窗 -->
    <van-action-sheet
      v-model:show="showFeatureConfigSheet"
      :title="currentFeature?.name"
      :actions="featureConfigActions"
      @select="onFeatureConfigSelect"
    />

    <!-- 批量设置弹出层 -->
    <van-popup
      v-model:show="showBatchConfigSheet"
      position="bottom"
      round
      :style="{ height: '70%' }"
    >
      <div class="batch-config-popup">
        <div class="popup-header">
          <span class="cancel-btn" @click="showBatchConfigSheet = false">取消</span>
          <span class="popup-title">批量设置功能配置</span>
          <span class="confirm-btn" @click="onBatchConfigConfirm">确认</span>
        </div>

        <div class="batch-config-tip">
          <van-icon name="info-o" color="#1989fa" />
          选择一个模型配置，将应用到所有勾选的功能
        </div>

        <!-- 选择配置 -->
        <div class="batch-config-select">
          <van-field
            v-model="batchConfigName"
            label="目标配置"
            placeholder="点击选择配置"
            readonly
            clickable
            @click="showBatchConfigPicker = true"
          >
            <template #button>
              <van-icon name="arrow-down" />
            </template>
          </van-field>
        </div>

        <!-- 功能列表 -->
        <div class="feature-checkbox-list">
          <van-checkbox-group v-model="selectedFeatures">
            <van-cell-group>
              <van-cell
                v-for="feature in aiConfigStore.features"
                :key="feature.key"
                :title="feature.name"
                :label="feature.description"
                clickable
                @click="toggleFeature(feature.key)"
              >
                <template #right-icon>
                  <van-checkbox :name="feature.key" />
                </template>
              </van-cell>
            </van-cell-group>
          </van-checkbox-group>
        </div>

        <!-- 快捷操作 -->
        <div class="batch-actions">
          <van-button size="small" plain @click="selectAllFeatures">全选</van-button>
          <van-button size="small" plain @click="deselectAllFeatures">取消全选</van-button>
        </div>
      </div>
    </van-popup>

    <!-- 批量配置选择器 -->
    <van-action-sheet
      v-model:show="showBatchConfigPicker"
      title="选择配置"
      :actions="batchConfigActions"
      @select="onBatchConfigSelect"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAIConfigStore } from '@/stores/aiConfig'
import { showConfirmDialog, showToast, showSuccessToast } from 'vant'

const router = useRouter()
const aiConfigStore = useAIConfigStore()

// 功能配置选择
const showFeatureConfigSheet = ref(false)
const currentFeature = ref(null)

// 批量配置
const showBatchConfigSheet = ref(false)
const showBatchConfigPicker = ref(false)
const selectedFeatures = ref([])
const batchConfigId = ref(null)
const batchConfigName = ref('')

// 返回
const onClickLeft = () => {
  router.back()
}

// 添加配置
const addConfig = () => {
  router.push('/settings/ai-config/edit')
}

// 编辑配置
const editConfig = (id) => {
  router.push(`/settings/ai-config/edit/${id}`)
}

// 激活配置
const activateConfig = async (id) => {
  try {
    await aiConfigStore.setActiveConfig(id)
    showToast('已激活')
  } catch (error) {
    showToast('激活失败')
  }
}

// 删除配置
const deleteConfig = async (id) => {
  try {
    await showConfirmDialog({
      title: '删除配置',
      message: '确定要删除这个 AI 配置吗？',
      confirmButtonText: '删除',
      confirmButtonColor: '#ee0a24'
    })

    await aiConfigStore.deleteConfig(id)
    showToast('已删除')
  } catch (error) {
    if (error !== 'cancel') {
      showToast('删除失败')
    }
  }
}

// 获取功能配置名称
const getFeatureConfigName = (featureKey) => {
  const configId = aiConfigStore.featureConfigMap[featureKey]
  if (configId) {
    const config = aiConfigStore.getConfig(configId)
    return config ? config.name : '默认配置'
  }
  return '默认配置'
}

// 选择功能配置
const selectFeatureConfig = (feature) => {
  currentFeature.value = feature
  showFeatureConfigSheet.value = true
}

// 功能配置选项
const featureConfigActions = computed(() => {
  const actions = [
    {
      name: '使用默认配置',
      configId: null
    }
  ]

  aiConfigStore.configs.forEach(config => {
    actions.push({
      name: config.name + (config.isActive ? ' (当前激活)' : ''),
      configId: config.id
    })
  })

  return actions
})

// 选择功能配置
const onFeatureConfigSelect = async (action) => {
  try {
    await aiConfigStore.setFeatureConfig(
      currentFeature.value.key,
      action.configId
    )
    showToast('设置成功')
    showFeatureConfigSheet.value = false
  } catch (error) {
    showToast('设置失败')
  }
}

// 批量配置选项
const batchConfigActions = computed(() => {
  const actions = [
    {
      name: '使用默认配置',
      configId: null
    }
  ]

  aiConfigStore.configs.forEach(config => {
    actions.push({
      name: config.name + (config.isActive ? ' (当前激活)' : ''),
      configId: config.id
    })
  })

  return actions
})

// 选择批量配置
const onBatchConfigSelect = (action) => {
  batchConfigId.value = action.configId
  batchConfigName.value = action.name
  showBatchConfigPicker.value = false
}

// 切换功能选择
const toggleFeature = (featureKey) => {
  const index = selectedFeatures.value.indexOf(featureKey)
  if (index === -1) {
    selectedFeatures.value.push(featureKey)
  } else {
    selectedFeatures.value.splice(index, 1)
  }
}

// 全选
const selectAllFeatures = () => {
  selectedFeatures.value = aiConfigStore.features.map(f => f.key)
}

// 取消全选
const deselectAllFeatures = () => {
  selectedFeatures.value = []
}

// 确认批量配置
const onBatchConfigConfirm = async () => {
  if (selectedFeatures.value.length === 0) {
    showToast('请至少选择一个功能')
    return
  }

  try {
    for (const featureKey of selectedFeatures.value) {
      await aiConfigStore.setFeatureConfig(featureKey, batchConfigId.value)
    }
    showSuccessToast(`已更新 ${selectedFeatures.value.length} 个功能配置`)
    showBatchConfigSheet.value = false
    // 重置
    selectedFeatures.value = []
    batchConfigId.value = null
    batchConfigName.value = ''
  } catch (error) {
    showToast('批量设置失败')
  }
}

onMounted(async () => {
  await aiConfigStore.loadConfigs()
  await aiConfigStore.loadFeatureConfigMap()
})
</script>

<style scoped>
.ai-config-page {
  min-height: 100vh;
  background-color: #f7f8fa;
  padding-bottom: 20px;
}

.ai-config-content {
  padding: 16px;
}

.feature-config-section {
  margin-top: 24px;
  background: white;
  border-radius: 12px;
  padding: 16px;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.section-title {
  font-size: 16px;
  font-weight: 600;
  color: #323233;
  display: flex;
  align-items: center;
  gap: 8px;
}

.section-desc {
  font-size: 13px;
  color: #969799;
  margin-bottom: 16px;
  line-height: 1.6;
}

.feature-config-value {
  font-size: 13px;
  color: #1989fa;
}

/* 批量配置弹出层 */
.batch-config-popup {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.popup-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px;
  border-bottom: 1px solid #ebedf0;
}

.popup-title {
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

.batch-config-tip {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 16px;
  background: #f5f7fa;
  font-size: 13px;
  color: #646566;
}

.batch-config-select {
  padding: 8px 0;
}

.feature-checkbox-list {
  flex: 1;
  overflow-y: auto;
}

.batch-actions {
  display: flex;
  gap: 12px;
  padding: 12px 16px;
  border-top: 1px solid #ebedf0;
}
</style>
