<template>
  <view class="tabbar-icon">
    <uni-icons :type="type" :color="color" size="24"></uni-icons>
  </view>
</template>

<script setup lang="ts">
import { uniIcons } from '@dcloudio/uni-ui/lib/uni-icons/uni-icons.vue'

defineProps<{
  type: string;
  color: string;
}>()
</script>

<style lang="scss">
.tabbar-icon {
  display: flex;
  align-items: center;
  justify-content: center;
}
</style> 