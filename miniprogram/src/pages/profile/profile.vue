<template>
  <view class="container">
    <!-- 用户信息卡片 -->
    <view class="user-card card p-32 mb-24">
      <view class="user-header">
        <!-- 使用新版微信头像选择API -->
        <button 
          class="avatar-section" 
          v-if="userStore.isLoggedIn"
          open-type="chooseAvatar" 
          @chooseavatar="onChooseAvatar"
        >
          <view class="avatar" v-if="!userStore.avatar">
            <text class="default-avatar-icon">👤</text>
          </view>
          <image 
            v-else
            class="avatar" 
            :src="userStore.avatar" 
            mode="aspectFill"
          ></image>
          <view class="avatar-overlay">
            <text class="camera-icon">📷</text>
          </view>
        </button>
        <!-- 未登录时点击头像触发登录 -->
        <view 
          class="avatar-section" 
          v-else
          @click="handleLogin"
        >
          <view class="avatar">
            <text class="default-avatar-icon">�</text>
          </view>
        </view>
        <view class="user-detail">
          <!-- 使用新版微信昵称输入API -->
          <input 
            v-if="userStore.isLoggedIn && editingNickname"
            class="nickname-input"
            type="nickname" 
            :value="userStore.displayName"
            @blur="onNicknameBlur"
            @confirm="onNicknameConfirm"
            placeholder="请输入昵称"
            maxlength="20"
          />
          <text 
            v-else
            class="nickname" 
            @click="userStore.isLoggedIn ? startEditNickname() : handleLogin()"
          >
            {{ userStore.displayName }}
            <text v-if="userStore.isLoggedIn" class="edit-hint">✏️</text>
          </text>
          <text class="user-id">ID: {{ userStore.userInfo?.id || '未登录' }}</text>
          <view class="user-badge" v-if="userStore.isLoggedIn">
            <text class="badge-text">{{ userStore.genderText }}</text>
            <text class="badge-text" v-if="userStore.userInfo?.age">{{ userStore.userInfo.age }}岁</text>
          </view>
        </view>
        <button v-if="userStore.isLoggedIn" class="edit-btn" @click="openEditModal">
          <uni-icons type="compose" color="#07c160" size="20"></uni-icons>
        </button>
      </view>

      <!-- 未登录状态 -->
      <view v-if="!userStore.isLoggedIn" class="login-section">
        <view class="login-tips">
          <text class="tips-title">登录后享受完整功能</text>
          <text class="tips-desc">• 云端数据同步</text>
          <text class="tips-desc">• 个人健康档案</text>
          <text class="tips-desc">• 数据趋势分析</text>
        </view>
        <view class="login-btns">
          <button class="login-btn primary" @click="handleLogin">
            <text class="btn-icon">💬</text>
            <text>微信一键登录</text>
          </button>
          <button class="login-btn secondary" open-type="getPhoneNumber" @getphonenumber="handlePhoneLogin">
            <text class="btn-icon">📱</text>
            <text>手机号登录</text>
          </button>
        </view>
      </view>

      <!-- 已登录状态 - 用户统计 -->
      <view class="user-stats" v-if="userStore.isLoggedIn">
        <view class="stat-item">
          <text class="stat-value">{{ userStore.userStats.totalReports }}</text>
          <text class="stat-label">检测次数</text>
        </view>
        <view class="stat-item">
          <text class="stat-value">{{ userStore.userStats.averageScore }}</text>
          <text class="stat-label">平均评分</text>
        </view>
        <view class="stat-item">
          <text class="stat-value">{{ formatDate(userStore.userStats.lastCheckDate) }}</text>
          <text class="stat-label">最近检测</text>
        </view>
      </view>
    </view>

    <!-- 个人资料详情 -->
    <view class="profile-details card p-32 mb-24" v-if="userStore.isLoggedIn">
      <view class="section-title mb-24">个人资料</view>
      <view class="detail-list">
        <view class="detail-item" @click="openEditModal">
          <view class="detail-label">
            <uni-icons type="person" color="#666" size="16"></uni-icons>
            <text>基本信息</text>
          </view>
          <view class="detail-content">
            <text class="detail-text">{{ userStore.userInfo?.nickName || '未设置' }}</text>
            <text class="detail-sub">{{ userStore.genderText }} · {{ userStore.userInfo?.age || '--' }}岁</text>
          </view>
          <uni-icons type="forward" color="#999" size="16"></uni-icons>
        </view>

        <view class="detail-item" @click="openContactModal">
          <view class="detail-label">
            <uni-icons type="phone" color="#666" size="16"></uni-icons>
            <text>联系方式</text>
          </view>
          <view class="detail-content">
            <text class="detail-text">{{ userStore.userInfo?.phone || '未绑定手机号' }}</text>
            <text class="detail-sub">{{ userStore.userInfo?.email || '未设置邮箱' }}</text>
          </view>
          <uni-icons type="forward" color="#999" size="16"></uni-icons>
        </view>

        <view class="detail-item" @click="openHealthModal">
          <view class="detail-label">
            <uni-icons type="heart" color="#666" size="16"></uni-icons>
            <text>健康档案</text>
          </view>
          <view class="detail-content">
            <text class="detail-text" v-if="userStore.bmi">BMI: {{ userStore.bmi }} ({{ userStore.bmiStatus }})</text>
            <text class="detail-text" v-else>身高体重未设置</text>
            <text class="detail-sub">{{ userStore.userInfo?.medicalHistory || '病史未填写' }}</text>
          </view>
          <uni-icons type="forward" color="#999" size="16"></uni-icons>
        </view>
      </view>
    </view>

    <!-- 功能菜单 -->
    <view class="menu-section card p-32 mb-24">
      <view class="section-title mb-24">功能设置</view>
      <view class="menu-list">
        <view 
          v-for="item in menuItems" 
          :key="item.name"
          class="menu-item"
          @click="handleMenuClick(item)"
        >
          <view class="menu-icon" :style="'background-color: ' + item.color">
            <uni-icons :type="item.icon" color="#ffffff" size="20"></uni-icons>
          </view>
          <view class="menu-content">
            <text class="menu-title">{{ item.name }}</text>
            <text class="menu-desc">{{ item.desc }}</text>
          </view>
          <uni-icons type="forward" color="#999" size="16"></uni-icons>
        </view>
      </view>
    </view>

    <!-- 退出登录 -->
    <view class="logout-section" v-if="userStore.isLoggedIn">
      <button class="logout-btn" @click="handleLogout">退出登录</button>
    </view>

    <!-- 编辑资料弹窗 -->
    <view v-if="showEditModal" class="modal-mask" @click="closeEditModal">
      <view class="edit-modal" @click.stop>
        <view class="modal-header">
          <text class="modal-title">编辑个人资料</text>
          <view class="close-btn" @click="closeEditModal">✕</view>
        </view>
        
        <view class="modal-body">
          <view class="form-item">
            <text class="form-label">昵称</text>
            <input v-model="editForm.nickName" class="form-input" placeholder="请输入昵称" />
          </view>
          <view class="form-item">
            <text class="form-label">性别</text>
            <picker :range="genderOptions" :value="editForm.gender" @change="onGenderChange">
              <view class="form-input picker-input">
                <text>{{ genderOptions[editForm.gender] }}</text>
                <uni-icons type="forward" color="#999" size="14"></uni-icons>
              </view>
            </picker>
          </view>
          <view class="form-item">
            <text class="form-label">年龄</text>
            <input v-model.number="editForm.age" class="form-input" type="number" placeholder="请输入年龄" />
          </view>
          <view class="form-item">
            <text class="form-label">手机号</text>
            <input v-model="editForm.phone" class="form-input" placeholder="请输入手机号" />
          </view>
          <view class="form-item">
            <text class="form-label">邮箱</text>
            <input v-model="editForm.email" class="form-input" placeholder="请输入邮箱" />
          </view>
          <view class="form-row">
            <view class="form-item half">
              <text class="form-label">身高(cm)</text>
              <input v-model.number="editForm.height" class="form-input" type="number" placeholder="身高" />
            </view>
            <view class="form-item half">
              <text class="form-label">体重(kg)</text>
              <input v-model.number="editForm.weight" class="form-input" type="number" placeholder="体重" />
            </view>
          </view>
          <view class="form-item">
            <text class="form-label">病史</text>
            <textarea v-model="editForm.medicalHistory" class="form-textarea" placeholder="请简述既往病史" />
          </view>
          <view class="form-item">
            <text class="form-label">过敏史</text>
            <textarea v-model="editForm.allergies" class="form-textarea" placeholder="请填写已知过敏源" />
          </view>
        </view>
        
        <view class="modal-footer">
          <view class="modal-btn cancel" @click="closeEditModal">取消</view>
          <view class="modal-btn save" @click="saveEdit">
            <text v-if="!saveLoading">确认保存</text>
            <text v-else>保存中...</text>
          </view>
        </view>
      </view>
    </view>

    <!-- 联系方式弹窗 -->
    <view v-if="showContactModal" class="modal-mask" @click="closeContactModal">
      <view class="contact-modal" @click.stop>
        <view class="modal-header">
          <text class="modal-title">联系方式</text>
          <view class="close-btn" @click="closeContactModal">✕</view>
        </view>
        <view class="modal-body">
          <view class="form-item">
            <text class="form-label">手机号</text>
            <view class="contact-item">
              <input v-model="contactForm.phone" class="form-input" placeholder="请输入手机号" />
              <!-- <button class="auth-btn" open-type="getPhoneNumber" @getphonenumber="handlePhoneAuth">
                一键获取
              </button> -->
            </view>
          </view>
          <view class="form-item">
            <text class="form-label">邮箱</text>
            <input v-model="contactForm.email" class="form-input" placeholder="请输入邮箱地址" />
          </view>
        </view>
        <view class="modal-footer">
          <view class="modal-btn cancel" @click="closeContactModal">取消</view>
          <view class="modal-btn save" @click="saveContact">确认保存</view>
        </view>
      </view>
    </view>

    <!-- 健康档案弹窗 -->
    <view v-if="showHealthModal" class="modal-mask" @click="closeHealthModal">
      <view class="health-modal" @click.stop>
        <view class="modal-header">
          <text class="modal-title">健康档案</text>
          <view class="close-btn" @click="closeHealthModal">✕</view>
        </view>
        <view class="modal-body">
          <view class="form-row">
            <view class="form-item half">
              <text class="form-label">身高(cm)</text>
              <input v-model.number="healthForm.height" class="form-input" type="number" placeholder="身高" />
            </view>
            <view class="form-item half">
              <text class="form-label">体重(kg)</text>
              <input v-model.number="healthForm.weight" class="form-input" type="number" placeholder="体重" />
            </view>
          </view>
          <view class="bmi-display" v-if="calculateBMI()">
            <text class="bmi-label">BMI指数</text>
            <text class="bmi-value">{{ calculateBMI() }}</text>
            <text class="bmi-status" :class="getBMIStatusClass()">{{ getBMIStatus() }}</text>
          </view>
          <view class="form-item">
            <text class="form-label">既往病史</text>
            <textarea v-model="healthForm.medicalHistory" class="form-textarea" placeholder="请简述既往病史，如甲状腺疾病、心脏病等" />
          </view>
          <view class="form-item">
            <text class="form-label">过敏史</text>
            <textarea v-model="healthForm.allergies" class="form-textarea" placeholder="请填写已知过敏源，如药物过敏、食物过敏等" />
          </view>
        </view>
        <view class="modal-footer">
          <view class="modal-btn cancel" @click="closeHealthModal">取消</view>
          <view class="modal-btn save" @click="saveHealth">确认保存</view>
        </view>
      </view>
    </view>

    <!-- 模块配置弹窗 -->
    <view v-if="showModuleModal" class="modal-mask" @click="closeModuleModal">
      <view class="module-modal" @click.stop>
        <view class="modal-header">
          <text class="modal-title">健康监测模块配置</text>
          <view class="close-btn" @click="closeModuleModal">✕</view>
        </view>
        <view class="modal-body">
          <view class="module-intro">
            <text class="intro-text">请选择您需要监测的健康模块，不同模块包含不同的健康指标：</text>
          </view>
          <view class="module-list">
            <view 
              v-for="module in healthModules" 
              :key="module.id"
              class="module-item"
              :class="{ active: configStore.selectedModule === module.id }"
              @click="selectModule(module.id)"
            >
              <view class="module-header">
                <view class="module-icon">{{ module.icon }}</view>
                <view class="module-info">
                  <text class="module-name">{{ module.name }}</text>
                  <text class="module-desc">{{ module.description }}</text>
                </view>
                <view class="module-check" v-if="configStore.selectedModule === module.id">✓</view>
              </view>
              <view class="module-indicators">
                <text class="indicators-title">核心指标：</text>
                <view class="indicator-tags">
                  <text 
                    v-for="indicator in module.indicators.filter(i => i.isCore)" 
                    :key="indicator.key"
                    class="indicator-tag core"
                  >
                    {{ indicator.label }}
                  </text>
                </view>
                <view v-if="module.indicators.filter(i => !i.isCore).length > 0">
                  <text class="indicators-title">其他指标：</text>
                  <view class="indicator-tags">
                    <text 
                      v-for="indicator in module.indicators.filter(i => !i.isCore)" 
                      :key="indicator.key"
                      class="indicator-tag additional"
                    >
                      {{ indicator.label }}
                    </text>
                  </view>
                </view>
              </view>
            </view>
          </view>
          <view class="module-tips">
            <text class="tips-title">💡 温馨提示：</text>
            <text class="tips-text">• 每天只能记录一次健康数据，后面的记录会覆盖之前的</text>
            <text class="tips-text">• 可以随时更换监测模块，历史数据会保留</text>
            <text class="tips-text">• 建议选择与您健康状况最相关的模块进行长期监测</text>
          </view>
        </view>
        <view class="modal-footer">
          <view class="modal-btn cancel" @click="closeModuleModal">取消</view>
          <view class="modal-btn save" @click="saveModuleConfig">确认保存</view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useUserStore } from '@/store/user';
