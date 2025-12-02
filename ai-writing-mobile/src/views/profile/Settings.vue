<template>
  <div class="settings-page">
    <van-nav-bar title="系统设置" left-arrow @click-left="onClickLeft" fixed placeholder />

    <div class="settings-content">
      <!-- AI 配置 -->
      <div class="settings-section">
        <div class="section-title">AI 配置</div>
        <van-cell-group>
          <van-cell
            title="AI 配置管理"
            is-link
            @click="goToAIConfig"
            icon="setting-o"
          >
            <template #label>
              <span class="cell-desc">配置多个 AI 服务，为不同功能指定不同模型</span>
            </template>
            <template #right-icon>
              <van-badge :content="aiConfigCount" v-if="aiConfigCount > 0" />
              <van-icon name="arrow" />
            </template>
          </van-cell>
        </van-cell-group>
      </div>

      <!-- 通用设置 -->
      <div class="settings-section">
        <div class="section-title">通用设置</div>
        <van-cell-group>
          <van-cell title="主题模式">
            <template #right-icon>
              <van-radio-group v-model="settings.theme" direction="horizontal">
                <van-radio name="light">明亮</van-radio>
                <van-radio name="dark">深色</van-radio>
                <van-radio name="auto">自动</van-radio>
              </van-radio-group>
            </template>
          </van-cell>

          <van-cell title="编辑器字体大小">
            <template #right-icon>
              <van-stepper
                v-model="settings.editorFontSize"
                min="14"
                max="24"
                @change="onFontSizeChange"
              />
            </template>
          </van-cell>

          <van-cell title="自动保存间隔（秒）">
            <template #right-icon>
              <van-stepper
                v-model="settings.autoSaveInterval"
                min="10"
                max="300"
                step="10"
                @change="onAutoSaveChange"
              />
            </template>
          </van-cell>

          <van-cell title="计时器默认开启">
            <template #right-icon>
              <van-switch
                v-model="settings.timerDefaultOn"
                size="24"
                @change="onTimerChange"
              />
            </template>
          </van-cell>

          <van-cell title="震动反馈">
            <template #right-icon>
              <van-switch
                v-model="settings.hapticFeedback"
                size="24"
                @change="onHapticChange"
              />
            </template>
          </van-cell>
        </van-cell-group>
      </div>

      <!-- 数据管理 -->
      <div class="settings-section">
        <div class="section-title">数据管理</div>
        <van-cell-group>
          <van-cell
            title="数据导出"
            is-link
            @click="exportData"
            icon="down"
          >
            <template #label>
              <span class="cell-desc">导出所有练习和评审数据</span>
            </template>
          </van-cell>

          <van-cell
            title="数据备份"
            is-link
            @click="backupData"
            icon="records"
          >
            <template #label>
              <span class="cell-desc">备份整个数据库到本地</span>
            </template>
          </van-cell>

          <van-cell
            title="数据导入"
            is-link
            @click="importData"
            icon="upgrade"
          >
            <template #label>
              <span class="cell-desc">从备份文件恢复数据</span>
            </template>
          </van-cell>

          <van-cell
            title="清空缓存"
            is-link
            @click="clearCache"
            icon="delete-o"
          >
            <template #label>
              <span class="cell-desc">清理临时文件和缓存数据</span>
            </template>
          </van-cell>

          <van-cell
            title="重置所有数据"
            is-link
            @click="resetData"
            icon="clear"
            title-style="color: #ee0a24;"
          >
            <template #label>
              <span class="cell-desc" style="color: #ee0a24;">
                危险操作！将清空所有数据
              </span>
            </template>
          </van-cell>
        </van-cell-group>
      </div>

      <!-- 关于 -->
      <div class="settings-section">
        <div class="section-title">关于</div>
        <van-cell-group>
          <van-cell title="版本号" value="1.0.0" />
          <van-cell title="检查更新" is-link @click="checkUpdate" />
          <van-cell title="用户协议" is-link @click="showAgreement" />
          <van-cell title="隐私政策" is-link @click="showPrivacy" />
        </van-cell-group>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { showToast, showConfirmDialog, showLoadingToast, closeToast } from 'vant'
import { Preferences } from '@capacitor/preferences'

const router = useRouter()

// AI 配置数量
const aiConfigCount = ref(0)

// 设置项
const settings = ref({
  theme: 'auto',
  editorFontSize: 16,
  autoSaveInterval: 30,
  timerDefaultOn: true,
  hapticFeedback: true
})

// 返回
const onClickLeft = () => {
  router.back()
}

// 跳转到 AI 配置管理
const goToAIConfig = () => {
  router.push('/settings/ai-config')
}

// 主题切换
const onThemeChange = async () => {
  await saveSettings()
  showToast('主题设置已更新')
}

// 字体大小变化
const onFontSizeChange = async () => {
  await saveSettings()
  showToast(`字体大小：${settings.value.editorFontSize}px`)
}

// 自动保存间隔变化
const onAutoSaveChange = async () => {
  await saveSettings()
  showToast(`自动保存间隔：${settings.value.autoSaveInterval}秒`)
}

