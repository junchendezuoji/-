<template>
  <view class="container">
    <!-- 模块选择器 -->
      <view class="module-selector card p-24 mb-24">
        <view class="selector-header">
          <view class="current-module">
            <text class="module-icon">{{ currentModule.icon }}</text>
            <view class="module-info">
              <text class="module-name">{{ currentModule.name }}</text>
              <text class="module-desc">{{ currentModule.description }}</text>
            </view>
          </view>
          <view class="switch-btn" @click="showModulePicker">
            <text class="switch-text">切换</text>
            <text class="arrow">></text>
          </view>
        </view>
      </view>

      <!-- 时间选择器 -->
      <view class="time-selector card p-24 mb-24">
        <view class="selector-title">数据时间范围</view>
        <view class="time-options">
          <text
            v-for="option in timeOptions"
            :key="option.value"
            class="time-option"
            :class="{ active: selectedTime === option.value }"
            @click="selectTime(option.value)"
          >
            {{ option.label }}
          </text>
          <text
            class="time-option"
            :class="{ active: selectedTime === 'custom' }"
            @click="selectTime('custom')"
          >
            自定义
          </text>
        </view>

        <!-- 自定义日期选择 -->
        <view v-if="selectedTime === 'custom'" class="custom-date-selector">
          <view class="date-picker-row">
            <view class="date-picker-item">
              <text class="date-label">开始日期</text>
              <picker
                mode="date"
                :value="customStartDate"
                :end="customEndDate"
                @change="onStartDateChange"
              >
                <view class="date-value">{{
                  customStartDate || "选择日期"
                }}</view>
              </picker>
            </view>
            <text class="date-separator">至</text>
            <view class="date-picker-item">
              <text class="date-label">结束日期</text>
              <picker
                mode="date"
                :value="customEndDate"
                :start="customStartDate"
                :end="today"
                @change="onEndDateChange"
              >
                <view class="date-value">{{ customEndDate || "选择日期" }}</view>
              </picker>
            </view>
          </view>
        </view>
      </view>

      <!-- 趋势总览 -->
      <view class="trend-overview card p-24 mb-24">
      <view class="overview-header">
        <text class="overview-title"
          >{{ currentModule.icon }} {{ currentModule.name }}趋势</text
        >
        <text class="overview-subtitle">{{ getTimeLabel() }}数据变化趋势</text>
      </view>
      <view class="chart-container">
        <view v-if="loading" class="loading-state">
          <text class="loading-text">数据加载中...</text>
        </view>
        <jn-chart
          v-else
          canvasId="trend-chart"
          :option="chartOption"
          @init="onChartInit"
        />
      </view>
    </view>

    <!-- 健康状态分布 -->
    <view class="health-status-distribution card p-24 mb-24">
      <view class="card-header">
        <text class="card-title">健康状态分布</text>
        <text class="card-subtitle">{{ getTimeLabel() }}检测结果</text>
      </view>
      <view class="chart-container">
        <!-- <view class="debug-info" style="font-size: 24rpx; color: #666; margin-bottom: 10rpx;">
          健康状态分布 - Reports: {{ reports.length }}
        </view> -->
        <jn-chart canvasId="status-pie-chart" :option="statusPieOption" />
      </view>
    </view>

    <!-- 综合健康评分 -->
    <view class="health-score card p-24 mb-24">
      <view class="card-header">
        <text class="card-title">综合评分</text>
        <text class="card-subtitle">基于最新数据</text>
      </view>
      <view class="score-container">
        <view class="score-circle" :class="getScoreClass(healthScore)">
          <text class="score-number">{{ healthScore }}</text>
          <text class="score-unit">分</text>
        </view>
        <view class="score-info">
          <text class="score-status">{{ getScoreStatus(healthScore) }}</text>
          <text class="score-desc">{{ getScoreDescription(healthScore) }}</text>
        </view>
      </view>
    </view>

    <!-- 模块指标分析 -->
    <view class="antibody-analysis card p-24 mb-24">
      <view class="card-header">
        <text class="card-title">{{ moduleIndicatorTitle }}</text>
        <text class="card-subtitle">{{ moduleIndicatorSubtitle }}</text>
      </view>
      <view class="chart-container">
        <jn-chart canvasId="antibody-bar-chart" :option="antibodyBarOption" />
      </view>
    </view>

    <!-- 症状统计分析 -->
    <view
      v-if="symptomsFrequency.length > 0"
      class="symptoms-analysis card p-24 mb-24"
    >
      <view class="card-header">
        <text class="card-title">症状出现频率</text>
        <text class="card-subtitle">{{ getTimeLabel() }}症状统计</text>
      </view>
      <view class="chart-container">
        <!-- <view class="debug-info" style="font-size: 24rpx; color: #666; margin-bottom: 10rpx;">
          症状频率 - Filtered: {{ filteredRecords.length }}
        </view> -->
        <jn-chart canvasId="symptoms-bar-chart" :option="symptomsBarOption" />
      </view>
    </view>

    <!-- 核心指标表格 -->
    <view class="stats-table card p-24 mb-24">
      <view class="table-header">
        <text class="table-title">核心指标统计</text>
        <text class="table-subtitle">TSH、FT3、FT4 关键数据</text>
      </view>

      <view class="table-content">
        <view v-if="coreMetrics.length === 0" class="empty-state">
          <text class="empty-text">暂无数据，请先上传检测报告</text>
        </view>

        <template v-else>
          <view class="table-row header-row">
            <text class="col-header">指标</text>
            <text class="col-header">最新值</text>
            <text class="col-header">平均值</text>
            <text class="col-header">正常范围</text>
            <text class="col-header">趋势</text>
          </view>

          <view
            v-for="stat in coreMetrics"
            :key="stat.metric"
            class="table-row data-row"
          >
            <text class="col-metric">{{ stat.name }}</text>
            <text
              class="col-value"
              :class="getValueStatusClass(stat.metric, stat.latest)"
            >
              {{ stat.latest }} {{ stat.unit }}
            </text>
            <text class="col-value">{{ stat.average }} {{ stat.unit }}</text>
            <text class="col-range">{{ stat.normalRange }}</text>
            <view class="col-trend">
              <view class="trend-indicator" :class="getTrendClass(stat.trend)">
                <text class="trend-arrow">{{ getTrendArrow(stat.trend) }}</text>
                <text class="trend-text">{{ getTrendText(stat.trend) }}</text>
              </view>
            </view>
          </view>
        </template>
      </view>
    </view>

    <!-- 其他指标表格 -->
    <view class="stats-table card p-24 mb-24">
      <view class="table-header">
        <text class="table-title">其他重要指标统计</text>
        <text class="table-subtitle">AST、WBC、TSL、PTU、AFP 关键数据</text>
      </view>

      <view class="table-content">
        <view v-if="otherMetrics.length === 0" class="empty-state">
          <text class="empty-text">暂无数据，请先上传检测报告</text>
        </view>

        <template v-else>
          <view class="table-row header-row">
            <text class="col-header">指标</text>
            <text class="col-header">最新值</text>
            <text class="col-header">平均值</text>
            <text class="col-header">正常范围</text>
            <text class="col-header">趋势</text>
          </view>

          <view
            v-for="stat in otherMetrics"
            :key="stat.metric"
            class="table-row data-row"
          >
            <text class="col-metric">{{ stat.name }}</text>
            <text
              class="col-value"
              :class="getValueStatusClass(stat.metric, stat.latest)"
            >
              {{ stat.latest }} {{ stat.unit }}
            </text>
            <text class="col-value">{{ stat.average }} {{ stat.unit }}</text>
            <text class="col-range">{{ stat.normalRange }}</text>
            <view class="col-trend">
              <view class="trend-indicator" :class="getTrendClass(stat.trend)">
                <text class="trend-arrow">{{ getTrendArrow(stat.trend) }}</text>
                <text class="trend-text">{{ getTrendText(stat.trend) }}</text>
              </view>
            </view>
          </view>
        </template>
      </view>
    </view>

    <!-- 操作按钮 -->
    <!-- <view class="actions card p-24">
      <button class="action-btn primary" @click="exportData">
        导出数据报告
      </button>
      <button class="action-btn secondary" @click="addRecord">
        添加新记录
      </button>
    </view> -->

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
            <view
              class="module-check"
              v-if="configStore.selectedModule === module.id"
              >✓</view
            >
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from "vue";
import { onShow } from "@dcloudio/uni-app";
import JnChart from "@/components/jn-chart/index.vue";
import { useHealthStore } from "@/store/health";
import { useUserStore } from "@/store/user";
import { useConfigStore } from "@/store/config";
import { healthModules } from "@/config/healthModules";
// 注释掉真实API调用
// import { getTrendData, getHistoryReports, type HistoryReport, type TrendData, type TrendStatistics } from '@/services/trend'

