<template>
  <view class="container">
    <!-- 模块选择器 -->
    <view class="module-selector mb-24">
      <view class="selector-card card p-24">
        <view class="selector-header">
          <text class="selector-icon">{{ currentModule.icon }}</text>
          <view class="selector-info">
            <text class="selector-title">{{ currentModule.name }}</text>
            <text class="selector-desc">{{ currentModule.description }}</text>
          </view>
          <view class="selector-action" @click="showModulePicker">
            <text class="change-text">切换</text>
            <text class="arrow">></text>
          </view>
        </view>
      </view>
    </view>

    <!-- 今日记录提示 -->
    <view class="today-record-tip mb-24" v-if="hasTodayRecord">
      <view class="tip-card card p-20">
        <view class="tip-header">
          <text class="tip-icon">⚠️</text>
          <text class="tip-title">今日已有记录</text>
        </view>
        <text class="tip-content">今天已经记录过{{ currentModule.name }}数据，提交新数据将覆盖之前的记录</text>
      </view>
    </view>

    <!-- 数据录入表单 -->
    <view class="form-section">
      <view class="form-card card p-24">
        <view class="form-header">
          <text class="form-title">录入{{ currentModule.name }}数据</text>
          <text class="form-subtitle">请根据检验报告准确录入数据</text>
        </view>

        <!-- 检查日期 -->
        <view class="form-group mb-24">
          <view class="label-row">
            <text class="label required">检查日期</text>
          </view>
          <view class="input-wrapper">
            <picker 
              mode="date" 
              :value="formData.date" 
              @change="onDateChange"
              :end="today"
            >
              <view class="date-picker">
                <text class="date-text">{{ formData.date || '请选择检查日期' }}</text>
                <text class="date-icon">📅</text>
              </view>
            </picker>
          </view>
        </view>

        <!-- 动态指标表单 -->
        <view 
          v-for="indicator in currentModule.indicators" 
          :key="indicator.key"
          class="form-group mb-24"
        >
          <view class="label-row">
            <text class="label" :class="{ required: indicator.isCore }">
              {{ indicator.label }} ({{ indicator.description }})
            </text>
            <text class="unit">{{ indicator.unit }}</text>
          </view>
          
          <view class="input-wrapper" :class="{ 'input-error': errors[indicator.key] }">
            <input 
              v-model.number="formData[indicator.key]"
              type="digit"
              class="input"
              :placeholder="`请输入${indicator.label}值`"
              @input="clearError(indicator.key)"
            />
          </view>
          
          <!-- 正常范围提示 -->
          <view class="range-tip" v-if="indicator.normalRange">
            <text class="range-text">
              正常范围: {{ indicator.normalRange.min }} - {{ indicator.normalRange.max }} {{ indicator.unit }}
            </text>
          </view>
          
          <!-- 错误提示 -->
          <view class="error-tip" v-if="errors[indicator.key]">
            <text class="error-text">{{ errors[indicator.key] }}</text>
          </view>
        </view>

        <!-- 备注 -->
        <view class="form-group mb-32">
          <view class="label-row">
            <text class="label">备注</text>
          </view>
          <view class="textarea-wrapper">
            <textarea 
              v-model="formData.notes"
              class="textarea"
              placeholder="可添加检查相关的备注信息"
              maxlength="200"
            />
            <text class="char-count">{{ (formData.notes || '').length }}/200</text>
          </view>
        </view>

        <!-- 提交按钮 -->
        <view class="submit-section">
          <button 
            class="submit-btn" 
            :class="{ loading: isSubmitting }"
            @click="submitData"
            :disabled="isSubmitting"
          >
            <text v-if="isSubmitting">提交中...</text>
            <text v-else>提交数据</text>
          </button>
        </view>
      </view>
    </view>

    <!-- 模块选择弹窗 -->
    <view v-if="showModuleModal" class="modal-mask" @click="closeModuleModal">
      <view class="module-modal" @click.stop>
        <view class="modal-header">
          <text class="modal-title">选择监测模块</text>
          <view class="close-btn" @click="closeModuleModal">✕</view>
        </view>
        <view class="modal-body">
          <view 
            v-for="module in healthModules" 
            :key="module.id"
            class="module-option"
            :class="{ active: configStore.selectedModule === module.id }"
            @click="selectModule(module.id)"
          >
            <view class="module-icon">{{ module.icon }}</view>
            <view class="module-info">
              <text class="module-name">{{ module.name }}</text>
              <text class="module-desc">{{ module.description }}</text>
            </view>
            <view class="module-check" v-if="configStore.selectedModule === module.id">✓</view>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useConfigStore } from '@/store/config';
