<template>
  <div class="spelling-question">
    <div class="question-header">
      <van-tag type="primary" size="medium">拼写练习</van-tag>
      <span v-if="question.difficulty" class="difficulty-tag">
        {{ getDifficultyText(question.difficulty) }}
      </span>
    </div>

    <!-- 题目内容 -->
    <div class="question-content">
      <div v-if="question.mode === 'definition'" class="prompt-section">
        <h3>请根据释义写出词汇</h3>
        <div class="definition-box">
          <p class="definition">{{ question.definition }}</p>
        </div>
      </div>

      <div v-else-if="question.mode === 'example'" class="prompt-section">
        <h3>请根据例句填写词汇</h3>
        <div class="example-box">
          <p class="example">{{ question.example?.replace(question.word, '____') }}</p>
        </div>
      </div>

      <!-- 提示信息 -->
      <div v-if="question.hint && !showAnswer" class="hint-section">
        <van-icon name="info-o" />
        <span>提示：{{ question.hint }}</span>
      </div>
    </div>

    <!-- 输入区域 -->
    <div class="input-section">
      <van-field
        v-model="userAnswer"
        type="text"
        placeholder="输入你的答案"
        :readonly="showAnswer"
        :class="{ 'correct': showAnswer && question.isCorrect, 'wrong': showAnswer && !question.isCorrect }"
        @update:model-value="onInput"
      >
        <template #button>
          <van-button 
            v-if="!showAnswer && userAnswer" 
            size="small" 
            type="default" 
            @click="clearInput"
          >
            清除
          </van-button>
        </template>
      </van-field>
    </div>

    <!-- 正确答案展示 -->
    <div v-if="showAnswer" class="answer-section">
      <div class="answer-header">
        <span class="label">正确答案</span>
        <span class="word">{{ question.word }}</span>
      </div>
      <div v-if="question.pronunciation" class="pronunciation">
        <van-icon name="volume-o" @click="playPronunciation" />
        {{ question.pronunciation }}
      </div>
      <div class="full-definition">
        <p>{{ question.definition }}</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'
import { Capacitor } from '@capacitor/core'
import { showToast } from 'vant'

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

// 清除输入
const clearInput = () => {
  userAnswer.value = ''
  emit('answer', '')
}

// 获取难度文本
const getDifficultyText = (difficulty) => {
  const texts = {
    easy: '简单',
    medium: '中等',
    hard: '困难'
  }
  return texts[difficulty] || ''
}

// 朗读发音
const playPronunciation = async () => {
  const pronunciation = props.question.pronunciation
  if (!pronunciation) return

  try {
    if (Capacitor.isNativePlatform()) {
      const { TextToSpeech } = await import('@capacitor-community/text-to-speech')
      await TextToSpeech.speak({
        text: pronunciation,
        lang: 'zh-CN',
        rate: 0.8,
        pitch: 1.0
      })
    } else if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel()
      const utterance = new SpeechSynthesisUtterance(pronunciation)
      utterance.lang = 'zh-CN'
      utterance.rate = 0.8
      window.speechSynthesis.speak(utterance)
    }
  } catch (error) {
    showToast('朗读失败')
  }
}
</script>

<style scoped>
.spelling-question {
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

.difficulty-tag {
  font-size: 12px;
  color: #969799;
  padding: 2px 8px;
  background: #f2f3f5;
  border-radius: 10px;
}

.question-content {
  margin-bottom: 24px;
}

.prompt-section h3 {
  font-size: 14px;
  color: #646566;
  margin: 0 0 12px 0;
  font-weight: normal;
}

.definition-box,
.example-box {
  background: linear-gradient(135deg, #f5f7fa 0%, #e4e8ec 100%);
  border-radius: 12px;
  padding: 20px;
  margin-bottom: 16px;
}

.definition,
.example {
  font-size: 18px;
  color: #323233;
  line-height: 1.6;
  margin: 0;
  text-align: center;
}

.hint-section {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 16px;
  background: #fff7e6;
  border-radius: 8px;
  font-size: 14px;
  color: #ff976a;
}

.input-section {
  margin-bottom: 20px;
}

.input-section :deep(.van-field) {
  background: #f7f8fa;
  border-radius: 12px;
  font-size: 18px;
}

.input-section :deep(.van-field__control) {
  text-align: center;
  font-weight: 500;
}

.input-section :deep(.van-field.correct) {
  background: #e8f7e8;
}

.input-section :deep(.van-field.wrong) {
  background: #fff0f0;
}

.answer-section {
  background: #f7f8fa;
  border-radius: 12px;
  padding: 16px;
}

.answer-header {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 8px;
}

.answer-header .label {
  font-size: 13px;
  color: #969799;
}

.answer-header .word {
  font-size: 20px;
  font-weight: 600;
  color: #323233;
}

.pronunciation {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  color: #1989fa;
  margin-bottom: 12px;
  cursor: pointer;
}

.full-definition {
  font-size: 14px;
  color: #646566;
  line-height: 1.6;
}

.full-definition p {
  margin: 0;
}
</style>
