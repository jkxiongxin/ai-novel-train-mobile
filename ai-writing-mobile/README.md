# AI 网络小说写作训练系统 - 移动端 APP

基于 Vue 3 + Vite + Capacitor + Vant 4 开发的跨平台移动应用。

## 技术栈

- **前端框架**: Vue 3 (Composition API)
- **构建工具**: Vite
- **跨平台**: Capacitor 7
- **UI 组件**: Vant 4
- **状态管理**: Pinia
- **路由**: Vue Router 4
- **HTTP 客户端**: Axios
- **图表**: ECharts

## 项目结构

```
ai-writing-mobile/
├── src/
│   ├── api/              # API 接口
│   │   ├── index.js      # API 方法定义
│   │   └── request.js    # Axios 配置
│   ├── assets/           # 静态资源
│   ├── components/       # 公共组件
│   ├── router/           # 路由配置
│   │   └── index.js
│   ├── stores/           # Pinia 状态管理
│   │   ├── app.js        # 应用全局状态
│   │   └── practice.js   # 练习相关状态
│   ├── styles/           # 全局样式
│   ├── utils/            # 工具函数
│   ├── views/            # 页面组件
│   │   ├── home/         # 首页
│   │   ├── practice/     # 练习相关
│   │   ├── vocabulary/   # 词汇相关
│   │   ├── statistics/   # 统计相关
│   │   └── profile/      # 个人中心
│   ├── App.vue           # 根组件
│   └── main.js           # 入口文件
├── android/              # Android 原生项目
├── ios/                  # iOS 原生项目
├── public/               # 公共资源
├── .env.development      # 开发环境变量
├── .env.production       # 生产环境变量
├── capacitor.config.json # Capacitor 配置
├── index.html
├── package.json
└── vite.config.js        # Vite 配置
```

## 开发环境准备

### 前置要求

- Node.js >= 16
- npm 或 yarn
- Android Studio（构建 Android APP）
- Xcode（构建 iOS APP，仅 macOS）

### 安装依赖

```bash
npm install
```

## 开发

### Web 开发模式

```bash
npm run dev
```

访问 `http://localhost:5173` 查看效果。

### 构建 Web 版本

```bash
npm run build
```

### 同步到原生平台

构建后同步到 iOS 和 Android：

```bash
npm run cap:sync
```

### 打开原生 IDE

#### iOS（需要 macOS 和 Xcode）

```bash
npm run cap:ios
```

在 Xcode 中运行或构建。

#### Android（需要 Android Studio）

```bash
npm run cap:android
```

在 Android Studio 中运行或构建。

## 核心功能（MVP）

### 已完成

- ✅ 项目基础架构搭建
- ✅ Capacitor iOS/Android 平台集成
- ✅ Vant 4 UI 组件库集成
- ✅ Vue Router 路由配置
- ✅ Pinia 状态管理
- ✅ Axios HTTP 客户端配置
- ✅ 首页仪表盘（统计概览）
- ✅ 底部导航栏
- ✅ 基础页面框架

### 待开发

- ⏳ 写作练习（8种类型）
- ⏳ AI 题目生成
- ⏳ 写作编辑器
- ⏳ AI 评审系统
- ⏳ 练习历史
- ⏳ 数据统计（图表）
- ⏳ 词汇管理
- ⏳ 词汇练习
- ⏳ 系统设置
- ⏳ AI 配置管理

## 环境变量配置

### 开发环境 (.env.development)

```env
VITE_API_BASE_URL=http://localhost:3000/api
```

### 生产环境 (.env.production)

```env
VITE_API_BASE_URL=https://your-api-domain.com/api
```

## API 接口

后端 API 需要单独部署，参考 APP_DEVELOPMENT_GUIDE.md 中的 API 接口清单。

### 主要 API 模块

- `/api/statistics/*` - 统计相关
- `/api/questions/*` - 题目相关
- `/api/practices/*` - 练习相关
- `/api/evaluations/*` - 评审相关
- `/api/dictionary/*` - 词典相关
- `/api/ai-config/*` - AI 配置相关

## 注意事项

### iOS 开发

1. 需要 Apple 开发者账号（真机调试和发布）
2. 配置 Bundle ID
3. 配置签名证书

### Android 开发

1. 修改 `android/app/build.gradle` 中的 `applicationId`
2. 配置签名密钥（发布版本）
3. 更新 `android/app/src/main/AndroidManifest.xml` 权限

### Capacitor 插件

如需使用原生功能（相机、文件系统等），安装对应插件：

```bash
npm install @capacitor/camera
npm install @capacitor/filesystem
npm install @capacitor/preferences
```

## 调试

### Web 调试

直接使用浏览器开发者工具。

### iOS 调试

1. 连接 iOS 设备
2. 在 Xcode 中运行
3. 使用 Safari 的开发者工具调试 WebView

### Android 调试

1. 开启 USB 调试
2. 在 Android Studio 中运行
3. 使用 Chrome DevTools (`chrome://inspect`) 调试 WebView

## 构建发布

### iOS

1. 在 Xcode 中选择 Product → Archive
2. 上传到 App Store Connect
3. 提交审核

### Android

```bash
cd android
./gradlew assembleRelease
```

生成的 APK 位于 `android/app/build/outputs/apk/release/`

## 常见问题

### Q: Node 版本警告

A: 升级 Node.js 到 20 或 22 版本，或忽略警告（不影响开发）。

### Q: iOS 构建失败

A: 确保安装了 CocoaPods，并执行：

```bash
cd ios/App
pod install
```

### Q: Android 构建失败

A: 检查 Android SDK、Gradle 版本，确保环境变量配置正确。

## 后续开发建议

1. **优先开发 MVP 功能**：写作练习 → AI 评审 → 练习历史
2. **后端 API 同步开发**：前端需要配合后端接口
3. **离线功能**：使用 Capacitor Preferences 存储草稿
4. **性能优化**：图片懒加载、路由懒加载
5. **用户体验**：加载状态、错误提示、空状态设计
6. **测试**：单元测试、E2E 测试

## License

MIT

## 联系方式

如有问题，请查阅文档或提交 Issue。
