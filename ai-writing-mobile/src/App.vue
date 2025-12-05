<template>
  <div id="app">
    <router-view v-slot="{ Component }">
      <keep-alive :include="['Home', 'Practice', 'Vocabulary', 'Knowledge', 'Statistics', 'Profile']">
        <component :is="Component" />
      </keep-alive>
    </router-view>

    <!-- 底部导航栏 - 根据路由配置动态显示 -->
    <van-tabbar
      v-if="showTabbar"
      v-model="activeTab"
      @change="onTabChange"
      fixed
      placeholder
    >
      <van-tabbar-item name="home" icon="wap-home-o" to="/">
        首页
      </van-tabbar-item>
      <van-tabbar-item name="practice" icon="edit" to="/practice">
        练习
      </van-tabbar-item>
      <van-tabbar-item name="knowledge" icon="bookmark-o" to="/knowledge">
        知识点
      </van-tabbar-item>
      <van-tabbar-item name="vocabulary" icon="orders-o" to="/vocabulary">
        词汇
      </van-tabbar-item>
      <van-tabbar-item name="profile" icon="user-o" to="/profile">
        我的
      </van-tabbar-item>
    </van-tabbar>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAppStore } from '@/stores/app'
import { useAIConfigStore } from '@/stores/aiConfig'
import { useVocabularyStore } from '@/stores/vocabulary'
import { useKnowledgeStore } from '@/stores/knowledge'
import { StatusBar, Style } from '@capacitor/status-bar'
import { App } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import { showToast } from 'vant'

const router = useRouter()
const route = useRoute()
const appStore = useAppStore()
const aiConfigStore = useAIConfigStore()
const vocabularyStore = useVocabularyStore()
const knowledgeStore = useKnowledgeStore()

// 当前激活的标签
const activeTab = ref('home')

// 根据路由 meta 信息控制 Tabbar 显示
const showTabbar = computed(() => {
  return route.meta.showTabbar === true
})

// 配置状态栏
const setupStatusBar = async () => {
  // 只在原生平台配置状态栏
  if (Capacitor.isNativePlatform()) {
    try {
      // 设置状态栏样式为浅色（深色文字）
      await StatusBar.setStyle({ style: Style.Light })

      // 设置状态栏背景色为白色
      await StatusBar.setBackgroundColor({ color: '#ffffff' })

      // 显示状态栏
      await StatusBar.show()
      
      // 在Android上隐藏导航栏
      if (Capacitor.getPlatform() === 'android') {
        // 使用Capacitor的插件隐藏导航栏
        await StatusBar.hide()
        // 然后重新显示状态栏以保持状态栏可见但隐藏导航栏
        await StatusBar.show()
      }
    } catch (error) {
      console.error('状态栏配置失败:', error)
    }
  }
}

// 监听路由变化，更新激活标签
watch(() => route.path, (newPath) => {
  if (newPath === '/') {
    activeTab.value = 'home'
  } else if (newPath.startsWith('/practice')) {
    activeTab.value = 'practice'
  } else if (newPath.startsWith('/knowledge')) {
    activeTab.value = 'knowledge'
  } else if (newPath.startsWith('/vocabulary')) {
    activeTab.value = 'vocabulary'
  } else if (newPath.startsWith('/statistics')) {
    activeTab.value = 'statistics'
  } else if (newPath.startsWith('/profile') || newPath.startsWith('/history') || newPath.startsWith('/settings')) {
    activeTab.value = 'profile'
  }
}, { immediate: true })

// 标签切换
const onTabChange = (name) => {
  appStore.setActiveTab(name)
}

// 初始化应用数据
const initializeApp = async () => {
  try {
    // 并行加载所有必要的数据
    await Promise.all([
      aiConfigStore.loadConfigs(),
      aiConfigStore.loadFeatureConfigMap(),
      vocabularyStore.init(),
      knowledgeStore.loadData()
    ])
    
    // 如果没有AI配置，创建一个默认配置
    if (aiConfigStore.configs.length === 0) {
      const defaultConfig = {
        name: '默认配置',
        apiBaseUrl: 'https://api.openai.com/v1',
        apiKey: '',
        modelName: 'gpt-3.5-turbo',
        maxTokens: 4096,
        temperature: 0.7
      }
      await aiConfigStore.addConfig(defaultConfig)
    }
  } catch (error) {
    console.error('应用初始化失败:', error)
  }
}

// 退出确认计时器
let exitToast = null
let backButtonPressCount = 0

// 处理Android返回按钮
const handleBackButton = () => {
  // 如果在首页，实现双击退出
  if (route.path === '/') {
    backButtonPressCount++
    
    if (backButtonPressCount === 1) {
      // 第一次按返回键，显示提示
      showToast('再按一次退出应用')
      
      // 2秒后重置计数
      exitToast = setTimeout(() => {
        backButtonPressCount = 0
      }, 2000)
    } else if (backButtonPressCount === 2) {
      // 第二次按返回键，退出应用
      if (exitToast) {
        clearTimeout(exitToast)
      }
      App.exitApp()
    }
  } else {
    // 否则返回上一页
    if (window.history.length > 1) {
      router.back()
    } else {
      // 如果没有历史记录，返回首页
      router.replace('/')
    }
  }
}

// 添加返回按钮监听
let backButtonHandler = null

const setupBackButton = () => {
  if (Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android') {
    App.addListener('backButton', handleBackButton).then(handler => {
      backButtonHandler = handler
    })
  }
}

// 移除返回按钮监听
const removeBackButton = () => {
  if (backButtonHandler) {
    backButtonHandler.remove()
    backButtonHandler = null
  }
}

onMounted(async () => {
  setupStatusBar()
  await initializeApp()
  setupBackButton()
})

onUnmounted(() => {
  removeBackButton()
})
</script>

<style>
/* 全局样式重置 */
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

html, body {
  width: 100%;
  height: 100%;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  background-color: #f7f8fa;
  /* 核心:禁用所有下拉弹性滚动 */
  overscroll-behavior: none;
  overscroll-behavior-y: none;
  position: fixed;
  overflow: hidden;
  touch-action: pan-y;
}

/* #app不滚动,作为固定布局容器 */
#app {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  overflow: hidden; /* 关键:禁止app本身滚动 */
  /* 适配安全区域（刘海屏、药丸屏） */
  padding-top: env(safe-area-inset-top);
  padding-left: env(safe-area-inset-left);
  padding-right: env(safe-area-inset-right);
}

/* 页面容器统一样式 - 每个页面独立滚动 */
.page-container {
  width: 100%;
  height: 100%;
  overflow-y: auto;
  overflow-x: hidden;
  -webkit-overflow-scrolling: touch;
  overscroll-behavior-y: none; /* 禁用下拉弹性 */
}

/* Vant 主题色定制 */
:root {
  --van-primary-color: #1989fa;
  --van-text-color: #323233;
  --van-background-color: #f7f8fa;
}

/* 确保页面内容不被状态栏遮挡 */
.van-nav-bar {
  padding-top: env(safe-area-inset-top) !important;
}

/* 底部导航栏适配安全区域 */
.van-tabbar {
  padding-bottom: env(safe-area-inset-bottom) !important;
}
</style>
