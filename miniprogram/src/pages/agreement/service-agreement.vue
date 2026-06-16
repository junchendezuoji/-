<template>
  <view class="agreement-container">
    <view class="header">
      <text class="title">用户服务协议</text>
      <text class="update-time">更新日期：2026年1月27日</text>
    </view>

    <scroll-view class="content" scroll-y="true" enable-flex="true">
      <view class="section">
        <view class="section-title">欢迎使用健康数据监测小程序</view>
        <view class="section-content">
          本协议是您与健康数据监测小程序（以下简称"本服务"）之间的法律协议。请您在使用本服务前仔细阅读本协议的全部内容。当您点击同意并使用本服务时，即表示您已充分阅读、理解并接受本协议的全部内容。
        </view>
      </view>

      <view class="section">
        <view class="section-title">一、服务说明</view>
        <view class="section-content">
          本服务为用户提供健康数据管理、记录和分析等功能，包括但不限于：
        </view>
        <view class="section-content">• 健康数据录入和存储</view>
        <view class="section-content">• 健康趋势分析和可视化</view>
        <view class="section-content">• AI健康建议（仅供参考，不构成医疗诊断）</view>
        <view class="section-content">• 健康数据历史记录查询</view>
      </view>

      <view class="section">
        <view class="section-title">二、用户账号</view>
        <view class="section-content">2.1 您可以使用微信授权方式登录和使用本服务。</view>
        <view class="section-content">2.2 您应对您的账号和密码的安全负责，因您账号使用所产生的一切后果由您自行承担。</view>
        <view class="section-content">2.3 如发现账号被盗用或存在其他安全问题，您应立即通知我们。</view>
      </view>

      <view class="section">
        <view class="section-title">三、用户行为规范</view>
        <view class="section-content">您在使用本服务时，应遵守以下规范：</view>
        <view class="section-content">3.1 遵守中华人民共和国相关法律法规；</view>
        <view class="section-content">3.2 不得利用本服务从事任何违法或侵权行为；</view>
        <view class="section-content">3.3 不得上传、发布任何虚假、非法、有害的信息；</view>
        <view class="section-content">3.4 正确、真实地录入个人健康数据，以确保数据分析的准确性。</view>
      </view>

      <view class="section">
        <view class="section-title">四、知识产权</view>
        <view class="section-content">4.1 本服务的所有内容，包括但不限于文字、图片、软件、程序等，均受著作权法、商标法和其他法律法规的保护。</view>
        <view class="section-content">4.2 未经我们书面许可，您不得以任何形式使用本服务的知识产权内容。</view>
      </view>

      <view class="section">
        <view class="section-title">五、免责声明</view>
        <view class="section-content bold-text">5.1 本服务提供的健康分析和建议仅供参考，不能替代专业医疗诊断和治疗。如有健康问题，请及时就医。</view>
        <view class="section-content">5.2 因不可抗力、网络故障、系统维护等原因导致的服务中断或数据丢失，我们不承担责任。</view>
        <view class="section-content">5.3 您应自行对所录入的健康数据进行备份，我们不对数据的安全性作绝对保证。</view>
      </view>

      <view class="section">
        <view class="section-title">六、隐私保护</view>
        <view class="section-content">
          我们高度重视用户隐私保护，关于个人信息的收集、使用和保护，请详细阅读《隐私政策》。
        </view>
      </view>

      <view class="section">
        <view class="section-title">七、协议的变更</view>
        <view class="section-content">
          我们有权根据需要修改本协议，修改后的协议将在小程序内公布。如您继续使用本服务，即视为接受修改后的协议。
        </view>
      </view>

      <view class="section">
        <view class="section-title">八、联系我们</view>
        <view class="section-content">如您对本协议有任何疑问，可通过小程序内的反馈功能联系我们。</view>
      </view>

      <view class="footer">
        <view class="footer-text">健康数据监测团队</view>
        <view class="footer-text">2026年1月</view>
      </view>
    </scroll-view>
  </view>
</template>

<script setup lang="ts">
// 用户服务协议页面
</script>

<style lang="scss" scoped>
.agreement-container {
  min-height: 100vh;
  background-color: #f8f8f8;
}

.header {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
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
    margin-bottom: 20rpx;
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
