<template>
  <view class="container">
    <!-- 未登录提示 -->
    <view v-if="!userStore.isLoggedIn" class="login-required card p-32">
      <view class="prompt-icon">🔒</view>
      <view class="prompt-title">需要登录</view>
      <view class="prompt-desc">查看历史记录需要先登录</view>
      <button class="login-btn" @click="goToLogin">立即登录</button>
    </view>

    <template v-else>
      <!-- 模块筛选 -->
      <view class="filter-bar card p-24 mb-24">
        <view class="module-selector">
          <text class="filter-title">健康模块:</text>
          <view class="module-options">
            <text 
              v-for="module in healthModules" 
              :key="module.id"
              class="module-option"
              :class="{ active: selectedModule === module.id }"
              @click="selectModule(module.id)"
            >
              {{ module.name }}
            </text>
          </view>
        </view>
      </view>

      <!-- 加载状态 -->
      <view v-if="loading" class="loading-state">
        <text class="loading-text">正在加载历史记录...</text>
      </view>

      <!-- 历史记录列表 -->
      <view v-else-if="filteredRecords.length > 0" class="history-list">
        <view 
          v-for="record in filteredRecords" 
          :key="record.id"
          class="record-item card p-24 mb-16"
          @click="viewDetail(record)"
        >
          <view class="record-header">
            <text class="record-date">{{ formatDate(record.date) }}</text>
            <view class="module-tag">
              <text class="module-name">{{ record.moduleName || getCurrentModuleName(record.moduleId) }}</text>
            </view>
          </view>
          
          <view class="record-data">
            <view 
              v-for="indicator in getCoreIndicators(record.moduleId || 'thyroid')" 
              :key="indicator.key"
              class="data-item"
            >
              <text class="data-label">{{ indicator.label }}</text>
              <text 
                class="data-value" 
                :class="getIndicatorStatusClass(record.moduleId || 'thyroid', indicator.key, (record as any)[indicator.key])"
              >
                {{ formatIndicatorValue((record as any)[indicator.key]) }}
              </text>
              <text class="data-unit">{{ indicator.unit }}</text>
            </view>
          </view>

          <view v-if="record.notes" class="record-note">
            <text class="note-icon">📝</text>
            <text class="note-text">{{ record.notes }}</text>
          </view>
        </view>
      </view>

      <!-- 空状态 -->
      <view v-else class="empty-state">
        <view class="empty-icon">📊</view>
        <text class="empty-text">暂无检测记录</text>
        <text class="empty-desc">开始记录您的{{ getCurrentModuleName(selectedModule) }}健康数据</text>
        <button class="upload-btn" @click="goToUpload">
          <text class="upload-icon">📝</text>
          <text>立即上传</text>
        </button>
      </view>

      <!-- 统计信息 -->
      <view v-if="filteredRecords.length > 0" class="statistics card p-24 mt-24">
        <view class="section-title mb-16">📈 {{ getCurrentModuleName(selectedModule) }}统计</view>
        <view class="stats-grid">
          <view class="stat-item">
            <text class="stat-label">总记录数</text>
            <text class="stat-value">{{ filteredRecords.length }}</text>
          </view>
          <view class="stat-item">
            <text class="stat-label">最近检查</text>
            <text class="stat-value">{{ getLastCheckDays() }}天前</text>
          </view>
        </view>
      </view>
    </template>
  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import { useHealthStore } from '@/store/health'
import { useUserStore } from '@/store/user'
import { useConfigStore } from '@/store/config'
import { healthModules, getCoreIndicators, isIndicatorNormal, getModuleById } from '@/config/healthModules'

const healthStore = useHealthStore();
const userStore = useUserStore();
const configStore = useConfigStore();

// 响应式数据
const loading = ref(false);
const selectedModule = ref(configStore.currentModule);

// 当前模块
const currentModule = computed(() => {
  return getModuleById(selectedModule.value) || healthModules[0];
});

