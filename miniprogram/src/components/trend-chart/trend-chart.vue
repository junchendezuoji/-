<template>
  <view class="trend-chart">
    <view v-if="title" class="chart-title">{{ title }}</view>
    
    <!-- 使用简单的CSS绘制折线图 -->
    <view class="chart-container" :style="{ width: width + 'px', height: height + 'px' }">
      <view class="chart-content">
        <!-- Y轴标签 -->
        <view class="y-axis">
          <view 
            v-for="(label, index) in yAxisLabels" 
            :key="index"
            class="y-label"
            :style="{ bottom: (index / (yAxisLabels.length - 1)) * 80 + '%' }"
          >
            {{ label }}
          </view>
        </view>
        
        <!-- 图表区域 -->
        <view class="chart-area">
          <!-- 网格线 -->
          <view class="grid-lines">
            <view 
              v-for="i in 5" 
              :key="'h-' + i"
              class="grid-line horizontal"
              :style="{ bottom: (i - 1) * 20 + '%' }"
            ></view>
            <view 
              v-for="i in data.length" 
              :key="'v-' + i"
              class="grid-line vertical"
              :style="{ left: ((i - 1) / (data.length - 1)) * 100 + '%' }"
            ></view>
          </view>
          
          <!-- 数据线条和点 -->
          <view class="data-lines">
            <!-- Canvas 绘制曲线 -->
            <canvas 
              canvas-id="trend-canvas" 
              class="trend-canvas"
              :style="{ width: '100%', height: '100%' }"
            ></canvas>
            
            <!-- 数据点 -->
            <view class="points-container">
              <!-- TSH 点 -->
              <view 
                v-for="(point, index) in getTshCircles()" 
                :key="'tsh-point-' + index"
                class="data-point"
                :style="{ 
                  left: point.x + '%', 
                  top: point.y + '%',
                  backgroundColor: '#3b82f6'
                }"
              ></view>
              <!-- FT3 点 -->
              <view 
                v-for="(point, index) in getFt3Circles()" 
                :key="'ft3-point-' + index"
                class="data-point"
                :style="{ 
                  left: point.x + '%', 
                  top: point.y + '%',
                  backgroundColor: '#10b981'
                }"
              ></view>
              <!-- FT4 点 -->
              <view 
                v-for="(point, index) in getFt4Circles()" 
                :key="'ft4-point-' + index"
                class="data-point"
                :style="{ 
                  left: point.x + '%', 
                  top: point.y + '%',
                  backgroundColor: '#f59e0b'
                }"
              ></view>
            </view>
          </view>
        </view>
        
        <!-- X轴标签 -->
        <view class="x-axis">
          <view 
            v-for="(item, index) in data" 
            :key="index"
            class="x-label"
            :style="{ left: (index / (data.length - 1)) * 80 + '%' }"
          >
            {{ formatDate(item.date) }}
          </view>
        </view>
      </view>
      
      <!-- 图例 -->
      <view class="legend">
        <view class="legend-item">
          <view class="legend-color" style="background-color: #3b82f6;"></view>
          <text class="legend-text">TSH</text>
        </view>
        <view class="legend-item">
          <view class="legend-color" style="background-color: #10b981;"></view>
          <text class="legend-text">FT3</text>
        </view>
        <view class="legend-item">
          <view class="legend-color" style="background-color: #f59e0b;"></view>
          <text class="legend-text">FT4</text>
        </view>
      </view>
    </view>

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
import { ref, computed, watch, onMounted, nextTick } from 'vue'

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
  loading?: boolean
  showStats?: boolean
  chartType?: 'line' | 'bar'
}

const props = withDefaults(defineProps<Props>(), {
  data: () => [],
  title: '',
  width: 300,
  height: 200,
  loading: false,
  showStats: true,
  chartType: 'line'
})