// 使用健康数据store和配置store
const healthStore = useHealthStore();
const userStore = useUserStore();
const configStore = useConfigStore();

interface Report {
  id: string;
  date: string;
  hospital?: string;
  tsh: number;
  ft3: number;
  ft4: number;
  status: string;
  note?: string;
  // 抗体指标（可选）
  tgab?: number;
  tpoab?: number;
  trab?: number;
  // 症状（可选）
  symptoms?: string[];
}

// 响应式数据
const selectedTime = ref("30d");
const customStartDate = ref("");
const customEndDate = ref("");
const today = ref(new Date().toISOString().split("T")[0]);
const loading = ref(false);
const statistics = ref<any>({});
const showModuleModal = ref(false);

// 当前选择的模块
const currentModule = computed(() => {
  return (
    healthModules.find((m) => m.id === configStore.selectedModule) ||
    healthModules[0]
  );
});

// 核心指标（用于趋势图表）
const coreIndicators = computed(() => {
  return currentModule.value.indicators.filter((indicator) => indicator.isCore);
});

// 其他指标
const additionalIndicators = computed(() => {
  return currentModule.value.indicators.filter(
    (indicator) => !indicator.isCore,
  );
});

// 使用健康数据store替代API数据
// const apiReports = ref<HistoryReport[]>([])
// const apiTrendData = ref<TrendData | null>(null)
// const apiStatistics = ref<TrendStatistics | null>(null)

const timeOptions = ref([
  { label: "1周", value: "7d" },
  { label: "1个月", value: "30d" },
  { label: "3个月", value: "90d" },
  { label: "半年", value: "180d" },
]);

// 计算属性 - 使用健康数据store中的mock数据
const reports = computed(() => {
  // 过滤当前模块的记录
  return healthStore.records.filter(
    (record: any) =>
      record.moduleId === configStore.selectedModule ||
      (!record.moduleId && configStore.selectedModule === "thyroid"), // 兼容旧数据
  );
});

// 根据时间范围过滤数据
const filteredRecords = computed(() => {
  let startDate: Date;

  if (selectedTime.value === "custom") {
    // 自定义日期范围
    if (!customStartDate.value || !customEndDate.value) {
      return [];
    }
    startDate = new Date(customStartDate.value);
    const endDate = new Date(customEndDate.value);
    endDate.setHours(23, 59, 59, 999); // 包含结束日期的全天

    return reports.value
      .filter((record: any) => {
        const recordDate = new Date(record.date);
        return recordDate >= startDate && recordDate <= endDate;
      })
      .sort(
        (a: any, b: any) =>
          new Date(a.date).getTime() - new Date(b.date).getTime(),
      );
  } else {
    // 预设时间范围
    const days =
      selectedTime.value === "7d"
        ? 7
        : selectedTime.value === "30d"
          ? 30
          : selectedTime.value === "90d"
            ? 90
            : 180;

    startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    return reports.value
      .filter((record: any) => new Date(record.date) >= startDate)
      .sort(
        (a: any, b: any) =>
          new Date(a.date).getTime() - new Date(b.date).getTime(),
      );
  }
});

// 生成趋势数据 - 使用过滤后的本地数据
const trendData = computed(() => {
  const records = filteredRecords.value;
  if (records.length === 0) return null;

  const data: any = {
    dates: records.map((r: any) => r.date),
    status: records.map((r: any) => r.status || "正常"),
  };

  // 根据当前模块的核心指标动态添加数据
  coreIndicators.value.forEach((indicator) => {
    data[indicator.key] = records.map((r: any) => r[indicator.key] || 0);
  });

  return data;
});

// 判断记录状态
const getRecordStatus = (record: Report) => {
  if (
    record.tsh < 0.4 ||
    record.tsh > 4.0 ||
    record.ft3 < 2.3 ||
    record.ft3 > 4.2 ||
    record.ft4 < 9.0 ||
    record.ft4 > 19.0
  ) {
    return "异常";
  }
  return "正常";
};

// 时间选择器
const selectTime = async (value: string) => {
  selectedTime.value = value;
  // 数据会通过计算属性自动重新计算，不需要重新加载
};

const getTimeLabel = () => {
  if (selectedTime.value === "custom") {
    if (customStartDate.value && customEndDate.value) {
      return `${customStartDate.value} 至 ${customEndDate.value}`;
    }
    return "自定义";
  }
  const option = timeOptions.value.find(
    (opt) => opt.value === selectedTime.value,
  );
  return option ? option.label : "最近";
};

// 日期选择器事件处理
const onStartDateChange = (e: any) => {
  customStartDate.value = e.detail.value;
};

const onEndDateChange = (e: any) => {
  customEndDate.value = e.detail.value;
};

// 模块切换方法
const showModulePicker = () => {
  showModuleModal.value = true;
};

const closeModuleModal = () => {
  showModuleModal.value = false;
};

const selectModule = (moduleId: string) => {
  configStore.setCurrentModule(moduleId);
  closeModuleModal();

  uni.showToast({
    title: `已切换至${currentModule.value.name}`,
    icon: "success",
  });
};

// 转换数据格式供图表组件使用
const chartData = computed(() => {
  if (
    !trendData.value ||
    !trendData.value.dates ||
    trendData.value.dates.length === 0
  ) {
    // 没有真实数据时返回空数组
    return [];
  }

  const result = [];
  const { dates, tsh, ft3, ft4 } = trendData.value;

  for (let i = 0; i < dates.length; i++) {
    result.push({
      date: dates[i],
      tsh: tsh[i] || null,
      t3: ft3[i] || null,
      t4: ft4[i] || null,
    });
  }

  return result;
});