// 过滤后的记录
const filteredRecords = computed(() => {
  return healthStore.records.filter((record: any) => 
    record.moduleId === selectedModule.value
  ).sort((a: any, b: any) => 
    new Date(b.date).getTime() - new Date(a.date).getTime()
  );
});

// 方法
const goToLogin = () => {
  uni.navigateTo({
    url: '/pages/login/login'
  });
};

const selectModule = async (moduleId: string) => {
  // 游客模式下不允许切换模块
  if (!userStore.isLoggedIn) {
    uni.showModal({
      title: '需要登录',
      content: '查看历史记录需要先登录，是否前往登录？',
      success: (res) => {
        if (res.confirm) {
          goToLogin();
        }
      }
    });
    return;
  }
  
  if (selectedModule.value === moduleId) return;
  
  selectedModule.value = moduleId;
  configStore.setCurrentModule(moduleId);
  
  // 重新加载该模块的数据
  loading.value = true;
  try {
    await healthStore.loadRecords(moduleId);
  } catch (error) {
    console.error('切换模块时加载数据失败:', error);
  } finally {
    loading.value = false;
  }
};

const getCurrentModuleName = (moduleId: string) => {
  const module = getModuleById(moduleId);
  return module?.name || '健康';
};

const formatDate = (date: string) => {
  const d = new Date(date);
  return `${d.getMonth() + 1}月${d.getDate()}日`;
};

const formatIndicatorValue = (value: any) => {
  if (value === undefined || value === null) return '--';
  if (typeof value === 'number') {
    return value.toFixed(2);
  }
  return String(value);
};

const getIndicatorStatusClass = (moduleId: string, indicatorKey: string, value: any) => {
  if (value === undefined || value === null) return '';
  
  const isNormal = isIndicatorNormal(moduleId, indicatorKey, Number(value));
  return {
    'indicator-normal': isNormal,
    'indicator-abnormal': !isNormal
  };
};

const getLastCheckDays = () => {
  if (filteredRecords.value.length === 0) return 0;
  
  const lastRecord = filteredRecords.value[0];
  const lastDate = new Date(lastRecord.date);
  const today = new Date();
  const diffTime = Math.abs(today.getTime() - lastDate.getTime());
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
};

const viewDetail = (record: any) => {
  // 这里可以跳转到详情页面
  console.log('查看详情:', record);
};

const goToUpload = () => {
  uni.switchTab({
    url: '/pages/upload/upload-full'
  });
};

// 生命周期
onShow(async () => {
  // 游客模式下不加载数据
  if (!userStore.isLoggedIn) {
    console.log('游客模式，不加载历史记录');
    return;
  }
  
  // 已登录，加载数据
  loading.value = true;
  try {
    await healthStore.loadRecords(selectedModule.value);
  } catch (error) {
    console.error('加载历史记录失败:', error);
    uni.showToast({
      title: '加载失败',
      icon: 'none'
    });
  } finally {
    loading.value = false;
  }
});
onMounted(async () => {
  loading.value = true;
  try {
    // 加载当前模块的数据
    await healthStore.loadRecords(selectedModule.value);
  } catch (error) {
    console.error('加载记录失败:', error);
  } finally {
    loading.value = false;
  }
});

onShow(async () => {
  console.log('历史页面显示 - 重新加载数据')
  loading.value = true;
  try {
    await healthStore.loadRecords(selectedModule.value);
  } catch (error) {
    console.error('页面显示时加载数据失败:', error);
  } finally {
    loading.value = false;
  }
});

// 监听配置变化
watch(() => configStore.currentModule, async (newModule) => {
  if (selectedModule.value !== newModule) {
    selectedModule.value = newModule;
    // 加载新模块的数据
    loading.value = true;
    try {
      await healthStore.loadRecords(newModule);
    } catch (error) {
      console.error('切换模块时加载数据失败:', error);
    } finally {
      loading.value = false;
    }
  }
});
</script>

<style lang="scss" scoped>
@import '@/styles/login-required.scss';

.container {
  min-height: 100vh;
  background: #f5f7fa;
  padding: 24rpx;
}

