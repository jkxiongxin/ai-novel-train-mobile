<template>
  <div class="comprehensive-question">
    <div class="question-header">
      <van-tag type="danger" size="medium">综合应用</van-tag>
      <span class="score-tag">{{ question.maxScore || 10 }}分</span>
    </div>

    <!-- 目标词汇展示 -->
    <div class="word-card">
      <div class="word-main">
        <h2>{{ question.word }}</h2>
      </div>
      <div class="word-definition">
        <p>{{ question.definition }}</p>
      </div>
    </div>

    <!-- 题目要求 -->
    <div class="prompt-section">
      <div class="prompt-icon">📝</div>
      <div class="prompt-content">
        <p>{{ question.prompt }}</p>
      </div>
    </div>

    <!-- 答题区域 -->
    <div class="answer-area">
      <van-field
        v-model="userAnswer"
        type="textarea"
        placeholder="请在此输入你的回答..."
        :autosize="{ minHeight: 120, maxHeight: 200 }"
        :readonly="showAnswer"
        maxlength="300"
        show-word-limit
        @update:model-value="onInput"
      />
    </div>

    <!-- 答题提示 -->
    <div v-if="!showAnswer" class="tips-section">
      <div class="tip-item">
        <van-icon name="gem-o" />
        <span>回答应包含词汇的含义说明</span>
      </div>
      <div class="tip-item">
        <van-icon name="edit" />
        <span>需要提供一个具体的使用例子</span>
      </div>
    </div>

    <!-- 评价结果 -->
    <div v-if="showAnswer" class="evaluation-section">
      <div class="evaluation-header">
        <span class="label">评价结果</span>
        <span :class="['score', question.isCorrect ? 'pass' : 'fail']">
          {{ question.isCorrect ? '通过' : '需改进' }}
        </span>
      </div>
      
      <div v-if="question.aiEvaluation" class="evaluation-content">
        <div class="eval-score">
          <span class="score-label">得分</span>
          <span class="score-value">{{ question.aiEvaluation.score }}/100</span>
        </div>
        <div class="eval-feedback">
          <p>{{ question.aiEvaluation.feedback }}</p>
        </div>
        <div v-if="question.aiEvaluation.suggestion" class="eval-suggestion">
          <van-icon name="bulb-o" />
          <span>{{ question.aiEvaluation.suggestion }}</span>
        </div>
      </div>
      
      <div v-else class="simple-feedback">
        <p v-if="question.isCorrect">
          你的回答包含了目标词汇，基本完成了任务要求。
        </p>
        <p v-else>
          你的回答中未能体现目标词汇的正确使用，建议重新理解词义后再作答。
        </p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'

const props = defineProps({
  question: {
    type: Object,
    required: true
  },
  showAnswer: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['answer'])

const userAnswer = ref('')

// 监听题目变化，重置输入
watch(() => props.question.id, () => {
  userAnswer.value = props.question.userAnswer || ''
})

// 输入事件
const onInput = (value) => {
  emit('answer', value)
}
</script>

<style scoped>
.comprehensive-question {
  background: white;
  border-radius: 16px;
  padding: 20px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
}

.question-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 20px;
}

.score-tag {
  font-size: 14px;
  font-weight: 600;
  color: #fa709a;
  padding: 4px 12px;
  background: linear-gradient(135deg, rgba(250, 112, 154, 0.1), rgba(254, 225, 64, 0.1));
  border-radius: 12px;
}

.word-card {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 12px;
  padding: 20px;
  color: white;
  margin-bottom: 20px;
}

.word-main h2 {
  font-size: 26px;
  font-weight: 600;
  margin: 0 0 12px 0;
  text-align: center;
}

.word-definition {
  background: rgba(255, 255, 255, 0.15);
  border-radius: 8px;
  padding: 12px;
}

.word-definition p {
  margin: 0;
  font-size: 14px;
  line-height: 1.6;
  text-align: center;
  opacity: 0.95;
}

.prompt-section {
  display: flex;
  gap: 12px;
  padding: 16px;
  background: #f7f8fa;
  border-radius: 12px;
  margin-bottom: 20px;
}

.prompt-icon {
  font-size: 24px;
  flex-shrink: 0;
}

.prompt-content {
  flex: 1;
}

.prompt-content p {
  margin: 0;
  font-size: 15px;
  color: #323233;
  line-height: 1.6;
}

.answer-area {
  margin-bottom: 16px;
}

.answer-area :deep(.van-field) {
  background: #f7f8fa;
  border-radius: 12px;
}

.tips-section {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px;
  background: #fff7e6;
  border-radius: 8px;
}

.tip-item {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: #ff976a;
}

.evaluation-section {
  margin-top: 20px;
  padding: 16px;
  background: #f7f8fa;
  border-radius: 12px;
}

.evaluation-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}

.evaluation-header .label {
  font-size: 15px;
  font-weight: 600;
  color: #323233;
}

.evaluation-header .score {
  font-size: 14px;
  font-weight: 600;
  padding: 4px 12px;
  border-radius: 12px;
}

.evaluation-header .score.pass {
  background: #e8f7e8;
  color: #07c160;
}

.evaluation-header .score.fail {
  background: #fff0f0;
  color: #ee0a24;
}

.evaluation-content {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.eval-score {
  display: flex;
  align-items: center;
  gap: 8px;
}

.score-label {
  font-size: 13px;
  color: #969799;
}

.score-value {
  font-size: 18px;
  font-weight: 600;
  color: #667eea;
}

.eval-feedback {
  padding: 12px;
  background: white;
  border-radius: 8px;
}

.eval-feedback p {
  margin: 0;
  font-size: 14px;
  color: #646566;
  line-height: 1.6;
}

.eval-suggestion {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 12px;
  background: #e6f7ff;
  border-radius: 8px;
  font-size: 13px;
  color: #1989fa;
}

.simple-feedback {
  padding: 12px;
  background: white;
  border-radius: 8px;
}

.simple-feedback p {
  margin: 0;
  font-size: 14px;
  color: #646566;
  line-height: 1.6;
}
</style>