// 转换为 ECharts 配置
const chartOption = computed(() => {
  const data = trendData.value;
  console.log("趋势页面计算图表配置, 数据:", data);

  if (!data || !data.dates || data.dates.length === 0) {
    console.log("趋势页面没有数据，返回空配置");
    return {
      title: {
        text: "暂无数据",
        left: "center",
        top: "middle",
        textStyle: {
          fontSize: 16,
          color: "#999",
        },
      },
      grid: {
        show: false,
      },
    };
  }

  const dates = data.dates.map((dateStr: string) => {
    const date = new Date(dateStr);
    return `${date.getMonth() + 1}/${date.getDate()}`;
  });

  // 动态生成系列数据
  const series: any[] = [];
  const legendData: string[] = [];
  const colors = [
    "#3b82f6",
    "#10b981",
    "#f59e0b",
    "#ef4444",
    "#8b5cf6",
    "#06b6d4",
  ];

  coreIndicators.value.forEach((indicator, index) => {
    const indicatorData = data[indicator.key] || [];
    legendData.push(indicator.label);

    // 主折线图
    series.push({
      name: indicator.label,
      type: "line",
      data: indicatorData,
      smooth: true,
      symbol: "circle",
      symbolSize: 8,
      lineStyle: {
        color: colors[index % colors.length],
        width: 3,
      },
      itemStyle: {
        color: colors[index % colors.length],
        borderWidth: 2,
        borderColor: "#fff",
      },
      areaStyle: {
        color: {
          type: "linear",
          x: 0,
          y: 0,
          x2: 0,
          y2: 1,
          colorStops: [
            {
              offset: 0,
              color: colors[index % colors.length] + "40", // 透明度25%
            },
            {
              offset: 1,
              color: colors[index % colors.length] + "10", // 透明度6%
            },
          ],
        },
      },
    });
  });

  const option = {
    title: {
      text: `${currentModule.value.name}趋势`,
      left: "center",
      textStyle: {
        fontSize: 16,
        fontWeight: "bold",
        color: "#333",
      },
    },
    tooltip: {
      trigger: "axis",
      show: true,
      confine: true,
      backgroundColor: "rgba(50, 50, 50, 0.9)",
      borderColor: "#333",
      borderWidth: 1,
      textStyle: {
        color: "#fff",
        fontSize: 12,
      },
      axisPointer: {
        type: "cross",
        label: {
          backgroundColor: "#6a7985",
        },
      },
      formatter: (params: any) => {
        let result = params[0].axisValue + "\n";
        params.forEach((param: any) => {
          const indicator = coreIndicators.value.find(
            (ind) => ind.label === param.seriesName,
          );
          const unit = indicator ? indicator.unit : "";
          const normalRange = indicator?.normalRange;
          let status = "";
          if (normalRange && param.value) {
            if (param.value < normalRange.min) {
              status = " ↓偏低";
            } else if (param.value > normalRange.max) {
              status = " ↑偏高";
            } else {
              status = " ✓正常";
            }
          }
          result += `${param.seriesName}: ${param.value} ${unit}${status}\n`;
        });
        return result;
      },
    },
    legend: {
      data: legendData,
      bottom: 10,
      textStyle: {
        fontSize: 12,
      },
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
      boundaryGap: false,
      axisLabel: {
        fontSize: 11,
        color: "#666",
        rotate: dates.length > 10 ? 30 : 0,
      },
      axisLine: {
        lineStyle: {
          color: "#e0e0e0",
        },
      },
    },
    yAxis: {
      type: "value",
      axisLabel: {
        fontSize: 11,
        color: "#666",
      },
      splitLine: {
        lineStyle: {
          type: "dashed",
          color: "#e8e8e8",
        },
      },
      axisLine: {
        show: false,
      },
    },
    series: series,
    dataZoom:
      dates.length > 20
        ? [
            {
              type: "inside",
              start: 70,
              end: 100,
            },
            {
              start: 70,
              end: 100,
              height: 20,
              bottom: 45,
            },
          ]
        : undefined,
  };

  console.log("趋势页面最终图表配置:", option);
  return option;
});

