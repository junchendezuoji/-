<template>
  <view class="container">
    <!-- 快速操作提示 -->
      <view class="tips-section mb-24">
        <view class="tips-card card p-24">
          <view class="tips-header">
            <text class="tips-icon">提示</text>
            <text class="tips-title">数据录入提示</text>
          </view>
          <text class="tips-content">请根据检验报告准确录入数据，核心指标(TSH、FT3、FT4)为必填项</text>
        </view>
      </view>

      <!-- 历史记录快览 -->
      <view class="history-section mb-24" v-if="historyRecords.length > 0">
        <view class="section-header card p-20 mb-16">
          <view class="header-content">
            <view class="header-left">
              <text class="section-title">最近记录</text>
              <text class="section-subtitle">{{ historyRecords.length }}条记录</text>
            </view>
            <view class="header-right" @click="goToHistory">
              <text class="view-all">查看全部</text>
              <text class="arrow">></text>
            </view>
          </view>
        </view>
        
        <view class="history-preview">
          <view 
            v-for="record in recentRecords" 
            :key="record.id"
            class="history-item card p-20 mb-12"
            @click="viewRecord(record)"
          >
            <view class="record-header">
              <text class="record-date">{{ formatDate(record.date) }}</text>
              <view class="record-status" :class="getStatusClass(record)">
                <text class="status-text">{{ getStatusText(record) }}</text>
              </view>
            </view>
            
            <view class="record-summary">
              <view class="summary-item">
                <text class="summary-label">TSH</text>
                <text class="summary-value" :class="getValueClass('tsh', record.tsh)">
                  {{ record.tsh.toFixed(2) }}
                </text>
              </view>
              <view class="summary-item">
              <text class="summary-label">FT3</text>
              <text class="summary-value" :class="getValueClass('ft3', record.ft3)">
                {{ record.ft3.toFixed(1) }}
              </text>
            </view>
            <view class="summary-item">
              <text class="summary-label">FT4</text>
              <text class="summary-value" :class="getValueClass('ft4', record.ft4)">
                {{ record.ft4.toFixed(1) }}
              </text>
            </view>
          </view>
        </view>
      </view>
    </view>

    <!-- 数据录入表单 -->
    <view class="form-section">
      <view class="form-header card p-24 mb-16">
        <text class="form-title">录入{{ currentModule.name }}检查数据</text>
        <text class="form-subtitle">请根据检验报告准确填写</text>
      </view>

      <view class="form card p-24">
        <!-- 检查日期 -->
        <view class="form-group mb-24">
          <text class="group-title">检查信息</text>
          <view class="form-item">
            <view class="label-wrapper">
              <text class="label required">检查日期</text>
            </view>
            <picker mode="date" :value="formData.date" @change="onDateChange" :end="todayStr">
              <view class="date-picker" :class="{ 'picker-error': errors.date }">
                <text class="date-text" :class="{ placeholder: !formData.date }">
                  {{ formData.date ? formatDisplayDate(formData.date) : '请选择检查日期' }}
                </text>
                <text class="picker-arrow">选择</text>
              </view>
            </picker>
            <text v-if="errors.date" class="error-text">{{ errors.date }}</text>
          </view>
          
          <view class="form-item">
            <view class="label-wrapper">
              <text class="label">检查医院</text>
            </view>
            <input 
              v-model="formData.hospital" 
              type="text" 
              placeholder="如：北京协和医院(可选)"
              class="input"
            />
          </view>
        </view>

        <!-- 核心指标 - 动态显示当前模块的字段 -->
        <view class="form-group mb-24">
          <text class="group-title">
            <text class="title-icon">核心</text>
            核心指标
            <text class="required-note">(必填)</text>
          </text>
          
          <view 
            v-for="field in getFormFields.filter(f => f.required)" 
            :key="field.key"
            class="form-item"
          >
            <view class="label-wrapper">
              <text class="label required">{{ field.label }}</text>
              <view class="help-icon" @click="showHelp(field.key)">?</view>
            </view>
            <view class="input-wrapper" :class="{ 'input-error': errors[field.key] }">
              <input 
                :value="formData[field.key]" 
                @input="(e) => formData[field.key] = e.detail.value"
                type="digit" 
                :placeholder="field.range"
                class="input"
                @blur="validateField(field.key)"
                @focus="clearError(field.key)"
              />
              <text class="unit">{{ field.unit }}</text>
            </view>
            <view class="field-info">
              <text class="reference">参考范围：{{ field.range }} {{ field.unit }}</text>
              <view v-if="formData[field.key]" class="value-status" :class="getFieldStatus(field.key, formData[field.key])">
                <text class="status-text">{{ getFieldStatusText(field.key, formData[field.key]) }}</text>
              </view>
            </view>
            <text v-if="errors[field.key]" class="error-text">{{ errors[field.key] }}</text>
          </view>
        </view>

        <!-- 补充指标 - 动态显示当前模块的可选字段 -->
        <view class="form-group mb-24" v-if="getFormFields.filter(f => !f.required).length > 0">
          <text class="group-title">
            <text class="title-icon">补充</text>
            补充指标
            <text class="optional-note">(可选)</text>
          </text>
          
          <view 
            v-for="field in getFormFields.filter(f => !f.required)" 
            :key="field.key"
            class="form-item"
          >
            <view class="label-wrapper">
              <text class="label">{{ field.label }}</text>
              <view class="help-icon" @click="showHelp(field.key)">?</view>
            </view>
            <view class="input-wrapper">
              <input 
                :value="formData[field.key]" 
                @input="(e) => formData[field.key] = e.detail.value"
                type="digit" 
                :placeholder="field.range"
                class="input"
              />
              <text class="unit">{{ field.unit }}</text>
            </view>
            <view class="field-info">
              <text class="reference">参考范围：{{ field.range }} {{ field.unit }}</text>
              <view v-if="formData[field.key]" class="value-status" :class="getFieldStatus(field.key, formData[field.key])">
                <text class="status-text">{{ getFieldStatusText(field.key, formData[field.key]) }}</text>
              </view>
            </view>
          </view>
        </view>

        <!-- 症状记录 -->
        <view class="form-group mb-24">
          <text class="group-title">
            <text class="title-icon">症状</text>
            症状记录
            <text class="optional-note">(可选)</text>
          </text>
          <text class="group-desc">请选择您近期出现的相关症状</text>
          <view class="symptoms-grid">
            <view 
              v-for="symptom in availableSymptoms" 
              :key="symptom"
              class="symptom-tag"
              :class="{ active: formData.symptoms.includes(symptom) }"
              @click="toggleSymptom(symptom)"
            >
              {{ symptom }}
            </view>
          </view>
        </view>

        <!-- 用药情况 -->
        <view class="form-group mb-24">
          <text class="group-title">
            <text class="title-icon">用药</text>
            用药情况
            <text class="optional-note">(可选)</text>
          </text>
          
          <view class="form-item">
            <view class="label-wrapper">
              <text class="label">药物名称</text>
            </view>
            <input 
              v-model="formData.medication" 
              type="text" 
              placeholder="如：优甲乐、甲巯咪唑等"
              class="input"
            />
          </view>
          
          <view class="form-item">
            <view class="label-wrapper">
              <text class="label">用药剂量</text>
            </view>
            <input 
              v-model="formData.dosage" 
              type="text" 
              placeholder="如：50μg/日、10mg 每日两次"
              class="input"
            />
          </view>
        </view>

        <!-- 备注 -->
        <view class="form-group mb-32">
          <text class="group-title">
            <text class="title-icon">备注</text>
            备注信息
            <text class="optional-note">(可选)</text>
          </text>
          <view class="form-item">
            <textarea 
              v-model="formData.notes" 
              placeholder="请输入其他需要记录的信息，如：医生建议、特殊情况说明等"
              class="textarea"
              maxlength="500"
              show-confirm-bar="false"
            />
            <view class="char-count">{{ formData.notes.length }}/500</view>
          </view>
        </view>

        <!-- 提交按钮 -->
        <view class="submit-section">
          <view class="submit-tips" v-if="!isFormValid">
            <text class="tips-text">注意：请填写完整的核心指标数据</text>
          </view>
          <button 
            class="submit-btn" 
            @click="handleSubmit" 
            :disabled="!isFormValid || loading"
            :class="{ loading: loading, disabled: !isFormValid }"
          >
            <text v-if="loading" class="loading-icon">加载中</text>
            {{ loading ? '保存中...' : '保存检查数据' }}
          </button>
          
          <view class="action-buttons">
            <button class="reset-btn" @click="resetForm" :disabled="loading">
              清空表单
            </button>
            <button class="draft-btn" @click="saveDraft" :disabled="loading">
              保存草稿
            </button>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, nextTick } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { useHealthStore } from '@/store/health'
