<template>
  <view v-if="show" class="confetti-container" @click="dismiss">
    <view class="celebration-panel">
      <text class="celebration-icon">// 清零</text>
      <text class="celebration-title">全部债务已清零</text>
      <text class="celebration-sub">自由达成，债务归零。</text>
    </view>
    <!-- 撒花粒子 -->
    <view
      v-for="(p, i) in particles"
      :key="i"
      class="confetti-particle"
      :style="{
        left: p.left + '%',
        background: p.color,
        animationDelay: p.delay + 's',
        animationDuration: p.duration + 's',
        transform: `rotate(${p.rotate}deg)`,
        width: p.size + 'rpx',
        height: p.size + 'rpx',
      }"
    ></view>
  </view>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';

const props = defineProps<{ show: boolean }>();
const emit = defineEmits<{ (e: 'dismiss'): void }>();

const colors = ['#d44050', '#2daa6e', '#f5a623', '#ffc040', '#e8e6e0'];
const particles = ref<Array<{
  left: number; color: string; delay: number;
  duration: number; rotate: number; size: number;
}>>([]);

function generateParticles() {
  particles.value = Array.from({ length: 40 }, () => ({
    left: Math.random() * 100,
    color: colors[Math.floor(Math.random() * colors.length)],
    delay: Math.random() * 0.8,
    duration: 2 + Math.random() * 1.5,
    rotate: Math.random() * 360,
    size: 16 + Math.random() * 20,
  }));
}

watch(() => props.show, (val) => {
  if (val) generateParticles();
});

function dismiss() {
  emit('dismiss');
}
</script>

<style lang="scss" scoped>
.confetti-container {
  position: fixed;
  top: 0; left: 0; right: 0; bottom: 0;
  z-index: 2000;
  overflow: hidden;
  background: rgba(12, 11, 15, 0.9);
}

.celebration-panel {
  position: absolute;
  top: 30%;
  left: 50%;
  transform: translateX(-50%);
  text-align: center;
  z-index: 10;
}
.celebration-icon {
  font-size: 48rpx;
  font-family: $font-mono;
  color: $study-1;
  display: block;
  margin-bottom: $sp-5;
  letter-spacing: 0.1em;
  animation: fadeIn $duration-entrance $ease-out-quart;
}
.celebration-title {
  font-size: 48rpx;
  font-weight: 700;
  color: $amber-3;
  display: block;
  margin-bottom: $sp-3;
  animation: fadeIn $duration-entrance $ease-out-quart;
}
.celebration-sub {
  font-size: 26rpx;
  color: $text-secondary;
  display: block;
  letter-spacing: 0.04em;
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(20rpx); }
  to { opacity: 1; transform: translateY(0); }
}

.confetti-particle {
  position: absolute;
  top: -40rpx;
  border-radius: 1rpx;
  animation: confettiFall linear forwards;
}

@keyframes confettiFall {
  0% {
    opacity: 1;
    transform: translateY(0) rotate(0deg);
  }
  100% {
    opacity: 0;
    transform: translateY(120vh) rotate(720deg);
  }
}
</style>