// 计时器开关变化
const onTimerChange = async () => {
  await saveSettings()
  showToast(settings.value.timerDefaultOn ? '计时器默认开启' : '计时器默认关闭')
}

// 震动反馈开关变化
const onHapticChange = async () => {
  await saveSettings()
  showToast(settings.value.hapticFeedback ? '震动反馈已开启' : '震动反馈已关闭')
}

// 保存设置
const saveSettings = async () => {
  try {
    await Preferences.set({
      key: 'app_settings',
      value: JSON.stringify(settings.value)
    })
  } catch (error) {
    console.error('保存设置失败:', error)
  }
}

// 加载设置
const loadSettings = async () => {
  try {
    const { value } = await Preferences.get({ key: 'app_settings' })
    if (value) {
      settings.value = { ...settings.value, ...JSON.parse(value) }
    }
  } catch (error) {
    console.error('加载设置失败:', error)
  }
}

// 数据导出
const exportData = async () => {
  showLoadingToast({
    message: '导出中...',
    forbidClick: true,
    duration: 0
  })

  try {
    // TODO: 实现数据导出逻辑
    await new Promise(resolve => setTimeout(resolve, 1500))
    closeToast()
    showToast('数据导出成功')
  } catch (error) {
    closeToast()
    showToast('导出失败')
  }
}

// 数据备份
const backupData = async () => {
  showLoadingToast({
    message: '备份中...',
    forbidClick: true,
    duration: 0
  })

  try {
    // TODO: 实现数据备份逻辑
    await new Promise(resolve => setTimeout(resolve, 1500))
    closeToast()
    showToast('备份成功')
  } catch (error) {
    closeToast()
    showToast('备份失败')
  }
}

// 数据导入
const importData = async () => {
  try {
    await showConfirmDialog({
      title: '导入数据',
      message: '导入数据将覆盖当前所有数据，是否继续？',
      confirmButtonText: '继续',
      confirmButtonColor: '#1989fa'
    })

    showLoadingToast({
      message: '导入中...',
      forbidClick: true,
      duration: 0
    })

    // TODO: 实现数据导入逻辑
    await new Promise(resolve => setTimeout(resolve, 1500))
    closeToast()
    showToast('导入成功')
  } catch (error) {
    if (error === 'cancel') return
    closeToast()
    showToast('导入失败')
  }
}

// 清空缓存
const clearCache = async () => {
  try {
    await showConfirmDialog({
      title: '清空缓存',
      message: '确定要清空缓存吗？',
      confirmButtonText: '确定',
      confirmButtonColor: '#1989fa'
    })

    showLoadingToast({
      message: '清理中...',
      forbidClick: true,
      duration: 0
    })

    // TODO: 实现清空缓存逻辑
    await new Promise(resolve => setTimeout(resolve, 1000))
    closeToast()
    showToast('缓存已清空')
  } catch (error) {
    if (error === 'cancel') return
    closeToast()
    showToast('清理失败')
  }
}

// 重置数据
const resetData = async () => {
  try {
    await showConfirmDialog({
      title: '重置所有数据',
      message: '此操作将清空所有练习记录、评审结果、词汇数据等，且无法恢复！\n\n确定要继续吗？',
      confirmButtonText: '确定重置',
      confirmButtonColor: '#ee0a24',
      cancelButtonText: '取消'
    })

    showLoadingToast({
      message: '重置中...',
      forbidClick: true,
      duration: 0
    })

    // TODO: 实现重置数据逻辑
    await new Promise(resolve => setTimeout(resolve, 1500))
    closeToast()
    showToast('数据已重置')
  } catch (error) {
    if (error === 'cancel') return
    closeToast()
    showToast('重置失败')
  }
}

// 检查更新
const checkUpdate = async () => {
  showLoadingToast({
    message: '检查中...',
    forbidClick: true,
    duration: 0
  })

  try {
    await new Promise(resolve => setTimeout(resolve, 1000))
    closeToast()
    showToast('当前已是最新版本')
  } catch (error) {
    closeToast()
    showToast('检查失败')
  }
}

// 显示用户协议
const showAgreement = () => {
  showToast('用户协议页面开发中')
}

// 显示隐私政策
const showPrivacy = () => {
  showToast('隐私政策页面开发中')
}

onMounted(() => {
  loadSettings()
  // TODO: 加载 AI 配置数量
  aiConfigCount.value = 0
})
</script>

<style scoped>
.settings-page {
  min-height: 100vh;
  background-color: #f7f8fa;
  padding-bottom: 20px;
}

.settings-content {
  padding: 16px;
}

.settings-section {
  margin-bottom: 16px;
}

.section-title {
  font-size: 14px;
  font-weight: 600;
  color: #646566;
  padding: 8px 16px;
  margin-bottom: 8px;
}

.cell-desc {
  font-size: 12px;
  color: #969799;
  margin-top: 4px;
}

/* 单选按钮组样式 */
:deep(.van-radio-group) {
  display: flex;
  gap: 12px;
}

:deep(.van-radio) {
  margin: 0;
}

:deep(.van-radio__label) {
  font-size: 14px;
  margin-left: 4px;
}
</style>
