<template>
  <view class="container">
    <!-- 首次进入模块选择 -->
    <view v-if="showModuleGate" class="module-gate">
      <view class="gate-card">
        <view class="gate-header">
          <text class="gate-title">请选择监测模块</text>
          <text class="gate-subtitle">先选择一个模块，首页将展示对应板块</text>
        </view>
        <view class="gate-options">
          <view
            v-for="module in healthModules"
            :key="module.id"
            class="gate-option"
            :class="{ active: pendingModuleId === module.id }"
            @click="pendingModuleId = module.id"
          >
            <view class="gate-icon">{{ module.icon }}</view>
            <view class="gate-info">
              <text class="gate-name">{{ module.name }}</text>
              <text class="gate-desc">{{ module.description }}</text>
            </view>
            <view class="gate-check" v-if="pendingModuleId === module.id">✓</view>
          </view>
        </view>
        <button class="gate-confirm" @click="confirmModuleSelection">进入首页</button>
      </view>
    </view>

    <!-- 游客模式提示 -->
    <view v-if="!userStore.isLoggedIn" class="guest-mode-tip card p-24 mb-24">
      <view class="tip-content">
        <text class="tip-icon">🎯</text>
        <view class="tip-text">
          <text class="tip-title">当前为体验模式</text>
          <text class="tip-desc">正在查看示例数据，登录后可保存您的真实健康数据</text>
        </view>
        <button class="tip-login-btn" @click="goToLogin">登录</button>
      </view>
    </view>

    <!-- 欢迎卡片 -->
    <view class="welcome-card card p-32 mb-24">
      <view class="welcome-content">
        <view class="welcome-info">
          <text class="welcome-title">{{ currentModule.name }}监测</text>
          <text class="welcome-subtitle">{{ getWelcomeMessage() }}</text>
        </view>
        <view class="health-score">
          <text class="score-label">健康评分</text>
          <text class="score-value" :class="getScoreClass()">{{
            getHealthScore()
          }}</text>
        </view>
      </view>
    </view>

    <!-- 最新数据概览 -->
    <view class="latest-overview card p-32 mb-24">
      <view class="section-title mb-24">
        <text>最新检查数据</text>
        <text class="data-date">{{ getLatestDataDate() }}</text>
      </view>

      <view v-if="hasLatestData" class="data-overview">
        <view class="main-indicators">
          <view
            v-for="indicator in mainIndicators"
            :key="indicator.key"
            class="indicator-item"
            :class="getIndicatorStatusClass(indicator.status)"
          >
            <text class="indicator-label">{{ indicator.label }}</text>
            <text class="indicator-value">{{ indicator.value }}</text>
            <text class="indicator-unit">{{ indicator.unit }}</text>
            <view class="indicator-status">
              <text class="status-text">{{
                getStatusText(indicator.status)
              }}</text>
            </view>
          </view>
        </view>

        <view class="overall-status">
          <text class="status-label">总体评估:</text>
          <text class="status-result" :class="getOverallStatusClass()">{{
            getOverallStatus()
          }}</text>
        </view>
      </view>

      <view v-else class="no-data">
        <text class="no-data-icon">📊</text>
        <text class="no-data-text">暂无检查数据</text>
        <text class="no-data-desc"
          >请先上传您的{{ currentModule.name }}检查报告</text
        >
      </view>
    </view>

    <!-- 趋势图表 -->
    <view class="trend-section card p-32 mb-24">
      <view class="section-title mb-24">
        <text>数据趋势</text>
        <view class="period-selector">
          <text
            v-for="period in periodOptions"
            :key="period.value"
            class="period-option"
            :class="{ active: selectedPeriod === period.value }"
            @click="selectPeriod(period.value)"
          >
            {{ period.label }}
          </text>
        </view>
      </view>

      <view v-if="hasChartData" class="chart-container">
        <jn-chart
          canvasId="index-chart"
          :option="chartOption"
          @init="handleChartInit"
        />
      </view>
      <view v-else class="chart-empty">
        <text class="chart-empty-icon">📈</text>
        <text class="chart-empty-text">暂无趋势数据</text>
        <text class="chart-empty-desc">上传{{ currentModule.name }}数据后即可查看折线图</text>
        <button class="chart-empty-btn" @click="handleAction('upload')">去添加数据</button>
      </view>
    </view>

    <!-- 快速操作 -->
    <view class="quick-actions card p-32 mb-24">
      <view class="section-title mb-24">
        <text>快速操作</text>
      </view>
      <view class="action-grid">
        <view
          v-for="action in quickActions"
          :key="action.name"
          class="action-item"
          @click="handleAction(action.type)"
        >
          <view
            class="action-icon"
            :style="'background-color: ' + action.color"
          >
            <text class="icon-text">{{ action.icon }}</text>
          </view>
          <text class="action-name">{{ action.name }}</text>
        </view>
      </view>
    </view>

    <!-- 健康建议 -->
    <view class="health-tips card p-32 mb-24" v-if="hasLatestData">
      <view class="section-title mb-24">
        <text>AI健康建议</text>
      </view>
      <view class="tips-list">
        <view v-for="(tip, index) in healthTips" :key="index" class="tip-item">
          <text class="tip-icon">💡</text>
          <text class="tip-text">{{ tip }}</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from "vue";