// 计算最大值和最小值
const maxValue = computed(() => {
  let max = 0
  props.data.forEach(item => {
    if (typeof item.tsh === 'number' && item.tsh > max) max = item.tsh
    if (typeof item.t3 === 'number' && item.t3 > max) max = item.t3
    if (typeof item.t4 === 'number' && item.t4 > max) max = item.t4
  })
  return max > 0 ? Math.ceil(max * 1.1) : 20
})

const minValue = computed(() => {
  let min = Number.MAX_VALUE
  let hasData = false
  props.data.forEach(item => {
    if (typeof item.tsh === 'number') {
      if (item.tsh < min) min = item.tsh
      hasData = true
    }
    if (typeof item.t3 === 'number') {
      if (item.t3 < min) min = item.t3
      hasData = true
    }
    if (typeof item.t4 === 'number') {
      if (item.t4 < min) min = item.t4
      hasData = true
    }
  })
  return hasData ? Math.max(0, Math.floor(min * 0.9)) : 0
})

// Y轴标签
const yAxisLabels = computed(() => {
  const labels = []
  const step = (maxValue.value - minValue.value) / 4
  for (let i = 0; i < 5; i++) {
    labels.push((minValue.value + step * i).toFixed(1))
  }
  return labels
})

// 格式化日期
const formatDate = (dateStr: string) => {
  const date = new Date(dateStr)
  return `${date.getMonth() + 1}/${date.getDate()}`
}

// 将数值转换为图表坐标
const valueToY = (value: number) => {
  const range = maxValue.value - minValue.value
  return 100 - ((value - minValue.value) / range) * 100
}

// 获取TSH点坐标
const getTshPoints = () => {
  const points: string[] = []
  props.data.forEach((item, index) => {
    if (typeof item.tsh === 'number') {
      const x = props.data.length > 1 ? (index / (props.data.length - 1)) * 100 : 50
      const y = valueToY(item.tsh)
      points.push(`${x},${y}`)
    }
  })
  return points.join(' ')
}

const getTshCircles = () => {
  const circles: Array<{x: number, y: number}> = []
  props.data.forEach((item, index) => {
    if (typeof item.tsh === 'number') {
      const x = props.data.length > 1 ? (index / (props.data.length - 1)) * 100 : 50
      const y = valueToY(item.tsh)
      circles.push({ x, y })
    }
  })
  return circles
}

// 获取FT3点坐标
const getFt3Points = () => {
  const points: string[] = []
  props.data.forEach((item, index) => {
    if (typeof item.t3 === 'number') {
      const x = props.data.length > 1 ? (index / (props.data.length - 1)) * 100 : 50
      const y = valueToY(item.t3)
      points.push(`${x},${y}`)
    }
  })
  return points.join(' ')
}

const getFt3Circles = () => {
  const circles: Array<{x: number, y: number}> = []
  props.data.forEach((item, index) => {
    if (typeof item.t3 === 'number') {
      const x = props.data.length > 1 ? (index / (props.data.length - 1)) * 100 : 50
      const y = valueToY(item.t3)
      circles.push({ x, y })
    }
  })
  return circles
}

// 获取FT4点坐标
const getFt4Points = () => {
  const points: string[] = []
  props.data.forEach((item, index) => {
    if (typeof item.t4 === 'number') {
      const x = props.data.length > 1 ? (index / (props.data.length - 1)) * 100 : 50
      const y = valueToY(item.t4)
      points.push(`${x},${y}`)
    }
  })
  return points.join(' ')
}

const getFt4Circles = () => {
  const circles: Array<{x: number, y: number}> = []
  props.data.forEach((item, index) => {
    if (typeof item.t4 === 'number') {
      const x = props.data.length > 1 ? (index / (props.data.length - 1)) * 100 : 50
      const y = valueToY(item.t4)
      circles.push({ x, y })
    }
  })
  return circles
}