import { useHealthStore } from '@/store/health';
import { useConfigStore } from '@/store/config';
import { healthModules } from '@/config/healthModules';
import { onLoad } from '@dcloudio/uni-app';

const userStore = useUserStore();
const healthStore = useHealthStore();
const configStore = useConfigStore();

// 默认头像 - 使用空字符串，显示微信默认头像或本地图标
const defaultAvatar = '';

// 昵称编辑状态
const editingNickname = ref(false);

// 弹窗状态
const showEditModal = ref(false);
const showContactModal = ref(false);
const showHealthModal = ref(false);
const showModuleModal = ref(false);
const saveLoading = ref(false);

// 表单数据
const genderOptions = ['未知', '男', '女'];
const editForm = ref({
  nickName: '',
  gender: 0,
  age: 0,
  phone: '',
  email: '',
  height: 0,
  weight: 0,
  medicalHistory: '',
  allergies: ''
});

const contactForm = ref({
  phone: '',
  email: ''
});

const healthForm = ref({
  height: 0,
  weight: 0,
  medicalHistory: '',
  allergies: ''
});

// 菜单配置
const menuItems = ref([
  {
    name: '模块配置',
    desc: '选择健康监测模块',
    icon: 'gear',
    color: '#8b5cf6',
    action: 'moduleConfig'
  },
  {
    name: '历史记录',
    desc: '查看检测历史',
    icon: 'list',
    color: '#1989fa',
    action: 'history'
  },
  {
    name: '数据趋势',
    desc: '健康数据分析',
    icon: 'chart',
    color: '#ff6b35',
    action: 'trend'
  },
  {
    name: '数据上传',
    desc: '添加新的检测数据',
    icon: 'upload',
    color: '#07c160',
    action: 'upload'
  },
  {
    name: '网络诊断',
    desc: '测试API连接状态',
    icon: 'info',
    color: '#ff9500',
    action: 'debug'
  }
]);

