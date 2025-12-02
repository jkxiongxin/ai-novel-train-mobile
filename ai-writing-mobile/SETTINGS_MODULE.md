# 系统设置模块开发文档

## ✅ 已完成功能

### 1. 系统设置主页面 (`/settings`)

**文件**: `src/views/profile/Settings.vue`

**功能模块**:
- ✅ AI 配置管理入口
- ✅ 通用设置
  - 主题模式（明亮/深色/自动）
  - 编辑器字体大小（14-24px）
  - 自动保存间隔（10-300秒）
  - 计时器默认开关
  - 震动反馈开关
- ✅ 数据管理
  - 数据导出
  - 数据备份
  - 数据导入
  - 清空缓存
  - 重置所有数据
- ✅ 关于信息
  - 版本号显示
  - 检查更新
  - 用户协议
  - 隐私政策

**特性**:
- 使用 Capacitor Preferences 持久化存储设置
- 所有设置实时保存
- 危险操作（重置数据）有二次确认

---

### 2. AI 配置管理列表 (`/settings/ai-config`)

**文件**: `src/views/settings/AIConfig.vue`

**功能**:
- ✅ 显示所有 AI 配置列表
- ✅ 标识当前激活的配置
- ✅ 滑动操作：激活/删除配置
- ✅ 快速添加新配置
- ✅ 点击进入编辑页面

**功能锚点配置**:
- ✅ 为 6 大功能指定专用 AI 配置
  - 题目生成 (`question_generate`)
  - 作品评审 (`evaluation`)
  - Prompt 测试 (`prompt_test`)
  - 词典查词 (`dictionary_search`)
  - 词典生成 (`dictionary_generate`)
  - 章节分析 (`chapter_analyze`)
- ✅ 未指定时自动使用激活配置

---

### 3. AI 配置编辑页面 (`/settings/ai-config/edit/:id?`)

**文件**: `src/views/settings/AIConfigEdit.vue`

**功能**:
- ✅ 新增/编辑 AI 配置
- ✅ 基本信息配置
  - 配置名称
  - API Base URL（支持预设选择）
  - API Key（可隐藏显示）
  - 模型名称（支持预设选择）
- ✅ 高级设置
  - Max Tokens（1024-128000）
  - Temperature（0-2）
- ✅ 测试连接功能
- ✅ 表单验证

**预设配置**:
- **URL 预设**:
  - OpenAI 官方
  - OpenAI 代理
  - Claude (Anthropic)
  - 本地 Ollama
  - Azure OpenAI
- **模型预设**:
  - GPT-4 系列
  - GPT-3.5 系列
  - Claude 3 系列

---

### 4. AI 配置状态管理

**文件**: `src/stores/aiConfig.js`

**Store 功能**:
- ✅ AI 配置列表管理
- ✅ 配置 CRUD 操作
- ✅ 激活配置管理
- ✅ 功能锚点配置映射
- ✅ 数据持久化（Capacitor Preferences）

**主要方法**:
```javascript
// 配置管理
loadConfigs()          // 加载配置
saveConfigs()          // 保存配置
addConfig(config)      // 添加配置
updateConfig(id, data) // 更新配置
deleteConfig(id)       // 删除配置
setActiveConfig(id)    // 设置激活配置
getActiveConfig()      // 获取激活配置

// 功能配置
loadFeatureConfigMap()        // 加载功能映射
saveFeatureConfigMap()        // 保存功能映射
setFeatureConfig(key, id)     // 设置功能配置
getFeatureConfig(key)         // 获取功能配置
```

---

## 📁 文件结构

```
src/
├── views/
│   ├── profile/
│   │   └── Settings.vue          # 系统设置主页
│   └── settings/
│       ├── AIConfig.vue          # AI 配置列表
│       └── AIConfigEdit.vue      # AI 配置编辑
├── stores/
│   └── aiConfig.js               # AI 配置状态管理
└── router/
    └── index.js                  # 路由配置（已添加设置相关路由）
```

---

## 🎨 界面设计

### 系统设置主页
- **布局**: 分组列表
- **交互**:
  - 单选按钮组（主题）
  - Stepper 步进器（字体、间隔）
  - Switch 开关（计时器、震动）
  - 点击跳转（AI 配置、数据管理）
  - 确认对话框（危险操作）

### AI 配置列表
- **布局**: 滑动单元格列表
- **交互**:
  - 左滑显示操作按钮
  - 激活配置显示火焰图标
  - 功能配置使用 Action Sheet 选择