import { onShow } from "@dcloudio/uni-app";
import JnChart from "@/components/jn-chart/index.vue";
import { useUserStore } from "@/store/user";
import { useHealthStore } from "@/store/health";
import { useConfigStore } from "@/store/config";
import {
  healthModules,
  getModuleById,
  getCoreIndicators,
  isIndicatorNormal,
} from "@/config/healthModules";
import request from "@/utils/request";

interface LatestData {
  date: string;
  status: string;
  [key: string]: any; // 支持动态指标
}

// 响应式数据
const loading = ref(false);
const latestData = ref<LatestData | null>(null);
const selectedPeriod = ref("30d");
const showModuleGate = ref(false);
const pendingModuleId = ref(healthModules[0]?.id || "thyroid");

// 商店实例
const userStore = useUserStore();
const healthStore = useHealthStore();
const configStore = useConfigStore();

// 获取当前模块配置
const currentModule = computed(() => {
  return getModuleById(configStore.currentModule) || healthModules[0];
});

const hasChartData = computed(() => {
  return chartData.value.length > 0;
});

// 跳转到登录页面
const goToLogin = () => {
  uni.navigateTo({
    url: "/pages/login/login",
  });
};

// 时间段选项
const periodOptions = ref([
  { label: "1周", value: "7d" },
  { label: "1月", value: "30d" },
  { label: "3月", value: "90d" },
]);

// 快速操作配置
const quickActions = ref([
  {
    name: "上传数据",
    icon: "📤",
    color: "#07c160",
    type: "upload",
  },
  {
    name: "AI助手",
    icon: "🤖",
    color: "#576b95",
    type: "ai-chat",
  },
  {
    name: "历史记录",
    icon: "📋",
    color: "#1989fa",
    type: "history",
  },
  {
    name: "趋势分析",
    icon: "📈",
    color: "#ff6b35",
    type: "trend",
  },
  {
    name: "个人中心",
    icon: "👤",
    color: "#8b5cf6",
    type: "profile",
  },
]);

// 计算属性
const hasLatestData = computed(() => {
  return latestData.value !== null;
});

