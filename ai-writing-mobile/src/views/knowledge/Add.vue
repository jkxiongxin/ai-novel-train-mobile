<template>
  <div class="add-knowledge-page page-container">
    <van-nav-bar
      title="添加知识点"
      left-arrow
      @click-left="router.back()"
      fixed
      placeholder
    />

    <div class="form-content">
      <!-- 基本信息 -->
      <div class="form-section">
        <div class="section-title">基本信息</div>
        
        <van-cell-group inset>
          <van-field
            v-model="formData.name"
            label="名称"
            placeholder="请输入知识点/技巧名称"
            required
            :rules="[{ required: true, message: '请输入名称' }]"
          />
        </van-cell-group>
      </div>

      <!-- 补充描述（可选） -->
      <div class="form-section">
        <div class="section-title">
          补充描述
          <span class="optional">（可选）</span>
        </div>
        
        <van-cell-group inset>
          <van-field
            v-model="formData.description"
            type="textarea"
            placeholder="描述一下你想学习的知识点的相关信息，帮助AI更准确地生成内容..."
            :autosize="{ minHeight: 80, maxHeight: 150 }"
          />
        </van-cell-group>
      </div>

      <!-- AI 生成说明 -->
      <div class="ai-hint">
        <van-icon name="info-o" />
        <span>系统将使用 AI 自动生成该知识点的详细说明、要点、示例等内容</span>
      </div>

      <!-- 生成预览 -->
      <div class="preview-section" v-if="generatedKnowledge">
        <div class="section-title">
          <van-icon name="eye-o" />
          <span>生成预览</span>
          <van-button 
            size="mini" 
            plain 
            type="primary"
            @click="regenerate"
            :loading="generating"
          >
            重新生成
          </van-button>
        </div>

        <div class="preview-card">
          <!-- 基本信息 -->
          <div class="preview-header">
            <h3>{{ generatedKnowledge.name }}</h3>
            <van-tag :type="getCategoryTagType(generatedKnowledge.category)" size="medium">
              {{ generatedKnowledge.category }}
            </van-tag>
          </div>
          <p class="preview-desc">{{ generatedKnowledge.description }}</p>

          <van-collapse v-model="previewExpanded">
            <!-- 详细说明 -->
            <van-collapse-item name="details" title="详细说明">
              <div class="preview-text">{{ generatedKnowledge.details }}</div>
            </van-collapse-item>

            <!-- 核心要点 -->
            <van-collapse-item name="keyPoints" title="核心要点" v-if="generatedKnowledge.keyPoints?.length">
              <ul class="preview-list">
                <li v-for="(point, i) in generatedKnowledge.keyPoints" :key="i">{{ point }}</li>
              </ul>
            </van-collapse-item>

            <!-- 正确示例 -->
            <van-collapse-item name="examples" title="正确示例" v-if="generatedKnowledge.examples?.length">
              <div 
                v-for="(example, i) in generatedKnowledge.examples" 
                :key="i"
                class="example-item"
              >
                <div class="example-title">{{ example.title }}</div>
                <div class="example-content">{{ example.content }}</div>
                <div class="example-analysis">
                  <van-icon name="bulb-o" />
                  {{ example.analysis }}
                </div>
              </div>
            </van-collapse-item>

            <!-- 错误示例 -->
            <van-collapse-item name="badExamples" title="错误示例" v-if="generatedKnowledge.badExamples?.length">
              <div 
                v-for="(example, i) in generatedKnowledge.badExamples" 
                :key="i"
                class="example-item bad"
              >
                <div class="example-title">{{ example.title }}</div>
                <div class="example-content">{{ example.content }}</div>
                <div class="example-problem">
                  <van-icon name="warning-o" />
                  {{ example.problem }}
                </div>
              </div>
            </van-collapse-item>
          </van-collapse>

          <!-- 难度 -->
          <div class="preview-difficulty">
            <span>难度等级：</span>
            <van-rate 
              v-model="generatedKnowledge.difficulty" 
              :count="5"
              readonly
              color="#ffc107"
              void-color="#eee"
            />
          </div>
        </div>
      </div>
    </div>

    <!-- 底部操作栏 -->
    <div class="bottom-bar">
      <van-button 
        v-if="!generatedKnowledge"
        type="primary" 
        block 
        round
        size="large"
        :loading="generating"
        :disabled="!formData.name.trim()"
        @click="generateKnowledge"
      >
        <van-icon name="smile-o" />
        生成知识点
      </van-button>
      <template v-else>
        <van-button 
          plain
          type="primary"
          @click="generateKnowledge"
          :loading="generating"
        >
          重新生成
        </van-button>
        <van-button 
          type="primary"
          :loading="saving"
          @click="saveKnowledge"
        >
          确认添加
        </van-button>
      </template>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { useKnowledgeStore } from '@/stores/knowledge'
import { generateKnowledgeDetail } from '@/utils/aiKnowledgeService'
import { showToast, showLoadingToast, closeToast } from 'vant'