// 方法定义
// 新版微信头像选择API
const onChooseAvatar = (e: any) => {
  const { avatarUrl } = e.detail;
  if (avatarUrl && userStore.userInfo) {
    userStore.updateUserAvatar(avatarUrl);
    uni.showToast({ title: '头像更新成功', icon: 'success' });
  }
};

// 开始编辑昵称
const startEditNickname = () => {
  editingNickname.value = true;
};

// 昵称输入失焦
const onNicknameBlur = (e: any) => {
  const nickname = e.detail.value?.trim();
  if (nickname && nickname !== userStore.userInfo?.nickName) {
    userStore.updateUserNickName(nickname);
    uni.showToast({ title: '昵称更新成功', icon: 'success' });
  }
  editingNickname.value = false;
};

// 昵称输入确认
const onNicknameConfirm = (e: any) => {
  const nickname = e.detail.value?.trim();
  if (nickname && nickname !== userStore.userInfo?.nickName) {
    userStore.updateUserNickName(nickname);
    uni.showToast({ title: '昵称更新成功', icon: 'success' });
  }
  editingNickname.value = false;
};

// 兼容旧版头像选择（作为备用）
const chooseAvatar = () => {
  uni.chooseImage({
    count: 1,
    sizeType: ['compressed'],
    sourceType: ['album', 'camera'],
    success: (res) => {
      if (res.tempFilePaths.length > 0 && userStore.userInfo) {
        // 这里可以上传头像到服务器
        userStore.userInfo.avatarUrl = res.tempFilePaths[0];
        userStore.syncUserInfoToServer();
        uni.showToast({ title: '头像更新成功', icon: 'success' });
      }
    }
  });
};