// 健康状态分布饼图配置
const statusPieOption = computed(() => {
  if (!filteredRecords.value || filteredRecords.value.length === 0) {
    return {
      title: {
        text: "暂无数据",
        left: "center",
        top: "middle",
        textStyle: { fontSize: 14, color: "#999" },
      },
    };
  }

  // 统计各种状态的数量
  const statusCounts: { [key: string]: number } = {};

  filteredRecords.value.forEach((report: any) => {
    // 根据当前模块的核心指标判断状态
    let isNormal = true;
    coreIndicators.value.forEach((indicator) => {
      const value = report[indicator.key];
      if (value != null && indicator.normalRange) {
        if (
          value < indicator.normalRange.min ||
          value > indicator.normalRange.max
        ) {
          isNormal = false;
        }
      }
    });

    const status = isNormal ? "正常" : "异常";
    statusCounts[status] = (statusCounts[status] || 0) + 1;
  });

  const total = filteredRecords.value.length;
  const data = Object.entries(statusCounts).map(([name, value]) => ({
    name,
    value,
    itemStyle: {
      color:
        name === "正常"
          ? {
              type: "linear",
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                {
                  offset: 0,
                  color: "#10b981",
                },
                {
                  offset: 1,
                  color: "#059669",
                },
              ],
            }
          : {
              type: "linear",
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                {
                  offset: 0,
                  color: "#ef4444",
                },
                {
                  offset: 1,
                  color: "#dc2626",
                },
              ],
            },
    },
  }));

  return {
    tooltip: {
      trigger: "item",
      backgroundColor: "rgba(50, 50, 50, 0.9)",
      borderColor: "#333",
      borderWidth: 1,
      textStyle: {
        color: "#fff",
        fontSize: 12,
      },
      formatter: (params: any) => {
        return `<div style="font-weight: bold;">${params.name}</div>
          <div style="margin-top: 5px;">
            检测次数: <b>${params.value}</b><br/>
            占比: <b>${params.percent}%</b>
          </div>`;
      },
    },
    legend: {
      orient: "horizontal",
      bottom: "5%",
      left: "center",
      textStyle: {
        fontSize: 12,
        color: "#666",
      },
    },
    graphic: [
      {
        type: "text",
        left: "center",
        top: "42%",
        style: {
          text: `共${total}次`,
          textAlign: "center",
          fill: "#333",
          fontSize: 16,
          fontWeight: "bold",
        },
      },
    ],
    series: [
      {
        name: "健康状态",
        type: "pie",
        radius: ["45%", "70%"],
        center: ["50%", "45%"],
        data,
        label: {
          show: true,
          fontSize: 12,
          color: "#333",
          formatter: "{b}\n{d}%",
          position: "outside",
        },
        labelLine: {
          show: true,
          length: 15,
          length2: 10,
        },
        emphasis: {
          scale: true,
          scaleSize: 10,
          itemStyle: {
            shadowBlur: 20,
            shadowOffsetX: 0,
            shadowColor: "rgba(0, 0, 0, 0.5)",
          },
        },
        animationType: "scale",
        animationEasing: "elasticOut",
      },
    ],
  };
});
const healthScore = computed(() => {
  if (!reports.value || reports.value.length === 0) return 0;

  // 获取最新的报告（按日期排序后的最后一个）
  const sortedReports = [...reports.value].sort(
    (a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime(),
  );
  const latestReport = sortedReports[0];
  if (!latestReport) return 0;

  // 根据模块类型计算不同的健康评分
  const currentModule = configStore.selectedModule;

  if (currentModule === "thyroid") {
    return calculateThyroidScore(latestReport);
  } else if (currentModule === "bloodSugar") {
    return calculateBloodSugarScore(latestReport);
  } else if (currentModule === "cholesterol") {
    return calculateCholesterolScore(latestReport);
  }

  return 0;
});

// 甲状腺健康评分
const calculateThyroidScore = (report: any) => {
  let score = 100;

  // TSH评分
  if (report.tsh != null) {
    if (report.tsh < 0.4 || report.tsh > 4.0) {
      score -= 30;
    } else if (report.tsh < 1.0 || report.tsh > 3.0) {
      score -= 10;
    }
  }

  // FT3评分
  if (report.ft3 != null) {
    if (report.ft3 < 2.3 || report.ft3 > 4.2) {
      score -= 25;
    } else if (report.ft3 < 2.8 || report.ft3 > 3.8) {
      score -= 8;
    }
  }

  // FT4评分
  if (report.ft4 != null) {
    if (report.ft4 < 9.0 || report.ft4 > 19.0) {
      score -= 25;
    } else if (report.ft4 < 11.0 || report.ft4 > 17.0) {
      score -= 8;
    }
  }

  return Math.max(0, score);
};

// 血糖健康评分
const calculateBloodSugarScore = (report: any) => {
  let score = 100;

  // 空腹血糖评分
  if (report.fastingGlucose != null) {
    if (report.fastingGlucose >= 7.0) {
      score -= 40;
    } else if (report.fastingGlucose >= 6.1) {
      score -= 20;
    } else if (report.fastingGlucose < 3.9) {
      score -= 30;
    }
  }

  // 餐后血糖评分
  if (report.postprandialGlucose != null) {
    if (report.postprandialGlucose >= 11.1) {
      score -= 40;
    } else if (report.postprandialGlucose >= 7.8) {
      score -= 20;
    }
  }

  // 糖化血红蛋白评分
  if (report.hba1c != null) {
    if (report.hba1c >= 6.5) {
      score -= 40;
    } else if (report.hba1c >= 5.7) {
      score -= 15;
    }
  }

  return Math.max(0, score);
};

// 胆固醇健康评分
const calculateCholesterolScore = (report: any) => {
  let score = 100;

  // 总胆固醇评分
  if (report.totalCholesterol != null) {
    if (report.totalCholesterol >= 6.2) {
      score -= 30;
    } else if (report.totalCholesterol >= 5.2) {
      score -= 15;
    }
  }

  // LDL胆固醇评分
  if (report.ldlCholesterol != null) {
    if (report.ldlCholesterol >= 4.1) {
      score -= 35;
    } else if (report.ldlCholesterol >= 3.4) {
      score -= 20;
    }
  }

  // HDL胆固醇评分
  if (report.hdlCholesterol != null) {
    if (report.hdlCholesterol < 1.0) {
      score -= 25;
    } else if (report.hdlCholesterol < 1.3) {
      score -= 10;
    }
  }

  // 甘油三酯评分
  if (report.triglycerides != null) {
    if (report.triglycerides >= 2.3) {
      score -= 20;
    } else if (report.triglycerides >= 1.7) {
      score -= 10;
    }
  }

  return Math.max(0, score);
};

const getScoreClass = (score: number) => {
  if (score >= 85) return "score-excellent";
  if (score >= 70) return "score-good";
  if (score >= 60) return "score-fair";
  return "score-poor";
};

const getScoreStatus = (score: number) => {
  if (score >= 85) return "优秀";
  if (score >= 70) return "良好";
  if (score >= 60) return "一般";
  return "需改善";
};

const getScoreDescription = (score: number) => {
  const currentModule = configStore.selectedModule;
  let moduleName = "健康状况";

  if (currentModule === "thyroid") {
    moduleName = "甲状腺功能";
  } else if (currentModule === "bloodSugar") {
    moduleName = "血糖水平";
  } else if (currentModule === "cholesterol") {
    moduleName = "胆固醇水平";
  }

  if (score >= 85) return `${moduleName}很好，继续保持`;
  if (score >= 70) return `${moduleName}良好，注意定期检查`;
  if (score >= 60) return `${moduleName}一般，建议咨询医生`;
  return "建议及时就医检查";
};

// 模块指标分析标题
const moduleIndicatorTitle = computed(() => {
  const currentModule = configStore.selectedModule;

  if (currentModule === "thyroid") {
    return "抗体指标分析";
  } else if (currentModule === "bloodSugar") {
    return "血糖指标分析";
  } else if (currentModule === "cholesterol") {
    return "胆固醇指标分析";
  }

  return "指标分析";
});

const moduleIndicatorSubtitle = computed(() => {
  const currentModule = configStore.selectedModule;

  if (currentModule === "thyroid") {
    return "TGAb、TPOAb、TRAb 水平对比";
  } else if (currentModule === "bloodSugar") {
    return "空腹血糖、餐后血糖、糖化血红蛋白水平对比";
  } else if (currentModule === "cholesterol") {
    return "总胆固醇、LDL、HDL、甘油三酯水平对比";
  }

  return "各项指标水平对比";
});

// 症状频率统计
const symptomsFrequency = computed(() => {
  const frequency: { [key: string]: number } = {};

  filteredRecords.value.forEach((record: any) => {
    if (record.symptoms && Array.isArray(record.symptoms)) {
      record.symptoms.forEach((symptom: string) => {
        frequency[symptom] = (frequency[symptom] || 0) + 1;
      });
    }
  });

  return Object.entries(frequency)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10); // 只取前10个
});