import { useUserStore } from '@/store/user'
import { useConfigStore } from '@/store/config'
import { getModuleById } from '@/config/healthModules'
import type { ThyroidRecord } from '@/store/health'

const healthStore = useHealthStore()
const userStore = useUserStore()
const configStore = useConfigStore()

// 获取当前模块配置
const currentModule = computed(() => {
  return getModuleById(configStore.currentModule) || { name: '甲状腺' }
})

// 动态表单数据 - 根据模块返回不同的数据结构
const formData = ref({
  date: '',
  hospital: '',
  // 甲状腺模块字段
  tsh: '',
  ft3: '',
  ft4: '',
  t3: '',
  t4: '',
  tgab: '',
  tpoab: '',
  trab: '',
  tg: '',
  ast: '',
  wbc: '',
  tsl: '',
  ptu: '',
  afp: '',
  // 血糖模块字段
  fastingGlucose: '',
  postprandialGlucose: '',
  hba1c: '',
  insulinLevel: '',
  cPeptide: '',
  // 胆固醇模块字段
  totalCholesterol: '',
  ldlCholesterol: '',
  hdlCholesterol: '',
  triglycerides: '',
  apoA1: '',
  apoB: '',
  // 通用字段
  symptoms: [] as string[],
  medication: '',
  dosage: '',
  notes: ''
})

// 动态错误状态 - 根据模块返回不同的必填字段
const errors = ref({
  date: '',
  // 甲状腺必填
  tsh: '',
  ft3: '',
  ft4: '',
  // 血糖必填
  fastingGlucose: '',
  hba1c: '',
  // 胆固醇必填
  totalCholesterol: '',
  ldlCholesterol: '',
  hdlCholesterol: ''
})

