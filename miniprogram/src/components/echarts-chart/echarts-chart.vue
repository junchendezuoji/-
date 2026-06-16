<template>
  <view class="echarts-chart">
    <view v-if="title" class="chart-title">{{ title }}</view>
    <canvas 
      :canvas-id="canvasId"
      :id="canvasId"
      class="chart-canvas"
      :style="{ width: width + 'px', height: height + 'px' }"
      @touchstart="touchStart" 
      @touchmove="touchMove" 
      @touchend="touchEnd"
    ></canvas>
    
    <!-- 统计信息 -->
    <view v-if="showStats" class="chart-stats">
      <view class="stat-item" v-for="(stat, key) in stats" :key="key">
        <text class="stat-label">{{ stat.label }}</text>
        <text class="stat-value" :style="{ color: stat.color }">{{ stat.value }}</text>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted, computed, watch, nextTick } from 'vue'
import * as echarts from 'echarts-for-weixin'

interface ChartData {
  date: string
  tsh?: number
  t3?: number
  t4?: number
}

interface Props {
  data: ChartData[]
  title?: string
  width?: number
  height?: number
  showStats?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  width: 350,
  height: 200,
  showStats: true
})

const canvasId = `echarts-${Math.random().toString(36).substr(2, 9)}`
let chart: any = null

// 统计信息
const stats = computed(() => {
  const result: Record<string, any> = {}
  
  // TSH统计
  const tshValues = props.data.map(item => item.tsh).filter((val): val is number => typeof val === 'number')
  if (tshValues.length > 0) {
    const avg = tshValues.reduce((sum, val) => sum + val, 0) / tshValues.length
    const max = Math.max(...tshValues)
    const min = Math.min(...tshValues)
    result.tsh = {
      label: 'TSH',
      value: `${avg.toFixed(1)} (${min.toFixed(1)}-${max.toFixed(1)})`,
      color: '#3b82f6'
    }
  }
  
  // FT3统计
  const ft3Values = props.data.map(item => item.t3).filter((val): val is number => typeof val === 'number')
  if (ft3Values.length > 0) {
    const avg = ft3Values.reduce((sum, val) => sum + val, 0) / ft3Values.length
    const max = Math.max(...ft3Values)
    const min = Math.min(...ft3Values)
    result.ft3 = {
      label: 'FT3',
      value: `${avg.toFixed(1)} (${min.toFixed(1)}-${max.toFixed(1)})`,
      color: '#10b981'
    }
  }
  
  // FT4统计
  const ft4Values = props.data.map(item => item.t4).filter((val): val is number => typeof val === 'number')
  if (ft4Values.length > 0) {
    const avg = ft4Values.reduce((sum, val) => sum + val, 0) / ft4Values.length
    const max = Math.max(...ft4Values)
    const min = Math.min(...ft4Values)
    result.ft4 = {
      label: 'FT4',
      value: `${avg.toFixed(1)} (${min.toFixed(1)}-${max.toFixed(1)})`,
      color: '#f59e0b'
    }
  }
  
  return result
})

// 格式化日期
const formatDate = (dateStr: string) => {
  const date = new Date(dateStr)
  return `${date.getMonth() + 1}/${date.getDate()}`
}

// 初始化图表
const initChart = () => {
  const ctx = uni.createCanvasContext(canvasId)
  
  // 设置 canvas 创建器
  echarts.setCanvasCreator(() => ctx)
  
  // 初始化 echarts 实例
  chart = echarts.init(ctx, null, {
    width: props.width,
    height: props.height,
    devicePixelRatio: uni.getSystemInfoSync().pixelRatio
  })
  
  // 更新图表
  updateChart()
}