// 模块特定指标分析图配置
const antibodyBarOption = computed(() => {
  if (!filteredRecords.value || filteredRecords.value.length === 0) {
    return {
      title: {
        text: "暂无数据",
        left: "center",
        top: "middle",
        textStyle: { fontSize: 14, color: "#999" },
      },
    };
  }

  const currentModule = configStore.selectedModule;

  if (currentModule === "thyroid") {
    // 甲状腺抗体指标
    const antibodyData = filteredRecords.value.reduce(
      (acc: any, record: any) => {
        if (record.tgab !== undefined) acc.tgab.push(record.tgab);
        if (record.tpoab !== undefined) acc.tpoab.push(record.tpoab);
        if (record.trab !== undefined) acc.trab.push(record.trab);
        return acc;
      },
      { tgab: [] as number[], tpoab: [] as number[], trab: [] as number[] },
    );

    const avgTgab =
      antibodyData.tgab.length > 0
        ? antibodyData.tgab.reduce((sum: number, val: number) => sum + val, 0) /
          antibodyData.tgab.length
        : 0;
    const avgTpoab =
      antibodyData.tpoab.length > 0
        ? antibodyData.tpoab.reduce(
            (sum: number, val: number) => sum + val,
            0,
          ) / antibodyData.tpoab.length
        : 0;
    const avgTrab =
      antibodyData.trab.length > 0
        ? antibodyData.trab.reduce((sum: number, val: number) => sum + val, 0) /
          antibodyData.trab.length
        : 0;

    // 确保数值不为undefined或NaN
    const safeTgab = Number.isFinite(avgTgab) ? avgTgab : 0;
    const safeTpoab = Number.isFinite(avgTpoab) ? avgTpoab : 0;
    const safeTrab = Number.isFinite(avgTrab) ? avgTrab : 0;

    return {
      tooltip: {
        trigger: "axis",
        axisPointer: {
          type: "shadow",
        },
      },
      grid: {
        left: "3%",
        right: "4%",
        bottom: "3%",
        containLabel: true,
      },
      xAxis: {
        type: "category",
        data: ["TGAb", "TPOAb", "TRAb"],
        axisLabel: {
          fontSize: 12,
        },
      },
      yAxis: {
        type: "value",
        axisLabel: {
          fontSize: 12,
        },
      },
      series: [
        {
          name: "抗体水平",
          type: "bar",
          data: [
            {
              value: safeTgab.toFixed(1),
              itemStyle: { color: safeTgab > 60 ? "#ef4444" : "#10b981" },
            },
            {
              value: safeTpoab.toFixed(1),
              itemStyle: { color: safeTpoab > 60 ? "#ef4444" : "#10b981" },
            },
            {
              value: safeTrab.toFixed(1),
              itemStyle: { color: safeTrab > 1.75 ? "#ef4444" : "#10b981" },
            },
          ],
          barWidth: "60%",
        },
      ],
    };
  } else if (currentModule === "bloodSugar") {
    // 血糖相关指标
    const bloodSugarData = filteredRecords.value.reduce(
      (acc: any, record: any) => {
        if (record.fastingGlucose !== undefined)
          acc.fastingGlucose.push(record.fastingGlucose);
        if (record.postprandialGlucose !== undefined)
          acc.postprandialGlucose.push(record.postprandialGlucose);
        if (record.hba1c !== undefined) acc.hba1c.push(record.hba1c);
        return acc;
      },
      {
        fastingGlucose: [] as number[],
        postprandialGlucose: [] as number[],
        hba1c: [] as number[],
      },
    );

    const avgFasting =
      bloodSugarData.fastingGlucose.length > 0
        ? bloodSugarData.fastingGlucose.reduce(
            (sum: number, val: number) => sum + val,
            0,
          ) / bloodSugarData.fastingGlucose.length
        : 0;
    const avgPostprandial =
      bloodSugarData.postprandialGlucose.length > 0
        ? bloodSugarData.postprandialGlucose.reduce(
            (sum: number, val: number) => sum + val,
            0,
          ) / bloodSugarData.postprandialGlucose.length
        : 0;
    const avgHba1c =
      bloodSugarData.hba1c.length > 0
        ? bloodSugarData.hba1c.reduce(
            (sum: number, val: number) => sum + val,
            0,
          ) / bloodSugarData.hba1c.length
        : 0;

    // 确保数值不为undefined或NaN
    const safeFasting = Number.isFinite(avgFasting) ? avgFasting : 0;
    const safePostprandial = Number.isFinite(avgPostprandial)
      ? avgPostprandial
      : 0;
    const safeHba1c = Number.isFinite(avgHba1c) ? avgHba1c : 0;

    return {
      tooltip: {
        trigger: "axis",
        axisPointer: {
          type: "shadow",
        },
      },
      grid: {
        left: "3%",
        right: "4%",
        bottom: "3%",
        containLabel: true,
      },
      xAxis: {
        type: "category",
        data: ["空腹血糖", "餐后血糖", "糖化血红蛋白"],
        axisLabel: {
          fontSize: 12,
          interval: 0,
          rotate: 0,
          margin: 8,
        },
      },
      yAxis: {
        type: "value",
        axisLabel: {
          fontSize: 12,
        },
      },
      series: [
        {
          name: "血糖水平",
          type: "bar",
          data: [
            {
              value: safeFasting.toFixed(1),
              itemStyle: {
                color:
                  safeFasting < 3.9 || safeFasting > 6.1
                    ? "#ef4444"
                    : "#10b981",
              },
            },
            {
              value: safePostprandial.toFixed(1),
              itemStyle: {
                color: safePostprandial > 7.8 ? "#ef4444" : "#10b981",
              },
            },
            {
              value: safeHba1c.toFixed(1),
              itemStyle: { color: safeHba1c > 5.7 ? "#ef4444" : "#10b981" },
            },
          ],
          barWidth: "60%",
        },
      ],
    };
  } else if (currentModule === "cholesterol") {
    // 胆固醇相关指标
    const cholesterolData = filteredRecords.value.reduce(
      (acc: any, record: any) => {
        if (record.totalCholesterol !== undefined)
          acc.totalCholesterol.push(record.totalCholesterol);
        if (record.ldlCholesterol !== undefined)
          acc.ldlCholesterol.push(record.ldlCholesterol);
        if (record.hdlCholesterol !== undefined)
          acc.hdlCholesterol.push(record.hdlCholesterol);
        if (record.triglycerides !== undefined)
          acc.triglycerides.push(record.triglycerides);
        return acc;
      },
      {
        totalCholesterol: [] as number[],
        ldlCholesterol: [] as number[],
        hdlCholesterol: [] as number[],
        triglycerides: [] as number[],
      },
    );

    const avgTotal =
      cholesterolData.totalCholesterol.length > 0
        ? cholesterolData.totalCholesterol.reduce(
            (sum: number, val: number) => sum + val,
            0,
          ) / cholesterolData.totalCholesterol.length
        : 0;
    const avgLdl =
      cholesterolData.ldlCholesterol.length > 0
        ? cholesterolData.ldlCholesterol.reduce(
            (sum: number, val: number) => sum + val,
            0,
          ) / cholesterolData.ldlCholesterol.length
        : 0;
    const avgHdl =
      cholesterolData.hdlCholesterol.length > 0
        ? cholesterolData.hdlCholesterol.reduce(
            (sum: number, val: number) => sum + val,
            0,
          ) / cholesterolData.hdlCholesterol.length
        : 0;
    const avgTriglycerides =
      cholesterolData.triglycerides.length > 0
        ? cholesterolData.triglycerides.reduce(
            (sum: number, val: number) => sum + val,
            0,
          ) / cholesterolData.triglycerides.length
        : 0;

    // 确保数值不为undefined或NaN
    const safeTotal = Number.isFinite(avgTotal) ? avgTotal : 0;
    const safeLdl = Number.isFinite(avgLdl) ? avgLdl : 0;
    const safeHdl = Number.isFinite(avgHdl) ? avgHdl : 0;
    const safeTriglycerides = Number.isFinite(avgTriglycerides)
      ? avgTriglycerides
      : 0;

    return {
      tooltip: {
        trigger: "axis",
        axisPointer: {
          type: "shadow",
        },
      },
      grid: {
        left: "3%",
        right: "4%",
        bottom: "3%",
        containLabel: true,
      },
      xAxis: {
        type: "category",
        data: ["总胆固醇", "LDL胆固醇", "HDL胆固醇", "甘油三酯"],
        axisLabel: {
          fontSize: 12,
          interval: 0,
          rotate: 0,
          margin: 8,
        },
      },
      yAxis: {
        type: "value",
        axisLabel: {
          fontSize: 12,
        },
      },
      series: [
        {
          name: "胆固醇水平",
          type: "bar",
          data: [
            {
              value: safeTotal.toFixed(1),
              itemStyle: { color: safeTotal > 5.2 ? "#ef4444" : "#10b981" },
            },
            {
              value: safeLdl.toFixed(1),
              itemStyle: { color: safeLdl > 3.4 ? "#ef4444" : "#10b981" },
            },
            {
              value: safeHdl.toFixed(1),
              itemStyle: { color: safeHdl < 1.0 ? "#ef4444" : "#10b981" },
            },
            {
              value: safeTriglycerides.toFixed(1),
              itemStyle: {
                color: safeTriglycerides > 1.7 ? "#ef4444" : "#10b981",
              },
            },
          ],
          barWidth: "60%",
        },
      ],
    };
  }

  return {
    title: {
      text: "暂无数据",
      left: "center",
      top: "middle",
      textStyle: { fontSize: 14, color: "#999" },
    },
  };
});



// 症状统计图配置
const symptomsBarOption = computed(() => {
  if (!symptomsFrequency.value || symptomsFrequency.value.length === 0) {
    return {
      title: {
        text: "暂无症状数据",
        left: "center",
        top: "middle",
        textStyle: { fontSize: 14, color: "#999" },
      },
    };
  }

  return {
    tooltip: {
      trigger: "axis",
      axisPointer: {
        type: "shadow",
      },
    },
    grid: {
      left: "3%",
      right: "4%",
      bottom: "3%",
      containLabel: true,
    },
    xAxis: {
      type: "category",
      data: symptomsFrequency.value.map((item) => item.name),
      axisLabel: {
        fontSize: 12,
        rotate: 45,
      },
    },
    yAxis: {
      type: "value",
      axisLabel: {
        fontSize: 12,
      },
    },
    series: [
      {
        name: "出现次数",
        type: "bar",
        data: symptomsFrequency.value.map((item) => ({
          value: item.count,
          itemStyle: {
            color: item.count > 3 ? "#ef4444" : "#f59e0b",
          },
        })),
        barWidth: "60%",
      },
    ],
  };
});