// 获取当前模块的必填字段
const getRequiredFields = computed(() => {
  switch (configStore.currentModule) {
    case 'bloodSugar':
      return ['date', 'fastingGlucose', 'hba1c']
    case 'cholesterol':
      return ['date', 'totalCholesterol', 'ldlCholesterol', 'hdlCholesterol']
    case 'thyroid':
    default:
      return ['date', 'tsh', 'ft3', 'ft4']
  }
})

// 获取当前模块的表单字段配置
const getFormFields = computed(() => {
  switch (configStore.currentModule) {
    case 'bloodSugar':
      return [
        { key: 'fastingGlucose', label: '空腹血糖', unit: 'mmol/L', range: '3.9-6.1', required: true },
        { key: 'postprandialGlucose', label: '餐后血糖', unit: 'mmol/L', range: '<7.8', required: false },
        { key: 'hba1c', label: '糖化血红蛋白', unit: '%', range: '<6.5', required: true },
        { key: 'insulinLevel', label: '胰岛素水平', unit: 'mIU/L', range: '6-27', required: false },
        { key: 'cPeptide', label: 'C肽', unit: 'ng/mL', range: '1.1-4.4', required: false },
      ]
    case 'cholesterol':
      return [
        { key: 'totalCholesterol', label: '总胆固醇', unit: 'mmol/L', range: '<5.2', required: true },
        { key: 'ldlCholesterol', label: '低密度脂蛋白', unit: 'mmol/L', range: '<3.4', required: true },
        { key: 'hdlCholesterol', label: '高密度脂蛋白', unit: 'mmol/L', range: '>1.0', required: true },
        { key: 'triglycerides', label: '甘油三酯', unit: 'mmol/L', range: '<1.7', required: false },
        { key: 'apoA1', label: '载脂蛋白A1', unit: 'g/L', range: '1.0-1.6', required: false },
        { key: 'apoB', label: '载脂蛋白B', unit: 'g/L', range: '0.6-1.1', required: false },
      ]
    case 'thyroid':
    default:
      return [
        { key: 'tsh', label: 'TSH (促甲状腺激素)', unit: 'mIU/L', range: '0.4-4.0', required: true },
        { key: 'ft3', label: 'FT3 (游离三碘甲状腺原氨酸)', unit: 'pmol/L', range: '2.3-4.2', required: true },
        { key: 'ft4', label: 'FT4 (游离甲状腺素)', unit: 'pmol/L', range: '9.0-19.0', required: true },
        { key: 't3', label: 'T3 (三碘甲状腺原氨酸)', unit: 'nmol/L', range: '1.3-3.1', required: false },
        { key: 't4', label: 'T4 (甲状腺素)', unit: 'nmol/L', range: '66-181', required: false },
        { key: 'tgab', label: 'TGAb (甲状腺球蛋白抗体)', unit: 'IU/mL', range: '<115', required: false },
        { key: 'tpoab', label: 'TPOAb (甲状腺过氧化物酶抗体)', unit: 'IU/mL', range: '<34', required: false },
        { key: 'trab', label: 'TRAb (促甲状腺激素受体抗体)', unit: 'IU/L', range: '<1.75', required: false },
        { key: 'tg', label: 'Tg (甲状腺球蛋白)', unit: 'ng/mL', range: '1.4-78', required: false },
      ]
  }
})

// 状态
const loading = ref(false)
const todayStr = ref('')

// 可选症状列表
const availableSymptoms = ref([
  '心悸', '手抖', '多汗', '怕热', '体重下降', '失眠', '易怒', '疲劳',
  '怕冷', '体重增加', '嗜睡', '记忆力下降', '便秘', '皮肤干燥', 
  '头发稀疏', '情绪低落', '食欲不振', '月经不调'
])

// 参考范围配置
const referenceRanges = {
  tsh: { min: 0.4, max: 4.0, unit: 'mIU/L' },
  ft3: { min: 2.3, max: 4.2, unit: 'pmol/L' },
  ft4: { min: 9.0, max: 19.0, unit: 'pmol/L' },
  t3: { min: 1.2, max: 2.8, unit: 'nmol/L' },
  t4: { min: 58, max: 128, unit: 'nmol/L' },
  // 新增参数的参考范围
  ast: { min: 8, max: 40, unit: 'U/L' },
  wbc: { min: 4.0, max: 10.0, unit: '×10⁹/L' },
  tsl: { min: 12, max: 28, unit: 'mg/L' },
  ptu: { min: 0.5, max: 2.0, unit: 'mg/L' },
  afp: { min: 0, max: 10, unit: 'ng/mL' }
}

// 计算属性
const historyRecords = computed(() => {
  return healthStore.records.slice().sort((a, b) => 
    new Date(b.date).getTime() - new Date(a.date).getTime()
  )
})

const recentRecords = computed(() => {
  return historyRecords.value.slice(0, 3)
})

const isFormValid = computed(() => {
  // 基础验证：日期
  const hasDate = formData.value.date && !errors.value.date
  
  // 根据模块验证必填字段
  switch (configStore.currentModule) {
    case 'bloodSugar':
      return hasDate && 
             formData.value.fastingGlucose && 
             formData.value.hba1c &&
             !errors.value.fastingGlucose &&
             !errors.value.hba1c
    
    case 'cholesterol':
      return hasDate && 
             formData.value.totalCholesterol && 
             formData.value.ldlCholesterol && 
             formData.value.hdlCholesterol &&
             !errors.value.totalCholesterol &&
             !errors.value.ldlCholesterol &&
             !errors.value.hdlCholesterol
    
    case 'thyroid':
    default:
      return hasDate && 
             formData.value.tsh && 
             formData.value.ft3 && 
             formData.value.ft4 &&
             !errors.value.tsh &&
             !errors.value.ft3 &&
             !errors.value.ft4
  }
})

