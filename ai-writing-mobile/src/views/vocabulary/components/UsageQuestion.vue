<template>
  <div class="usage-question">
    <div class="question-header">
      <van-tag type="warning" size="medium">用法练习</van-tag>
      <span class="mode-tag">{{ getModeText(question.mode) }}</span>
    </div>

    <!-- 填空题 -->
    <template v-if="question.mode === 'fill'">
      <div class="fill-section">
        <div v-if="question.context" class="context-text">
          {{ question.context }}
        </div>
        <div class="sentence-box">
          <p class="sentence" v-html="formatSentence(question.sentence)"></p>
        </div>
        <div class="hint-text">
          <van-icon name="info-o" />
          <span>{{ question.definition }}</span>
        </div>
        <van-field
          v-model="userAnswer"
          type="text"
          placeholder="填入合适的词汇"
          :readonly="showAnswer"
          :class="{ 'correct': showAnswer && question.isCorrect, 'wrong': showAnswer && !question.isCorrect }"
          @update:model-value="onInput"
        />
      </div>
    </template>

    <!-- 造句题 -->
    <template v-else-if="question.mode === 'compose'">
      <div class="compose-section">
        <div class="target-word">
          <span class="label">目标词汇</span>
          <span class="word">{{ question.word }}</span>
        </div>
        <div class="word-info">
          <p class="definition">{{ question.definition }}</p>
        </div>
        <div class="prompt-text">{{ question.prompt }}</div>
        <van-field
          v-model="userAnswer"
          type="textarea"
          placeholder="请在此输入你的句子..."
          :autosize="{ minHeight: 80, maxHeight: 150 }"
          :readonly="showAnswer"
          maxlength="100"
          show-word-limit
          @update:model-value="onInput"
        />
        <div v-if="question.hint && !showAnswer" class="hint-section">
          <van-icon name="info-o" />
          <span>{{ question.hint }}</span>
        </div>
      </div>
    </template>

    <!-- 改错题 -->
    <template v-else-if="question.mode === 'correct'">
      <div class="correct-section">
        <div class="error-info">
          <span class="error-type">{{ question.errorType }}</span>
        </div>
        <div class="wrong-sentence-box">
          <p class="wrong-sentence">{{ question.wrongSentence }}</p>
        </div>
        <div class="prompt-text">请修改上面句子中的错误</div>
        <van-field
          v-model="userAnswer"
          type="textarea"
          placeholder="输入修改后的句子..."
          :autosize="{ minHeight: 60, maxHeight: 120 }"
          :readonly="showAnswer"
          @update:model-value="onInput"
        />
      </div>
    </template>

    <!-- 答案展示 -->
    <div v-if="showAnswer" class="answer-display">
      <div class="answer-header">
        <van-icon :name="question.isCorrect ? 'checked' : 'clear'" :color="question.isCorrect ? '#07c160' : '#ee0a24'" />
        <span>{{ question.isCorrect ? '回答正确' : '参考答案' }}</span>
      </div>
      <div v-if="question.mode === 'fill'" class="answer-content">
        <p>正确答案：<strong>{{ question.correctAnswer }}</strong></p>
      </div>
      <div v-else-if="question.mode === 'correct'" class="answer-content">
        <p>正确句子：{{ question.correctAnswer }}</p>
        <p class="explanation">{{ question.explanation }}</p>
      </div>
      <div v-else-if="question.mode === 'compose' && question.aiEvaluation" class="answer-content">
        <p>评分：{{ question.aiEvaluation.score }}分</p>
        <p>{{ question.aiEvaluation.feedback }}</p>
        <div v-if="question.aiEvaluation.suggestions && question.aiEvaluation.suggestions.length" class="suggestions">
          <p>建议：</p>
          <ul>
            <li v-for="(suggestion, index) in question.aiEvaluation.suggestions" :key="index">
              {{ suggestion }}
            </li>
          </ul>
        </div>
        <div v-if="question.aiEvaluation.highlights && question.aiEvaluation.highlights.length" class="highlights">
          <p>做得好的地方：</p>
          <ul>
            <li v-for="(highlight, index) in question.aiEvaluation.highlights" :key="index">
              {{ highlight }}
            </li>
          </ul>
        </div>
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