// 计算连线
const getTshLines = () => {
  const lines: Array<{x1: number, y1: number, length: number, angle: number}> = []
  const circles = getTshCircles()
  for (let i = 0; i < circles.length - 1; i++) {
    const p1 = circles[i]
    const p2 = circles[i + 1]
    const dx = p2.x - p1.x
    const dy = p2.y - p1.y
    const length = Math.sqrt(dx * dx + dy * dy)
    const angle = Math.atan2(dy, dx) * 180 / Math.PI
    lines.push({
      x1: p1.x,
      y1: p1.y,
      length,
      angle
    })
  }
  return lines
}

// 生成平滑曲线路径 - 使用贝塞尔曲线
const getTshCurvePath = () => {
  const points = getTshCircles()
  console.log('TSH points:', points)
  if (points.length === 0) return ''
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`
  if (points.length === 2) return `M ${points[0].x} ${points[0].y} L ${points[1].x} ${points[1].y}`
  
  let path = `M ${points[0].x} ${points[0].y}`
  
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1]
    const curr = points[i]
    const next = points[i + 1]
    
    if (i === points.length - 1) {
      // 最后一个点，使用二次贝塞尔曲线
      const cp = {
        x: prev.x + (curr.x - prev.x) * 0.5,
        y: prev.y + (curr.y - prev.y) * 0.5
      }
      path += ` Q ${cp.x} ${cp.y} ${curr.x} ${curr.y}`
    } else {
      // 中间点，使用三次贝塞尔曲线
      const cp1 = {
        x: prev.x + (curr.x - prev.x) * 0.3,
        y: prev.y + (curr.y - prev.y) * 0.3
      }
      const cp2 = {
        x: curr.x - (next.x - prev.x) * 0.2,
        y: curr.y - (next.y - prev.y) * 0.2
      }
      path += ` C ${cp1.x} ${cp1.y} ${cp2.x} ${cp2.y} ${curr.x} ${curr.y}`
    }
  }
  
  console.log('TSH path:', path)
  return path
}

// 生成FT3平滑曲线路径 - 使用贝塞尔曲线
const getFt3CurvePath = () => {
  const points = getFt3Circles()
  if (points.length === 0) return ''
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`
  if (points.length === 2) return `M ${points[0].x} ${points[0].y} L ${points[1].x} ${points[1].y}`
  
  let path = `M ${points[0].x} ${points[0].y}`
  
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1]
    const curr = points[i]
    const next = points[i + 1]
    
    if (i === points.length - 1) {
      // 最后一个点，使用二次贝塞尔曲线
      const cp = {
        x: prev.x + (curr.x - prev.x) * 0.5,
        y: prev.y + (curr.y - prev.y) * 0.5
      }
      path += ` Q ${cp.x} ${cp.y} ${curr.x} ${curr.y}`
    } else {
      // 中间点，使用三次贝塞尔曲线
      const cp1 = {
        x: prev.x + (curr.x - prev.x) * 0.3,
        y: prev.y + (curr.y - prev.y) * 0.3
      }
      const cp2 = {
        x: curr.x - (next.x - prev.x) * 0.2,
        y: curr.y - (next.y - prev.y) * 0.2
      }
      path += ` C ${cp1.x} ${cp1.y} ${cp2.x} ${cp2.y} ${curr.x} ${curr.y}`
    }
  }
  
  return path
}