const openEditModal = () => {
  if (!userStore.userInfo) return;
  editForm.value = {
    nickName: userStore.userInfo.nickName,
    gender: userStore.userInfo.gender,
    age: userStore.userInfo.age || 0,
    phone: userStore.userInfo.phone || '',
    email: userStore.userInfo.email || '',
    height: userStore.userInfo.height || 0,
    weight: userStore.userInfo.weight || 0,
    medicalHistory: userStore.userInfo.medicalHistory || '',
    allergies: userStore.userInfo.allergies || ''
  };
  showEditModal.value = true;
};

const closeEditModal = () => {
  showEditModal.value = false;
};

const onGenderChange = (e: any) => {
  editForm.value.gender = parseInt(e.detail.value);
};

const saveEdit = async () => {
  saveLoading.value = true;
  try {
    await userStore.updateUserInfo(editForm.value);
    await userStore.syncUserInfoToServer();
    // 更新统计数据
    await userStore.getUserStatistics();
    closeEditModal();
    uni.showToast({ title: '保存成功', icon: 'success' });
  } catch (error) {
    uni.showToast({ title: '保存失败', icon: 'none' });
  } finally {
    saveLoading.value = false;
  }
};

const openContactModal = () => {
  contactForm.value = {
    phone: userStore.userInfo?.phone || '',
    email: userStore.userInfo?.email || ''
  };
  showContactModal.value = true;
};

const closeContactModal = () => {
  showContactModal.value = false;
};

const handlePhoneAuth = async (e: any) => {
  const { detail } = e;
  if (detail.code) {
    try {
      const result = await userStore.getPhoneNumber(detail.code);
      if (result.success && result.phoneNumber) {
        contactForm.value.phone = result.phoneNumber;
        uni.showToast({ title: '手机号获取成功', icon: 'success' });
      }
    } catch (error) {
      uni.showToast({ title: '获取手机号失败', icon: 'none' });
    }
  }
};

const saveContact = async () => {
  try {
    await userStore.updateUserInfo(contactForm.value);
    await userStore.syncUserInfoToServer();
    // 更新统计数据
    await userStore.getUserStatistics();
    closeContactModal();
    uni.showToast({ title: '联系方式保存成功', icon: 'success' });
  } catch (error) {
    uni.showToast({ title: '保存失败', icon: 'none' });
  }
};

const openHealthModal = () => {
  healthForm.value = {
    height: userStore.userInfo?.height || 0,
    weight: userStore.userInfo?.weight || 0,
    medicalHistory: userStore.userInfo?.medicalHistory || '',
    allergies: userStore.userInfo?.allergies || ''
  };
  showHealthModal.value = true;
};

const closeHealthModal = () => {
  showHealthModal.value = false;
};

const calculateBMI = () => {
  if (!healthForm.value.height || !healthForm.value.weight) return null;
  const heightInM = healthForm.value.height / 100;
  const bmi = healthForm.value.weight / (heightInM * heightInM);
  return Math.round(bmi * 10) / 10;
};

const getBMIStatus = () => {
  const bmi = calculateBMI();
  if (!bmi) return '';
  if (bmi < 18.5) return '偏瘦';
  if (bmi < 24) return '正常';
  if (bmi < 28) return '偏胖';
  return '肥胖';
};

const getBMIStatusClass = () => {
  const status = getBMIStatus();
  if (status === '正常') return 'normal';
  if (status === '偏瘦') return 'thin';
  if (status === '偏胖' || status === '肥胖') return 'overweight';
  return '';
};

const saveHealth = async () => {
  try {
    await userStore.updateUserInfo(healthForm.value);
    await userStore.syncUserInfoToServer();
    // 更新统计数据
    await userStore.getUserStatistics();
    closeHealthModal();
    uni.showToast({ title: '健康档案保存成功', icon: 'success' });
  } catch (error) {
    uni.showToast({ title: '保存失败', icon: 'none' });
  }
};

// 模块配置相关方法
const openModuleModal = () => {
  showModuleModal.value = true;
};

const closeModuleModal = () => {
  showModuleModal.value = false;
};

const selectModule = (moduleId: string) => {
  configStore.setCurrentModule(moduleId);
};

const saveModuleConfig = async () => {
  try {
    // 配置已经通过 selectModule 保存到 store 中了
    closeModuleModal();
    uni.showToast({ 
      title: `已切换至${healthModules.find(m => m.id === configStore.selectedModule)?.name}`, 
      icon: 'success' 
    });
  } catch (error) {
    uni.showToast({ title: '保存失败', icon: 'none' });
  }
};