import { useHealthStore } from '@/store/health';
import { useUserStore } from '@/store/user';
import { healthModules } from '@/config/healthModules';
import type { HealthModule } from '@/config/healthModules';

const configStore = useConfigStore();
const healthStore = useHealthStore();
const userStore = useUserStore();

// 弹窗状态
const showModuleModal = ref(false);
const isSubmitting = ref(false);

// 当前日期
const today = new Date().toISOString().split('T')[0];

// 当前模块
const currentModule = computed(() => {
  return healthModules.find(m => m.id === configStore.selectedModule) || healthModules[0];
});

// 是否有今日记录
const hasTodayRecord = computed(() => {
  return configStore.hasTodayRecord(configStore.selectedModule);
});

// 表单数据
const formData = ref<any>({
  date: today,
  notes: ''
});

// 错误信息
const errors = ref<Record<string, string>>({});

// 初始化表单数据
const initFormData = () => {
  const data: any = {
    date: today,
    notes: ''
  };
  
  // 为当前模块的所有指标初始化空值
  currentModule.value.indicators.forEach(indicator => {
    data[indicator.key] = null;
  });
  
  formData.value = data;
  errors.value = {};
};

// 日期选择
const onDateChange = (e: any) => {
  formData.value.date = e.detail.value;
};

// 清除错误
const clearError = (field: string) => {
  if (errors.value[field]) {
    delete errors.value[field];
  }
};

// 验证表单
const validateForm = () => {
  const newErrors: Record<string, string> = {};
  
  // 检查日期
  if (!formData.value.date) {
    newErrors.date = '请选择检查日期';
  }
  
  // 检查核心指标
  currentModule.value.indicators.forEach(indicator => {
    if (indicator.isCore && (!formData.value[indicator.key] || formData.value[indicator.key] <= 0)) {
      newErrors[indicator.key] = `请输入${indicator.label}值`;
    }
  });
  
  errors.value = newErrors;
  return Object.keys(newErrors).length === 0;
};

// 提交数据
const submitData = async () => {
  if (!validateForm()) {
    uni.showToast({
      title: '请检查输入的数据',
      icon: 'none'
    });
    return;
  }
  
  if (!userStore.isLoggedIn) {
    uni.showToast({
      title: '请先登录',
      icon: 'none'
    });
    return;
  }
  
  isSubmitting.value = true;
  
  try {
    // 准备提交的数据
    const submitData: any = {
      date: formData.value.date,
      moduleId: currentModule.value.id,
      moduleName: currentModule.value.name,
      notes: formData.value.notes || '',
      userId: userStore.getCurrentUserId()
    };
    
    // 添加指标数据
    currentModule.value.indicators.forEach(indicator => {
      if (formData.value[indicator.key] !== null && formData.value[indicator.key] !== '') {
        submitData[indicator.key] = formData.value[indicator.key];
      }
    });
    
    // 提交到健康数据存储
    await healthStore.addRecord(submitData);
    
    // 更新模块的最后记录日期
    configStore.setModuleLastRecordDate(currentModule.value.id, formData.value.date);
    
    // 显示成功提示
    uni.showToast({
      title: '数据提交成功',
      icon: 'success'
    });
    
    // 重置表单
    initFormData();
    
    // 延迟跳转到趋势页面
    setTimeout(() => {
      uni.switchTab({
        url: '/pages/trend/trend'
      });
    }, 1500);
    
  } catch (error) {
    console.error('提交失败:', error);
    uni.showToast({
      title: '提交失败，请重试',
      icon: 'none'
    });
  } finally {
    isSubmitting.value = false;
  }
};

