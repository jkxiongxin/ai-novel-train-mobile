<template>
  <div id="app">
    <router-view v-slot="{ Component }">
      <keep-alive :include="['Home', 'Practice', 'Vocabulary', 'Statistics', 'Profile']">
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
      <van-tabbar-item name="vocabulary" icon="orders-o" to="/vocabulary">
        词汇
      </van-tabbar-item>
      <van-tabbar-item name="statistics" icon="bar-chart-o" to="/statistics">
        统计
      </van-tabbar-item>
      <van-tabbar-item name="profile" icon="user-o" to="/profile">
        我的
      </van-tabbar-item>
    </van-tabbar>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAppStore } from '@/stores/app'
import { StatusBar, Style } from '@capacitor/status-bar'
import { Capacitor } from '@capacitor/core'

const router = useRouter()
const route = useRoute()
const appStore = useAppStore()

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

onMounted(() => {
  setupStatusBar()
})
</script>

<style>
/* 全局样式重置 */
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

html, body, #app {
  width: 100%;
  height: 100%;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  background-color: #f7f8fa;
}

#app {
  /* 适配安全区域（刘海屏、药丸屏） */
  padding-top: env(safe-area-inset-top);
  padding-left: env(safe-area-inset-left);
  padding-right: env(safe-area-inset-right);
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
