<template>
  <view class="container">
    <!-- 聊天消息列表 -->
    <scroll-view
      class="chat-messages"
      scroll-y
      :scroll-into-view="scrollIntoView"
      scroll-with-animation
    >
      <view
        v-for="(msg, index) in messages"
        :key="index"
        :id="'msg-' + index"
        class="message-item"
      >
        <view v-if="msg.role === 'user'" class="message user-message">
          <view class="message-content">
            <text class="message-text">{{ msg.content }}</text>
          </view>
          <view class="message-avatar">
            <text class="avatar-text">我</text>
          </view>
        </view>

        <view v-else class="message ai-message">
          <view class="message-avatar ai-avatar">
            <text class="avatar-text">🤖</text>
          </view>
          <view class="message-content">
            <text class="message-text">{{ msg.content }}</text>
            <view v-if="msg.report" class="health-report">
              <view class="report-title">📊 健康分析报告</view>
              <view class="report-section">
                <text class="section-label">综合评估：</text>
                <text class="section-content">{{ msg.report.overall }}</text>
              </view>
              <view v-if="msg.report.details" class="report-section">
                <text class="section-label">详细分析：</text>
                <view
                  v-for="(detail, key) in msg.report.details"
                  :key="key"
                  class="detail-item"
                >
                  <text class="detail-key">{{ key }}:</text>
                  <text class="detail-value">{{ detail }}</text>
                </view>
              </view>
              <view
                v-if="msg.report.suggestions && msg.report.suggestions.length"
                class="report-section"
              >
                <text class="section-label">健康建议：</text>
                <view
                  v-for="(suggestion, idx) in msg.report.suggestions"
                  :key="idx"
                  class="suggestion-item"
                >
                  <text class="suggestion-text"
                    >{{ idx + 1 }}. {{ suggestion }}</text
                  >
                </view>
              </view>
            </view>
          </view>
        </view>
      </view>

      <!-- 加载状态 -->
      <view v-if="isLoading" class="loading-message">
        <view class="loading-dots">
          <text class="dot"></text>
          <text class="dot"></text>
          <text class="dot"></text>
        </view>
        <text class="loading-text">AI正在思考...</text>
      </view>
    </scroll-view>

    <!-- 快捷操作 -->
    <view class="quick-actions">
      <scroll-view class="actions-scroll" scroll-x>
        <view
          v-for="action in quickActions"
          :key="action.text"
          class="action-btn"
          @click="sendQuickAction(action.text)"
        >
          <text class="action-icon">{{ action.icon }}</text>
          <text class="action-text">{{ action.text }}</text>
        </view>
      </scroll-view>
    </view>

    <!-- 输入框 -->
    <view class="input-area">
      <input
        class="input-box"
        v-model="inputText"
        placeholder="输入您的问题..."
        :disabled="isLoading"
        @confirm="sendMessage"
      />
      <view
        class="send-btn"
        :class="{ disabled: !inputText.trim() || isLoading }"
        @click="sendMessage"
      >
        <text class="send-icon">📤</text>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed, nextTick } from "vue";
import { onLoad } from "@dcloudio/uni-app";
import { useHealthStore } from "@/store/health";
import { useConfigStore } from "@/store/config";
// import { aiChatService } from '@/services/ai-chat'

const healthStore = useHealthStore();
const configStore = useConfigStore();

interface Message {
  role: "user" | "assistant";
  content: string;
  report?: any;
}

const messages = ref<Message[]>([
  {
    role: "assistant",
    content:
      "🚧 AI健康助手功能正在开发中，敬请期待！\n\n即将支持的功能：\n• 智能分析健康数据\n• 生成个性化健康报告\n• 提供专业健康建议\n• 趋势预测与预警",
  },
]);

const inputText = ref("");
const isLoading = ref(false);
const scrollIntoView = ref("");

const quickActions = [
  { icon: "📊", text: "分析最新数据" },
  { icon: "📈", text: "生成趋势报告" },
  { icon: "💊", text: "用药建议" },
  { icon: "🍎", text: "饮食建议" },
  { icon: "🏃", text: "运动建议" },
  { icon: "😴", text: "作息建议" },
];

onLoad(() => {
  console.log("AI Chat 页面加载");
});

// 发送消息
const sendMessage = async () => {
  const text = inputText.value.trim();
  if (!text || isLoading.value) return;

  // 添加用户消息
  messages.value.push({
    role: "user",
    content: text,
  });

  inputText.value = "";

  await nextTick();
  scrollToBottom();

  // 功能开发中提示
  messages.value.push({
    role: "assistant",
    content:
      "🚧 该功能正在开发中，敬请期待！我们正在努力为您提供更智能的健康分析服务。",
  });

  await nextTick();
  scrollToBottom();
};

