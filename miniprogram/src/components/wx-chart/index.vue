<template>
  <view class="wx-chart">
    <canvas 
      :id="canvasId"
      :canvas-id="canvasId"
      type="2d"
      class="wx-chart__canvas"
      @touchstart="touchStart"
      @touchmove="touchMove"
      @touchend="touchEnd"
    ></canvas>
  </view>
</template>

<script setup>
import { ref, watch, onMounted, onBeforeUnmount, nextTick } from 'vue'
import * as echarts from 'echarts'

// Props 定义
const props = defineProps({
  option: {
    type: Object,
    required: true,
    default: () => ({})
  },
  canvasId: {
    type: String,
    default: () => `wx-chart-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`
  }
})

// Emits 定义
const emit = defineEmits(['init', 'ready'])

// 响应式数据
const chart = ref(null)
const isInited = ref(false)
const canvasWidth = ref(0)
const canvasHeight = ref(0)

// 触摸事件处理（简化版本）
const touchStart = (e) => {
  if (chart.value && e.touches && e.touches[0]) {
    const touch = e.touches[0]
    const handler = chart.value.getZr().handler
    handler.dispatch('mousedown', {
      zrX: touch.x || 0,
      zrY: touch.y || 0
    })
  }
}

const touchMove = (e) => {
  if (chart.value && e.touches && e.touches[0]) {
    const touch = e.touches[0]
    const handler = chart.value.getZr().handler
    handler.dispatch('mousemove', {
      zrX: touch.x || 0,
      zrY: touch.y || 0
    })
  }
}

const touchEnd = (e) => {
  if (chart.value) {
    const touch = e.changedTouches && e.changedTouches[0] ? e.changedTouches[0] : { x: 0, y: 0 }
    const handler = chart.value.getZr().handler
    handler.dispatch('mouseup', {
      zrX: touch.x || 0,
      zrY: touch.y || 0
    })
    handler.dispatch('click', {
      zrX: touch.x || 0,
      zrY: touch.y || 0
    })
  }
}

// 初始化图表
const initChart = () => {
  if (!props.option || Object.keys(props.option).length === 0) {
    console.warn('wx-chart: Chart option is empty')
    return
  }

  console.log('wx-chart: Starting initialization with canvasId:', props.canvasId)

  // 使用多次尝试的策略
  let attempts = 0
  const maxAttempts = 8

  const tryInitChart = () => {
    attempts++
    console.log(`wx-chart: Attempt ${attempts}/${maxAttempts}`)

    const query = uni.createSelectorQuery()
    query
      .select(`#${props.canvasId}`)
      .fields({ node: true, size: true })
      .exec((res) => {
        console.log(`wx-chart: Query result for ${props.canvasId}:`, res)

        if (!res || !res[0]) {
          if (attempts < maxAttempts) {
            console.warn(`wx-chart: Canvas not found, retrying in ${attempts * 200}ms...`)
            setTimeout(tryInitChart, attempts * 200)
            return
          } else {
            console.error('wx-chart: Failed to find canvas after', maxAttempts, 'attempts')
            return
          }
        }

        const canvas = res[0]
        if (!canvas.node || !canvas.width || !canvas.height) {
          if (attempts < maxAttempts) {
            console.warn(`wx-chart: Canvas node/size not ready, retrying...`)
            setTimeout(tryInitChart, attempts * 200)
            return
          } else {
            console.error('wx-chart: Canvas node or size not available')
            return
          }
        }

        try {
          const canvasNode = canvas.node
          const ctx = canvasNode.getContext('2d')
          
          if (!ctx) {
            console.error('wx-chart: Cannot get 2d context')
            return
          }

          // 记录画布尺寸
          canvasWidth.value = canvas.width
          canvasHeight.value = canvas.height

          console.log('wx-chart: Canvas ready:', {
            canvasId: props.canvasId,
            width: canvas.width,
            height: canvas.height
          })

          // 设置设备像素比
          const dpr = uni.getSystemInfoSync().pixelRatio || 1
          canvasNode.width = canvas.width * dpr
          canvasNode.height = canvas.height * dpr
          ctx.scale(dpr, dpr)

          // 初始化 ECharts
          chart.value = echarts.init(canvasNode, null, {
            width: canvas.width,
            height: canvas.height,
            devicePixelRatio: dpr
          })

          if (!chart.value) {
            console.error('wx-chart: Failed to create ECharts instance')
            return
          }

          // 设置图表配置
          chart.value.setOption(props.option)
          isInited.value = true

          console.log('wx-chart: Successfully initialized')

          // 发送事件
          emit('init', chart.value)
          emit('ready', {
            chart: chart.value,
            canvasId: props.canvasId,
            width: canvas.width,
            height: canvas.height
          })

        } catch (error) {
          console.error('wx-chart: Error during initialization:', error)
        }
      })
  }

  // 延迟开始尝试
  setTimeout(tryInitChart, 100)
}

// 监听 option 变化
watch(
  () => props.option,
  (newOption) => {
    if (isInited.value && chart.value && newOption) {
      try {
        chart.value.setOption(newOption)
        console.log('wx-chart: Option updated')
      } catch (error) {
        console.error('wx-chart: Error updating option:', error)
      }
    } else if (newOption && Object.keys(newOption).length > 0) {
      // 如果还没初始化但有新配置，尝试初始化
      nextTick(() => {
        if (!isInited.value) {
          initChart()
        }
      })
    }
  },
  { deep: true }
)

// 组件挂载
onMounted(() => {
  console.log('wx-chart: Component mounted with canvasId:', props.canvasId)
  
  // 延迟初始化
  setTimeout(() => {
    initChart()
  }, 200)
})

// 清理资源
onBeforeUnmount(() => {
  if (chart.value) {
    try {
      chart.value.dispose()
    } catch (error) {
      console.warn('wx-chart: Error disposing chart:', error)
    }
    chart.value = null
  }
  isInited.value = false
})

// 保存图片
const saveAsImage = (options = {}) => {
  return new Promise((resolve, reject) => {
    if (!chart.value || !isInited.value) {
      reject(new Error('Chart not initialized'))
      return
    }

    const query = uni.createSelectorQuery()
    query
      .select(`#${props.canvasId}`)
      .fields({ node: true })
      .exec((res) => {
        if (!res || !res[0] || !res[0].node) {
          reject(new Error('Canvas node not found'))
          return
        }

        uni.canvasToTempFilePath({
          canvas: res[0].node,
          success: resolve,
          fail: reject,
          ...options
        })
      })
  })
}

// 获取图表实例
const getChart = () => {
  return chart.value
}

// 刷新图表
const refresh = () => {
  if (chart.value && props.option) {
    chart.value.setOption(props.option, true)
  }
}

// 暴露方法
defineExpose({
  chart,
  getChart,
  refresh,
  saveAsImage,
  isInited
})
</script>

<style lang="scss" scoped>
.wx-chart {
  width: 100%;
  height: 100%;
  position: relative;
  overflow: hidden;
}

.wx-chart__canvas {
  width: 100%;
  height: 100%;
  display: block;
}
</style>
