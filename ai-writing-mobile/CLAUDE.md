# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 项目概述

这是一个基于 Vue 3 + Vite + Capacitor 7 开发的跨平台移动应用,用于 AI 网络小说写作训练。

**技术栈**:
- Vue 3 (Composition API) + Vite 7 + Capacitor 7
- UI: Vant 4 (移动端组件库)
- 状态管理: Pinia
- 路由: Vue Router 4
- HTTP: Axios
- 图表: ECharts

## 常用命令

### 开发和构建
```bash
npm run dev              # 启动 Web 开发服务器 (http://localhost:5173)
npm run build            # 构建生产版本到 dist/
npm run preview          # 预览生产构建
```

### Capacitor 原生平台
```bash
npm run cap:sync         # 构建并同步到 iOS/Android (执行 build + cap sync)
npm run cap:ios          # 同步并打开 Xcode
npm run cap:android      # 同步并打开 Android Studio
npx cap sync             # 仅同步到原生平台(不构建)
```

### iOS 特定操作
```bash
cd ios/App && pod install    # 安装 iOS 依赖(首次或添加插件后)
```

### Android 特定操作
```bash
cd android && ./gradlew assembleRelease   # 构建发布版 APK
```

## 核心架构

### 项目结构
```
src/
├── api/              # API 接口层
│   ├── request.js    # Axios 配置 (拦截器、BASE_URL)
│   └── index.js      # API 方法定义
├── stores/           # Pinia 状态管理
│   ├── app.js        # 全局状态 (loading、统计数据)
│   ├── practice.js   # 练习相关状态
│   ├── vocabulary.js # 词汇状态
│   └── aiConfig.js   # AI 配置管理 (含功能锚点机制)
├── router/           # Vue Router 配置
├── views/            # 页面组件
│   ├── home/         # 首页仪表盘
│   ├── practice/     # 写作练习模块
│   ├── vocabulary/   # 词汇管理
│   ├── statistics/   # 数据统计
│   ├── profile/      # 个人中心
│   └── settings/     # 系统设置
└── App.vue           # 根组件 (含底部导航栏)
```

### AI 配置管理架构 (重要)

项目使用 **功能锚点机制** 管理 AI 配置:

1. **配置优先级**: 功能锚点配置 > 激活配置 > 失败
2. **6 大功能锚点**:
   - `question_generate` - 题目生成
   - `evaluation` - 作品评审
   - `prompt_test` - Prompt 测试
   - `dictionary_search` - 词典查词
   - `dictionary_generate` - 词典生成
   - `chapter_analyze` - 章节分析
3. **数据持久化**: 使用 Capacitor Preferences (见下节)
4. **相关文件**:
   - `src/stores/aiConfig.js` - AI 配置 Store
   - `src/views/settings/AIConfig.vue` - 配置列表
   - `src/views/settings/AIConfigEdit.vue` - 配置编辑

### 数据持久化

使用 **Capacitor Preferences** API 存储本地数据:

```javascript
import { Preferences } from '@capacitor/preferences'

// 保存
await Preferences.set({
  key: 'app_settings',
  value: JSON.stringify(data)
})

// 读取
const { value } = await Preferences.get({ key: 'app_settings' })
```

**存储的数据**:
- `app_settings` - 通用设置 (主题、字体、自动保存间隔等)
- `ai_configs` - AI 配置列表
- `feature_config_map` - 功能锚点映射

### 路由结构

```
/ (Home)                      # 首页仪表盘
/practice                     # 练习主页
/practice/free                # 随心练习
/practice/writing             # 写作练习选择
/practice/editor/:id?         # 写作编辑器
/evaluation/:id               # 评审结果
/vocabulary                   # 词汇管理
/statistics                   # 数据统计
/profile                      # 个人中心
/history                      # 练习历史
/settings                     # 系统设置
/settings/ai-config           # AI 配置列表
/settings/ai-config/edit/:id? # AI 配置编辑
```

**路由元信息**:
- `meta.title` - 页面标题
- `meta.showTabbar` - 是否显示底部导航栏

### API 调用规范

**配置文件**: `.env.development` / `.env.production`
```env
VITE_API_BASE_URL=http://localhost:3000/api
```

**使用方式**:
```javascript
import { statisticsAPI, practiceAPI } from '@/api'

// API 已配置请求/响应拦截器
const data = await statisticsAPI.getOverview()
```

**拦截器功能**:
- 请求拦截: 可添加 token 认证
- 响应拦截: 自动提取 `response.data`、错误提示 (Vant Toast)

### 路径别名

配置在 `vite.config.js`:
```javascript
'@' → 'src/'  // 使用: import { xxx } from '@/stores/app'
```

## 开发指南

### 状态管理

优先使用 Pinia stores:
```javascript
import { usePracticeStore } from '@/stores/practice'
const store = usePracticeStore()
```

### 组件使用

Vant 组件已全局注册 (见 `src/main.js`),直接使用:
```vue
<van-button type="primary">按钮</van-button>
<van-field v-model="value" label="标签" />
```

### 路由跳转

```javascript
import { useRouter } from 'vue-router'
const router = useRouter()
router.push('/practice/editor')
```

### 调试

- **Web**: 浏览器开发者工具
- **iOS**: Safari 开发者工具 (连接设备后)
- **Android**: Chrome DevTools `chrome://inspect`

## 注意事项

### Capacitor 插件

已安装插件:
- `@capacitor/preferences` - 本地存储
- `@capacitor/status-bar` - 状态栏管理

添加新插件后务必执行:
```bash
npm run cap:sync
```

### iOS 开发要求

- macOS + Xcode 14+
- Apple 开发者账号 (真机测试/发布)
- CocoaPods (依赖管理)
- 配置 Bundle ID: `com.aiwriting.mobile` (修改在 Xcode 或 `capacitor.config.json`)

### Android 开发要求

- Android Studio + JDK 17+
- Android SDK 33+
- 修改 `applicationId` 在 `android/app/build.gradle`
- 发布需要生成签名密钥 (见 `DEPLOYMENT_GUIDE.md`)

### API 后端

- 后端服务需单独部署
- 默认开发地址: `http://localhost:3000/api`
- 主要模块: `/statistics/*`, `/questions/*`, `/practices/*`, `/evaluations/*`, `/dictionary/*`, `/ai-config/*`

### 已知问题

1. **Node.js 版本警告**: 项目使用 Node 21.7.3,Vite 7 建议 20.19+ 或 22.12+,不影响开发可忽略
2. **后端 API 未实现**: 前端已配置接口,需配合后端开发

## 环境配置

### 前置要求
- Node.js 16+ (建议 20+)
- npm
- iOS: macOS + Xcode + CocoaPods
- Android: Android Studio + JDK 17+

### 首次设置
```bash
npm install                  # 安装依赖
npm run dev                  # 启动开发
# 或构建原生应用
npm run cap:sync            # 同步到原生平台
npm run cap:ios             # 打开 Xcode
```

## 参考文档

- `README.md` - 项目说明和快速开始
- `PROJECT_SETUP_SUMMARY.md` - 架构搭建总结和 MVP 功能清单
- `DEPLOYMENT_GUIDE.md` - iOS/Android/Web 完整部署指南
- `SETTINGS_MODULE.md` - 系统设置模块详细文档
- `TROUBLESHOOTING.md` - 问题排查指南
- [Vant 4 文档](https://vant-ui.github.io/vant/#/zh-CN)
- [Capacitor 文档](https://capacitorjs.com/docs)
