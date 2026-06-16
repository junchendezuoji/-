<template>
  <view class="login-container">
    <!-- 顶部装饰 -->
    <view class="header-decoration">
      <view class="decoration-circle circle-1"></view>
      <view class="decoration-circle circle-2"></view>
      <view class="decoration-circle circle-3"></view>
    </view>

    <!-- Logo和标题 -->
    <view class="logo-section">
      <view class="logo">🏥</view>
      <text class="app-title">健康数据监测</text>
      <text class="app-subtitle">专业的甲状腺健康管理工具</text>
    </view>

    <!-- 登录表单 -->
    <view class="login-form">
      <!-- 协议勾选区域 -->
      <view class="agreement-section">
        <view class="agreement-checkbox" @click="toggleAgreement">
          <view class="checkbox" :class="{ checked: agreedToPolicy }">
            <text v-if="agreedToPolicy" class="check-icon">✓</text>
          </view>
          <view class="agreement-text">
            <text>我已阅读并同意</text>
            <text class="link" @click.stop="viewServiceAgreement">《用户服务协议》</text>
            <text>和</text>
            <text class="link" @click.stop="viewPrivacyPolicy">《隐私政策》</text>
          </view>
        </view>
      </view>

      <!-- 微信一键登录按钮 -->
      <button 
        class="login-btn wx-login" 
        @click="handleWxLogin"
        :loading="loading"
        :disabled="loading || !agreedToPolicy"
      >
        <text class="btn-icon">💬</text>
        <text>{{ loading ? '登录中...' : '微信一键登录' }}</text>
      </button>

      <!-- 手机号授权按钮 -->
      <button 
        v-if="showPhoneAuth"
        class="login-btn phone-login" 
        open-type="getPhoneNumber"
        @getphonenumber="handleGetPhoneNumber"
        :loading="phoneLoading"
        :disabled="phoneLoading"
      >
        <text class="btn-icon">📱</text>
        <text>{{ phoneLoading ? '获取中...' : '授权手机号' }}</text>
      </button>

      <!-- 返回首页体验 -->
      <view class="skip-login" @click="backToHome">
        <text>返回首页，先体验功能</text>
      </view>
    </view>

    <!-- 用户信息授权弹窗 -->
    <view v-if="showUserInfoPopup" class="popup-mask" @click="skipUserInfo">
      <view class="popup-content" @click.stop>
        <view class="popup-title">完善个人信息</view>
        <view class="popup-desc">为了提供更好的服务，需要获取您的头像和昵称</view>
        
        <button 
          class="popup-btn primary" 
          @click="handleGetUserInfo"
          :loading="userInfoLoading"
        >
          {{ userInfoLoading ? '授权中...' : '授权头像昵称' }}
        </button>
        
        <button class="popup-btn secondary" @click="skipUserInfo">
          暂时跳过
        </button>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useUserStore } from '@/store/user';

const userStore = useUserStore();

// 状态管理
const loading = ref(false);
const phoneLoading = ref(false);
const userInfoLoading = ref(false);
const showPhoneAuth = ref(false);
const showUserInfoPopup = ref(false);
const agreedToPolicy = ref(false); // 是否同意协议，默认false

// 切换协议同意状态
const toggleAgreement = () => {
  agreedToPolicy.value = !agreedToPolicy.value;
};

// 查看用户服务协议
const viewServiceAgreement = () => {
  uni.navigateTo({
    url: '/pages/agreement/service-agreement'
  });
};

// 查看隐私政策
const viewPrivacyPolicy = () => {
  uni.navigateTo({
    url: '/pages/agreement/privacy-policy'
  });
};

// 返回首页
const backToHome = () => {
  uni.switchTab({
    url: '/pages/index/index'
  });
};

// 微信一键登录
const handleWxLogin = async () => {
  // 检查是否同意协议
  if (!agreedToPolicy.value) {
    uni.showToast({
      title: '请先阅读并同意协议',
      icon: 'none'
    });
    return;
  }

  loading.value = true;
  try {
    const result = await userStore.login();
    if (result.success) {
      uni.showToast({
        title: '登录成功',
        icon: 'success'
      });
      
      // 登录成功后显示手机号授权
      showPhoneAuth.value = true;
      
      // 弹出用户信息授权
      setTimeout(() => {
        showUserInfoPopup.value = true;
      }, 500);
    } else {
      throw new Error('登录失败');
    }
  } catch (error) {
    console.error('微信登录失败:', error);
    uni.showToast({
      title: '登录失败，请重试',
      icon: 'none'
    });
  } finally {
    loading.value = false;
  }
};

// 获取手机号
const handleGetPhoneNumber = async (e: any) => {
  phoneLoading.value = true;
  try {
    const { detail } = e;
    if (detail.code) {
      // 这里需要调用后端接口解密手机号
      // const phoneResult = await userStore.getPhoneNumber(detail.code);
      
      // 暂时模拟成功
      uni.showToast({
        title: '手机号获取成功',
        icon: 'success'
      });
      
      // 更新用户信息包含手机号
      if (userStore.userInfo) {
        await userStore.updateUserInfo({
          ...userStore.userInfo,
          phone: '138****1234' // 模拟数据
        });
      }
      
      // 同步到服务端
      await userStore.syncUserInfoToServer();
      
    } else {
      uni.showToast({
        title: '手机号授权被取消',
        icon: 'none'
      });
    }
  } catch (error) {
    console.error('获取手机号失败:', error);
    uni.showToast({
      title: '获取手机号失败',
      icon: 'none'
    });
  } finally {
    phoneLoading.value = false;
  }
};

