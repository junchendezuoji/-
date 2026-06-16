<template>
  <view class="debug-container">
    <view class="title">网络诊断工具</view>
    
    <view class="section">
      <text class="section-title">当前配置</text>
      <view class="info-item">
        <text>BaseURL: {{ baseURL }}</text>
      </view>
      <view class="info-item">
        <text>Platform: {{ platform }}</text>
      </view>
    </view>

    <view class="section">
      <text class="section-title">测试请求</text>
      <button @click="checkNetwork" class="test-btn">检查网络状态</button>
      <button @click="testGet" class="test-btn">测试 GET</button>
      <button @click="testPost" class="test-btn">测试 POST</button>
    </view>

    <view class="section">
      <text class="section-title">请求日志</text>
      <scroll-view class="log-container" scroll-y>
        <view v-for="(log, index) in logs" :key="index" class="log-item">
          <text>{{ log }}</text>
        </view>
      </scroll-view>
    </view>

    <view class="section">
      <button @click="clearLogs" class="clear-btn">清空日志</button>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { baseURL } from '@/config';

const platform = ref('');
const logs = ref<string[]>([]);

const addLog = (message: string) => {
  const timestamp = new Date().toLocaleTimeString();
  logs.value.unshift(`[${timestamp}] ${message}`);
  console.log(message);
};

onMounted(() => {
  const systemInfo = uni.getSystemInfoSync();
  platform.value = systemInfo.platform;
  addLog(`平台: ${systemInfo.platform}`);
  addLog(`系统: ${systemInfo.system}`);
  addLog(`baseURL: ${baseURL}`);
  
  uni.getNetworkType({
    success: (res) => {
      addLog(`网络: ${res.networkType}`);
    }
  });
});

const checkNetwork = () => {
  addLog('=== 检查网络 ===');
  uni.getNetworkType({
    success: (res) => {
      addLog(`网络类型: ${res.networkType}`);
    }
  });
};

const testGet = () => {
  addLog('开始 GET 请求...');
  uni.request({
    url: `${baseURL}/api/report/trend`,
    method: 'GET',
    data: { userId: 'test', months: 6 },
    header: { 'Content-Type': 'application/json' },
    success: (res) => {
      addLog(`✅ GET成功: ${res.statusCode}`);
      addLog(`数据: ${JSON.stringify(res.data).substring(0, 50)}...`);
    },
    fail: (err: any) => {
      addLog(`❌ GET失败`);
      addLog(`错误: ${err.errMsg || '无'}`);
      addLog(`详情: ${JSON.stringify(err)}`);
    }
  });
};

const testPost = () => {
  addLog('开始 POST 请求...');
  uni.request({
    url: `${baseURL}/api/auth/wxLogin`,
    method: 'POST',
    data: { code: 'test_debug' },
    header: { 'Content-Type': 'application/json' },
    success: (res) => {
      addLog(`✅ POST成功: ${res.statusCode}`);
      addLog(`数据: ${JSON.stringify(res.data)}`);
    },
    fail: (err: any) => {
      addLog(`❌ POST失败`);
      addLog(`错误: ${err.errMsg || '无'}`);
      addLog(`errno: ${err.errno || '无'}`);
      addLog(`详情: ${JSON.stringify(err)}`);
      
      if (err.errMsg) {
        if (err.errMsg.includes('域名')) {
          addLog('⚠️ 域名白名单问题');
        }
        if (err.errMsg.includes('SSL') || err.errMsg.includes('certificate')) {
          addLog('⚠️ SSL证书问题');
        }
        if (err.errMsg.includes('timeout')) {
          addLog('⚠️ 请求超时');
        }
      }
    }
  });
};

const clearLogs = () => {
  logs.value = [];
  addLog('日志已清空');
};
</script>

<style lang="scss" scoped>
.debug-container {
  padding: 20rpx;
  background: #f5f5f5;
  min-height: 100vh;
}

.title {
  font-size: 36rpx;
  font-weight: bold;
  margin-bottom: 30rpx;
  text-align: center;
  color: #333;
}

.section {
  background: white;
  border-radius: 16rpx;
  padding: 30rpx;
  margin-bottom: 20rpx;
}

.section-title {
  font-size: 32rpx;
  font-weight: bold;
  margin-bottom: 20rpx;
  color: #333;
  display: block;
}

.info-item {
  padding: 10rpx 0;
  font-size: 28rpx;
  color: #666;
}

.test-btn {
  margin: 10rpx 0;
  background: #07c160;
  color: white;
  border-radius: 8rpx;
}

.clear-btn {
  background: #ff3b30;
  color: white;
  border-radius: 8rpx;
}

.log-container {
  max-height: 600rpx;
  background: #1e1e1e;
  padding: 20rpx;
  border-radius: 8rpx;
}

.log-item {
  font-size: 24rpx;
  color: #e0e0e0;
  font-family: monospace;
  margin-bottom: 10rpx;
  word-break: break-all;
}
</style>