const handleLogin = async () => {
  try {
    uni.showLoading({ title: '登录中...' });
    const result = await userStore.login();
    if (result.success) {
      uni.hideLoading();
      uni.showToast({ title: '登录成功', icon: 'success' });
      // 登录成功后尝试获取微信用户信息
      setTimeout(async () => {
        const wxResult = await userStore.getWeChatUserInfo();
        if (wxResult.success) {
          await userStore.syncUserInfoToServer();
        }
        // 获取用户统计数据
        await userStore.getUserStatistics();
      }, 500);
    }
  } catch (error) {
    uni.hideLoading();
    uni.showToast({ title: '登录失败', icon: 'none' });
  }
};

const handlePhoneLogin = async (e: any) => {
  const { detail } = e;
  if (detail.code) {
    try {
      const result = await userStore.getPhoneNumber(detail.code);
      if (result.success && userStore.userInfo) {
        userStore.userInfo.phone = result.phoneNumber;
        await userStore.syncUserInfoToServer();
        // 获取用户统计数据
        await userStore.getUserStatistics();
        uni.showToast({ title: '手机号获取成功', icon: 'success' });
      }
    } catch (error) {
      uni.showToast({ title: '手机号获取失败', icon: 'none' });
    }
  } else {
    uni.showToast({ title: '未授权手机号', icon: 'none' });
  }
};

// 工具方法
const formatDate = (dateStr: string) => {
  if (!dateStr || dateStr === '暂无') return '暂无';
  return dateStr.slice(5); // 只显示月-日
};

const handleMenuClick = (item: any) => {
  switch (item.action) {
    case 'history':
      if (!userStore.isLoggedIn) {
        showLoginTip();
        return;
      }
      uni.navigateTo({
        url: '/pages/history/history'
      });
      break;
    case 'trend':
      uni.switchTab({
        url: '/pages/trend/trend'
      });
      break;
    case 'upload':
      uni.switchTab({
        url: '/pages/upload/upload-full'
      });
      break;
    case 'moduleConfig':
      if (!userStore.isLoggedIn) {
        showLoginTip();
        return;
      }
      openModuleModal();
      break;
    case 'debug':
      uni.navigateTo({
        url: '/pages/debug/debug'
      });
      break;
  }
};

const showLoginTip = () => {
  uni.showModal({
    title: '请先登录',
    content: '使用此功能需要先登录账号',
    confirmText: '立即登录',
    success: (res) => {
      if (res.confirm) {
        handleLogin();
      }
    }
  });
};

const handleLogout = () => {
  uni.showModal({
    title: '确认退出',
    content: '确定要退出登录吗？',
    success: async (res) => {
      if (res.confirm) {
        await userStore.logout();
        uni.showToast({
          title: '已退出登录',
          icon: 'success'
        });
        // 退出登录后跳转到登录页面
        setTimeout(() => {
          uni.redirectTo({
            url: '/pages/login/login'
          });
        }, 1000);
      }
    }
  });
};

// 生命周期
onMounted(async () => {
  console.log('个人中心页面加载');
  
  // 初始化配置 store
  configStore.loadFromStorage();
  
  // 检查登录状态
  await userStore.checkLoginStatus();
  
  if (userStore.isLoggedIn) {
    console.log('用户已登录，获取统计数据');
    // 如果已登录，获取用户统计数据
    await userStore.getUserStatistics();
  } else {
    console.log('用户未登录，显示游客模式');
    // 游客模式：不调用任何可能改变登录状态的方法
    // 不调用 getUserInfo()，避免触发 initUserData() 导致登录状态变化
  }
  
  console.log('页面加载完成，登录状态:', userStore.isLoggedIn, '统计数据:', userStore.userStats);
});
</script>

<style lang="scss" scoped>
// CSS变量定义
:root {
  --primary-color: #07c160;
  --text-color: #333333;
  --text-color-light: #666666;
  --text-color-lighter: #999999;
  --border-color: #e0e0e0;
  --background-color: #f5f5f5;
}

page {
  --primary-color: #07c160;
  --text-color: #333333;
  --text-color-light: #666666;
  --text-color-lighter: #999999;
  --border-color: #e0e0e0;
  --background-color: #f5f5f5;
}

.user-card {
  .user-info {
    display: flex;
    align-items: center;
    margin-bottom: 24rpx;

    .avatar {
      width: 80rpx;
      height: 80rpx;
      border-radius: 50%;
      margin-right: 24rpx;
      border: 3rpx solid var(--border-color);
    }

    .user-detail {
      flex: 1;

      .nickname {
        display: block;
        font-size: 32rpx;
        font-weight: 600;
        color: var(--text-color);
        margin-bottom: 8rpx;
      }

      .user-id {
        font-size: 24rpx;
        color: var(--text-color-lighter);
      }
    }

    .edit-btn {
      padding: 8rpx 16rpx;
      border: none;
      border-radius: 12rpx;
      background: var(--primary-color);
      color: #ffffff;
      font-size: 28rpx;
      font-weight: 600;
      cursor: pointer;
    }
  }

  .login-btns {
    display: flex;
    gap: 16rpx;
    margin-top: 16rpx;

    .login-btn, .phone-btn {
      flex: 1;
      height: 88rpx;
      border: none;
      border-radius: 12rpx;
      font-size: 28rpx;
      font-weight: 600;
      cursor: pointer;
    }

    .login-btn {
      background: var(--primary-color);
      color: #ffffff;
    }

    .phone-btn {
      background: #07c160;
      color: #ffffff;
    }
  }

  .user-stats {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 24rpx;
    padding-top: 24rpx;
    border-top: 2rpx solid var(--border-color);

    .stat-item {
      text-align: center;

      .stat-value {
        display: block;
        font-size: 32rpx;
        font-weight: 700;
        color: var(--primary-color);
        margin-bottom: 8rpx;
      }

      .stat-label {
        font-size: 22rpx;
        color: var(--text-color-lighter);
      }
    }
  }
}

