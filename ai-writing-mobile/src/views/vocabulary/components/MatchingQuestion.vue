<template>
  <div class="matching-question">
    <div class="question-header">
      <van-tag type="success" size="medium">词义匹配</van-tag>
    </div>

    <!-- 题目词汇 -->
    <div class="word-display">
      <h2 class="word">{{ question.word }}</h2>
      <div v-if="question.pronunciation" class="pronunciation">
        <van-icon name="volume-o" @click="playPronunciation" />
        {{ question.pronunciation }}
      </div>
    </div>

    <!-- 提示文字 -->
    <div class="prompt-text">请选择正确的释义</div>

    <!-- 选项列表 -->
    <div class="options-list">
      <div
        v-for="(option, index) in question.options"
        :key="option.id"
        :class="[
          'option-item',
          { 'selected': selectedOption === option.id },
          { 'correct': showAnswer && option.isCorrect },
          { 'wrong': showAnswer && selectedOption === option.id && !option.isCorrect },
          { 'disabled': showAnswer }
        ]"
        @click="selectOption(option.id)"
      >
        <div class="option-index">{{ getOptionLabel(index) }}</div>
        <div class="option-text">{{ option.text }}</div>
        <div v-if="showAnswer && option.isCorrect" class="option-icon correct">
          <van-icon name="success" />
        </div>
        <div v-else-if="showAnswer && selectedOption === option.id && !option.isCorrect" class="option-icon wrong">
          <van-icon name="cross" />
        </div>
      </div>
    </div>

    <!-- 答案解析 -->
    <div v-if="showAnswer" class="answer-explanation">
      <div class="explanation-header">
        <van-icon name="info-o" />
        <span>答案解析</span>
      </div>
      <div class="explanation-content">
        <p><strong>{{ question.word }}</strong>：{{ question.correctAnswer }}</p>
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

const selectedOption = ref(null)

// 监听题目变化，重置选择
watch(() => props.question.id, () => {
  selectedOption.value = props.question.userAnswer || null
})

// 选择选项
const selectOption = (optionId) => {
  if (props.showAnswer) return
  
  selectedOption.value = optionId
  emit('answer', optionId)
}

// 获取选项标签
const getOptionLabel = (index) => {
  return String.fromCharCode(65 + index) // A, B, C, D...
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
.matching-question {
  background: white;
  border-radius: 16px;
  padding: 20px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
}

.question-header {
  margin-bottom: 20px;
}

.word-display {
  text-align: center;
  padding: 24px 0;
  margin-bottom: 16px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 12px;
  color: white;
}

.word {
  font-size: 28px;
  font-weight: 600;
  margin: 0 0 8px 0;
}

.pronunciation {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  font-size: 14px;
  opacity: 0.9;
  cursor: pointer;
}

.prompt-text {
  font-size: 14px;
  color: #969799;
  margin-bottom: 16px;
}

.options-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.option-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px;
  background: #f7f8fa;
  border-radius: 12px;
  border: 2px solid transparent;
  transition: all 0.3s ease;
  cursor: pointer;
}

.option-item:active:not(.disabled) {
  transform: scale(0.98);
}

.option-item.selected {
  border-color: #667eea;
  background: #f0f3ff;
}

.option-item.correct {
  border-color: #07c160;
  background: #e8f7e8;
}

.option-item.wrong {
  border-color: #ee0a24;
  background: #fff0f0;
}

.option-item.disabled {
  cursor: default;
}

.option-index {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: #e8e8e8;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  font-weight: 600;
  color: #646566;
  flex-shrink: 0;
}

.option-item.selected .option-index {
  background: #667eea;
  color: white;
}

.option-item.correct .option-index {
  background: #07c160;
  color: white;
}

.option-item.wrong .option-index {
  background: #ee0a24;
  color: white;
}

.option-text {
  flex: 1;
  font-size: 15px;
  color: #323233;
  line-height: 1.5;
}

.option-icon {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
}

.option-icon.correct {
  background: #07c160;
  color: white;
}

.option-icon.wrong {
  background: #ee0a24;
  color: white;
}

.answer-explanation {
  margin-top: 20px;
  padding: 16px;
  background: #f7f8fa;
  border-radius: 12px;
}

.explanation-header {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  color: #1989fa;
  margin-bottom: 12px;
}

.explanation-content {
  font-size: 14px;
  color: #646566;
  line-height: 1.6;
}

.explanation-content p {
  margin: 0;
}

.explanation-content strong {
  color: #323233;
}
</style>
