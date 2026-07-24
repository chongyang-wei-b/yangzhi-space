<template>
  <view class="progress-ring" :style="{ width: size + 'rpx', height: size + 'rpx' }">
    <canvas
      :canvas-id="cid"
      :id="cid"
      class="ring-canvas"
      :style="{ width: size + 'rpx', height: size + 'rpx' }"
    ></canvas>
    <view class="ring-center">
      <slot></slot>
    </view>
  </view>
</template>

<script setup lang="ts">
import { watch, onMounted, getCurrentInstance } from 'vue';

const props = withDefaults(defineProps<{
  percent: number;
  size?: number;
  strokeWidth?: number;
  color?: string;
  colorEnd?: string;
  trackColor?: string;
}>(), {
  size: 240,
  strokeWidth: 16,
  color: '#f5a623',
  colorEnd: '#ffc040',
  trackColor: 'rgba(245,166,35,0.08)',
});

const cid = 'ring_' + Math.random().toString(36).slice(2, 10);
const instance = getCurrentInstance();

function rpxToPx(rpx: number): number {
  try {
    const sys = uni.getSystemInfoSync();
    return rpx * (sys.windowWidth / 750);
  } catch {
    return rpx * 0.5;
  }
}

function draw() {
  const ctx = uni.createCanvasContext(cid, instance?.proxy);
  if (!ctx) return;

  const px = rpxToPx(props.size);
  const center = px / 2;
  const sw = rpxToPx(props.strokeWidth);
  const radius = Math.max(1, center - sw / 2);
  const p = Math.max(0, Math.min(100, props.percent));

  // 背景轨道
  ctx.beginPath();
  ctx.arc(center, center, radius, 0, 2 * Math.PI);
  ctx.setStrokeStyle(props.trackColor);
  ctx.setLineWidth(sw);
  ctx.setLineCap('butt');
  ctx.stroke();

  // 进度弧（amber 渐变）
  if (p > 0) {
    const endAngle = -Math.PI / 2 + (p / 100) * 2 * Math.PI;

    if (props.colorEnd) {
      const segments = 60;
      const angleStep = (endAngle + Math.PI / 2) / segments;
      for (let i = 0; i < segments; i++) {
        const a1 = -Math.PI / 2 + i * angleStep;
        const a2 = -Math.PI / 2 + (i + 1) * angleStep + 0.01;
        const ratio = i / segments;
        const c1 = hexToRgb(props.color);
        const c2 = hexToRgb(props.colorEnd);
        const r = Math.round(c1.r + (c2.r - c1.r) * ratio);
        const g = Math.round(c1.g + (c2.g - c1.g) * ratio);
        const b = Math.round(c1.b + (c2.b - c1.b) * ratio);
        ctx.beginPath();
        ctx.arc(center, center, radius, a1, a2);
        ctx.setStrokeStyle(`rgb(${r},${g},${b})`);
        ctx.setLineWidth(sw);
        ctx.setLineCap('butt');
        ctx.stroke();
      }
    } else {
      ctx.beginPath();
      ctx.arc(center, center, radius, -Math.PI / 2, endAngle);
      ctx.setStrokeStyle(props.color);
      ctx.setLineWidth(sw);
      ctx.setLineCap('butt');
      ctx.stroke();
    }

    // 进度端点亮圆点（终端标记）
    const endX = center + radius * Math.cos(endAngle);
    const endY = center + radius * Math.sin(endAngle);
    ctx.beginPath();
    ctx.arc(endX, endY, sw * 0.4, 0, 2 * Math.PI);
    ctx.setFillStyle(props.colorEnd || props.color);
    ctx.fill();
  }

  ctx.draw();
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const h = hex.replace('#', '');
  return {
    r: parseInt(h.substring(0, 2), 16),
    g: parseInt(h.substring(2, 4), 16),
    b: parseInt(h.substring(4, 6), 16),
  };
}

onMounted(() => { setTimeout(() => draw(), 100); });
watch(() => props.percent, () => { setTimeout(() => draw(), 50); });
</script>

<style scoped>
.progress-ring {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
}
.ring-canvas {
  position: absolute;
  top: 0;
  left: 0;
}
.ring-center {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}
</style>
