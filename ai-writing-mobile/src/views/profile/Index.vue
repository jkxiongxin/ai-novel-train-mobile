<template>
  <div class="profile-page">
    <van-nav-bar title="我的" fixed placeholder />

    <div class="profile-content">
      <van-cell-group>
        <van-cell title="练习历史" is-link @click="goToHistory" icon="notes-o" />
        <van-cell title="系统设置" is-link @click="goToSettings" icon="setting-o" />
      </van-cell-group>
    </div>
  </div>
</template>

<script setup>
import { useRouter } from 'vue-router'

const router = useRouter()

const goToHistory = () => {
  router.push('/history')
}

const goToSettings = () => {
  router.push('/settings')
}
</script>

<style scoped>
.profile-page {
  min-height: 100vh;
  background-color: #f7f8fa;
}

.profile-content {
  padding: 16px;
}
</style>