// 核心指标统计
const coreMetrics = computed(() => {
  if (!filteredRecords.value || filteredRecords.value.length === 0) return [];

  // 根据当前模块动态生成指标
  const currentModuleId = configStore.selectedModule;
  let metrics: any[] = [];

  if (currentModuleId === "thyroid") {
    metrics = [
      {
        metric: "tsh",
        name: "TSH",
        unit: "mIU/L",
        normalRange: "0.4-4.0",
        values: filteredRecords.value
          .map((r: any) => r.tsh)
          .filter((v) => v !== undefined && v !== null),
      },
      {
        metric: "ft3",
        name: "FT3",
        unit: "pmol/L",
        normalRange: "2.3-4.2",
        values: filteredRecords.value
          .map((r: any) => r.ft3)
          .filter((v) => v !== undefined && v !== null),
      },
      {
        metric: "ft4",
        name: "FT4",
        unit: "pmol/L",
        normalRange: "9.0-19.0",
        values: filteredRecords.value
          .map((r: any) => r.ft4)
          .filter((v) => v !== undefined && v !== null),
      },
    ];
  } else if (currentModuleId === "bloodSugar") {
    metrics = [
      {
        metric: "fastingGlucose",
        name: "空腹血糖",
        unit: "mmol/L",
        normalRange: "3.9-6.1",
        values: filteredRecords.value
          .map((r: any) => r.fastingGlucose)
          .filter((v) => v !== undefined && v !== null),
      },
      {
        metric: "postprandialGlucose",
        name: "餐后血糖",
        unit: "mmol/L",
        normalRange: "< 7.8",
        values: filteredRecords.value
          .map((r: any) => r.postprandialGlucose)
          .filter((v) => v !== undefined && v !== null),
      },
      {
        metric: "hba1c",
        name: "糖化血红蛋白",
        unit: "%",
        normalRange: "4.0-6.0",
        values: filteredRecords.value
          .map((r: any) => r.hba1c)
          .filter((v) => v !== undefined && v !== null),
      },
    ];
  } else if (currentModuleId === "cholesterol") {
    metrics = [
      {
        metric: "totalCholesterol",
        name: "总胆固醇",
        unit: "mmol/L",
        normalRange: "3.1-5.2",
        values: filteredRecords.value
          .map((r: any) => r.totalCholesterol)
          .filter((v) => v !== undefined && v !== null),
      },
      {
        metric: "ldlCholesterol",
        name: "LDL胆固醇",
        unit: "mmol/L",
        normalRange: "< 3.4",
        values: filteredRecords.value
          .map((r: any) => r.ldlCholesterol)
          .filter((v) => v !== undefined && v !== null),
      },
      {
        metric: "hdlCholesterol",
        name: "HDL胆固醇",
        unit: "mmol/L",
        normalRange: "> 1.0",
        values: filteredRecords.value
          .map((r: any) => r.hdlCholesterol)
          .filter((v) => v !== undefined && v !== null),
      },
    ];
  }

  return metrics.map((metric) => {
    const validValues = metric.values.filter((v: any) => Number.isFinite(v));
    if (validValues.length === 0) {
      return {
        ...metric,
        latest: "0.00",
        average: "0.00",
        trend: "stable",
      };
    }

    const latest = validValues[validValues.length - 1] || 0;
    const average =
      validValues.reduce((sum: number, val: number) => sum + val, 0) /
        validValues.length || 0;
    const trend = getTrendDirection(validValues);

    return {
      ...metric,
      latest: Number.isFinite(latest) ? latest.toFixed(2) : "0.00",
      average: Number.isFinite(average) ? average.toFixed(2) : "0.00",
      trend,
    };
  });
});

// 其他指标统计
const otherMetrics = computed(() => {
  if (!filteredRecords.value || filteredRecords.value.length === 0) return [];

  const metrics = [
    {
      metric: "ast",
      name: "AST",
      unit: "U/L",
      normalRange: "8-40",
      values: filteredRecords.value
        .filter((r: any) => r.ast && r.ast > 0)
        .map((r: any) => r.ast),
    },
    {
      metric: "wbc",
      name: "WBC",
      unit: "×10⁹/L",
      normalRange: "4.0-10.0",
      values: filteredRecords.value
        .filter((r: any) => r.wbc && r.wbc > 0)
        .map((r: any) => r.wbc),
    },
    {
      metric: "tsl",
      name: "TSL",
      unit: "mg/L",
      normalRange: "12-28",
      values: filteredRecords.value
        .filter((r: any) => r.tsl && r.tsl > 0)
        .map((r: any) => r.tsl),
    },
    {
      metric: "ptu",
      name: "PTU",
      unit: "mg/L",
      normalRange: "0.5-2.0",
      values: filteredRecords.value
        .filter((r: any) => r.ptu && r.ptu > 0)
        .map((r: any) => r.ptu),
    },
    {
      metric: "afp",
      name: "AFP",
      unit: "ng/mL",
      normalRange: "<10",
      values: filteredRecords.value
        .filter((r: any) => r.afp !== undefined && r.afp >= 0)
        .map((r: any) => r.afp),
    },
  ];

  return metrics
    .filter((metric) => metric.values.length > 0)
    .map((metric) => {
      const latest = metric.values[metric.values.length - 1];
      const average =
        metric.values.reduce((sum: number, val: number) => sum + val, 0) /
        metric.values.length;
      const trend = getTrendDirection(metric.values);
      return {
        ...metric,
        latest: Number.isFinite(latest) ? latest.toFixed(2) : "0.00",
        average: Number.isFinite(average) ? average.toFixed(2) : "0.00",
        trend,
      };
    });
});

const getTrendDirection = (values: number[]) => {
  if (values.length < 2) return "stable";

  const recent = values.slice(-3); // 取最近3个值
  const earlier = values.slice(-6, -3); // 取之前3个值

  if (recent.length === 0 || earlier.length === 0) return "stable";

  const recentAvg = recent.reduce((sum, val) => sum + val, 0) / recent.length;
  const earlierAvg =
    earlier.reduce((sum, val) => sum + val, 0) / earlier.length;

  if (recentAvg > earlierAvg * 1.1) return "up";
  if (recentAvg < earlierAvg * 0.9) return "down";
  return "stable";
};

const getTrendClass = (trend: string) => {
  switch (trend) {
    case "up":
      return "trend-up";
    case "down":
      return "trend-down";
    default:
      return "trend-stable";
  }
};

const getTrendArrow = (trend: string) => {
  switch (trend) {
    case "up":
      return "↗";
    case "down":
      return "↘";
    default:
      return "→";
  }
};

const getTrendText = (trend: string) => {
  switch (trend) {
    case "up":
      return "上升";
    case "down":
      return "下降";
    default:
      return "稳定";
  }
};

const getValueStatusClass = (metric: string, value: string) => {
  const numValue = parseFloat(value);
  if (isNaN(numValue)) return "";

  if (metric === "tsh") {
    if (numValue < 0.4 || numValue > 4.0) return "abnormal";
  } else if (metric === "ft3") {
    if (numValue < 2.3 || numValue > 4.2) return "abnormal";
  } else if (metric === "ft4") {
    if (numValue < 9.0 || numValue > 19.0) return "abnormal";
  } else if (metric === "ast") {
    if (numValue < 8 || numValue > 40) return "abnormal";
  } else if (metric === "wbc") {
    if (numValue < 4.0 || numValue > 10.0) return "abnormal";
  } else if (metric === "tsl") {
    if (numValue < 12 || numValue > 28) return "abnormal";
  } else if (metric === "ptu") {
    if (numValue < 0.5 || numValue > 2.0) return "abnormal";
  } else if (metric === "afp") {
    if (numValue > 10) return "abnormal";
  }

  return "normal";
};

