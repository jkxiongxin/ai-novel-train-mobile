import { createRouter, createWebHistory } from 'vue-router'

const routes = [
  {
    path: '/',
    name: 'Home',
    component: () => import('@/views/home/Index.vue'),
    meta: { title: '首页', showTabbar: true }
  },
  {
    path: '/practice',
    name: 'Practice',
    component: () => import('@/views/practice/Index.vue'),
    meta: { title: '专项练习', showTabbar: true }
  },
  {
    path: '/practice/free',
    name: 'FreePractice',
    component: () => import('@/views/practice/FreePractice.vue'),
    meta: { title: '随心练习', showTabbar: false }
  },
  {
    path: '/practice/writing',
    name: 'WritingPractice',
    component: () => import('@/views/practice/WritingPractice.vue'),
    meta: { title: '专项练习', showTabbar: false }
  },
  {
    path: '/practice/editor/:id?',
    name: 'PracticeEditor',
    component: () => import('@/views/practice/Editor.vue'),
    meta: { title: '写作', showTabbar: false }
  },
  {
    path: '/practice/questions',
    name: 'QuestionBank',
    component: () => import('@/views/practice/QuestionBank.vue'),
    meta: { title: '题库', showTabbar: false }
  },
  {
    path: '/vocabulary',
    name: 'Vocabulary',
    component: () => import('@/views/vocabulary/Index.vue'),
    meta: { title: '词汇', showTabbar: true }
  },
  {
    path: '/vocabulary/practice-hub',
    name: 'VocabularyPracticeHub',
    component: () => import('@/views/vocabulary/PracticeHub.vue'),
    meta: { title: '词汇练习', showTabbar: false }
  },
  {
    path: '/vocabulary/practice',
    name: 'VocabularyPractice',
    component: () => import('@/views/vocabulary/Practice.vue'),
    meta: { title: '练习', showTabbar: false }
  },
  {
    path: '/vocabulary/practice/result/:id',
    name: 'VocabularyPracticeResult',
    component: () => import('@/views/vocabulary/PracticeResult.vue'),
    meta: { title: '练习结果', showTabbar: false }
  },
  {
    path: '/vocabulary/practice-stats',
    name: 'VocabularyPracticeStats',
    component: () => import('@/views/vocabulary/PracticeStats.vue'),
    meta: { title: '学习统计', showTabbar: false }
  },
  {
    path: '/statistics',
    name: 'Statistics',
    component: () => import('@/views/statistics/Index.vue'),
    meta: { title: '统计', showTabbar: true }
  },
  {
    path: '/profile',
    name: 'Profile',
    component: () => import('@/views/profile/Index.vue'),
    meta: { title: '我的', showTabbar: true }
  },
  {
    path: '/history',
    name: 'History',
    component: () => import('@/views/profile/History.vue'),
    meta: { title: '练习历史', showTabbar: false }
  },
  {
    path: '/evaluation/:id',
    name: 'Evaluation',
    component: () => import('@/views/practice/Evaluation.vue'),
    meta: { title: '评审结果', showTabbar: false }
  },
  {
    path: '/settings',
    name: 'Settings',
    component: () => import('@/views/profile/Settings.vue'),
    meta: { title: '设置', showTabbar: false }
  },
  {
    path: '/settings/ai-config',
    name: 'AIConfig',
    component: () => import('@/views/settings/AIConfig.vue'),
    meta: { title: 'AI 配置管理', showTabbar: false }
  },
  {
    path: '/settings/ai-config/edit/:id?',
    name: 'AIConfigEdit',
    component: () => import('@/views/settings/AIConfigEdit.vue'),
    meta: { title: 'AI 配置', showTabbar: false }
  },
  // 知识点/技巧学习模块
  {
    path: '/knowledge',
    name: 'Knowledge',
    component: () => import('@/views/knowledge/Index.vue'),
    meta: { title: '知识点学习', showTabbar: true }
  },
  {
    path: '/knowledge/detail/:id',
    name: 'KnowledgeDetail',
    component: () => import('@/views/knowledge/Detail.vue'),
    meta: { title: '知识点详情', showTabbar: false }
  },
  {
    path: '/knowledge/add',
    name: 'KnowledgeAdd',
    component: () => import('@/views/knowledge/Add.vue'),
    meta: { title: '添加知识点', showTabbar: false }
  },
  {
    path: '/knowledge/practice-select/:id',
    name: 'KnowledgePracticeSelect',
    component: () => import('@/views/knowledge/PracticeSelect.vue'),
    meta: { title: '选择练习', showTabbar: false }
  },
  {
    path: '/knowledge/practice/:id',
    name: 'KnowledgePractice',
    component: () => import('@/views/knowledge/Practice.vue'),
    meta: { title: '练习', showTabbar: false }
  },
  {
    path: '/knowledge/result/:id',
    name: 'KnowledgePracticeResult',
    component: () => import('@/views/knowledge/PracticeResult.vue'),
    meta: { title: '练习结果', showTabbar: false }
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

// 路由守卫：设置页面标题
router.beforeEach((to, from, next) => {
  document.title = to.meta.title || 'AI写作训练'
  next()
})

export default router