.card {
  background: #fff;
  border-radius: 16rpx;
  box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.1);
}

.p-24 {
  padding: 24rpx;
}

.mb-24 {
  margin-bottom: 24rpx;
}

.mb-16 {
  margin-bottom: 16rpx;
}

.mt-24 {
  margin-top: 24rpx;
}

/* 筛选栏 */
.filter-bar {
  .filter-title {
    font-size: 28rpx;
    font-weight: 600;
    color: #333;
    margin-right: 24rpx;
  }
  
  .module-options {
    display: flex;
    gap: 16rpx;
    flex-wrap: wrap;
  }
  
  .module-option {
    padding: 12rpx 24rpx;
    background: #f5f7fa;
    border-radius: 24rpx;
    font-size: 24rpx;
    color: #666;
    transition: all 0.3s;
    
    &.active {
      background: #007aff;
      color: #fff;
    }
  }
}

/* 记录项 */
.record-item {
  .record-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 24rpx;
  }
  
  .record-date {
    font-size: 32rpx;
    font-weight: 600;
    color: #333;
  }
  
  .module-tag {
    padding: 8rpx 16rpx;
    background: #e3f2fd;
    border-radius: 16rpx;
    
    .module-name {
      font-size: 22rpx;
      color: #1976d2;
    }
  }
  
  .record-data {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 24rpx;
    margin-bottom: 24rpx;
  }
  
  .data-item {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 16rpx;
    background: #f8f9fa;
    border-radius: 12rpx;
  }
  
  .data-label {
    font-size: 22rpx;
    color: #666;
    margin-bottom: 8rpx;
  }
  
  .data-value {
    font-size: 32rpx;
    font-weight: 600;
    margin-bottom: 4rpx;
    
    &.indicator-normal {
      color: #52c41a;
    }
    
    &.indicator-abnormal {
      color: #ff4d4f;
    }
  }
  
  .data-unit {
    font-size: 20rpx;
    color: #999;
  }
  
  .record-note {
    display: flex;
    align-items: center;
    padding: 16rpx;
    background: #f6ffed;
    border-radius: 8rpx;
    margin-top: 16rpx;
    
    .note-icon {
      margin-right: 12rpx;
    }
    
    .note-text {
      font-size: 24rpx;
      color: #666;
      flex: 1;
    }
  }
}

/* 空状态 */
.empty-state {
  text-align: center;
  padding: 80rpx 40rpx;
  
  .empty-icon {
    font-size: 120rpx;
    margin-bottom: 32rpx;
  }
  
  .empty-text {
    font-size: 32rpx;
    color: #333;
    margin-bottom: 16rpx;
    display: block;
  }
  
  .empty-desc {
    font-size: 28rpx;
    color: #999;
    margin-bottom: 40rpx;
    display: block;
  }
  
  .upload-btn {
    display: inline-flex;
    align-items: center;
    padding: 16rpx 32rpx;
    background: #007aff;
    color: #fff;
    border-radius: 24rpx;
    font-size: 28rpx;
    
    .upload-icon {
      margin-right: 12rpx;
    }
  }
}

/* 统计信息 */
.statistics {
  .section-title {
    font-size: 28rpx;
    font-weight: 600;
    color: #333;
  }
  
  .stats-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 24rpx;
  }
  
  .stat-item {
    text-align: center;
    padding: 24rpx;
    background: #f8f9fa;
    border-radius: 12rpx;
  }
  
  .stat-label {
    font-size: 24rpx;
    color: #666;
    margin-bottom: 8rpx;
    display: block;
  }
  
  .stat-value {
    font-size: 32rpx;
    font-weight: 600;
    color: #333;
    
    &.normal {
      color: #52c41a;
    }
    
    &.abnormal {
      color: #ff4d4f;
    }
  }
}

/* 加载状态 */
.loading-state {
  text-align: center;
  padding: 80rpx 40rpx;
  
  .loading-text {
    font-size: 28rpx;
    color: #666;
  }
}
</style>