.menu-section {
  .menu-list {
    display: flex;
    flex-direction: column;
    gap: 16rpx;
  }

  .menu-item {
    display: flex;
    align-items: center;
    gap: 16rpx;
    padding: 20rpx;
    background: var(--background-color);
    border-radius: 12rpx;
    transition: all 0.3s ease;

    &:active {
      transform: scale(0.98);
    }

    .menu-icon {
      width: 40rpx;
      height: 40rpx;
      border-radius: 8rpx;
      display: flex;
      justify-content: center;
      align-items: center;
    }

    .menu-content {
      flex: 1;

      .menu-title {
        display: block;
        font-size: 28rpx;
        font-weight: 600;
        color: var(--text-color);
        margin-bottom: 4rpx;
      }

      .menu-desc {
        font-size: 24rpx;
        color: var(--text-color-light);
      }
    }
  }
}

.logout-section, .login-section {
  margin-bottom: 24rpx;

  .logout-btn, .login-btn {
    width: 100%;
    height: 88rpx;
    border: none;
    border-radius: 12rpx;
    font-size: 28rpx;
    font-weight: 600;
  }

  .logout-btn {
    background: #ff3b30;
    color: #ffffff;
  }

  .login-btn {
    background: var(--primary-color);
    color: #ffffff;
  }
}

.version-info {
  text-align: center;
  padding: 24rpx;

  .version-text {
    display: block;
    font-size: 24rpx;
    color: var(--text-color-lighter);
    margin-bottom: 8rpx;
  }

  .copyright {
    font-size: 22rpx;
    color: var(--text-color-lighter);
  }
}

.edit-modal {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.7);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;

  .modal-content {
    width: 90%;
    max-width: 600rpx;
    background: #ffffff;
    border-radius: 16rpx;
    overflow: hidden;
    display: flex;
    flex-direction: column;

    .modal-header {
      // width: 100%;
      padding: 24rpx;
      background: var(--primary-color);
      color: #ffffff;
      display: flex;
      justify-content: space-between;
      align-items: center;

      .modal-title {
        // margin-left: 15rpx;
        font-size: 28rpx;
        font-weight: 600;
      }

      .close-btn {
        // margin-right: 10rpx;
        width: 32rpx;
        height: 32rpx;
        border: none;
        border-radius: 50%;
        background: rgba(255, 255, 255, 0.2);
        color: #ffffff;
        font-size: 28rpx;
        line-height: 32rpx;
        text-align: center;
        cursor: pointer;
      }
    }

    .modal-body {
      padding: 24rpx;
      display: flex;
      flex-direction: column;
      gap: 16rpx;

      .form-item {
        display: flex;
        flex-direction: column;
        gap: 8rpx;

        .form-label {
          font-size: 24rpx;
          color: var(--text-color);
        }

        .form-input {
          height: 64rpx;
          padding: 0 16rpx;
          border: 1rpx solid var(--border-color);
          border-radius: 8rpx;
          font-size: 24rpx;
          color: var(--text-color);
        }
      }

      .phone-login {
        display: flex;
        gap: 8rpx;

        .form-input {
          flex: 1;
        }

        .login-btn {
          flex-shrink: 0;
          width: 120rpx;
          height: 64rpx;
          border-radius: 8rpx;
          font-size: 24rpx;
        }
      }

      .gender-select {
        display: flex;
        gap: 8rpx;

        .gender-option {
          flex: 1;
          height: 64rpx;
          line-height: 64rpx;
          text-align: center;
          border: 1rpx solid var(--border-color);
          border-radius: 8rpx;
          font-size: 24rpx;
          color: var(--text-color);
          cursor: pointer;

          &.active {
            background: var(--primary-color);
            color: #ffffff;
            border-color: var(--primary-color);
          }
        }
      }
    }

    .modal-footer {
      display: flex;
      justify-content: flex-end;
      padding: 16rpx;
      background: var(--background-color);
      border-top: 1rpx solid var(--border-color);

      .cancel-btn, .save-btn {
        height: 64rpx;
        padding: 0 24rpx;
        border: none;
        border-radius: 8rpx;
        font-size: 24rpx;
        cursor: pointer;
      }

      .cancel-btn {
        background: rgba(0, 0, 0, 0.1);
        color: var(--text-color);
        margin-right: 16rpx;
      }

      .save-btn {
        background: var(--primary-color);
        color: #ffffff;
      }
    }
  }
}