// 验证方法
const validateField = (field: string) => {
  const value = formData.value[field as keyof typeof formData.value]
  
  switch (field) {
    case 'date':
      if (!value) {
        errors.value.date = '请选择检查日期'
      } else if (new Date(value as string) > new Date()) {
        errors.value.date = '检查日期不能晚于今天'
      } else {
        errors.value.date = ''
      }
      break
      
    // 甲状腺必填字段
    case 'tsh':
    case 'ft3':
    case 'ft4':
    // 血糖必填字段
    case 'fastingGlucose':
    case 'hba1c':
    // 胆固醇必填字段
    case 'totalCholesterol':
    case 'ldlCholesterol':
    case 'hdlCholesterol':
      if (!value) {
        errors.value[field as keyof typeof errors.value] = '此项为必填项'
      } else {
        const numValue = parseFloat(value as string)
        if (isNaN(numValue) || numValue <= 0) {
          errors.value[field as keyof typeof errors.value] = '请输入有效的数值'
        } else {
          errors.value[field as keyof typeof errors.value] = ''
        }
      }
      break
  }
}

const clearError = (field: string) => {
  if (field in errors.value) {
    errors.value[field as keyof typeof errors.value] = ''
  }
}

const validateAllFields = () => {
  // 始终验证日期
  validateField('date')
  
  // 根据当前模块验证对应的必填字段
  switch (configStore.currentModule) {
    case 'bloodSugar':
      validateField('fastingGlucose')
      validateField('hba1c')
      return !errors.value.date && !errors.value.fastingGlucose && !errors.value.hba1c
    
    case 'cholesterol':
      validateField('totalCholesterol')
      validateField('ldlCholesterol') 
      validateField('hdlCholesterol')
      return !errors.value.date && !errors.value.totalCholesterol && !errors.value.ldlCholesterol && !errors.value.hdlCholesterol
    
    case 'thyroid':
    default:
      validateField('tsh')
      validateField('ft3')
      validateField('ft4')
      return !errors.value.date && !errors.value.tsh && !errors.value.ft3 && !errors.value.ft4
  }
}

// 获取字段状态
const getFieldStatus = (field: string, value: string | number) => {
  const numValue = typeof value === 'string' ? parseFloat(value) : value
  if (isNaN(numValue)) return ''
  
  const range = referenceRanges[field as keyof typeof referenceRanges]
  if (!range) return ''
  
  if (numValue < range.min) return 'status-low'
  if (numValue > range.max) return 'status-high'
  return 'status-normal'
}

const getFieldStatusText = (field: string, value: string | number) => {
  const numValue = typeof value === 'string' ? parseFloat(value) : value
  if (isNaN(numValue)) return ''
  
  const range = referenceRanges[field as keyof typeof referenceRanges]
  if (!range) return ''
  
  if (numValue < range.min) return '偏低'
  if (numValue > range.max) return '偏高'
  return '正常'
}

// 方法
const formatDate = (dateString: string) => {
  const date = new Date(dateString)
  const today = new Date()
  const diffTime = today.getTime() - date.getTime()
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24))
  
  if (diffDays === 0) return '今天'
  if (diffDays === 1) return '昨天'
  if (diffDays < 7) return `${diffDays}天前`
  if (diffDays < 30) return `${Math.floor(diffDays / 7)}周前`
  
  return date.toLocaleDateString('zh-CN', {
    month: 'short',
    day: 'numeric'
  })
}

const formatDisplayDate = (dateString: string) => {
  return new Date(dateString).toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  })
}

const formatTime = (dateString: string) => {
  return new Date(dateString).toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit'
  })
}

const getStatusClass = (record: ThyroidRecord) => {
  // 简化的状态判断
  if (record.tsh < 0.4 || record.tsh > 4.0 || 
      record.ft3 < 2.3 || record.ft3 > 4.2 || 
      record.ft4 < 9.0 || record.ft4 > 19.0) {
    return 'status-high' // 异常
  }
  return 'status-normal'
}

const getStatusText = (record: ThyroidRecord) => {
  // 简化的状态判断
  if (record.tsh < 0.4 || record.tsh > 4.0 || 
      record.ft3 < 2.3 || record.ft3 > 4.2 || 
      record.ft4 < 9.0 || record.ft4 > 19.0) {
    return '异常范围'
  }
  return '正常范围'
}

const getValueClass = (metric: string, value: number) => {
  const ranges = {
    tsh: { min: 0.4, max: 4.0 },
    ft3: { min: 2.3, max: 4.2 },
    ft4: { min: 9.0, max: 19.0 }
  }
  
  const range = ranges[metric as keyof typeof ranges]
  if (!range) return ''
  
  if (value < range.min) return 'value-low'
  if (value > range.max) return 'value-high'
  return 'value-normal'
}

const onDateChange = (e: any) => {
  formData.value.date = e.detail.value
  validateField('date')
}

const toggleSymptom = (symptom: string) => {
  const index = formData.value.symptoms.indexOf(symptom)
  if (index > -1) {
    formData.value.symptoms.splice(index, 1)
  } else {
    formData.value.symptoms.push(symptom)
  }
}