// 数据导出功能
const exportData = () => {
  if (reports.value.length === 0) {
    uni.showToast({
      title: "暂无数据可导出",
      icon: "none",
    });
    return;
  }

  uni.showToast({
    title: "功能开发中",
    icon: "none",
  });
};

const addRecord = () => {
  uni.navigateTo({
    url: "/pages/upload/upload",
  });
};

// 图表初始化回调
const onChartInit = (chart: any) => {
  console.log("图表初始化成功:", chart);
};

// 生命周期 - 使用API数据
onMounted(async () => {
  console.log("趋势页面初始化 - 使用API数据");

  // 初始化配置 store
  configStore.loadFromStorage();

  // 加载当前模块的健康数据
  console.log("开始加载健康数据...");
  await healthStore.loadRecords(configStore.currentModule);

  // 输出调试信息
  console.log("健康数据记录数量:", healthStore.records.length);
  console.log("reports 数据:", reports.value.slice(0, 3));
  console.log("filteredRecords 数据:", filteredRecords.value.slice(0, 3));
  console.log("healthScore 评分:", healthScore.value);
  console.log("图表配置:", chartOption.value);
  console.log("健康状态分布:", statusPieOption.value);

  // 检查数据中是否有其他重要指标的值
  if (filteredRecords.value && filteredRecords.value.length > 0) {
    const firstRecord = filteredRecords.value[0];
    console.log("第一条记录的其他指标:", {
      ast: firstRecord.ast,
      wbc: firstRecord.wbc,
      tsl: firstRecord.tsl,
      ptu: firstRecord.ptu,
      afp: firstRecord.afp,
    });

    // 检查所有记录的其他指标数据
    console.log("所有记录的其他指标统计:");
    const stats = filteredRecords.value.reduce(
      (acc, record) => {
        if (record.ast && record.ast > 0) acc.astCount++;
        if (record.wbc && record.wbc > 0) acc.wbcCount++;
        if (record.tsl && record.tsl > 0) acc.tslCount++;
        if (record.ptu && record.ptu > 0) acc.ptuCount++;
        if (record.afp !== undefined && record.afp >= 0) acc.afpCount++;
        return acc;
      },
      { astCount: 0, wbcCount: 0, tslCount: 0, ptuCount: 0, afpCount: 0 },
    );
    console.log("指标数据统计:", stats);
  }
});

const goToLogin = () => {
  uni.navigateTo({
    url: '/pages/login/login'
  })
}

onShow(async () => {
  // 游客模式：弹框提示并跳转到登录页
  if (!userStore.isLoggedIn) {
    console.log('游客模式，跳转到登录页');
    uni.showModal({
      title: '需要登录',
      content: '查看健康趋势需要先登录',
      showCancel: false,
      success: () => {
        uni.navigateTo({ url: '/pages/login/login' });
      }
    });
    return;
  }
  
  // 已登录：加载数据
  console.log("趋势页面显示 - 重新加载数据");
  await healthStore.loadRecords(configStore.currentModule);
});

// 监听模块切换
watch(
  () => configStore.currentModule,
  async () => {
    // 游客模式下不加载数据
    if (!userStore.isLoggedIn) {
      return;
    }
    
    console.log("模块切换到:", configStore.currentModule);
    await healthStore.loadRecords(configStore.currentModule);
  },
  { immediate: false },
);
</script>

<style lang="scss" scoped>
@import '@/styles/login-required.scss';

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

.p-24 {
  padding: 48rpx;
}
.mb-24 {
  margin-bottom: 24rpx;
}

// 模块选择器样式
.module-selector {
  .selector-header {
    display: flex;
    align-items: center;
    justify-content: space-between;

    .current-module {
      display: flex;
      align-items: center;
      flex: 1;

      .module-icon {
        font-size: 56rpx;
        margin-right: 20rpx;
      }

      .module-info {
        .module-name {
          display: block;
          font-size: 36rpx;
          font-weight: 600;
          color: #333;
          margin-bottom: 4rpx;
        }

        .module-desc {
          display: block;
          font-size: 26rpx;
          color: #666;
        }
      }
    }

    .switch-btn {
      display: flex;
      align-items: center;
      color: #07c160;
      cursor: pointer;

      .switch-text {
        font-size: 28rpx;
        margin-right: 8rpx;
      }

      .arrow {
        font-size: 24rpx;
      }
    }
  }
}
.mb-24 {
  margin-bottom: 24rpx;
}

// 时间选择器
.time-selector {
  .selector-title {
    font-size: 32rpx;
    font-weight: bold;
    color: #1a1a1a;
    margin-bottom: 32rpx;
  }

  .time-options {
    display: flex;
    gap: 16rpx;
    flex-wrap: wrap;

    .time-option {
      flex: 1;
      min-width: 120rpx;
      padding: 16rpx 24rpx;
      background: #f8f9fa;
      border-radius: 16rpx;
      text-align: center;
      font-size: 28rpx;
      color: #666;
      transition: all 0.3s;

      &.active {
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        color: white;
      }
    }
  }

  .custom-date-selector {
    margin-top: 32rpx;
    padding-top: 32rpx;
    border-top: 1rpx solid #e8eaed;

    .date-picker-row {
      display: flex;
      align-items: center;
      gap: 20rpx;

      .date-separator {
        font-size: 28rpx;
        color: #999;
      }

      .date-picker-item {
        flex: 1;

        .date-label {
          display: block;
          font-size: 24rpx;
          color: #999;
          margin-bottom: 12rpx;
        }

        .date-value {
          padding: 20rpx 24rpx;
          background: #f8f9fa;
          border-radius: 12rpx;
          font-size: 28rpx;
          color: #333;
          text-align: center;
        }
      }
    }
  }
}

// 趋势总览
.trend-overview {
  .overview-header {
    margin-bottom: 32rpx;

    .overview-title {
      display: block;
      font-size: 36rpx;
      font-weight: bold;
      color: #1a1a1a;
      margin-bottom: 8rpx;
    }

    .overview-subtitle {
      font-size: 28rpx;
      color: #666;
    }
  }

  .chart-container {
    height: 400rpx;
    margin-top: 20rpx;
    // border: 4rpx solid #ff0000; /* 红色边框便于定位 */
    // background: #f0f8ff; /* 浅蓝色背景便于识别 */
    position: relative;

    .loading-state {
      display: flex;
      align-items: center;
      justify-content: center;
      height: 100%;

      .loading-text {
        font-size: 28rpx;
        color: #999;
      }
    }
  }
}

// 健康状态分布样式
.health-status-distribution {
  .card-header {
    margin-bottom: 32rpx;

    .card-title {
      font-size: 32rpx;
      font-weight: bold;
      color: #1a1a1a;
      display: block;
      margin-bottom: 8rpx;
    }

    .card-subtitle {
      font-size: 26rpx;
      color: #666;
    }
  }

  .chart-container {
    height: 400rpx;
    margin-top: 20rpx;
    // border: 4rpx solid #ff0000; /* 红色边框便于定位 */
    // background: #f0f8ff; /* 浅蓝色背景便于识别 */
    position: relative;
  }
}