// 显示模块选择器
const showModulePicker = () => {
  showModuleModal.value = true;
};

// 关闭模块选择器
const closeModuleModal = () => {
  showModuleModal.value = false;
};

// 选择模块
const selectModule = (moduleId: string) => {
  configStore.setCurrentModule(moduleId);
  initFormData(); // 重新初始化表单数据
  closeModuleModal();
  
  uni.showToast({
    title: `已切换至${currentModule.value.name}`,
    icon: 'success'
  });
};

// 生命周期
onMounted(() => {
  // 初始化配置
  configStore.loadFromStorage();
  
  // 初始化表单数据
  initFormData();
});
</script>

<style lang="scss" scoped>
.container {
  min-height: 100vh;
  background: #f5f5f5;
  padding: 20rpx;
}

.card {
  background: white;
  border-radius: 16rpx;
  box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.05);
}

.mb-24 {
  margin-bottom: 24rpx;
}

.mb-32 {
  margin-bottom: 32rpx;
}

.p-20 {
  padding: 20rpx;
}

.p-24 {
  padding: 24rpx;
}

// 模块选择器
.module-selector {
  .selector-card {
    .selector-header {
      display: flex;
      align-items: center;
      
      .selector-icon {
        font-size: 48rpx;
        margin-right: 16rpx;
      }
      
      .selector-info {
        flex: 1;
        
        .selector-title {
          display: block;
          font-size: 32rpx;
          font-weight: 600;
          color: #333;
          margin-bottom: 4rpx;
        }
        
        .selector-desc {
          display: block;
          font-size: 24rpx;
          color: #666;
        }
      }
      
      .selector-action {
        display: flex;
        align-items: center;
        color: #07c160;
        
        .change-text {
          font-size: 28rpx;
          margin-right: 8rpx;
        }
        
        .arrow {
          font-size: 24rpx;
        }
      }
    }
  }
}

// 今日记录提示
.today-record-tip {
  .tip-card {
    border-left: 6rpx solid #ff9800;
    background: #fff8e1;
    
    .tip-header {
      display: flex;
      align-items: center;
      margin-bottom: 8rpx;
      
      .tip-icon {
        font-size: 32rpx;
        margin-right: 12rpx;
      }
      
      .tip-title {
        font-size: 28rpx;
        font-weight: 600;
        color: #e65100;
      }
    }
    
    .tip-content {
      font-size: 24rpx;
      color: #f57c00;
      line-height: 1.5;
    }
  }
}

