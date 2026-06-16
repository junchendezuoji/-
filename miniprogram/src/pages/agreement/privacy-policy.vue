<template>
  <view class="policy-container">
    <view class="header">
      <text class="title">隐私政策</text>
      <text class="update-time">更新日期：2026年1月27日</text>
    </view>

    <scroll-view class="content" scroll-y="true" enable-flex="true">
      <view class="intro-section">
        <view class="intro-text">
          健康数据监测（以下简称"我们"）深知个人信息对您的重要性，我们将按照法律法规要求，采取相应的安全保护措施，尽力保护您的个人信息安全可控。
        </view>
        <view class="intro-text highlight">
          请您在使用我们的服务前，仔细阅读并充分理解本隐私政策。如您对本政策有任何疑问，可随时联系我们。
        </view>
      </view>

      <view class="section">
        <view class="section-title">一、我们收集哪些信息</view>
        
        <view class="section-subtitle">1.1 账号信息</view>
        <view class="section-content">
          当您注册或登录时，在您授权同意后，我们会收集：
        </view>
        <view class="section-content">• 微信昵称和头像（需您主动授权）</view>
        <view class="section-content">• 手机号码（需您主动授权）</view>
        <view class="section-content">以上信息用于创建您的账号和提供服务。</view>

        <view class="section-subtitle">1.2 健康数据</view>
        <view class="section-content">
          您主动录入的健康数据，包括但不限于：
        </view>
        <view class="section-content">• 甲状腺功能指标（TSH、T3、T4等）</view>
        <view class="section-content">• 血糖、血脂等常规指标</view>
        <view class="section-content">• 您上传的检查报告图片</view>
        <view class="section-content">
          这些数据仅用于为您提供健康数据管理、趋势分析和健康建议等服务。
        </view>

        <view class="section-subtitle">1.3 设备信息</view>
        <view class="section-content">
          为保障服务正常运行，我们可能收集：
        </view>
        <view class="section-content">• 设备型号、操作系统版本</view>
        <view class="section-content">• 设备标识符</view>
        <view class="section-content">• 网络状态信息</view>
      </view>

      <view class="section">
        <view class="section-title">二、如何使用这些信息</view>
        <view class="section-content">我们收集您的信息是为了：</view>
        <view class="section-content">• 为您提供健康数据管理服务</view>
        <view class="section-content">• 生成健康趋势分析和图表</view>
        <view class="section-content">• 提供AI健康建议（仅供参考）</view>
        <view class="section-content">• 改进我们的服务质量</view>
        <view class="section-content">• 保障服务安全稳定运行</view>
      </view>

      <view class="section">
        <view class="section-title">三、信息存储与保护</view>
        <view class="section-content">• 您的个人信息存储在中国境内的服务器上</view>
        <view class="section-content">• 我们采用HTTPS加密传输协议</view>
        <view class="section-content">• 数据库加密存储</view>
        <view class="section-content">• 严格的数据访问权限控制</view>
        <view class="section-content">• 定期进行安全审计和风险评估</view>
      </view>

      <view class="section">
        <view class="section-title">四、信息共享</view>
        <view class="section-content bold-text">
          我们不会与任何第三方共享您的个人信息，除非：
        </view>
        <view class="section-content">• 获得您的明确同意</view>
        <view class="section-content">• 根据法律法规要求必须提供</view>
        <view class="section-content">• 为保护您或他人的合法权益</view>
      </view>

      <view class="section">
        <view class="section-title">五、您的权利</view>
        <view class="section-subtitle">5.1 访问和更正</view>
        <view class="section-content">
          您可以通过小程序"个人中心"访问和更正您的个人信息。
        </view>

        <view class="section-subtitle">5.2 删除权</view>
        <view class="section-content">
          您可以随时删除您的健康数据记录，或通过注销账号删除所有个人信息。
        </view>

        <view class="section-subtitle">5.3 撤回授权</view>
        <view class="section-content">
          您可以撤回之前授予的权限。撤回后，我们将停止处理相应的个人信息。
        </view>
      </view>

      <view class="section">
        <view class="section-title">六、未成年人保护</view>
        <view class="section-content">
          如果您是未满14周岁的未成年人，请在父母或监护人的陪同下阅读本政策，并在使用服务前取得父母或监护人的同意。
        </view>
      </view>

      <view class="section">
        <view class="section-title">七、政策更新</view>
        <view class="section-content">
          我们可能会适时修订本政策。如有重大变更，我们会通过显著位置提示或推送消息通知您。
        </view>
        <view class="section-content bold-text">
          若您继续使用我们的服务，即表示您同意受修订后的政策约束。
        </view>
      </view>

      <view class="section">
        <view class="section-title">八、联系我们</view>
        <view class="section-content">
          如您对本隐私政策有任何疑问、意见或建议，可通过小程序内的反馈功能联系我们。
        </view>
        <view class="section-content">
          我们将在15个工作日内回复您的请求。
        </view>
      </view>

      <view class="footer">
        <view class="footer-text">健康数据监测团队</view>
        <view class="footer-text">2026年1月</view>
      </view>
    </scroll-view>
  </view>
</template>

<script setup lang="ts">
// 隐私政策页面
</script>

<style lang="scss" scoped>
.policy-container {
  min-height: 100vh;
  background-color: #f8f8f8;
}

.header {
  background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
  padding: 60rpx 40rpx 40rpx;
  color: white;
  
  .title {
    display: block;
    font-size: 44rpx;
    font-weight: bold;
    margin-bottom: 16rpx;
  }
  
  .update-time {
    display: block;
    font-size: 24rpx;
    opacity: 0.9;
  }
}

.content {
  height: calc(100vh - 180rpx);
  padding: 40rpx;
}

.intro-section {
  background: white;
  border-radius: 16rpx;
  padding: 32rpx;
  margin-bottom: 24rpx;
  box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.06);
  
  .intro-text {
    font-size: 28rpx;
    color: #666;
    line-height: 1.8;
    margin-bottom: 20rpx;
    
    &.highlight {
      background-color: #fff3cd;
      padding: 20rpx;
      border-radius: 8rpx;
      border-left: 4rpx solid #ff9500;
      margin-top: 12rpx;
    }
    
    &:last-child {
      margin-bottom: 0;
    }
  }
}

.section {
  background: white;
  border-radius: 16rpx;
  padding: 32rpx;
  margin-bottom: 24rpx;
  box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.06);
  
  .section-title {
    font-size: 32rpx;
    font-weight: 600;
    color: #333;
    margin-bottom: 24rpx;
    line-height: 1.5;
  }
  
  .section-subtitle {
    font-size: 30rpx;
    font-weight: 600;
    color: #555;
    margin: 20rpx 0 12rpx;
    line-height: 1.5;
  }
  
  .section-content {
    font-size: 28rpx;
    color: #666;
    line-height: 1.8;
    margin-bottom: 12rpx;
    
    &:last-child {
      margin-bottom: 0;
    }
    
    &.bold-text {
      font-weight: 600;
      color: #ff6b6b;
      margin-top: 12rpx;
    }
  }
}

.footer {
  text-align: center;
  padding: 40rpx;
  
  .footer-text {
    font-size: 24rpx;
    color: #999;
    line-height: 1.8;
  }
}
</style>