// 发送快捷操作
const sendQuickAction = (text: string) => {
  inputText.value = text;
  sendMessage();
};

// 滚动到底部
const scrollToBottom = () => {
  const lastIndex = messages.value.length - 1;
  scrollIntoView.value = "msg-" + lastIndex;
};
</script>

<style lang="scss" scoped>
.container {
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: #f5f7fa;
}

.chat-messages {
  flex: 1;
  padding: 20rpx;
  overflow-y: auto;
}

.message-item {
  margin-bottom: 30rpx;
}

.message {
  display: flex;
  align-items: flex-end;
  gap: 20rpx;
}

.user-message {
  flex-direction: row-reverse;

  .message-content {
    background: #07c160;
    color: white;
  }
}

.ai-message {
  flex-direction: row;

  .message-content {
    background: white;
    color: #333;
  }
}

.message-avatar {
  width: 70rpx;
  height: 70rpx;
  border-radius: 50%;
  background: #07c160;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;

  &.ai-avatar {
    background: #576b95;
  }

  .avatar-text {
    color: white;
    font-size: 28rpx;
    font-weight: bold;
  }
}

.message-content {
  max-width: 500rpx;
  padding: 20rpx 24rpx;
  border-radius: 16rpx;
  box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.08);
}

.message-text {
  font-size: 28rpx;
  line-height: 1.6;
  word-wrap: break-word;
}

.health-report {
  margin-top: 20rpx;
  padding: 20rpx;
  background: #f8f9fa;
  border-radius: 12rpx;
  border-left: 6rpx solid #07c160;
}

.report-title {
  font-size: 30rpx;
  font-weight: bold;
  color: #333;
  margin-bottom: 16rpx;
}

.report-section {
  margin-bottom: 16rpx;

  &:last-child {
    margin-bottom: 0;
  }
}

.section-label {
  font-size: 26rpx;
  color: #666;
  font-weight: bold;
  display: block;
  margin-bottom: 8rpx;
}

.section-content {
  font-size: 26rpx;
  color: #333;
  line-height: 1.6;
}

.detail-item {
  margin-bottom: 8rpx;
  padding-left: 20rpx;
}

.detail-key {
  font-size: 24rpx;
  color: #666;
  margin-right: 8rpx;
}

.detail-value {
  font-size: 24rpx;
  color: #333;
}

.suggestion-item {
  margin-bottom: 12rpx;
  padding-left: 8rpx;

  &:last-child {
    margin-bottom: 0;
  }
}

.suggestion-text {
  font-size: 26rpx;
  color: #333;
  line-height: 1.6;
}

.loading-message {
  display: flex;
  align-items: center;
  gap: 16rpx;
  padding: 20rpx;
}

.loading-dots {
  display: flex;
  gap: 8rpx;

  .dot {
    width: 12rpx;
    height: 12rpx;
    border-radius: 50%;
    background: #07c160;
    animation: loading 1.4s infinite ease-in-out both;

    &:nth-child(1) {
      animation-delay: -0.32s;
    }

    &:nth-child(2) {
      animation-delay: -0.16s;
    }
  }
}

@keyframes loading {
  0%,
  80%,
  100% {
    opacity: 0.3;
    transform: scale(0.8);
  }
  40% {
    opacity: 1;
    transform: scale(1);
  }
}

.loading-text {
  font-size: 26rpx;
  color: #999;
}

.quick-actions {
  padding: 20rpx;
  background: white;
  border-top: 1rpx solid #eee;
}

.actions-scroll {
  white-space: nowrap;
}

.action-btn {
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  gap: 8rpx;
  padding: 16rpx 24rpx;
  margin-right: 16rpx;
  background: #f5f7fa;
  border-radius: 12rpx;

  &:active {
    background: #e8eaed;
  }
}

.action-icon {
  font-size: 36rpx;
}

.action-text {
  font-size: 22rpx;
  color: #666;
}

.input-area {
  display: flex;
  align-items: center;
  gap: 16rpx;
  padding: 20rpx;
  background: white;
  border-top: 1rpx solid #eee;
}

.input-box {
  flex: 1;
  height: 72rpx;
  padding: 0 24rpx;
  background: #f5f7fa;
  border-radius: 36rpx;
  font-size: 28rpx;
}

.send-btn {
  width: 72rpx;
  height: 72rpx;
  border-radius: 50%;
  background: #07c160;
  display: flex;
  align-items: center;
  justify-content: center;

  &.disabled {
    background: #d0d0d0;
    opacity: 0.6;
  }

  &:active:not(.disabled) {
    background: #06ad56;
  }
}

.send-icon {
  font-size: 32rpx;
}
</style>