// 获取用户信息
const handleGetUserInfo = async () => {
  userInfoLoading.value = true;
  try {
    const result = await userStore.getWeChatUserInfo();
    if (result.success) {
      uni.showToast({
        title: '授权成功',
        icon: 'success'
      });
      
      // 同步到服务端
      await userStore.syncUserInfoToServer();
      
      showUserInfoPopup.value = false;
      
      // 延迟跳转到首页
      setTimeout(() => {
        redirectToHome();
      }, 1000);
    } else {
      throw new Error('授权失败');
    }
  } catch (error) {
    console.error('获取用户信息失败:', error);
    uni.showToast({
      title: '授权失败，请重试',
      icon: 'none'
    });
  } finally {
    userInfoLoading.value = false;
  }
};

// 跳过用户信息授权
const skipUserInfo = () => {
  showUserInfoPopup.value = false;
  redirectToHome();
};

// 跳过登录
const skipLogin = () => {
  // 使用模拟数据
  userStore.initUserData();
  redirectToHome();
};

// 跳转到首页
const redirectToHome = () => {
  uni.switchTab({
    url: '/pages/index/index'
  });
};

// 页面加载时检查登录状态
onMounted(() => {
  // 检查是否已经登录
  userStore.checkLoginStatus();
  if (userStore.isLoggedIn) {
    redirectToHome();
  }
});
</script>

<style lang="scss" scoped>
.login-container {
  min-height: 100vh;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  position: relative;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.header-decoration {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 300rpx;
  
  .decoration-circle {
    position: absolute;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.1);
    
    &.circle-1 {
      width: 200rpx;
      height: 200rpx;
      top: -100rpx;
      right: -50rpx;
    }
    
    &.circle-2 {
      width: 150rpx;
      height: 150rpx;
      top: 50rpx;
      left: -75rpx;
    }
    
    &.circle-3 {
      width: 100rpx;
      height: 100rpx;
      top: 150rpx;
      right: 100rpx;
    }
  }
}

.logo-section {
  padding-top: 200rpx;
  text-align: center;
  color: white;
  
  .logo {
    width: 120rpx;
    height: 120rpx;
    margin-bottom: 40rpx;
    font-size: 80rpx;
    line-height: 120rpx;
    text-align: center;
  }
  
  .app-title {
    display: block;
    font-size: 48rpx;
    font-weight: bold;
    margin-bottom: 20rpx;
  }
  
  .app-subtitle {
    display: block;
    font-size: 28rpx;
    opacity: 0.8;
  }
}

.login-form {
  padding: 80rpx 60rpx 60rpx;
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: center;
  
  .agreement-section {
    margin-bottom: 40rpx;
    
    .agreement-checkbox {
      display: flex;
      align-items: flex-start;
      
      .checkbox {
        width: 36rpx;
        height: 36rpx;
        border: 2rpx solid rgba(255, 255, 255, 0.6);
        border-radius: 6rpx;
        display: flex;
        align-items: center;
        justify-content: center;
        margin-right: 16rpx;
        flex-shrink: 0;
        margin-top: 4rpx;
        
        &.checked {
          background: white;
          border-color: white;
          
          .check-icon {
            color: #667eea;
            font-size: 24rpx;
            font-weight: bold;
          }
        }
      }
      
      .agreement-text {
        flex: 1;
        color: rgba(255, 255, 255, 0.9);
        font-size: 26rpx;
        line-height: 1.6;
        
        text {
          vertical-align: middle;
        }
        
        .link {
          color: white;
          font-weight: 500;
          text-decoration: underline;
          margin: 0 4rpx;
        }
      }
    }
  }
  
  .login-btn {
    width: 100%;
    height: 88rpx;
    border-radius: 44rpx;
    border: none;
    display: flex;
    align-items: center;
    justify-content: center;
    margin-bottom: 30rpx;
    font-size: 32rpx;
    font-weight: 500;
    position: relative;
    
    &.wx-login {
      background: #07c160;
      color: white;
      
      &:active {
        background: #06a050;
      }
    }
    
    &.phone-login {
      background: white;
      color: #333;
      border: 2rpx solid #e5e5e5;
      
      &:active {
        background: #f5f5f5;
      }
    }
    
    .btn-icon {
      font-size: 32rpx;
      margin-right: 20rpx;
    }
    
    &[disabled] {
      opacity: 0.5;
      background: #ccc;
    }
  }
  
  .skip-login {
    text-align: center;
    margin-top: 40rpx;
    
    text {
      color: rgba(255, 255, 255, 0.8);
      font-size: 28rpx;
      text-decoration: underline;
    }
  }
}

.popup-mask {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
}

.popup-content {
  background: white;
  border-radius: 20rpx;
  padding: 60rpx 40rpx 40rpx;
  margin: 40rpx;
  text-align: center;
  max-width: 600rpx;
  width: 80%;
  
  .popup-title {
    font-size: 36rpx;
    font-weight: bold;
    color: #333;
    margin-bottom: 20rpx;
  }
  
  .popup-desc {
    font-size: 28rpx;
    color: #666;
    line-height: 1.6;
    margin-bottom: 60rpx;
  }
  
  .popup-btn {
    width: 100%;
    height: 80rpx;
    border-radius: 40rpx;
    border: none;
    font-size: 30rpx;
    margin-bottom: 20rpx;
    
    &.primary {
      background: #07c160;
      color: white;
      
      &:active {
        background: #06a050;
      }
    }
    
    &.secondary {
      background: #f5f5f5;
      color: #666;
      
      &:active {
        background: #e5e5e5;
      }
    }
    
    &:last-child {
      margin-bottom: 0;
    }
  }
}
</style>