// 获取模式文本
const getModeText = (mode) => {
  const texts = {
    fill: '填空',
    compose: '造句',
    correct: '改错'
  }
  return texts[mode] || ''
}

// 格式化句子，高亮空格
const formatSentence = (sentence) => {
  if (!sentence) return ''
  return sentence.replace(/____/g, '<span class="blank">____</span>')
}
</script>

<style scoped>
.usage-question {
  background: white;
  border-radius: 16px;
  padding: 20px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
}

.question-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 20px;
}

.mode-tag {
  font-size: 12px;
  color: #969799;
  padding: 2px 8px;
  background: #f2f3f5;
  border-radius: 10px;
}

/* 填空题样式 */
.fill-section {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.context-text {
  font-size: 13px;
  color: #969799;
  padding: 12px;
  background: #f7f8fa;
  border-radius: 8px;
}

.sentence-box {
  padding: 20px;
  background: linear-gradient(135deg, #f5f7fa 0%, #e4e8ec 100%);
  border-radius: 12px;
}

.sentence {
  font-size: 17px;
  color: #323233;
  line-height: 1.8;
  margin: 0;
  text-align: center;
}

.sentence :deep(.blank) {
  color: #667eea;
  font-weight: 600;
  border-bottom: 2px solid #667eea;
  padding: 0 4px;
}

.hint-text {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  font-size: 13px;
  color: #969799;
  padding: 12px;
  background: #f7f8fa;
  border-radius: 8px;
}

/* 造句题样式 */
.compose-section {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.target-word {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 12px;
  color: white;
}

.target-word .label {
  font-size: 13px;
  opacity: 0.9;
}

.target-word .word {
  font-size: 20px;
  font-weight: 600;
}

.word-info {
  padding: 12px;
  background: #f7f8fa;
  border-radius: 8px;
}

.word-info .definition {
  font-size: 14px;
  color: #646566;
  margin: 0;
  line-height: 1.5;
}

.prompt-text {
  font-size: 14px;
  color: #323233;
  font-weight: 500;
}

.hint-section {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px;
  background: #fff7e6;
  border-radius: 8px;
  font-size: 13px;
  color: #ff976a;
}

/* 改错题样式 */
.correct-section {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.error-info {
  display: flex;
  align-items: center;
  gap: 8px;
}

.error-type {
  font-size: 13px;
  color: #ee0a24;
  padding: 4px 12px;
  background: #fff0f0;
  border-radius: 12px;
}

.wrong-sentence-box {
  padding: 20px;
  background: #fff0f0;
  border-radius: 12px;
  border-left: 4px solid #ee0a24;
}

.wrong-sentence {
  font-size: 16px;
  color: #323233;
  line-height: 1.6;
  margin: 0;
}

/* 输入框样式 */
:deep(.van-field) {
  background: #f7f8fa;
  border-radius: 12px;
}

:deep(.van-field.correct) {
  background: #e8f7e8;
}

:deep(.van-field.wrong) {
  background: #fff0f0;
}

/* 答案展示 */
.answer-display {
  margin-top: 20px;
  padding: 16px;
  background: #f7f8fa;
  border-radius: 12px;
}

.answer-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
  font-size: 15px;
  font-weight: 600;
  color: #323233;
}

.answer-content {
  font-size: 14px;
  color: #646566;
  line-height: 1.6;
}

.answer-content p {
  margin: 0 0 8px 0;
}

.answer-content p:last-child {
  margin-bottom: 0;
}

.answer-content strong {
  color: #07c160;
}

.answer-content .explanation {
  padding: 12px;
  background: white;
  border-radius: 8px;
  margin-top: 8px;
}

.answer-content .suggestion {
  color: #1989fa;
  font-style: italic;
}
</style>