const router = useRouter()
const knowledgeStore = useKnowledgeStore()

// 表单数据
const formData = reactive({
  name: '',
  description: ''
})

// 生成的知识点
const generatedKnowledge = ref(null)
const generating = ref(false)
const saving = ref(false)
const previewExpanded = ref(['details'])

// 获取分类标签类型
const getCategoryTagType = (category) => {
  switch (category) {
    case '基础技巧': return 'success'
    case '进阶技巧': return 'primary'
    case '高级技巧': return 'danger'
    case '特殊技巧': return 'warning'
    default: return 'default'
  }
}

// 生成知识点
const generateKnowledge = async () => {
  if (!formData.name.trim()) {
    showToast('请输入知识点名称')
    return
  }

  generating.value = true
  const toast = showLoadingToast({
    message: 'AI 正在生成知识点...',
    forbidClick: true,
    duration: 0
  })

  try {
    const result = await generateKnowledgeDetail(formData.name, formData.description)
    generatedKnowledge.value = result
    closeToast()
    showToast('生成成功')
  } catch (error) {
    closeToast()
    showToast('生成失败：' + error.message)
  } finally {
    generating.value = false
  }
}

// 重新生成
const regenerate = async () => {
  await generateKnowledge()
}

// 保存知识点
const saveKnowledge = async () => {
  if (!generatedKnowledge.value) {
    showToast('请先生成知识点')
    return
  }

  saving.value = true
  
  try {
    await knowledgeStore.addKnowledge(generatedKnowledge.value)
    showToast('添加成功')
    router.back()
  } catch (error) {
    showToast('保存失败：' + error.message)
  } finally {
    saving.value = false
  }
}
</script>

<style scoped>
.add-knowledge-page {
  min-height: 100vh;
  background: #f7f8fa;
  padding-bottom: calc(80px + env(safe-area-inset-bottom));
}

.form-content {
  padding: 16px;
}

.form-section {
  margin-bottom: 20px;
}

.section-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  font-weight: 600;
  color: #323233;
  margin-bottom: 12px;
  padding-left: 4px;
}

.section-title .optional {
  font-weight: normal;
  color: #969799;
  font-size: 12px;
}

.section-title .van-button {
  margin-left: auto;
}

.ai-hint {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 12px;
  background: #e8f4ff;
  border-radius: 8px;
  margin-bottom: 20px;
}

.ai-hint .van-icon {
  color: #1989fa;
  font-size: 16px;
  flex-shrink: 0;
  margin-top: 2px;
}

.ai-hint span {
  font-size: 13px;
  color: #1989fa;
  line-height: 1.5;
}

.preview-section {
  margin-top: 20px;
}

.preview-card {
  background: #fff;
  border-radius: 12px;
  padding: 16px;
}

.preview-header {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 10px;
}

.preview-header h3 {
  font-size: 18px;
  font-weight: 600;
  color: #323233;
  margin: 0;
}

.preview-desc {
  font-size: 14px;
  color: #646566;
  line-height: 1.6;
  margin: 0 0 16px;
}

.preview-text {
  font-size: 14px;
  color: #323233;
  line-height: 1.8;
  white-space: pre-wrap;
}

.preview-list {
  margin: 0;
  padding-left: 20px;
  font-size: 14px;
  color: #323233;
  line-height: 1.8;
}

.example-item {
  padding: 12px;
  background: #f0fdf4;
  border-radius: 8px;
  margin-bottom: 12px;
  border: 1px solid #bbf7d0;
}

.example-item.bad {
  background: #fef2f2;
  border-color: #fecaca;
}

.example-item:last-child {
  margin-bottom: 0;
}

.example-title {
  font-size: 14px;
  font-weight: 600;
  color: #323233;
  margin-bottom: 8px;
}

.example-content {
  font-size: 13px;
  color: #323233;
  line-height: 1.7;
  padding: 10px;
  background: rgba(255, 255, 255, 0.7);
  border-radius: 6px;
  margin-bottom: 8px;
  white-space: pre-wrap;
}

.example-analysis {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  font-size: 13px;
  color: #07c160;
  line-height: 1.5;
}

.example-problem {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  font-size: 13px;
  color: #ee0a24;
  line-height: 1.5;
}

.preview-difficulty {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 16px;
  padding-top: 16px;
  border-top: 1px solid #f2f3f5;
  font-size: 14px;
  color: #646566;
}

.bottom-bar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  display: flex;
  gap: 12px;
  padding: 12px 16px;
  padding-bottom: calc(12px + env(safe-area-inset-bottom));
  background: #fff;
  box-shadow: 0 -2px 12px rgba(0, 0, 0, 0.05);
  z-index: 100;
}

.bottom-bar .van-button {
  flex: 1;
  height: 50px;
  font-size: 16px;
}

.bottom-bar .van-button:only-child {
  flex: unset;
  width: 100%;
}
</style>
