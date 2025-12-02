# 动态加载模型列表功能

## 🎯 功能说明

在 AI 配置编辑页面，支持通过 API `/models` 端点动态加载可用模型列表，而不是使用写死的预设模型。

## ✨ 新功能特性

### 1. 动态加载模型

- ✅ 调用 `{apiBaseUrl}/models` 端点获取模型列表
- ✅ 支持 OpenAI API 标准格式
- ✅ 自动处理不同的 URL 格式（`/v1`、`/v1/`等）
- ✅ 显示模型创建时间（如果有）

### 2. 智能提示

**未填写 API 信息时**：
```
ℹ️ 请先填写 API 地址和密钥，然后加载模型列表
```

**加载成功后**：
```
✓ 成功加载 32 个模型
```

**加载失败时**：
```
⚠️ API Key 无效  [重试]
⚠️ API 地址不正确  [重试]
⚠️ 请求超时  [重试]
⚠️ 网络连接失败  [重试]
```

### 3. 自动清空缓存

- 修改 API Base URL → 清空已加载的模型
- 修改 API Key → 清空已加载的模型

### 4. 模型选择体验优化

- 点击"模型名称"字段 → 自动加载并显示模型列表
- 点击"加载"按钮 → 显示加载状态
- 已加载模型后，按钮文字变为"选择"
- Action Sheet 显示模型数量提示

## 🔧 技术实现

### API 调用

```javascript
// 构建模型列表 URL
let modelsUrl = form.apiBaseUrl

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
```

### 响应格式支持

**OpenAI 标准格式**：
```json
{
  "data": [
    {
      "id": "gpt-4",
      "object": "model",
      "created": 1687882411,
      "owned_by": "openai"
    },
    ...
  ]
}
```

**简化格式**（部分兼容服务）：
```json
[
  {
    "id": "gpt-3.5-turbo",
    "created": 1677610602
  },
  ...
]
```

### 错误处理

| 错误类型 | 状态码 | 提示信息 |
|---------|--------|---------|
| 认证失败 | 401 | API Key 无效 |
| 端点不存在 | 404 | API 地址不正确 |
| 请求超时 | timeout | 请求超时 |
| 网络错误 | - | 网络连接失败 |
| 其他错误 | xxx | 错误: xxx |

## 📱 使用流程

### 步骤 1：填写 API 信息

```
1. 输入配置名称：GPT-4
2. 输入 API Base URL：https://api.openai.com/v1
3. 输入 API Key：sk-xxx...
```

### 步骤 2：加载模型列表

**方式 A**：点击"模型名称"字段
```
→ 自动调用 API 加载模型
→ 成功后弹出模型选择器
```

**方式 B**：点击"加载"按钮
```
→ 手动触发加载
→ 显示加载中状态
→ 成功后显示提示
```

**方式 C**：点击"测试连接"按钮
```
→ 测试连接的同时加载模型列表
→ 成功后可直接选择模型
```

### 步骤 3：选择模型

```
[模型选择器]
━━━━━━━━━━━━━━━━━━━━
从 API 加载了 32 个模型
━━━━━━━━━━━━━━━━━━━━
○ gpt-4
  创建于 2023/6/27

○ gpt-4-turbo
  创建于 2024/4/9

○ gpt-3.5-turbo
  创建于 2023/3/1

...
```

## 🌐 支持的 API 服务

### OpenAI 官方
- **URL**: `https://api.openai.com/v1`
- **模型端点**: `/v1/models`
- **格式**: 标准 OpenAI 格式
- **示例模型**: gpt-4, gpt-3.5-turbo

### OpenAI 兼容服务

#### DeepSeek
- **URL**: `https://api.deepseek.com/v1`
- **支持**: ✅ 完全兼容

#### Moonshot AI
- **URL**: `https://api.moonshot.cn/v1`
- **支持**: ✅ 完全兼容

#### 本地 Ollama
- **URL**: `http://localhost:11434/v1`
- **支持**: ✅ 完全兼容
- **注意**: 确保 Ollama 服务已启动

#### Azure OpenAI
- **URL**: `https://{resource}.openai.azure.com`
- **支持**: ⚠️ 需要特殊配置
- **注意**: Azure 的模型端点格式不同

### Claude (Anthropic)
- **URL**: `https://api.anthropic.com/v1`
- **支持**: ⚠️ 部分兼容
- **注意**: Anthropic 不提供 `/models` 端点，需要手动输入模型名