/* 表单 */
.form-section {
  .form-card {
    .form-header {
      margin-bottom: 32rpx;
      padding-bottom: 20rpx;
      border-bottom: 1rpx solid #f0f0f0;
      
      .form-title {
        display: block;
        font-size: 36rpx;
        font-weight: 600;
        color: #333;
        margin-bottom: 8rpx;
      }
      
      .form-subtitle {
        display: block;
        font-size: 24rpx;
        color: #666;
      }
    }
    
    .form-group {
      .label-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 16rpx;
        
        .label {
          font-size: 28rpx;
          color: #333;
          font-weight: 500;
          
          &.required::after {
            content: ' *';
            color: #ff4757;
          }
        }
        
        .unit {
          font-size: 24rpx;
          color: #666;
          background: #f5f5f5;
          padding: 4rpx 12rpx;
          border-radius: 8rpx;
        }
      }
      
      .input-wrapper {
        border: 2rpx solid #e8e8e8;
        border-radius: 12rpx;
        overflow: hidden;
        transition: border-color 0.3s;
        
        &.input-error {
          border-color: #ff4757;
        }
        
        .input {
          width: 100%;
          height: 88rpx;
          padding: 0 20rpx;
          font-size: 28rpx;
          background: transparent;
          
          &::placeholder {
            color: #999;
          }
        }
        
        .date-picker {
          height: 88rpx;
          padding: 0 20rpx;
          display: flex;
          align-items: center;
          justify-content: space-between;
          
          .date-text {
            font-size: 28rpx;
            color: #333;
          }
          
          .date-icon {
            font-size: 24rpx;
          }
        }
      }
      
      .textarea-wrapper {
        position: relative;
        border: 2rpx solid #e8e8e8;
        border-radius: 12rpx;
        
        .textarea {
          width: 100%;
          min-height: 120rpx;
          padding: 20rpx;
          font-size: 28rpx;
          line-height: 1.5;
          
          &::placeholder {
            color: #999;
          }
        }
        
        .char-count {
          position: absolute;
          bottom: 8rpx;
          right: 12rpx;
          font-size: 20rpx;
          color: #999;
        }
      }
      
      .range-tip {
        margin-top: 8rpx;
        
        .range-text {
          font-size: 22rpx;
          color: #666;
          background: #f8f9fa;
          padding: 6rpx 12rpx;
          border-radius: 8rpx;
        }
      }
      
      .error-tip {
        margin-top: 8rpx;
        
        .error-text {
          font-size: 22rpx;
          color: #ff4757;
        }
      }
    }
    
    .submit-section {
      margin-top: 40rpx;
      
      .submit-btn {
        width: 100%;
        height: 88rpx;
        background: #07c160;
        color: white;
        border: none;
        border-radius: 12rpx;
        font-size: 32rpx;
        font-weight: 600;
        display: flex;
        align-items: center;
        justify-content: center;
        
        &.loading {
          background: #999;
        }
        
        &:disabled {
          background: #999;
        }
      }
    }
  }
}

/* 模块选择弹窗 */
.modal-mask {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.6);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  animation: fadeIn 0.3s ease-out;
}

@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

.module-modal {
  width: 90vw;
  max-width: 640rpx;
  max-height: 80vh;
  background: white;
  border-radius: 24rpx;
  overflow: hidden;
  box-shadow: 0 20rpx 60rpx rgba(0, 0, 0, 0.3);
  animation: slideUp 0.3s ease-out;
}

@keyframes slideUp {
  from {
    transform: translateY(100rpx);
    opacity: 0;
  }
  to {
    transform: translateY(0);
    opacity: 1;
  }
}

.modal-header {
  padding: 40rpx 32rpx 32rpx;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  display: flex;
  align-items: center;
  justify-content: space-between;
  
  .modal-title {
    font-size: 36rpx;
    font-weight: 700;
    color: white;
  }
  
  .close-btn {
    width: 56rpx;
    height: 56rpx;
    display: flex;
    align-items: center;
    justify-content: center;
    color: white;
    font-size: 32rpx;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.2);
    transition: all 0.3s;
    
    &:active {
      background: rgba(255, 255, 255, 0.3);
      transform: scale(0.95);
    }
  }
}

.modal-body {
  padding: 32rpx 24rpx;
  max-height: 60vh;
  overflow-y: auto;
  
  .module-option {
    display: flex;
    align-items: center;
    padding: 24rpx 20rpx;
    border-radius: 16rpx;
    margin-bottom: 16rpx;
    border: 3rpx solid transparent;
    background: #f8f9fa;
    transition: all 0.3s ease;
    position: relative;
    
    &:hover {
      transform: translateY(-2rpx);
      box-shadow: 0 8rpx 25rpx rgba(0, 0, 0, 0.1);
    }
    
    &.active {
      border-color: #07c160;
      background: linear-gradient(135deg, #e8f5e8 0%, #f0f9f0 100%);
      box-shadow: 0 8rpx 25rpx rgba(7, 193, 96, 0.2);
    }
    
    .module-icon {
      font-size: 48rpx;
      margin-right: 20rpx;
      width: 80rpx;
      text-align: center;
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
      width: 48rpx;
      height: 48rpx;
      border-radius: 50%;
      background: #07c160;
      color: white;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 28rpx;
      font-weight: bold;
      animation: checkIn 0.3s ease-out;
    }
  }
}

@keyframes checkIn {
  from {
    transform: scale(0);
    opacity: 0;
  }
  to {
    transform: scale(1);
    opacity: 1;
  }
}
</style>