// 生成FT4平滑曲线路径 - 使用贝塞尔曲线
const getFt4CurvePath = () => {
  const points = getFt4Circles()
  if (points.length === 0) return ''
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`
  if (points.length === 2) return `M ${points[0].x} ${points[0].y} L ${points[1].x} ${points[1].y}`
  
  let path = `M ${points[0].x} ${points[0].y}`
  
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1]
    const curr = points[i]
    const next = points[i + 1]
    
    if (i === points.length - 1) {
      // 最后一个点，使用二次贝塞尔曲线
      const cp = {
        x: prev.x + (curr.x - prev.x) * 0.5,
        y: prev.y + (curr.y - prev.y) * 0.5
      }
      path += ` Q ${cp.x} ${cp.y} ${curr.x} ${curr.y}`
    } else {
      // 中间点，使用三次贝塞尔曲线
      const cp1 = {
        x: prev.x + (curr.x - prev.x) * 0.3,
        y: prev.y + (curr.y - prev.y) * 0.3
      }
      const cp2 = {
        x: curr.x - (next.x - prev.x) * 0.2,
        y: curr.y - (next.y - prev.y) * 0.2
      }
      path += ` C ${cp1.x} ${cp1.y} ${cp2.x} ${cp2.y} ${curr.x} ${curr.y}`
    }
  }
  
  return path
}

const getFt3Lines = () => {
  const lines: Array<{x1: number, y1: number, length: number, angle: number}> = []
  const circles = getFt3Circles()
  for (let i = 0; i < circles.length - 1; i++) {
    const p1 = circles[i]
    const p2 = circles[i + 1]
    const dx = p2.x - p1.x
    const dy = p2.y - p1.y
    const length = Math.sqrt(dx * dx + dy * dy)
    const angle = Math.atan2(dy, dx) * 180 / Math.PI
    lines.push({
      x1: p1.x,
      y1: p1.y,
      length,
      angle
    })
  }
  return lines
}

const getFt4Lines = () => {
  const lines: Array<{x1: number, y1: number, length: number, angle: number}> = []
  const circles = getFt4Circles()
  for (let i = 0; i < circles.length - 1; i++) {
    const p1 = circles[i]
    const p2 = circles[i + 1]
    const dx = p2.x - p1.x
    const dy = p2.y - p1.y
    const length = Math.sqrt(dx * dx + dy * dy)
    const angle = Math.atan2(dy, dx) * 180 / Math.PI
    lines.push({
      x1: p1.x,
      y1: p1.y,
      length,
      angle
    })
  }
  return lines
}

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

// 绘制Canvas图表
const drawChart = () => {
  // #ifdef MP-WEIXIN
  const query = uni.createSelectorQuery()
  query.select('.chart-area').boundingClientRect()
  query.exec((res) => {
    if (!res[0]) return
    
    const { width: canvasWidth, height: canvasHeight } = res[0]
    const ctx = uni.createCanvasContext('trend-canvas')
    
    // 清空画布
    ctx.clearRect(0, 0, canvasWidth, canvasHeight)
    
    // 绘制TSH曲线
    drawSmoothCurve(ctx, getTshCircles(), '#3b82f6', canvasWidth, canvasHeight)
    
    // 绘制FT3曲线
    drawSmoothCurve(ctx, getFt3Circles(), '#10b981', canvasWidth, canvasHeight)
    
    // 绘制FT4曲线
    drawSmoothCurve(ctx, getFt4Circles(), '#f59e0b', canvasWidth, canvasHeight)
    
    ctx.draw()
  })
  // #endif
  
  // #ifndef MP-WEIXIN
  // 其他平台的处理逻辑
  setTimeout(() => {
    const canvasWidth = 300
    const canvasHeight = 160
    const ctx = uni.createCanvasContext('trend-canvas')
    
    // 清空画布
    ctx.clearRect(0, 0, canvasWidth, canvasHeight)
    
    // 绘制TSH曲线
    drawSmoothCurve(ctx, getTshCircles(), '#3b82f6', canvasWidth, canvasHeight)
    
    // 绘制FT3曲线
    drawSmoothCurve(ctx, getFt3Circles(), '#10b981', canvasWidth, canvasHeight)
    
    // 绘制FT4曲线
    drawSmoothCurve(ctx, getFt4Circles(), '#f59e0b', canvasWidth, canvasHeight)
    
    ctx.draw()
  }, 100)
  // #endif
}

// 绘制平滑曲线
const drawSmoothCurve = (ctx: any, points: Array<{x: number, y: number}>, color: string, canvasWidth: number, canvasHeight: number) => {
  if (points.length < 2) return
  
  ctx.strokeStyle = color
  ctx.lineWidth = 2
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  
  // 转换百分比坐标为像素坐标
  const pixelPoints = points.map(p => ({
    x: (p.x / 100) * canvasWidth,
    y: (p.y / 100) * canvasHeight
  }))
  
  ctx.beginPath()
  ctx.moveTo(pixelPoints[0].x, pixelPoints[0].y)
  
  if (pixelPoints.length === 2) {
    // 只有两个点，直接连线
    ctx.lineTo(pixelPoints[1].x, pixelPoints[1].y)
  } else {
    // 多个点，使用平滑曲线
    for (let i = 1; i < pixelPoints.length; i++) {
      const prev = pixelPoints[i - 1]
      const curr = pixelPoints[i]
      const next = pixelPoints[i + 1]
      
      if (i === pixelPoints.length - 1) {
        // 最后一个点
        const cp = {
          x: prev.x + (curr.x - prev.x) * 0.5,
          y: prev.y + (curr.y - prev.y) * 0.5
        }
        ctx.quadraticCurveTo(cp.x, cp.y, curr.x, curr.y)
      } else {
        // 中间点，使用贝塞尔曲线
        const cp1 = {
          x: prev.x + (curr.x - prev.x) * 0.3,
          y: prev.y + (curr.y - prev.y) * 0.3
        }
        const cp2 = {
          x: curr.x - (next.x - prev.x) * 0.2,
          y: curr.y - (next.y - prev.y) * 0.2
        }
        ctx.bezierCurveTo(cp1.x, cp1.y, cp2.x, cp2.y, curr.x, curr.y)
      }
    }
  }
  
  ctx.stroke()
}

// 监听数据变化，重新绘制
watch(() => props.data, () => {
  nextTick(() => {
    drawChart()
  })
}, { deep: true })

// 组件挂载后绘制
onMounted(() => {
  nextTick(() => {
    drawChart()
  })
})
</script>

<style lang="scss" scoped>
.trend-chart {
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

.chart-container {
  padding: 20px;
  position: relative;
}

.chart-content {
  position: relative;
  width: 100%;
  height: 160px;
  margin-bottom: 20px;
}

.y-axis {
  position: absolute;
  left: 0;
  top: 0;
  height: 100%;
  width: 40px;
  
  .y-label {
    position: absolute;
    right: 8px;
    font-size: 12px;
    color: #6b7280;
    transform: translateY(-50%);
  }
}

.chart-area {
  position: absolute;
  left: 40px;
  top: 0;
  right: 0;
  height: 100%;
}

.grid-lines {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  
  .grid-line {
    position: absolute;
    
    &.horizontal {
      left: 0;
      right: 0;
      height: 1px;
      background: #f3f4f6;
    }
    
    &.vertical {
      top: 0;
      bottom: 0;
      width: 1px;
      background: #f3f4f6;
    }
  }
}

.data-lines {
  position: relative;
  width: 100%;
  height: 100%;
  
  .trend-canvas {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    z-index: 1;
  }
  
  .line-svg {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    z-index: 1;
  }
  
  .points-container {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    z-index: 3;
  }
  
  .line-container {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
  }
  
  .data-point {
    position: absolute;
    width: 6px;
    height: 6px;
    border-radius: 50%;
    transform: translate(-50%, -50%);
    z-index: 3;
  }
  
  .line-segment {
    position: absolute;
    height: 2px;
    transform-origin: left center;
    z-index: 2;
  }
}

.x-axis {
  position: absolute;
  left: 40px;
  bottom: -30px;
  right: 0;
  height: 30px;
  
  .x-label {
    position: absolute;
    font-size: 12px;
    color: #6b7280;
    transform: translateX(-50%);
  }
}

.legend {
  display: flex;
  justify-content: center;
  gap: 20px;
  padding: 10px 0;
  
  .legend-item {
    display: flex;
    align-items: center;
    gap: 6px;
    
    .legend-color {
      width: 12px;
      height: 12px;
      border-radius: 2px;
    }
    
    .legend-text {
      font-size: 12px;
      color: #374151;
    }
  }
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