// 综合健康评分样式
.health-score {
  .card-header {
    margin-bottom: 32rpx;

    .card-title {
      font-size: 32rpx;
      font-weight: bold;
      color: #1a1a1a;
      display: block;
      margin-bottom: 8rpx;
    }

    .card-subtitle {
      font-size: 26rpx;
      color: #666;
    }
  }

  .score-container {
    display: flex;
    align-items: center;
    gap: 32rpx;

    .score-circle {
      width: 120rpx;
      height: 120rpx;
      border-radius: 50%;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      position: relative;

      &.score-excellent {
        background: linear-gradient(135deg, #10b981, #059669);
      }

      &.score-good {
        background: linear-gradient(135deg, #3b82f6, #1d4ed8);
      }

      &.score-fair {
        background: linear-gradient(135deg, #f59e0b, #d97706);
      }

      &.score-poor {
        background: linear-gradient(135deg, #ef4444, #dc2626);
      }

      .score-number {
        font-size: 32rpx;
        font-weight: bold;
        color: white;
        line-height: 1;
      }

      .score-unit {
        font-size: 20rpx;
        color: white;
        opacity: 0.8;
      }
    }

    .score-info {
      flex: 1;

      .score-status {
        font-size: 28rpx;
        font-weight: bold;
        color: #1a1a1a;
        display: block;
        margin-bottom: 8rpx;
      }

      .score-desc {
        font-size: 24rpx;
        color: #666;
        line-height: 1.4;
      }
    }
  }
}

// 抗体分析样式
.antibody-analysis {
  .card-header {
    margin-bottom: 32rpx;

    .card-title {
      font-size: 32rpx;
      font-weight: bold;
      color: #1a1a1a;
      display: block;
      margin-bottom: 8rpx;
    }

    .card-subtitle {
      font-size: 26rpx;
      color: #666;
    }
  }

  .chart-container {
    height: 400rpx;
    margin-top: 20rpx;
    position: relative;
  }
}



// 其他重要指标分析样式
.other-indicators-analysis {
  .card-header {
    margin-bottom: 32rpx;

    .card-title {
      font-size: 32rpx;
      font-weight: bold;
      color: #1a1a1a;
      display: block;
      margin-bottom: 8rpx;
    }

    .card-subtitle {
      font-size: 26rpx;
      color: #666;
    }
  }

  .chart-container {
    height: 400rpx;
    margin-top: 20rpx;
    position: relative;
  }
}

// 其他指标趋势分析样式
.other-indicators-trend {
  .card-header {
    margin-bottom: 32rpx;

    .card-title {
      font-size: 32rpx;
      font-weight: bold;
      color: #1a1a1a;
      display: block;
      margin-bottom: 8rpx;
    }

    .card-subtitle {
      font-size: 26rpx;
      color: #666;
    }
  }

  .chart-container {
    height: 400rpx;
    margin-top: 20rpx;
    position: relative;
  }
}

// 症状分析样式
.symptoms-analysis {
  .card-header {
    margin-bottom: 32rpx;

    .card-title {
      font-size: 32rpx;
      font-weight: bold;
      color: #1a1a1a;
      display: block;
      margin-bottom: 8rpx;
    }

    .card-subtitle {
      font-size: 26rpx;
      color: #666;
    }
  }

  .chart-container {
    height: 400rpx;
    margin-top: 20rpx;
    // border: 4rpx solid #ff0000; /* 红色边框便于定位 */
    // background: #f0f8ff; /* 浅蓝色背景便于识别 */
    position: relative;
  }
}

// 统计表格
.stats-table {
  .table-header {
    margin-bottom: 32rpx;

    .table-title {
      display: block;
      font-size: 32rpx;
      font-weight: bold;
      color: #1a1a1a;
      margin-bottom: 8rpx;
    }

    .table-subtitle {
      font-size: 26rpx;
      color: #666;
    }
  }

  .table-content {
    .table-row {
      display: flex;
      align-items: center;
      padding: 24rpx 0;

      &.header-row {
        background: #f8f9fa;
        border-radius: 12rpx;
        padding: 24rpx 16rpx;
        margin-bottom: 16rpx;

        .col-header {
          font-size: 26rpx;
          font-weight: bold;
          color: #666;
        }
      }

      &.data-row {
        border-bottom: 1px solid #f0f0f0;

        &:last-child {
          border-bottom: none;
        }
      }
    }

    .col-metric {
      flex: 1;
      font-size: 28rpx;
      font-weight: bold;
      color: #1a1a1a;
    }

    .col-value {
      flex: 1;
      font-size: 28rpx;
      text-align: center;

      &.normal {
        color: #52c41a;
      }

      &.abnormal {
        color: #ff4d4f;
      }
    }

    .col-range {
      flex: 1;
      font-size: 26rpx;
      color: #666;
      text-align: center;
    }

    .col-header {
      flex: 1;
      text-align: center;
    }

    .col-trend {
      flex: 1;
      display: flex;
      justify-content: center;

      .trend-indicator {
        display: flex;
        align-items: center;
        gap: 8rpx;
        padding: 8rpx 16rpx;
        border-radius: 12rpx;

        &.trend-up {
          background: rgba(255, 107, 107, 0.1);
          color: #ff6b6b;
        }

        &.trend-down {
          background: rgba(52, 199, 89, 0.1);
          color: #34c759;
        }

        &.trend-stable {
          background: rgba(102, 102, 102, 0.1);
          color: #666;
        }

        .trend-arrow {
          font-size: 24rpx;
        }

        .trend-text {
          font-size: 24rpx;
        }
      }
    }
  }
}

// 操作按钮
.actions {
  display: flex;
  gap: 24rpx;

  .action-btn {
    flex: 1;
    padding: 32rpx;
    border-radius: 16rpx;
    font-size: 32rpx;
    border: none;

    &.primary {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
    }

    &.secondary {
      background: #f8f9fa;
      color: #666;
    }
  }

  .empty-state {
    text-align: center;
    padding: 64rpx 32rpx;

    .empty-text {
      font-size: 28rpx;
      color: #999;
    }
  }
}

// 模块选择弹窗样式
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
  z-index: 1000;
}

.module-modal {
  width: 85vw;
  max-height: 70vh;
  background: white;
  border-radius: 20rpx;
  overflow: hidden;

  .modal-header {
    padding: 32rpx 24rpx 20rpx;
    border-bottom: 1rpx solid #f0f0f0;
    display: flex;
    align-items: center;
    justify-content: space-between;

    .modal-title {
      font-size: 32rpx;
      font-weight: 600;
      color: #333;
    }

    .close-btn {
      width: 48rpx;
      height: 48rpx;
      display: flex;
      align-items: center;
      justify-content: center;
      color: #666;
      font-size: 28rpx;
    }
  }

  .modal-body {
    padding: 20rpx;
    max-height: 50vh;
    overflow-y: auto;

    .module-option {
      display: flex;
      align-items: center;
      padding: 20rpx;
      border-radius: 12rpx;
      margin-bottom: 12rpx;
      border: 2rpx solid transparent;
      transition: all 0.3s;

      &.active {
        border-color: #07c160;
        background: #f0f9f5;
      }

      .module-icon {
        font-size: 40rpx;
        margin-right: 16rpx;
      }

      .module-info {
        flex: 1;

        .module-name {
          display: block;
          font-size: 28rpx;
          font-weight: 600;
          color: #333;
          margin-bottom: 4rpx;
        }

        .module-desc {
          display: block;
          font-size: 24rpx;
          color: #666;
        }
      }

      .module-check {
        color: #07c160;
        font-size: 32rpx;
        font-weight: bold;
      }
    }
  }
}
</style>
