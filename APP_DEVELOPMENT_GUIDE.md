帮我查看这个系统设计文档，看看有哪些需要完善的地方，提出一些建议：
# AI 网络小说写作训练系统 - 功能说明文档

> 版本：1.0.0  
> 更新日期：2025年12月1日  
> 目标：为移动端 APP 开发提供功能参考

---

## 📋 目录

1. [系统概述](#系统概述)
2. [核心功能模块](#核心功能模块)
   - [首页仪表盘](#1-首页仪表盘)
   - [写作练习](#2-写作练习)
   - [随心练习](#3-随心练习)
   - [抄书练习](#4-抄书练习)
   - [词汇趣味练习](#5-词汇趣味练习)
   - [AI 词典](#6-ai-词典)
   - [章节管理](#7-章节管理)
   - [题库管理](#8-题库管理)
   - [练习历史](#9-练习历史)
   - [数据统计](#10-数据统计)
   - [AI 评审系统](#11-ai-评审系统)
   - [Prompt 管理](#12-prompt-管理)
   - [系统设置](#13-系统设置)
3. [数据模型](#数据模型)
4. [API 接口清单](#api-接口清单)
5. [移动端适配建议](#移动端适配建议)

---

## 系统概述

**AI 网络小说写作训练系统**是一款专为网络小说作者设计的写作能力提升工具。系统通过 AI 技术提供题目生成、作品评审、词汇学习等功能，帮助用户系统性地提升写作能力。

### 核心价值
- 🎯 **目标导向**：针对网文写作的各个细分能力进行专项训练
- 🤖 **AI 赋能**：利用 AI 生成题目、评审作品、生成词典
- 📊 **数据驱动**：通过统计数据追踪进步，发现薄弱项
- 🎮 **游戏化**：词汇练习采用游戏化设计，增加趣味性

### 技术架构
- **前端**：Vue 3 + Element Plus + ECharts
- **后端**：Node.js + Express + SQLite
- **AI 接口**：支持 OpenAI 兼容接口（OpenAI、Claude、本地模型等）

---

## 核心功能模块

### 1. 首页仪表盘

**功能描述**：展示用户的训练概况和快速入口

#### 1.1 统计概览卡片
| 指标 | 说明 |
|------|------|
| 总练习次数 | 所有类型练习的累计次数 |
| 已完成评审 | 提交 AI 评审的练习数量 |
| 平均得分 | 所有评审的平均分数 |
| 累计字数 | 所有练习的总字数 |
| 累计时间 | 练习花费的总时间 |
| 题库数量 | 已生成的题目总数 |

#### 1.2 快速开始入口
提供 8 种练习类型的快捷入口：
- 人物对白、情绪渲染、战斗场景、心理活动
- 环境描写、情节转折、章节创作、综合训练

#### 1.3 随心练习入口
独立的自由写作模块入口，支持番茄时间法

#### 1.4 最近7天统计
显示近期练习活跃度

---

### 2. 写作练习

**功能描述**：核心练习功能，基于 AI 生成的题目进行写作训练

#### 2.1 练习类型（8种）

| 类型 | 图标 | 描述 | 训练目标 |
|------|------|------|----------|
| 人物对白 | 💬 | 角色对话写作 | 语气、性格体现、潜台词 |
| 情绪渲染 | ❤️ | 情绪氛围传达 | 文字感染力、氛围营造 |
| 战斗场景 | ⚔️ | 动作打斗描写 | 节奏感、画面感 |
| 心理活动 | 🧠 | 内心独白描写 | 心理刻画深度 |
| 环境描写 | 🌄 | 场景环境描写 | 环境烘托、氛围渲染 |
| 情节转折 | 🔄 | 转折设计呈现 | 情节张力、意外感 |
| 章节创作 | 📖 | 完整章节创作 | 综合能力、结构把控 |
| 综合训练 | ⭐ | 多元素融合 | 全面能力提升 |

#### 2.2 题目生成流程
```
1. 选择练习类型
2. 选择难度等级（简单/中等/困难）
3. AI 生成题目（包含背景、角色、目标、字数要求等）
4. 保存题目到题库
```

#### 2.3 作答界面功能
- **题目展示**：可折叠的题目详情面板
- **写作区域**：富文本/Markdown 编辑器
- **实时字数统计**：显示当前字数和目标字数
- **计时器**：可选开启，记录写作时间
- **自动保存**：每30秒或内容变化时自动保存草稿
- **全屏模式**：沉浸式写作体验
- **提交评审**：完成后提交给 AI 评审

#### 2.4 题目数据结构
```json
{
  "title": "题目标题",
  "type": "dialogue|emotion|battle|...",
  "difficulty": "简单|中等|困难",
  "background": "场景背景描述",
  "characters": [
    {
      "name": "角色名",
      "identity": "身份背景",
      "personality": "性格特点",
      "currentEmotion": "当前情绪",
      "speakingStyle": "说话风格"
    }
  ],
  "objective": "写作目标",
  "wordCountRange": {"min": 300, "max": 500},
  "evaluationFocus": ["评审重点1", "评审重点2"],
  "hints": ["写作提示"]
}
```

---

### 3. 随心练习

**功能描述**：自由写作模式，无固定题目限制，支持番茄时间法

#### 3.1 核心特性

| 特性 | 说明 |
|------|------|
| 🍅 番茄时间 | 可选 15/25/45/60 分钟或不限时 |
| 💭 自由表达 | 无固定题目，想写什么写什么 |
| 📖 续写支持 | 可基于之前的作品继续创作 |
| ✨ 灵活评审 | AI 评审或自评，也可不评审 |

#### 3.2 写作流程
```
1. 设置标题（可选）
2. 选择番茄钟时长
3. 开始写作
4. 时间到自动提醒结束
5. 选择评审方式或直接保存
```

#### 3.3 统计数据
- 练习次数
- 累计字数
- 累计时间
- 平均得分

#### 3.4 练习状态
- `writing`: 写作中
- `finished`: 已完成
- `reviewed`: 已评审

---

### 4. 抄书练习

**功能描述**：通过抄写经典片段，培养文字感觉和打字速度

#### 4.1 练习方式

| 方式 | 说明 |
|------|------|
| 随机抄写 | 系统随机选择一个片段 |
| 选择片段 | 从片段库中选择特定片段 |
| 自定义内容 | 粘贴自己想抄写的内容 |

#### 4.2 片段来源
从「章节管理」模块中的已分析章节提取

#### 4.3 片段分类

**片段类型**：
- 叙述（narrative）
- 对白（dialogue）
- 心理（psychology）
- 环境（environment）
- 动作（action）

**文风类型**：
- 朴实（plain）
- 华丽（ornate）
- 幽默（humorous）
- 沉重（heavy）
- 轻松（light）

#### 4.4 练习统计
- 练习次数
- 累计字数
- 累计时间
- 平均准确率
- 平均速度（字/分钟）

#### 4.5 练习状态
- `pending`: 待开始
- `in_progress`: 进行中
- `completed`: 已完成

---

### 5. 词汇趣味练习

**功能描述**：游戏化的词汇记忆系统，基于 AI 词典进行趣味练习

#### 5.1 练习模式
- **新词练习**：从词库中选择词汇进行记忆
- **复习模式**：基于艾宾浩斯遗忘曲线安排复习

#### 5.2 快捷操作
| 操作 | 说明 |
|------|------|
| 开始练习 | 选择分类开始新词汇学习 |
| 开始复习 | 复习待复习的词汇 |
| 错题集 | 查看和攻克错误词汇 |
| 练习记录 | 查看历史练习成绩 |

#### 5.3 统计概览
- 词库总量
- 已掌握数量
- 今日待复习
- 错题总数

#### 5.4 复习计划（艾宾浩斯曲线）
- 第1轮：1天后
- 第2轮：3天后
- 第3轮：7天后
- 第4轮：14天后
- 第5轮：30天后
- 完成5轮视为掌握

#### 5.5 练习会话状态
- `in_progress`: 进行中
- `completed`: 已完成
- `abandoned`: 已放弃

---

### 6. AI 词典

**功能描述**：AI 驱动的写作词汇库，支持手动添加和 AI 批量生成

#### 6.1 词汇管理
| 功能 | 说明 |
|------|------|
| 添加词汇 | 手动添加单个词汇 |
| AI 生成 | 输入主题，AI 批量生成词汇 |
| 搜索筛选 | 按分类和关键词搜索 |
| 编辑删除 | 管理已有词汇 |

#### 6.2 词汇数据结构
```json
{
  "word": "词汇",
  "category": "分类（如：战斗动作、情感表达）",
  "meaning": "词义解释",
  "examples": "使用示例",
  "source": "user|ai",
  "use_count": 0
}
```

#### 6.3 AI 生成词典
- 输入主题（如：战斗动作、情感表达、眼神描写）
- 设置生成数量（2-50个）
- AI 批量生成词汇及释义
- 预览后一键保存

#### 6.4 统计数据
- 总词汇数
- 分类数量
- 自定义词汇数
- AI 生成词汇数

---

### 7. 章节管理

**功能描述**：管理小说章节内容，使用 AI 进行内容分析和片段拆分

#### 7.1 章节操作
| 操作 | 说明 |
|------|------|
| 添加章节 | 粘贴章节内容 |
| AI 分析 | 自动拆分内容并识别文风 |
| 查看详情 | 查看分析后的片段列表 |
| 删除章节 | 删除章节及相关片段 |

#### 7.2 章节数据结构
```json
{
  "title": "章节标题",
  "novel_name": "小说名称（可选）",
  "author": "作者（可选）",
  "content": "章节内容",
  "word_count": 0,
  "analysis_status": "pending|analyzing|completed|failed"
}
```

#### 7.3 AI 分析结果
- 将章节拆分为多个片段
- 识别每个片段的类型（叙述、对白、心理等）
- 识别每个片段的文风（朴实、华丽等）
- 片段可用于「抄书练习」

---

### 8. 题库管理

**功能描述**：管理 AI 生成的所有练习题目

#### 8.1 题库功能
| 功能 | 说明 |
|------|------|
| 题目列表 | 分页浏览所有题目 |
| 类型筛选 | 按练习类型筛选 |
| 难度筛选 | 按难度等级筛选 |
| 收藏功能 | 收藏/取消收藏题目 |
| 删除题目 | 删除不需要的题目 |
| 开始练习 | 直接使用题目开始练习 |

#### 8.2 题目状态
- 使用次数统计
- 是否收藏

---

### 9. 练习历史

**功能描述**：查看所有练习记录和评审结果

#### 9.1 历史列表
| 字段 | 说明 |
|------|------|
| 题目标题 | 练习的题目 |
| 练习类型 | 题目类型 |
| 字数 | 作答字数 |
| 用时 | 练习时长 |
| 状态 | 草稿/已提交/已评审 |
| 得分 | AI 评审得分 |
| 时间 | 创建/更新时间 |

#### 9.2 操作
- 继续练习（草稿状态）
- 查看详情
- 查看评审结果
- 删除记录

---

### 10. 数据统计

**功能描述**：可视化展示训练数据和能力分析

#### 10.1 概览统计
- 总练习次数
- 已评审次数
- 平均得分
- 累计字数
- 累计时间
- 连续练习天数

#### 10.2 图表展示
| 图表类型 | 展示内容 |
|----------|----------|
| 折线图 | 分数变化趋势 |
| 雷达图 | 各维度能力分布 |
| 柱状图 | 各类型练习次数 |
| 饼图 | 练习类型分布 |
| 日历热力图 | 练习频率分布 |

#### 10.3 能力维度
- 完成度
- 文笔表现
- 技巧运用
- 创意表现
- 整体效果

#### 10.4 薄弱项提示
根据各维度得分，提示需要重点提升的方向

---

### 11. AI 评审系统

**功能描述**：对用户作品进行多维度专业评审

#### 11.1 评审维度（5个维度，满分100分）

| 维度 | 分值 | 评价内容 |
|------|------|----------|
| 完成度 | 0-20 | 是否完成题目要求、字数达标 |
| 文笔表现 | 0-20 | 语言流畅度、用词准确、画面感 |
| 技巧运用 | 0-20 | 写作技巧、细节描写、节奏把控 |
| 创意表现 | 0-20 | 独特构思、亮点、避免俗套 |
| 整体效果 | 0-20 | 完整性、阅读体验、情感效果 |

#### 11.2 评审结果结构
```json
{
  "totalScore": 85,
  "grade": "A",
  "dimensions": {
    "completion": {"score": 18, "comment": "详细评价"},
    "writing": {"score": 16, "comment": "详细评价"},
    "technique": {"score": 17, "comment": "详细评价"},
    "creativity": {"score": 17, "comment": "详细评价"},
    "overall": {"score": 17, "comment": "详细评价"}
  },
  "highlights": ["亮点1", "亮点2"],
  "improvements": [
    {"issue": "问题", "suggestion": "建议", "example": "示例"}
  ],
  "quotableLines": ["值得保留的好句子"],
  "overallComment": "总体评价",
  "nextStepSuggestion": "下一步训练建议"
}
```

#### 11.3 评审结果展示
- 总分展示（环形图/仪表盘）
- 雷达图展示各维度得分
- 各维度详细评价
- 亮点列表
- 改进建议列表
- 总体评语
- AI 改写示例（可选）

---

### 12. Prompt 管理

**功能描述**：管理 AI 使用的 Prompt 模板

#### 12.1 Prompt 分类

**题目生成类**：
- 人物对白生成器
- 情绪渲染生成器
- 战斗场景生成器
- 心理活动生成器
- 环境描写生成器
- 情节转折生成器
- 章节细纲生成器
- 综合场景生成器

**评审类**：
- 通用写作评审
- 对白专项评审
- 情绪渲染评审
- 战斗场景评审
- 章节创作评审

#### 12.2 Prompt 管理功能
| 功能 | 说明 |
|------|------|
| 查看列表 | 按分类浏览所有模板 |
| 在线编辑 | Monaco 编辑器编辑内容 |
| 变量预览 | 显示可用变量（如 `{{difficulty}}`） |
| 版本历史 | 查看历史版本 |
| 测试运行 | 测试 Prompt 效果 |
| 恢复默认 | 重置为系统默认模板 |

---

### 13. 系统设置

**功能描述**：系统配置和个性化设置

#### 13.1 AI 配置

**多套配置支持**：
- 添加多个 AI 配置（如 GPT-4、Claude、本地模型）
- 每套配置包含：
  - 配置名称
  - API Base URL
  - API Key
  - 模型名称
  - 最大 Token 数
  - Temperature 参数

**功能配置映射**：
为不同功能指定不同的 AI 配置
| 功能锚点 | 功能名称 | 可选配置 |
|----------|----------|----------|
| question_generate | 题目生成 | 配置 A/B/C |
| evaluation | 作品评审 | 配置 A/B/C |
| prompt_test | Prompt 测试 | 配置 A/B/C |
| dictionary_search | 词典查词 | 配置 A/B/C |
| dictionary_generate | 词典生成 | 配置 A/B/C |
| chapter_analyze | 章节分析 | 配置 A/B/C |

#### 13.2 通用设置
| 设置项 | 说明 |
|--------|------|
| 主题切换 | 明/暗/跟随系统 |
| 编辑器字体大小 | 调整写作区字体 |
| 自动保存间隔 | 设置草稿保存频率 |
| 计时器默认开关 | 写作计时器默认状态 |

#### 13.3 数据管理
| 功能 | 说明 |
|------|------|
| 数据导出 | 导出所有练习和评审数据 |
| 数据备份 | 备份整个数据库 |
| 数据导入 | 导入备份数据 |
| 重置数据 | 清空所有数据 |

---

## 数据模型

### 主要数据表

```sql
-- AI 配置表
ai_config (id, config_name, api_base_url, api_key, model_name, max_tokens, temperature, is_active, is_default)

-- AI 功能配置映射
ai_feature_config (id, feature_key, feature_name, feature_description, config_id, is_enabled)

-- Prompt 模板
prompt_templates (id, category, type, name, description, content, variables, is_default, is_active, version)

-- 题目表
questions (id, type, difficulty, title, content, generated_by_prompt_id, is_favorite, use_count)

-- 练习表
practices (id, question_id, content, word_count, time_spent, status, submitted_at)

-- 评审表
evaluations (id, practice_id, prompt_id, total_score, dimension_scores, highlights, improvements, overall_comment)

-- 词典表
dictionary_words (id, word, category, meaning, examples, tags, source, use_count)

-- 章节表
chapters (id, title, novel_name, author, content, word_count, analysis_status)

-- 章节片段表
chapter_segments (id, chapter_id, content, segment_type, writing_style, word_count)

-- 抄书练习表
typing_practices (id, segment_id, original_content, typed_content, word_count, typed_count, accuracy, speed, status)

-- 随心练习表
freewrite_practices (id, title, content, word_count, time_spent, pomodoro_duration, status, parent_id)

-- 词汇练习会话
word_practice_sessions (id, title, category, word_count, correct_count, wrong_count, avg_score, status)

-- 错题记录
word_practice_mistakes (id, session_id, word_id, word, category, wrong_count, is_mastered)

-- 复习计划
word_review_plans (id, word_id, review_stage, next_review_at, is_completed)

-- 系统设置
settings (id, key, value)
```

---

## API 接口清单

### AI 配置
```
GET    /api/ai-config/list          - 获取配置列表
POST   /api/ai-config               - 保存配置
DELETE /api/ai-config/:id           - 删除配置
POST   /api/ai-config/test          - 测试连接
GET    /api/ai-config/models        - 获取模型列表
GET    /api/ai-config/features      - 获取功能锚点列表
GET    /api/ai-config/feature-configs - 获取功能配置映射
POST   /api/ai-config/feature-configs - 保存功能配置
```

### Prompt 模板
```
GET    /api/prompts                 - 获取模板列表
GET    /api/prompts/:id             - 获取单个模板
POST   /api/prompts                 - 创建模板
PUT    /api/prompts/:id             - 更新模板
DELETE /api/prompts/:id             - 删除模板
POST   /api/prompts/:id/test        - 测试模板
POST   /api/prompts/reset           - 重置为默认
GET    /api/prompts/:id/history     - 获取历史版本
```

### 题目
```
GET    /api/questions               - 获取题目列表
GET    /api/questions/:id           - 获取单个题目
POST   /api/questions/generate      - 生成新题目
DELETE /api/questions/:id           - 删除题目
PUT    /api/questions/:id/favorite  - 收藏/取消收藏
```

### 练习
```
GET    /api/practices               - 获取练习列表
GET    /api/practices/:id           - 获取单个练习
POST   /api/practices               - 创建练习
PUT    /api/practices/:id           - 更新练习
POST   /api/practices/:id/submit    - 提交练习
DELETE /api/practices/:id           - 删除练习
```

### 评审
```
POST   /api/evaluations             - 请求 AI 评审
GET    /api/evaluations/:practiceId - 获取评审结果
```

### 统计
```
GET    /api/statistics/overview     - 概览数据
GET    /api/statistics/trends       - 趋势数据
GET    /api/statistics/dimensions   - 维度数据
```

### 词典
```
GET    /api/dictionary              - 获取词汇列表
POST   /api/dictionary              - 添加词汇
PUT    /api/dictionary/:id          - 更新词汇
DELETE /api/dictionary/:id          - 删除词汇
GET    /api/dictionary/categories   - 获取分类列表
GET    /api/dictionary/stats        - 获取统计数据
POST   /api/dictionary/ai/generate  - AI 生成词典
POST   /api/dictionary/batch        - 批量添加词汇
```

### 章节
```
GET    /api/chapters                - 获取章节列表
POST   /api/chapters                - 创建章节
GET    /api/chapters/:id            - 获取章节详情
DELETE /api/chapters/:id            - 删除章节
POST   /api/chapters/:id/analyze    - AI 分析章节
GET    /api/chapters/segments       - 获取片段列表
GET    /api/chapters/segment-types  - 获取片段类型
GET    /api/chapters/writing-styles - 获取文风类型
```

### 抄书练习
```
GET    /api/typing                  - 获取练习列表
POST   /api/typing                  - 创建练习
GET    /api/typing/:id              - 获取练习详情
PUT    /api/typing/:id              - 更新练习
DELETE /api/typing/:id              - 删除练习
GET    /api/typing/stats            - 获取统计数据
POST   /api/typing/from-segment     - 从片段创建练习
POST   /api/typing/custom           - 创建自定义练习
GET    /api/typing/random-segment   - 获取随机片段
```

### 随心练习
```
GET    /api/freewrite               - 获取练习列表
POST   /api/freewrite               - 创建练习
GET    /api/freewrite/:id           - 获取练习详情
PUT    /api/freewrite/:id           - 更新练习
DELETE /api/freewrite/:id           - 删除练习
GET    /api/freewrite/stats         - 获取统计数据
POST   /api/freewrite/:id/finish    - 完成练习
POST   /api/freewrite/:id/review    - 请求评审
```

### 词汇趣味练习
```
GET    /api/word-practice/sessions     - 获取会话列表
POST   /api/word-practice/sessions     - 创建会话
GET    /api/word-practice/sessions/:id - 获取会话详情
PUT    /api/word-practice/sessions/:id - 更新会话
GET    /api/word-practice/mistakes     - 获取错题列表
GET    /api/word-practice/mistake-stats - 错题统计
POST   /api/word-practice/mistakes/:id/master - 标记掌握
GET    /api/word-practice/reviews      - 复习计划列表
GET    /api/word-practice/reviews/due  - 待复习词汇
GET    /api/word-practice/review-stats - 复习统计
POST   /api/word-practice/reviews/:id/complete - 完成复习
GET    /api/word-practice/notifications - 获取通知
```

### 系统设置
```
GET    /api/settings                - 获取设置
PUT    /api/settings                - 更新设置
POST   /api/data/export             - 导出数据
POST   /api/data/import             - 导入数据
POST   /api/data/backup             - 备份数据
POST   /api/data/reset              - 重置数据
```

---

## 移动端适配建议

### 1. 导航结构

**底部导航栏（5个入口）**：
| 位置 | 名称 | 图标 | 对应功能 |
|------|------|------|----------|
| 1 | 首页 | 🏠 | 仪表盘 |
| 2 | 练习 | ✏️ | 写作练习入口 |
| 3 | 词汇 | 📚 | 词典+趣味练习 |
| 4 | 统计 | 📊 | 数据统计 |
| 5 | 我的 | 👤 | 设置+历史 |

### 2. 核心功能优先级

**第一优先级（MVP）**：
- 写作练习（8种类型）
- 随心练习
- AI 评审
- 基础统计

**第二优先级**：
- 词汇趣味练习
- AI 词典
- 抄书练习

**第三优先级**：
- 章节管理
- Prompt 管理
- 高级统计

### 3. 交互适配

| 功能 | 桌面端 | 移动端建议 |
|------|--------|------------|
| 写作编辑 | 左右分栏 | 上下分栏或全屏写作 |
| 题目详情 | 侧边面板 | 可折叠面板或弹窗 |
| 评审结果 | 雷达图+卡片 | 简化为列表+进度条 |
| 词典管理 | 表格形式 | 卡片列表 |
| 设置页面 | 多标签页 | 分组列表 |

### 4. 离线支持
- 草稿本地存储
- 词典本地缓存
- 练习记录离线可用
- 联网时同步评审

### 5. 特殊交互
- 滑动删除练习记录
- 下拉刷新题目列表
- 长按收藏题目
- 摇一摇随机题目

---

## 附录：快捷键（桌面端）

| 快捷键 | 功能 |
|--------|------|
| Ctrl+S | 保存草稿 |
| Ctrl+Enter | 提交作品 |
| Ctrl+F | 全屏模式 |
| Esc | 退出全屏 |