const mainIndicators = computed(() => {
  if (!latestData.value || !currentModule.value) return [];

  const data = latestData.value;
  const coreIndicators = getCoreIndicators(currentModule.value.id);

  return coreIndicators
    .map((indicator) => {
      const value = data[indicator.key];
      if (value === undefined || value === null) return null;

      const isNormal = isIndicatorNormal(
        currentModule.value.id,
        indicator.key,
        Number(value),
      );
      const status = isNormal ? "normal" : "abnormal";

      return {
        key: indicator.key,
        label: indicator.label,
        value: typeof value === "number" ? value.toFixed(2) : String(value),
        unit: indicator.unit,
        status,
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);
});

const healthTips = computed(() => {
  if (!latestData.value || !currentModule.value) return [];

  const tips = [];
  const data = latestData.value;

  if (data.status === "正常") {
    tips.push("各项指标在正常范围内，建议定期复查");
    tips.push("保持良好的生活习惯和饮食规律");
  } else {
    if (currentModule.value.id === "thyroid") {
      tips.push("建议及时咨询内分泌科医生");
      tips.push("注意饮食调节，避免过度疲劳");
    } else if (currentModule.value.id === "bloodSugar") {
      tips.push("建议及时咨询内分泌科医生");
      tips.push("控制饮食，适当运动，监测血糖");
    } else if (currentModule.value.id === "cholesterol") {
      tips.push("建议咨询心血管科医生");
      tips.push("低脂饮食，适量运动，定期复查");
    }
  }

  // 根据模块类型添加特定建议
  if (currentModule.value.id === "thyroid") {
    tips.push("建议每3-6个月进行一次甲状腺功能检查");
  } else if (currentModule.value.id === "bloodSugar") {
    tips.push("建议定期监测血糖，至少每3个月检查一次");
  } else if (currentModule.value.id === "cholesterol") {
    tips.push("建议每3-6个月检查一次血脂水平");
  }

  return tips;
});

// 转换数据格式供图表组件使用
const chartData = computed(() => {
  if (!currentModule.value) return [];

  // 从健康存储中获取当前模块的数据
  const allRecords = healthStore.records;
  const moduleRecords = allRecords.filter(
    (record: any) => record.moduleId === currentModule.value.id,
  );

  if (!moduleRecords || moduleRecords.length === 0) {
    return [];
  }

  // 转换实际数据
  return moduleRecords
    .map((record: any) => ({
      date: record.date,
      ...record,
    }))
    .sort(
      (a: any, b: any) =>
        new Date(a.date).getTime() - new Date(b.date).getTime(),
    );
});

// 转换为 ECharts 配置
const chartOption = computed(() => {
  const data = chartData.value;
  if (!data || data.length === 0 || !currentModule.value) return {};

  const dates = data.map((item: any) => {
    const date = new Date(item.date);
    return `${date.getMonth() + 1}/${date.getDate()}`;
  });

  const coreIndicators = getCoreIndicators(currentModule.value.id);
  const colors = [
    "#3b82f6",
    "#10b981",
    "#f59e0b",
    "#ef4444",
    "#8b5cf6",
    "#06b6d4",
  ];

  const series = coreIndicators.map((indicator, index) => {
    const indicatorData = data.map((item: any) => item[indicator.key] || null);

    return {
      name: indicator.label,
      type: "line",
      data: indicatorData,
      smooth: true,
      symbol: "circle",
      symbolSize: 6,
      lineStyle: {
        color: colors[index % colors.length],
        width: 2,
      },
      itemStyle: {
        color: colors[index % colors.length],
      },
    };
  });

  return {
    title: {
      text: `${currentModule.value.name}趋势`,
      left: "center",
      textStyle: {
        fontSize: 16,
        color: "#333",
      },
    },
    tooltip: {
      trigger: "axis",
      backgroundColor: "rgba(50, 50, 50, 0.8)",
      textStyle: {
        color: "#fff",
      },
    },
    legend: {
      data: coreIndicators.map((indicator) => indicator.label),
      bottom: 10,
    },
    grid: {
      left: "10%",
      right: "10%",
      bottom: "20%",
      top: "20%",
      containLabel: true,
    },
    xAxis: {
      type: "category",
      data: dates,
      axisLabel: {
        fontSize: 12,
        color: "#666",
      },
    },
    yAxis: {
      type: "value",
      axisLabel: {
        fontSize: 12,
        color: "#666",
      },
    },
    series,
  };
});

// 图表初始化回调
const handleChartInit = (chart: any) => {
  console.log("图表初始化完成", chart);
};

const confirmModuleSelection = async () => {
  if (!pendingModuleId.value) return;
  configStore.setCurrentModule(pendingModuleId.value);
  showModuleGate.value = false;
  await fetchLatestData();
};

// 方法
const getWelcomeMessage = () => {
  const hour = new Date().getHours();
  if (hour < 12) return "早上好！";
  if (hour < 18) return "下午好！";
  return "晚上好！";
};

const getHealthScore = () => {
  if (!latestData.value || !currentModule.value) return "--";

  const data = latestData.value;
  const coreIndicators = getCoreIndicators(currentModule.value.id);
  let score = 100;

  // 基于每个核心指标计算评分
  coreIndicators.forEach((indicator) => {
    const value = data[indicator.key];
    if (value !== undefined && value !== null) {
      const isNormal = isIndicatorNormal(
        currentModule.value.id,
        indicator.key,
        Number(value),
      );
      if (!isNormal) {
        score -= 20; // 每个异常指标扣20分
      }
    }
  });

  return Math.max(score, 0); // 确保评分不为负
};

const getScoreClass = () => {
  const score = getHealthScore();
  if (score === "--") return "unknown";
  if (score >= 90) return "excellent";
  if (score >= 70) return "good";
  if (score >= 50) return "fair";
  return "poor";
};

const getLatestDataDate = () => {
  if (!latestData.value) return "暂无数据";
  const date = new Date(latestData.value.date);
  return `${date.getMonth() + 1}月${date.getDate()}日`;
};

const getIndicatorStatusClass = (status: string) => {
  return {
    "indicator-normal": status === "normal",
    "indicator-abnormal": status === "abnormal",
  };
};

const getStatusText = (status: string) => {
  return status === "normal" ? "正常" : "异常";
};

const getOverallStatus = () => {
  return latestData.value?.status || "未知";
};

const getOverallStatusClass = () => {
  const status = getOverallStatus();
  return {
    "status-normal": status === "正常",
    "status-abnormal": status === "异常",
  };
};

const selectPeriod = async (period: string) => {
  selectedPeriod.value = period;
  // 重新触发图表数据计算
};

const handleAction = (type: string) => {
  // 游客模式下，部分功能需要先登录
  if (!userStore.isLoggedIn) {
    if (type === 'upload' || type === 'history') {
      uni.showModal({
        title: '需要登录',
        content: '此功能需要登录后才能使用，是否前往登录？',
        success: (res) => {
          if (res.confirm) {
            uni.navigateTo({ url: '/pages/login/login' });
          }
        }
      });
      return;
    }
  }

  switch (type) {
    case "upload":
      uni.switchTab({ url: "/pages/upload/upload-full" });
      break;
    case "ai-chat":
      uni.navigateTo({ url: "/pages/ai-chat/ai-chat" });
      break;
    case "history":
      uni.navigateTo({ url: "/pages/history/history" });
      break;
    case "trend":
      uni.switchTab({ url: "/pages/trend/trend" });
      break;
    case "profile":
      uni.switchTab({ url: "/pages/profile/profile" });
      break;
  }
};

// 获取最新数据
const fetchLatestData = async () => {
  try {
    if (!currentModule.value) return;

    // 游客模式下，只使用本地示例数据，不请求API
    if (!userStore.isLoggedIn) {
      console.log('游客模式：使用本地示例数据，不请求API');
      // ⭐ 调用loadRecords，它内部会检查并使用本地数据
      await healthStore.loadRecords(currentModule.value.id);
      
      // 过滤当前模块的记录
      const moduleRecords = healthStore.records.filter(
        (record: any) => record.moduleId === currentModule.value.id,
      );
      
      if (moduleRecords.length > 0) {
        const latest = moduleRecords[0];
        const coreIndicators = getCoreIndicators(currentModule.value.id);
        let allNormal = true;

        for (const indicator of coreIndicators) {
          const value = (latest as any)[indicator.key];
          if (value !== undefined && value !== null) {
            const isNormal = isIndicatorNormal(
              currentModule.value.id,
              indicator.key,
              Number(value),
            );
            if (!isNormal) {
              allNormal = false;
              break;
            }
          }
        }

        latestData.value = {
          ...latest,
          status: allNormal ? "正常" : "异常",
        };
      } else {
        latestData.value = null;
      }
      return;
    }

    // 已登录用户：从健康数据商店获取当前模块的最新记录
    await healthStore.loadRecords(currentModule.value.id);

    // 过滤当前模块的记录
    const moduleRecords = healthStore.records.filter(
      (record: any) => record.moduleId === currentModule.value.id,
    );

    if (moduleRecords.length > 0) {
      const latest = moduleRecords[0];

      // 计算整体状态
      const coreIndicators = getCoreIndicators(currentModule.value.id);
      let allNormal = true;

      for (const indicator of coreIndicators) {
        const value = (latest as any)[indicator.key];
        if (value !== undefined && value !== null) {
          const isNormal = isIndicatorNormal(
            currentModule.value.id,
            indicator.key,
            Number(value),
          );
          if (!isNormal) {
            allNormal = false;
            break;
          }
        }
      }

      latestData.value = {
        ...latest,
        status: allNormal ? "正常" : "异常",
      };
    } else {
      latestData.value = null;
    }
  } catch (error) {
    console.error("获取最新数据失败:", error);
    latestData.value = null;
  }
};

// 生命周期
onMounted(async () => {
  if (!configStore.hasSelectedModule) {
    pendingModuleId.value = configStore.currentModule || healthModules[0]?.id || "thyroid";
    showModuleGate.value = true;
    return;
  }
  await fetchLatestData();
});

onShow(async () => {
  console.log('首页显示 - 检查登录状态');
  
  if (!configStore.hasSelectedModule) {
    pendingModuleId.value = configStore.currentModule || healthModules[0]?.id || "thyroid";
    showModuleGate.value = true;
    return;
  }

  // 游客模式下也调用fetchLatestData（内部会检查并使用本地数据）
  await fetchLatestData();
});

// 监听模块切换
watch(
  () => configStore.currentModule,
  async () => {
    console.log('模块切换 - 重新加载数据');
    await fetchLatestData();
  },
  { immediate: false },
);
</script>

<style lang="scss" scoped>
.container {
  min-height: 100vh;
  background: #f5f7fa;
  padding: 24rpx;
}

.card {
  background: white;
  border-radius: 24rpx;
  box-shadow: 0 4rpx 24rpx rgba(0, 0, 0, 0.06);
}

.p-32 {
  padding: 48rpx;
}

.p-24 {
  padding: 32rpx;
}

.mb-24 {
  margin-bottom: 24rpx;
}

// 游客模式提示
.guest-mode-tip {
  background: linear-gradient(135deg, #fff3e0 0%, #ffe0b2 100%);
  border: 2rpx solid #ffb74d;
  
  .tip-content {
    display: flex;
    align-items: center;
    gap: 20rpx;
    
    .tip-icon {
      font-size: 48rpx;
      flex-shrink: 0;
    }
    
    .tip-text {
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 8rpx;
      
      .tip-title {
        font-size: 28rpx;
        font-weight: 600;
        color: #f57c00;
      }
      
      .tip-desc {
        font-size: 24rpx;
        color: #e65100;
        line-height: 1.4;
      }
    }
    
    .tip-login-btn {
      width: 120rpx;
      height: 56rpx;
      line-height: 56rpx;
      background: linear-gradient(135deg, #ff9800 0%, #f57c00 100%);
      border: none;
      border-radius: 28rpx;
      color: white;
      font-size: 26rpx;
      font-weight: 500;
      padding: 0;
      flex-shrink: 0;
      
      &:active {
        opacity: 0.8;
      }
    }
  }
}

// 首次模块选择遮罩
.module-gate {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.55);
  z-index: 999;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 32rpx;
}

.gate-card {
  width: 100%;
  background: #ffffff;
  border-radius: 24rpx;
  padding: 32rpx;
  box-shadow: 0 12rpx 40rpx rgba(0, 0, 0, 0.15);
}

.gate-header {
  margin-bottom: 24rpx;
  .gate-title {
    font-size: 32rpx;
    font-weight: 700;
    color: #333;
    display: block;
    margin-bottom: 8rpx;
  }
  .gate-subtitle {
    font-size: 24rpx;
    color: #666;
  }
}

.gate-options {
  display: flex;
  flex-direction: column;
  gap: 16rpx;
  margin-bottom: 24rpx;
}

.gate-option {
  display: flex;
  align-items: center;
  gap: 16rpx;
  padding: 20rpx;
  border-radius: 16rpx;
  background: #f5f7fa;
  border: 2rpx solid transparent;
  .gate-icon {
    font-size: 40rpx;
  }
  .gate-info {
    flex: 1;
    .gate-name {
      display: block;
      font-size: 28rpx;
      font-weight: 600;
      color: #333;
      margin-bottom: 4rpx;
    }
    .gate-desc {
      font-size: 22rpx;
      color: #666;
    }
  }
  .gate-check {
    width: 36rpx;
    height: 36rpx;
    border-radius: 18rpx;
    background: #07c160;
    color: #fff;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 22rpx;
  }
  &.active {
    background: #e8f7ef;
    border-color: #07c160;
  }
}

.gate-confirm {
  width: 100%;
  height: 72rpx;
  line-height: 72rpx;
  background: #07c160;
  color: #fff;
  border-radius: 36rpx;
  font-size: 28rpx;
  font-weight: 600;
}

// 未登录提示（已删除，被游客模式提示替代）

// 欢迎卡片
.welcome-card {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;

  .welcome-content {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .welcome-info {
    flex: 1;
  }

  .welcome-title {
    display: block;
    font-size: 36rpx;
    font-weight: bold;
    margin-bottom: 8rpx;
  }

  .welcome-subtitle {
    font-size: 28rpx;
    opacity: 0.9;
  }

  .health-score {
    text-align: center;

    .score-label {
      display: block;
      font-size: 24rpx;
      opacity: 0.8;
      margin-bottom: 8rpx;
    }

    .score-value {
      display: block;
      font-size: 48rpx;
      font-weight: bold;

      &.excellent {
        color: #00ff88;
      }
      &.good {
        color: #88ff88;
      }
      &.fair {
        color: #ffaa88;
      }
      &.poor {
        color: #ff8888;
      }
      &.unknown {
        color: #cccccc;
      }
    }
  }
}

// 趋势图空状态
.chart-empty {
  padding: 32rpx 24rpx;
  text-align: center;
  .chart-empty-icon {
    font-size: 48rpx;
    display: block;
    margin-bottom: 12rpx;
  }
  .chart-empty-text {
    font-size: 28rpx;
    color: #333;
    font-weight: 600;
    display: block;
    margin-bottom: 6rpx;
  }
  .chart-empty-desc {
    font-size: 24rpx;
    color: #666;
    display: block;
    margin-bottom: 16rpx;
  }
  .chart-empty-btn {
    height: 64rpx;
    line-height: 64rpx;
    padding: 0 32rpx;
    border-radius: 32rpx;
    background: #07c160;
    color: #fff;
    font-size: 26rpx;
  }
}

// 最新数据概览
.latest-overview {
  .section-title {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 32rpx;
    font-weight: bold;
    color: #1a1a1a;

    .data-date {
      font-size: 24rpx;
      color: #666;
      font-weight: normal;
    }
  }

  .main-indicators {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 24rpx;
    margin-bottom: 32rpx;
  }

  .indicator-item {
    text-align: center;
    padding: 32rpx 16rpx;
    background: #f8f9fa;
    border-radius: 16rpx;
    border: 2rpx solid transparent;
    transition: all 0.3s;

    &.indicator-normal {
      border-color: #34c759;
      background: rgba(52, 199, 89, 0.05);
    }

    &.indicator-abnormal {
      border-color: #ff3b30;
      background: rgba(255, 59, 48, 0.05);
    }

    .indicator-label {
      display: block;
      font-size: 24rpx;
      color: #666;
      margin-bottom: 8rpx;
    }

    .indicator-value {
      display: block;
      font-size: 36rpx;
      font-weight: bold;
      color: #1a1a1a;
      margin-bottom: 4rpx;
    }

    .indicator-unit {
      display: block;
      font-size: 20rpx;
      color: #999;
      margin-bottom: 8rpx;
    }

    .status-text {
      font-size: 20rpx;
      padding: 4rpx 8rpx;
      border-radius: 8rpx;
      background: #e0e0e0;
      color: #666;
    }
  }

  .overall-status {
    text-align: center;
    padding: 24rpx;
    background: #f8f9fa;
    border-radius: 16rpx;

    .status-label {
      font-size: 28rpx;
      color: #666;
      margin-right: 16rpx;
    }

    .status-result {
      font-size: 28rpx;
      font-weight: bold;

      &.status-normal {
        color: #34c759;
      }
      &.status-abnormal {
        color: #ff3b30;
      }
    }
  }

  .no-data {
    text-align: center;
    padding: 80rpx 0;

    .no-data-icon {
      display: block;
      font-size: 120rpx;
      margin-bottom: 24rpx;
    }

    .no-data-text {
      display: block;
      font-size: 32rpx;
      font-weight: bold;
      color: #1a1a1a;
      margin-bottom: 16rpx;
    }

    .no-data-desc {
      font-size: 28rpx;
      color: #666;
    }
  }
}

// 趋势图表
.trend-section {
  .section-title {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 32rpx;
    font-weight: bold;
    color: #1a1a1a;
  }

  .period-selector {
    display: flex;
    gap: 8rpx;
  }

  .period-option {
    padding: 8rpx 16rpx;
    background: #f8f9fa;
    border-radius: 12rpx;
    font-size: 24rpx;
    color: #666;
    transition: all 0.3s;

    &.active {
      background: #667eea;
      color: white;
    }
  }

  .chart-container {
    height: 400rpx;
    margin-top: 20rpx;
  }
}

// 快速操作
.quick-actions {
  .section-title {
    font-size: 32rpx;
    font-weight: bold;
    color: #1a1a1a;
  }

  .action-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 24rpx;
  }

  .action-item {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 16rpx;
    padding: 24rpx 16rpx;
    cursor: pointer;
    transition: transform 0.2s;

    &:active {
      transform: scale(0.95);
    }

    .action-icon {
      width: 88rpx;
      height: 88rpx;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;

      .icon-text {
        font-size: 40rpx;
      }
    }

    .action-name {
      font-size: 24rpx;
      color: #666;
      text-align: center;
    }
  }
}

// 健康建议
.health-tips {
  .section-title {
    font-size: 32rpx;
    font-weight: bold;
    color: #1a1a1a;
  }

  .tips-list {
    display: flex;
    flex-direction: column;
    gap: 16rpx;
  }

  .tip-item {
    display: flex;
    align-items: flex-start;
    gap: 16rpx;
    padding: 24rpx;
    background: #f8f9fa;
    border-radius: 16rpx;

    .tip-icon {
      font-size: 32rpx;
      flex-shrink: 0;
    }

    .tip-text {
      flex: 1;
      font-size: 28rpx;
      color: #666;
      line-height: 1.5;
    }
  }
}
</style>