const showHelp = (field: string) => {
  const helpInfo = {
    tsh: 'TSH(促甲状腺激素)是评估甲状腺功能的重要指标。正常范围：0.4-4.0 mIU/L',
    ft3: 'FT3(游离三碘甲状腺原氨酸)反映甲状腺的活跃程度。正常范围：2.3-4.2 pmol/L',
    ft4: 'FT4(游离甲状腺素)是甲状腺功能的核心指标。正常范围：9.0-19.0 pmol/L'
  }
  
  uni.showModal({
    title: '指标说明',
    content: helpInfo[field as keyof typeof helpInfo] || '暂无说明信息',
    showCancel: false,
    confirmText: '知道了'
  })
}

const goToLogin = () => {
  uni.navigateTo({
    url: '/pages/login/login'
  })
}

const goToHistory = () => {
  uni.navigateTo({
    url: '/pages/history/history'
  })
}

const viewRecord = (record: ThyroidRecord) => {
  const symptoms = record.symptoms?.length ? `\n症状：${record.symptoms.join('、')}` : ''
  const medication = record.medication ? `\n用药：${record.medication}` : ''
  const notes = record.notes ? `\n备注：${record.notes}` : ''
  
  uni.showModal({
    title: '检查详情',
    content: `检查日期：${record.date}\nTSH：${record.tsh.toFixed(2)} mIU/L\nFT3：${record.ft3.toFixed(1)} pmol/L\nFT4：${record.ft4.toFixed(1)} pmol/L${symptoms}${medication}${notes}`,
    showCancel: true,
    cancelText: '关闭',
    confirmText: '查看趋势',
    success: (res) => {
      if (res.confirm) {
        uni.switchTab({
          url: '/pages/trend/trend'
        })
      }
    }
  })
}

const saveDraft = () => {
  try {
    uni.setStorageSync('thyroid_draft', formData.value)
    uni.showToast({
      title: '草稿已保存',
      icon: 'success',
      duration: 1500
    })
  } catch (error) {
    uni.showToast({
      title: '保存失败',
      icon: 'none'
    })
  }
}

const loadDraft = () => {
  try {
    const draft = uni.getStorageSync('thyroid_draft')
    if (draft) {
      uni.showModal({
        title: '发现草稿',
        content: '是否要恢复之前保存的草稿数据？',
        success: (res) => {
          if (res.confirm) {
            formData.value = { ...draft }
            uni.showToast({
              title: '草稿已恢复',
              icon: 'success'
            })
          }
        }
      })
    }
  } catch (error) {
    console.error('加载草稿失败:', error)
  }
}

const clearDraft = () => {
  try {
    uni.removeStorageSync('thyroid_draft')
  } catch (error) {
    console.error('清除草稿失败:', error)
  }
}

const handleSubmit = async () => {
  if (!validateAllFields()) {
    uni.showToast({
      title: '请检查输入信息',
      icon: 'none'
    })
    return
  }

  try {
    loading.value = true

    // 准备提交数据 - 根据当前模块动态构建
    const submitData: any = {
      date: formData.value.date,
      hospital: formData.value.hospital || '',
      symptoms: formData.value.symptoms || '',
      medication: formData.value.medication || '',
      dosage: formData.value.dosage || '',
      notes: formData.value.notes || '',
      userId: userStore.getCurrentUserId(),
      moduleId: configStore.currentModule  // 当前模块ID
    }

    // 根据模块添加对应的数据字段
    switch (configStore.currentModule) {
      case 'bloodSugar':
        // 血糖模块字段
        submitData.fastingGlucose = formData.value.fastingGlucose ? parseFloat(formData.value.fastingGlucose) : 0
        submitData.postprandialGlucose = formData.value.postprandialGlucose ? parseFloat(formData.value.postprandialGlucose) : 0
        submitData.hba1c = formData.value.hba1c ? parseFloat(formData.value.hba1c) : 0
        submitData.insulinLevel = formData.value.insulinLevel ? parseFloat(formData.value.insulinLevel) : 0
        submitData.cPeptide = formData.value.cPeptide ? parseFloat(formData.value.cPeptide) : 0
        break
      
      case 'cholesterol':
        // 胆固醇模块字段
        submitData.totalCholesterol = formData.value.totalCholesterol ? parseFloat(formData.value.totalCholesterol) : 0
        submitData.ldlCholesterol = formData.value.ldlCholesterol ? parseFloat(formData.value.ldlCholesterol) : 0
        submitData.hdlCholesterol = formData.value.hdlCholesterol ? parseFloat(formData.value.hdlCholesterol) : 0
        submitData.triglycerides = formData.value.triglycerides ? parseFloat(formData.value.triglycerides) : 0
        submitData.apoA1 = formData.value.apoA1 ? parseFloat(formData.value.apoA1) : 0
        submitData.apoB = formData.value.apoB ? parseFloat(formData.value.apoB) : 0
        break
      
      case 'thyroid':
      default:
        // 甲状腺模块字段
        submitData.tsh = parseFloat(formData.value.tsh)
        submitData.ft3 = parseFloat(formData.value.ft3)
        submitData.ft4 = parseFloat(formData.value.ft4)
        submitData.t3 = formData.value.t3 ? parseFloat(formData.value.t3) : 0
        submitData.t4 = formData.value.t4 ? parseFloat(formData.value.t4) : 0
        submitData.tgab = formData.value.tgab ? parseFloat(formData.value.tgab) : 0
        submitData.tpoab = formData.value.tpoab ? parseFloat(formData.value.tpoab) : 0
        submitData.trab = formData.value.trab ? parseFloat(formData.value.trab) : 0
        submitData.tg = formData.value.tg ? parseFloat(formData.value.tg) : 0
        submitData.ast = formData.value.ast ? parseFloat(formData.value.ast) : 0
        submitData.wbc = formData.value.wbc ? parseFloat(formData.value.wbc) : 0
        submitData.tsl = formData.value.tsl ? parseFloat(formData.value.tsl) : 0
        submitData.ptu = formData.value.ptu ? parseFloat(formData.value.ptu) : 0
        submitData.afp = formData.value.afp ? parseFloat(formData.value.afp) : 0
        break
    }

    console.log('提交数据到服务器:', submitData)

    // 使用健康数据商店提交数据
    const result = await healthStore.addRecord(submitData)
    
    console.log('服务器响应:', result)

    // 清除草稿
    clearDraft()

    // 重置表单
    resetForm()

    // 提示成功
    uni.showModal({
      title: '保存成功 ✅',
      content: `${currentModule.value.name}检查数据已保存，是否查看数据分析和趋势？`,
      confirmText: '查看趋势',
      cancelText: '继续录入',
      success: (res) => {
        if (res.confirm) {
          uni.switchTab({
            url: '/pages/trend/trend'
          })
        } else {
          // 滚动到表单顶部
          uni.pageScrollTo({
            scrollTop: 0,
            duration: 300
          })
        }
      }
    })

  } catch (error) {
    console.error('保存失败:', error)
    uni.showModal({
      title: '保存失败',
      content: '数据保存时出现错误，请检查网络连接后重试',
      showCancel: false,
      confirmText: '知道了'
    })
  } finally {
    loading.value = false
  }
}

