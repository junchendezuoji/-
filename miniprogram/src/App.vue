<script setup lang="ts">
import { onLaunch, onShow, onHide } from "@dcloudio/uni-app";
import { useUserStore } from "@/store/user";
import { useHealthStore } from "@/store/health";
import { useConfigStore } from "@/store/config";

onLaunch(() => {
  console.log("App Launch");
  
  // 初始化配置状态
  const configStore = useConfigStore();
  configStore.loadFromStorage();
  
  // 初始化用户状态
  const userStore = useUserStore();
  userStore.checkLoginStatus();
  
  // 初始化健康数据
  const healthStore = useHealthStore();
  if (healthStore.records.length === 0) {
    console.log("App 启动时初始化健康数据");
    // healthStore.initMockData();
  }
  
  // 不再强制跳转登录页，让用户先体验功能
  // 已登录用户会自动保持登录状态
  // 未登录用户可以先浏览功能，需要时再主动登录
});

onShow(() => {
  console.log("App Show");
});

onHide(() => {
  console.log("App Hide");
});
</script>

<style lang="scss">
// 引入uni-ui样式
/* uni-ui样式已在main.ts中导入 */

// 全局样式变量
:root {
  --primary-color: #07c160;
  --secondary-color: #1aad19;
  --text-color: #333333;
  --text-color-light: #666666;
  --text-color-lighter: #999999;
  --border-color: #eeeeee;
  --background-color: #f8f8f8;
  --card-background: #ffffff;
  --success-color: #07c160;
  --warning-color: #ff9500;
  --error-color: #ff3b30;
}

// 全局通用样式
page {
  background-color: var(--background-color);
  font-family: -apple-system, BlinkMacSystemFont, "Helvetica Neue", Helvetica, sans-serif;
}

.container {
  padding: 20rpx;
  min-height: 100vh;
}

.card {
  background-color: var(--card-background);
  border-radius: 16rpx;
  box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.06);
  overflow: hidden;
}

.section-title {
  font-size: 32rpx;
  font-weight: 600;
  color: var(--text-color);
  margin-bottom: 24rpx;
}

.flex {
  display: flex;
}

.flex-1 {
  flex: 1;
}

.justify-between {
  justify-content: space-between;
}

.justify-center {
  justify-content: center;
}

.align-center {
  align-items: center;
}

.text-center {
  text-align: center;
}

.mb-16 {
  margin-bottom: 16rpx;
}

.mb-24 {
  margin-bottom: 24rpx;
}

.mb-32 {
  margin-bottom: 32rpx;
}

.p-24 {
  padding: 24rpx;
}

.p-32 {
  padding: 32rpx;
}
</style>