## ⚠️ 注意事项

### 1. API Key 安全

- ✅ 使用密码字段保护
- ✅ 可切换显示/隐藏
- ⚠️ 传输时使用 HTTPS
- ⚠️ 存储在本地（Capacitor Preferences）

### 2. 跨域问题（CORS）

**Web 开发模式**：
- 可能遇到 CORS 错误
- 建议使用代理或在原生平台测试

**原生平台**（iOS/Android）：
- ✅ 无 CORS 限制
- ✅ 可以正常调用任何 API

### 3. 网络超时

- 默认超时时间：10 秒
- 网络不稳定时可能失败
- 支持重试功能

### 4. API 费用

- 调用 `/models` 端点通常不计费
- 但仍会验证 API Key 有效性

## 🧪 测试建议

### OpenAI API 测试

```javascript
// API Base URL
https://api.openai.com/v1

// API Key
sk-xxx... (你的真实 API Key)

// 预期结果
✓ 加载 50+ 个模型
✓ 包括 gpt-4, gpt-3.5-turbo 等
```

### Ollama 本地测试

```bash
# 1. 启动 Ollama
ollama serve

# 2. 在 APP 中配置
API Base URL: http://localhost:11434/v1
API Key: ollama (任意值)

# 3. 加载模型
✓ 显示本地已下载的模型
```

### 错误场景测试

```javascript
// 测试 1：无效 API Key
API Key: sk-invalid
预期: ⚠️ API Key 无效

// 测试 2：错误的 URL
API Base URL: https://invalid-url.com
预期: ⚠️ 网络连接失败

// 测试 3：网络超时
（断开网络）
预期: ⚠️ 请求超时
```

## 📊 与预设模型对比

| 功能 | 预设模型 | 动态加载 |
|------|---------|---------|
| 模型数量 | 7 个固定 | 根据 API 返回 |
| 更新方式 | 需要修改代码 | 自动获取最新 |
| 支持新模型 | ❌ 需要手动添加 | ✅ 自动支持 |
| 自定义模型 | ❌ 不支持 | ✅ 完全支持 |
| 网络依赖 | ❌ 不需要 | ✅ 需要网络 |
| 适用场景 | 快速配置 | 生产环境 |

## 🔄 降级方案

如果动态加载失败，用户仍可以：

1. **手动输入模型名称**
   - 模型名称字段支持手动编辑
   - 移除 `readonly` 属性即可输入

2. **使用历史配置**
   - 复制已有配置的模型名称

3. **查阅文档**
   - OpenAI: https://platform.openai.com/docs/models
   - Anthropic: https://docs.anthropic.com/claude/docs/models-overview

## 📝 代码改进点

### 当前实现的优点

✅ 真实 API 调用
✅ 错误处理完善
✅ 用户体验友好
✅ 支持多种 API 格式
✅ 自动清空缓存

### 可以进一步优化

⏳ 缓存模型列表（减少重复请求）
⏳ 支持模型搜索/筛选
⏳ 显示模型详细信息（context length, pricing）
⏳ 支持批量加载（多个 API）
⏳ 离线模型列表备份

## 🚀 使用示例

```javascript
// 1. 配置 OpenAI
apiBaseUrl: https://api.openai.com/v1
apiKey: sk-xxx...
→ 加载模型
→ 显示 50+ 个模型
→ 选择 gpt-4

// 2. 配置 DeepSeek
apiBaseUrl: https://api.deepseek.com/v1
apiKey: sk-yyy...
→ 加载模型
→ 显示 deepseek-chat 等
→ 选择 deepseek-chat

// 3. 配置 Ollama
apiBaseUrl: http://localhost:11434/v1
apiKey: ollama
→ 加载模型
→ 显示 llama2, mistral 等
→ 选择 llama2
```

## 📚 相关文件

- `src/views/settings/AIConfigEdit.vue` - 主要实现文件
- `src/stores/aiConfig.js` - 配置存储
- `package.json` - axios 依赖

## 🔗 参考资料

- [OpenAI Models API](https://platform.openai.com/docs/api-reference/models)
- [Ollama REST API](https://github.com/ollama/ollama/blob/main/docs/api.md)
- [Axios 文档](https://axios-http.com/)

---

**更新时间**: 2025-12-01
**版本**: v1.1
**状态**: ✅ 已完成
**测试**: ⏳ 需要真实 API Key 测试