const resetForm = () => {
  formData.value = {
    date: new Date().toISOString().split('T')[0],
    hospital: '',
    // 甲状腺字段
    tsh: '',
    ft3: '',
    ft4: '',
    t3: '',
    t4: '',
    tgab: '',
    tpoab: '',
    trab: '',
    tg: '',
    ast: '',
    wbc: '',
    tsl: '',
    ptu: '',
    afp: '',
    // 血糖字段
    fastingGlucose: '',
    postprandialGlucose: '',
    hba1c: '',
    insulinLevel: '',
    cPeptide: '',
    // 胆固醇字段
    totalCholesterol: '',
    ldlCholesterol: '',
    hdlCholesterol: '',
    triglycerides: '',
    apoA1: '',
    apoB: '',
    // 通用字段
    symptoms: [],
    medication: '',
    dosage: '',
    notes: ''
  }
  
  // 清除错误状态
  errors.value = {
    date: '',
    // 甲状腺必填
    tsh: '',
    ft3: '',
    ft4: '',
    // 血糖必填
    fastingGlucose: '',
    hba1c: '',
    // 胆固醇必填
    totalCholesterol: '',
    ldlCholesterol: '',
    hdlCholesterol: ''
  }
  
  uni.showToast({
    title: '表单已清空',
    icon: 'success',
    duration: 1000
  })
}

// 页面加载时的初始化
onMounted(() => {
  const today = new Date()
  todayStr.value = today.toISOString().split('T')[0]
  formData.value.date = todayStr.value
  
  // 加载当前模块的数据
  healthStore.loadRecords(configStore.currentModule)
  
  // 检查是否有草稿
  nextTick(() => {
    loadDraft()
  })
})

onShow(() => {
  // 游客模式：弹框提示并跳转到登录页
  if (!userStore.isLoggedIn) {
    console.log('游客模式，跳转到登录页');
    uni.showModal({
      title: '需要登录',
      content: '上传健康数据需要先登录',
      showCancel: false,
      success: () => {
        uni.navigateTo({ url: '/pages/login/login' });
      }
    });
    return;
  }
  
  // 已登录：加载当前模块的数据
  healthStore.loadRecords(configStore.currentModule)
})
</script>

<style lang="scss" scoped>
@import '@/styles/login-required.scss';

.container {
  min-height: 100vh;
  background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
  padding: 20rpx;
  padding-bottom: 120rpx;
}

// 间距工具类
.mb-24 { margin-bottom: 24rpx; }
.mb-16 { margin-bottom: 16rpx; }
.mb-32 { margin-bottom: 32rpx; }
.mb-12 { margin-bottom: 12rpx; }

.card {
  background: #ffffff;
  border-radius: 16rpx;
  box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.08);
  backdrop-filter: blur(10rpx);
}

.p-24 { padding: 24rpx; }
.p-32 { padding: 32rpx; }
.p-20 { padding: 20rpx; }