// 更新图表
const updateChart = () => {
  if (!chart) return
  
  // 准备数据
  const dates = props.data.map(item => formatDate(item.date))
  const tshData = props.data.map(item => item.tsh || null)
  const ft3Data = props.data.map(item => item.t3 || null)
  const ft4Data = props.data.map(item => item.t4 || null)
  
  const series = []
  
  // TSH 系列
  if (tshData.some(val => val !== null)) {
    series.push({
      name: 'TSH',
      type: 'line',
      data: tshData,
      smooth: true,
      symbol: 'circle',
      symbolSize: 6,
      lineStyle: {
        color: '#3b82f6',
        width: 2
      },
      itemStyle: {
        color: '#3b82f6'
      },
      connectNulls: false
    })
  }
  
  // FT3 系列
  if (ft3Data.some(val => val !== null)) {
    series.push({
      name: 'FT3',
      type: 'line',
      data: ft3Data,
      smooth: true,
      symbol: 'circle',
      symbolSize: 6,
      lineStyle: {
        color: '#10b981',
        width: 2
      },
      itemStyle: {
        color: '#10b981'
      },
      connectNulls: false
    })
  }
  
  // FT4 系列
  if (ft4Data.some(val => val !== null)) {
    series.push({
      name: 'FT4',
      type: 'line',
      data: ft4Data,
      smooth: true,
      symbol: 'circle',
      symbolSize: 6,
      lineStyle: {
        color: '#f59e0b',
        width: 2
      },
      itemStyle: {
        color: '#f59e0b'
      },
      connectNulls: false
    })
  }
  
  const option = {
    grid: {
      left: '15%',
      right: '10%',
      top: '15%',
      bottom: '20%'
    },
    xAxis: {
      type: 'category',
      data: dates,
      axisLine: {
        lineStyle: {
          color: '#e5e7eb'
        }
      },
      axisLabel: {
        color: '#6b7280',
        fontSize: 12
      }
    },
    yAxis: {
      type: 'value',
      axisLine: {
        lineStyle: {
          color: '#e5e7eb'
        }
      },
      axisLabel: {
        color: '#6b7280',
        fontSize: 12
      },
      splitLine: {
        lineStyle: {
          color: '#f3f4f6'
        }
      }
    },
    series: series,
    legend: {
      data: series.map(s => s.name),
      bottom: 0,
      textStyle: {
        color: '#374151',
        fontSize: 12
      }
    },
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(0, 0, 0, 0.8)',
      textStyle: {
        color: '#fff'
      }
    }
  }
  
  chart.setOption(option)
}

// 触摸事件处理
const touchStart = (e: any) => {
  if (chart && e.touches.length > 0) {
    const touch = e.touches[0]
    chart._zr.handler.dispatch('mousedown', {
      zrX: touch.x,
      zrY: touch.y
    })
  }
}

const touchMove = (e: any) => {
  if (chart && e.touches.length > 0) {
    const touch = e.touches[0]
    chart._zr.handler.dispatch('mousemove', {
      zrX: touch.x,
      zrY: touch.y
    })
  }
}

const touchEnd = (e: any) => {
  if (chart) {
    chart._zr.handler.dispatch('mouseup', {})
  }
}

// 监听数据变化
watch(() => props.data, () => {
  nextTick(() => {
    updateChart()
  })
}, { deep: true })

onMounted(() => {
  nextTick(() => {
    initChart()
  })
})
</script>

<style lang="scss" scoped>
.echarts-chart {
  width: 100%;
  background: #ffffff;
  border-radius: 8px;
  overflow: hidden;
}

.chart-title {
  padding: 16px;
  font-size: 16px;
  font-weight: 600;
  color: #1f2937;
  text-align: center;
  border-bottom: 1px solid #f3f4f6;
}

.chart-canvas {
  margin: 20px auto;
  display: block;
}

.chart-stats {
  padding: 16px;
  border-top: 1px solid #f3f4f6;
  background: #f9fafb;
  
  .stat-item {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 8px;
    
    &:last-child {
      margin-bottom: 0;
    }
    
    .stat-label {
      font-size: 14px;
      color: #6b7280;
    }
    
    .stat-value {
      font-size: 14px;
      font-weight: 600;
    }
  }
}
</style>