// 新用户头像和详情样式
.user-header {
  display: flex;
  align-items: center;
  margin-bottom: 24rpx;

  .avatar-section {
    position: relative;
    margin-right: 24rpx;

    .avatar {
      width: 100rpx;
      height: 100rpx;
      border-radius: 50%;
      border: 3rpx solid var(--border-color);
      display: flex;
      align-items: center;
      justify-content: center;
      background: #f5f5f5;
    }

    .default-avatar-icon {
      font-size: 48rpx;
      color: #999;
    }

    .avatar-overlay {
      position: absolute;
      bottom: 0;
      right: 0;
      width: 32rpx;
      height: 32rpx;
      background: var(--primary-color);
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;

      .camera-icon {
        font-size: 16rpx;
        color: white;
      }
    }
  }

  .user-detail {
    flex: 1;

    .nickname {
      display: block;
      font-size: 32rpx;
      font-weight: bold;
      color: var(--text-color);
      margin-bottom: 8rpx;
    }

    .user-id {
      display: block;
      font-size: 22rpx;
      color: var(--text-color-lighter);
      margin-bottom: 8rpx;
    }

    .user-badge {
      display: flex;
      gap: 12rpx;

      .badge-text {
        padding: 4rpx 12rpx;
        background: var(--background-color);
        border-radius: 12rpx;
        font-size: 20rpx;
        color: var(--text-color-light);
      }
    }
  }

  .edit-btn {
    width: 60rpx;
    height: 60rpx;
    border: none;
    border-radius: 50%;
    background: var(--background-color);
    display: flex;
    align-items: center;
    justify-content: center;
  }
}

// 登录提示样式
.login-section {
  .login-tips {
    margin-bottom: 24rpx;

    .tips-title {
      display: block;
      font-size: 28rpx;
      font-weight: bold;
      color: var(--text-color);
      margin-bottom: 16rpx;
    }

    .tips-desc {
      display: block;
      font-size: 24rpx;
      color: var(--text-color-light);
      margin-bottom: 8rpx;
      line-height: 1.4;
    }
  }

  .login-btns {
    display: flex;
    flex-direction: column;
    gap: 16rpx;

    .login-btn {
      height: 80rpx;
      border: none;
      border-radius: 12rpx;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 12rpx;
      font-size: 28rpx;
      font-weight: 500;

      &.primary {
        background: var(--primary-color);
        color: white;
      }

      &.secondary {
        background: white;
        color: var(--text-color);
        border: 2rpx solid var(--border-color);
      }

      .btn-icon {
        font-size: 32rpx;
      }
    }
  }
}

// 个人资料详情样式
.profile-details {
  .detail-list {
    display: flex;
    flex-direction: column;

    .detail-item {
      display: flex;
      align-items: center;
      padding: 24rpx 0;
      border-bottom: 1rpx solid var(--border-color);

      &:last-child {
        border-bottom: none;
      }

      .detail-label {
        display: flex;
        align-items: center;
        gap: 12rpx;
        width: 160rpx;
        flex-shrink: 0;

        text {
          font-size: 26rpx;
          color: var(--text-color);
        }
      }

      .detail-content {
        flex: 1;
        margin-right: 16rpx;

        .detail-text {
          display: block;
          font-size: 26rpx;
          color: var(--text-color);
          margin-bottom: 4rpx;
        }

        .detail-sub {
          font-size: 22rpx;
          color: var(--text-color-lighter);
        }
      }
    }
  }
}

// 弹窗样式
.modal-mask {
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
  padding: 40rpx 32rpx;
  box-sizing: border-box;
}

.edit-modal, .contact-modal, .health-modal {
  width: 100%;
  max-width: 560rpx;
  max-height: 80vh;
  background: white;
  border-radius: 16rpx;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  margin: 0 auto;

  .modal-header {
    width: 100%;
    padding: 28rpx 24rpx;
    background: #07c160;
    color: white;
    display: flex;
    align-items: center;
    justify-content: space-between;

    .modal-title {
      margin-left: 15rpx;
      font-size: 32rpx;
      font-weight: 600;
    }

    .close-btn {
      margin-right: 23rpx;
      width: 40rpx;
      height: 40rpx;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 24rpx;
      color: white;
      background: rgba(255, 255, 255, 0.2);
      border-radius: 50%;
    }
  }

  .modal-body {
    flex: 1;
    padding: 32rpx 24rpx;
    overflow-y: auto;

    .form-item {
      margin-bottom: 24rpx;

      &.half {
        width: 48%;
      }

      .form-label {
        display: block;
        font-size: 26rpx;
        color: #333;
        margin-bottom: 12rpx;
        font-weight: 500;
      }

      .form-input {
        width: 100%;
        height: 72rpx;
        padding: 0 20rpx;
        border: 2rpx solid #e0e0e0;
        border-radius: 12rpx;
        font-size: 26rpx;
        color: #333;
        background: white;
        box-sizing: border-box;
        transition: all 0.3s ease;
        &.picker-input {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding-right: 16rpx;
        }
      }

      .form-textarea {
        width: 100%;
        min-height: 120rpx;
        padding: 16rpx 20rpx;
        border: 2rpx solid #e0e0e0;
        border-radius: 12rpx;
        font-size: 26rpx;
        color: #333;
        background: white;
        resize: none;
        box-sizing: border-box;
      }

      .contact-item {
        display: flex;
        gap: 16rpx;
        align-items: center;

        .form-input {
          flex: 1;
        }

        .auth-btn {
          padding: 0 24rpx;
          height: 72rpx;
          background: #07c160;
          color: white;
          border: none;
          border-radius: 12rpx;
          font-size: 24rpx;
          white-space: nowrap;
        }
      }
    }

    .form-row {
      display: flex;
      gap: 4%;
      
      .form-item.half {
        flex: 1;
      }
    }

    .bmi-display {
      background: #f5f5f5;
      padding: 20rpx;
      border-radius: 12rpx;
      margin-bottom: 24rpx;
      text-align: center;
      border: 1rpx solid #e0e0e0;

      .bmi-label {
        display: block;
        font-size: 24rpx;
        color: #666;
        margin-bottom: 8rpx;
      }

      .bmi-value {
        display: block;
        font-size: 36rpx;
        font-weight: bold;
        color: #333;
        margin-bottom: 8rpx;
      }

      .bmi-status {
        font-size: 24rpx;
        padding: 4rpx 16rpx;
        border-radius: 12rpx;

        &.normal {
          background: #d4edda;
          color: #155724;
        }

        &.thin {
          background: #fff3cd;
          color: #856404;
        }

        &.overweight {
          background: #f8d7da;
          color: #721c24;
        }
      }
    }
  }

  .modal-footer {
    padding: 28rpx 24rpx;
    border-top: 1rpx solid #f0f0f0;
    display: flex;
    gap: 24rpx;
    background: white;

    .modal-btn {
      flex: 1;
      height: 80rpx;
      border-radius: 12rpx;
      font-size: 28rpx;
      font-weight: 500;
      display: flex;
      align-items: center;
      justify-content: center;
      text-align: center;
      cursor: pointer;
      white-space: nowrap;
      min-width: 120rpx;

      &.cancel {
        background: #f5f5f5;
        color: #666;
        border: 1rpx solid #e0e0e0;
      }

      &.save {
        background: #07c160;
        color: white;
        border: 1rpx solid #07c160;
      }
    }
  }
}