// 提示卡片
.tips-section {
  .tips-card {
    border-left: 4rpx solid #007aff;
    background: linear-gradient(135deg, #ffffff 0%, #f8f9fa 100%);

    .tips-header {
      display: flex;
      align-items: center;
      margin-bottom: 12rpx;

      .tips-icon {
        font-size: 28rpx;
        margin-right: 12rpx;
      }

      .tips-title {
        font-size: 26rpx;
        font-weight: 600;
        color: #1a1a1a;
      }
    }

    .tips-content {
      font-size: 24rpx;
      color: #666666;
      line-height: 1.5;
    }
  }
}

// 历史记录部分
.history-section {
  .section-header {
    border-bottom: 2rpx solid #f0f2f5;

    .header-content {
      display: flex;
      justify-content: space-between;
      align-items: center;

      .header-left {
        .section-title {
          display: block;
          font-size: 28rpx;
          font-weight: 600;
          color: #1a1a1a;
          margin-bottom: 4rpx;
        }

        .section-subtitle {
          font-size: 22rpx;
          color: #8f9bb3;
        }
      }

      .header-right {
        display: flex;
        align-items: center;

        .view-all {
          font-size: 24rpx;
          color: #007aff;
          margin-right: 8rpx;
        }

        .arrow {
          font-size: 20rpx;
          color: #007aff;
        }
      }
    }
  }

  .history-preview {
    .history-item {
      border-left: 4rpx solid #007aff;
      transition: all 0.3s ease;

      &:active {
        transform: scale(0.98);
        background: #f8f9fa;
      }

      .record-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 12rpx;

        .record-date {
          font-size: 26rpx;
          font-weight: 600;
          color: #1a1a1a;
        }

        .record-status {
          padding: 4rpx 10rpx;
          border-radius: 10rpx;
          font-size: 20rpx;

          &.status-normal {
            background: rgba(52, 199, 89, 0.1);
            .status-text { color: #34c759; }
          }

          &.status-high {
            background: rgba(255, 59, 48, 0.1);
            .status-text { color: #ff3b30; }
          }

          &.status-low {
            background: rgba(255, 149, 0, 0.1);
            .status-text { color: #ff9500; }
          }
        }
      }

      .record-summary {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 12rpx;

        .summary-item {
          text-align: center;
          padding: 8rpx;
          background: #f8f9fa;
          border-radius: 8rpx;

          .summary-label {
            display: block;
            font-size: 20rpx;
            color: #8f9bb3;
            margin-bottom: 2rpx;
          }

          .summary-value {
            font-size: 22rpx;
            font-weight: 600;

            &.value-normal { color: #34c759; }
            &.value-high { color: #ff3b30; }
            &.value-low { color: #ff9500; }
          }
        }
      }
    }
  }
}

// 表单部分
.form-section {
  .form-header {
    text-align: center;
    border-bottom: 2rpx solid #f0f2f5;
    background: linear-gradient(135deg, #ffffff 0%, #f8f9fa 100%);

    .form-title {
      display: block;
      font-size: 30rpx;
      font-weight: 600;
      color: #1a1a1a;
      margin-bottom: 8rpx;
    }

    .form-subtitle {
      font-size: 24rpx;
      color: #8f9bb3;
    }
  }

  .form {
    .form-group {
      .group-title {
        display: flex;
        align-items: center;
        font-size: 26rpx;
        font-weight: 600;
        color: #1a1a1a;
        margin-bottom: 20rpx;
        padding-bottom: 12rpx;
        border-bottom: 2rpx solid #f0f2f5;

        .title-icon {
          margin-right: 8rpx;
          font-size: 28rpx;
        }

        .required-note {
          margin-left: 8rpx;
          font-size: 20rpx;
          color: #ff3b30;
          font-weight: 400;
        }

        .optional-note {
          margin-left: 8rpx;
          font-size: 20rpx;
          color: #8f9bb3;
          font-weight: 400;
        }
      }

      .group-desc {
        font-size: 22rpx;
        color: #8f9bb3;
        margin-bottom: 16rpx;
        margin-top: -12rpx;
      }

      .form-item {
        margin-bottom: 24rpx;

        .label-wrapper {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 12rpx;

          .label {
            font-size: 24rpx;
            color: #1a1a1a;
            font-weight: 500;

            &.required::after {
              content: '*';
              color: #ff3b30;
              margin-left: 4rpx;
            }
          }

          .help-icon {
            padding: 4rpx;
            font-size: 20rpx;
            opacity: 0.6;
          }
        }

        .input-wrapper {
          display: flex;
          align-items: center;
          gap: 12rpx;
          margin-bottom: 8rpx;

          &.input-error {
            .input {
              border-color: #ff3b30;
              background: rgba(255, 59, 48, 0.05);
            }
          }

          .input {
            flex: 1;
            padding: 16rpx 20rpx;
            background: #f8f9fa;
            border: 2rpx solid transparent;
            border-radius: 12rpx;
            font-size: 28rpx;
            color: #1a1a1a;
            transition: all 0.3s ease;
            height: 2rem;
            &:focus {
              border-color: #007aff;
              background: #ffffff;
              transform: translateY(-2rpx);
              box-shadow: 0 4rpx 12rpx rgba(0, 122, 255, 0.15);
            }

            &::placeholder {
              color: #c7c7cc;
            }
          }

          .unit {
            font-size: 22rpx;
            color: #8f9bb3;
            min-width: 80rpx;
            font-weight: 500;
          }
        }

        .input {
          width: 100%;
          height: 2em;
          padding: 16rpx 20rpx;
          background: #f8f9fa;
          border: 2rpx solid transparent;
          border-radius: 12rpx;
          font-size: 28rpx;
          color: #1a1a1a;
          box-sizing: border-box;
          transition: all 0.3s ease;

          &:focus {
            border-color: #007aff;
            background: #ffffff;
            transform: translateY(-2rpx);
            box-shadow: 0 4rpx 12rpx rgba(0, 122, 255, 0.15);
          }

          &::placeholder {
            color: #c7c7cc;
          }
        }

        .textarea {
          width: 100%;
          padding: 16rpx 20rpx;
          background: #f8f9fa;
          border: 2rpx solid transparent;
          border-radius: 12rpx;
          font-size: 26rpx;
          color: #1a1a1a;
          min-height: 120rpx;
          box-sizing: border-box;
          transition: all 0.3s ease;
          line-height: 1.5;

          &:focus {
            border-color: #007aff;
            background: #ffffff;
            box-shadow: 0 4rpx 12rpx rgba(0, 122, 255, 0.15);
          }

          &::placeholder {
            color: #c7c7cc;
          }
        }

        .field-info {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-top: 8rpx;

          .reference {
            font-size: 20rpx;
            color: #8f9bb3;
          }

          .value-status {
            padding: 2rpx 8rpx;
            border-radius: 6rpx;
            font-size: 18rpx;

            &.status-normal {
              background: rgba(52, 199, 89, 0.1);
              .status-text { color: #34c759; }
            }

            &.status-high {
              background: rgba(255, 59, 48, 0.1);
              .status-text { color: #ff3b30; }
            }

            &.status-low {
              background: rgba(255, 149, 0, 0.1);
              .status-text { color: #ff9500; }
            }
          }
        }

        .error-text {
          font-size: 22rpx;
          color: #ff3b30;
          margin-top: 8rpx;
          padding-left: 4rpx;
        }

        .char-count {
          text-align: right;
          font-size: 20rpx;
          color: #8f9bb3;
          margin-top: 8rpx;
        }

        .date-picker {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 16rpx 20rpx;
          background: #f8f9fa;
          border: 2rpx solid transparent;
          border-radius: 12rpx;
          color: #1a1a1a;
          transition: all 0.3s ease;

          &.picker-error {
            border-color: #ff3b30;
            background: rgba(255, 59, 48, 0.05);
          }

          .date-text {
            font-size: 28rpx;

            &.placeholder {
              color: #c7c7cc;
            }
          }

          .picker-arrow {
            font-size: 24rpx;
            color: #c7c7cc;
          }
        }
      }
    }

    .symptoms-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 12rpx;

      .symptom-tag {
        padding: 12rpx 16rpx;
        background: #f8f9fa;
        border: 2rpx solid #f0f2f5;
        border-radius: 20rpx;
        text-align: center;
        font-size: 22rpx;
        color: #8f9bb3;
        transition: all 0.3s ease;
        cursor: pointer;

        &.active {
          background: linear-gradient(135deg, rgba(0, 122, 255, 0.1) 0%, rgba(90, 200, 250, 0.1) 100%);
          border-color: #007aff;
          color: #007aff;
          transform: translateY(-2rpx);
          box-shadow: 0 4rpx 12rpx rgba(0, 122, 255, 0.15);
        }

        &:active {
          transform: scale(0.95);
        }
      }
    }

    .submit-section {
      margin-top: 40rpx;

      .submit-tips {
        text-align: center;
        margin-bottom: 16rpx;

        .tips-text {
          font-size: 22rpx;
          color: #ff9500;
          padding: 8rpx 16rpx;
          background: rgba(255, 149, 0, 0.1);
          border-radius: 8rpx;
          display: inline-block;
        }
      }

      .submit-btn {
        width: 100%;
        padding: 28rpx;
        background: linear-gradient(135deg, #007aff 0%, #5ac8fa 100%);
        color: #ffffff;
        border: none;
        border-radius: 16rpx;
        font-size: 30rpx;
        font-weight: 600;
        box-shadow: 0 8rpx 24rpx rgba(0, 122, 255, 0.3);
        transition: all 0.3s ease;
        display: flex;
        align-items: center;
        justify-content: center;

        &:active {
          transform: translateY(2rpx);
          box-shadow: 0 4rpx 12rpx rgba(0, 122, 255, 0.2);
        }

        &.disabled {
          background: #d1d1d6;
          color: #8e8e93;
          box-shadow: none;
          transform: none;
        }

        &.loading {
          background: #d1d1d6;
          color: #8e8e93;
          box-shadow: none;
          transform: none;

          .loading-icon {
            margin-right: 8rpx;
            animation: rotate 1s linear infinite;
          }
        }
      }

      .action-buttons {
        display: flex;
        gap: 16rpx;
        margin-top: 16rpx;

        .reset-btn,
        .draft-btn {
          flex: 1;
          padding: 20rpx;
          background: #f8f9fa;
          color: #8f9bb3;
          border: 2rpx solid #f0f2f5;
          border-radius: 12rpx;
          font-size: 24rpx;
          font-weight: 500;
          transition: all 0.3s ease;

          &:active {
            transform: scale(0.98);
            background: #f0f2f5;
          }

          &:disabled {
            opacity: 0.5;
          }
        }

        .draft-btn {
          color: #007aff;
          border-color: rgba(0, 122, 255, 0.3);
          background: rgba(0, 122, 255, 0.05);
        }
      }
    }
  }
}

// 动画
@keyframes rotate {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

// 响应式设计
@media screen and (max-width: 750rpx) {
  .symptoms-grid {
    grid-template-columns: repeat(2, 1fr) !important;
  }
}
</style>