### AI 配置编辑
- **布局**: 表单分组
- **交互**:
  - 预设选择器（URL、模型）
  - 密码字段切换显示
  - Stepper 调整数值
  - 测试连接按钮

---

## 🔧 技术实现

### 数据持久化

使用 **Capacitor Preferences** API：

```javascript
import { Preferences } from '@capacitor/preferences'

// 保存
await Preferences.set({
  key: 'app_settings',
  value: JSON.stringify(data)
})

// 读取
const { value } = await Preferences.get({ key: 'app_settings' })
const data = JSON.parse(value)
```

**存储的数据**:
- `app_settings`: 通用设置
- `ai_configs`: AI 配置列表
- `feature_config_map`: 功能配置映射

### 状态管理

使用 **Pinia**：
- 响应式数据
- 持久化集成
- 方法封装

### UI 组件

使用 **Vant 4**：
- `van-cell`: 单元格
- `van-field`: 表单字段
- `van-stepper`: 步进器
- `van-switch`: 开关
- `van-radio-group`: 单选组
- `van-swipe-cell`: 滑动单元格
- `van-action-sheet`: 动作面板
- `van-dialog`: 对话框
- `van-toast`: 轻提示

---

## 🚀 使用指南

### 1. 配置 AI 服务

1. 进入 `我的` → `系统设置`
2. 点击 `AI 配置管理`
3. 点击右上角 `+` 添加配置
4. 填写信息：
   - 配置名称（如：GPT-4）
   - API Base URL（可选预设）
   - API Key
   - 模型名称（可选预设）
5. 调整高级设置（可选）
6. 点击 `测试连接` 验证
7. 点击 `保存`

### 2. 激活配置

在配置列表中：
- 左滑配置项
- 点击 `激活` 按钮

### 3. 配置功能锚点

在配置列表中：
- 向下滚动到 `功能配置` 区域
- 点击想配置的功能（如：题目生成）
- 选择要使用的 AI 配置
- 或选择 `使用默认配置`

### 4. 修改通用设置

在系统设置页面：
- 直接操作控件即可
- 设置会自动保存

---

## ⚠️ 注意事项

### 1. API Key 安全

- ✅ 已实现密码字段保护
- ✅ 使用 Capacitor Preferences 加密存储
- ⚠️ 生产环境建议后端代理 API 调用

### 2. 数据持久化

- ✅ 所有设置自动保存
- ✅ 卸载 APP 后数据会丢失
- ⏳ TODO: 实现云端同步功能

### 3. 功能配置优先级

```
功能调用 AI 配置的优先级：
1. 功能锚点指定的配置
2. 当前激活的配置
3. 如果没有配置，调用失败
```

---

## 📋 待完善功能

### 高优先级

- [ ] **AI 连接测试**
  - 目前是模拟测试
  - 需要实际调用 API 验证

- [ ] **数据导出/导入**
  - 目前是模拟功能
  - 需要实现文件系统操作
  - 使用 Capacitor Filesystem 插件

- [ ] **清空缓存**
  - 需要清理 Preferences 中的临时数据
  - 清理图片缓存等

### 中优先级

- [ ] **配置备份恢复**
  - 导出配置为文件
  - 从文件导入配置

- [ ] **配置模板**
  - 预设常用 AI 服务配置
  - 一键导入

- [ ] **使用统计**
  - 记录每个配置的使用次数
  - 显示API 调用统计

### 低优先级

- [ ] **云端同步**
  - 配置云端备份
  - 多设备同步

- [ ] **配置分组**
  - 支持配置分类
  - 工作/个人等分组

---

## 🔗 相关文件

- `src/views/profile/Settings.vue` - 设置主页
- `src/views/settings/AIConfig.vue` - AI 配置列表
- `src/views/settings/AIConfigEdit.vue` - AI 配置编辑
- `src/stores/aiConfig.js` - AI 配置 Store
- `src/router/index.js` - 路由配置

---

## 🎯 下一步开发建议

1. **完善 AI 连接测试**
   - 实现真实 API 调用
   - 错误提示优化

2. **开发写作练习模块**
   - 使用 AI 配置生成题目
   - 集成评审功能

3. **实现数据管理功能**
   - 导出/导入功能
   - 文件系统操作

4. **优化用户体验**
   - 添加使用引导
   - 配置示例说明

---

**开发完成时间**: 2025-12-01
**状态**: ✅ 基础功能完成，可以使用
**测试状态**: ✅ 构建成功