// 模块配置弹窗样式
.module-modal {
  width: 90vw;
  max-height: 80vh;
  background: white;
  border-radius: 24rpx;
  overflow: hidden;
  position: relative;

  .modal-header {
    padding: 32rpx 24rpx;
    background: linear-gradient(135deg, #07c160, #05a84e);
    color: #ffffff;
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-radius: 24rpx 24rpx 0 0;

    .modal-title {
      font-size: 32rpx;
      font-weight: 600;
      color: #ffffff;
    }

    .close-btn {
      width: 48rpx;
      height: 48rpx;
      border-radius: 50%;
      background: rgba(255, 255, 255, 0.2);
      color: #ffffff;
      font-size: 24rpx;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: background 0.3s ease;

      &:hover {
        background: rgba(255, 255, 255, 0.3);
      }
    }
  }

  .modal-body {
    max-height: 60vh;
    overflow-y: auto;
    padding: 0 24rpx;

    .module-intro {
      padding: 20rpx 0;
      border-bottom: 1rpx solid #f0f0f0;
      margin-bottom: 20rpx;

      .intro-text {
        font-size: 28rpx;
        color: #666;
        line-height: 1.6;
      }
    }

    .module-list {
      .module-item {
        border: 2rpx solid #e8e8e8;
        border-radius: 16rpx;
        padding: 24rpx;
        margin-bottom: 16rpx;
        transition: all 0.3s ease;
        position: relative;

        &.active {
          border-color: #07c160;
          background: #f0f9f5;
        }

        .module-header {
          display: flex;
          align-items: flex-start;
          margin-bottom: 16rpx;

          .module-icon {
            font-size: 48rpx;
            margin-right: 16rpx;
          }

          .module-info {
            flex: 1;

            .module-name {
              display: block;
              font-size: 32rpx;
              font-weight: 600;
              color: #333;
              margin-bottom: 8rpx;
            }

            .module-desc {
              display: block;
              font-size: 26rpx;
              color: #666;
              line-height: 1.4;
            }
          }

          .module-check {
            color: #07c160;
            font-size: 36rpx;
            font-weight: bold;
          }
        }

        .module-indicators {
          .indicators-title {
            display: block;
            font-size: 24rpx;
            color: #666;
            margin-bottom: 12rpx;
            margin-top: 16rpx;

            &:first-child {
              margin-top: 0;
            }
          }

          .indicator-tags {
            display: flex;
            flex-wrap: wrap;
            gap: 8rpx;

            .indicator-tag {
              padding: 8rpx 16rpx;
              border-radius: 20rpx;
              font-size: 22rpx;
              white-space: nowrap;

              &.core {
                background: #e3f2fd;
                color: #1976d2;
                border: 1rpx solid #bbdefb;
              }

              &.additional {
                background: #f3e5f5;
                color: #7b1fa2;
                border: 1rpx solid #e1bee7;
              }
            }
          }
        }
      }
    }

    .module-tips {
      background: #f8f9fa;
      border-radius: 12rpx;
      padding: 20rpx;
      margin-top: 24rpx;

      .tips-title {
        display: block;
        font-size: 26rpx;
        font-weight: 600;
        color: #333;
        margin-bottom: 12rpx;
      }

      .tips-text {
        display: block;
        font-size: 24rpx;
        color: #666;
        line-height: 1.5;
        margin-bottom: 8rpx;

        &:last-child {
          margin-bottom: 0;
        }
      }
    }
  }

  .modal-footer {
    padding: 24rpx;
    background: #f8f9fa;
    border-top: 1rpx solid #e9ecef;
    display: flex;
    justify-content: flex-end;
    gap: 16rpx;
    border-radius: 0 0 24rpx 24rpx;

    .modal-btn {
      height: 72rpx;
      line-height: 72rpx;
      padding: 0 32rpx;
      border-radius: 12rpx;
      font-size: 28rpx;
      text-align: center;
      cursor: pointer;
      transition: all 0.3s ease;
      min-width: 120rpx;

      &.cancel {
        background: #f8f9fa;
        color: #6c757d;
        border: 1rpx solid #dee2e6;

        &:hover {
          background: #e9ecef;
          border-color: #adb5bd;
        }
      }

      &.save {
        background: linear-gradient(135deg, #07c160, #05a84e);
        color: #ffffff;
        border: none;
        font-weight: 600;

        &:hover {
          background: linear-gradient(135deg, #05a84e, #048141);
        }
      }
    }
  }
}
</style>