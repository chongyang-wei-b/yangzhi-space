<template>
  <view class="debt-panel" :class="['debt-' + debt.type, { settled: debt.isSettled }]" @click="$emit('click', debt)">
    <!-- 面板内容 -->
    <view class="panel-body">
      <view class="panel-top">
        <view class="panel-title-row">
          <text class="panel-name">{{ debt.name }}</text>
          <view class="tag" :class="debt.type === 'loan' ? 'tag--loan' : 'tag--study'">
            <text>{{ debt.type === 'loan' ? '贷款' : '学习' }}</text>
          </view>
        </view>
        <text class="panel-deadline" :class="{ overdue: debt.remaining < 0 }">{{ debt.remaining < 0 ? '已逾期' : debt.remainingText }}</text>
      </view>

      <view class="panel-data-row">
        <view class="data-block">
          <text class="data-value" :class="debt.type === 'loan' ? 'data-value--loan' : 'data-value--study'">{{ debt.paid }}</text>
          <text class="data-sep">/</text>
          <text class="data-total">{{ debt.total }}</text>
          <text class="data-unit">{{ debt.type === 'loan' ? '元' : '分钟' }}</text>
        </view>
        <text class="panel-percent" :class="debt.type === 'loan' ? 'percent--loan' : 'percent--study'">{{ debt.progress }}%</text>
      </view>

      <view class="panel-progress-track">
        <view class="panel-progress-fill" :class="'fill--' + debt.type" :style="{ width: debt.progress + '%' }"></view>
      </view>
    </view>

    <view v-if="debt.isSettled" class="settled-tag tag tag--study">已结清</view>
  </view>
</template>

<script setup lang="ts">
import type { DebtDisplay } from '@/types/debt';

defineProps<{ debt: DebtDisplay }>();
defineEmits<{ (e: 'click', debt: DebtDisplay): void }>();
</script>

<style lang="scss" scoped>
.debt-panel {
  position: relative;
  background: $bg-panel;
  border: 1rpx solid $border;
  border-radius: $radius-md;
  margin-bottom: $sp-5;
  overflow: hidden;
  transition: transform $duration-fast $ease-out-quart, opacity $duration-fast;

  // 四角 L 形装饰线
  &::before,
  &::after {
    content: '';
    position: absolute;
    width: $corner-size;
    height: $corner-size;
    pointer-events: none;
    z-index: 2;
  }
  &::before {
    top: 0; left: 0;
    border-top: $corner-width solid $border-data;
    border-left: $corner-width solid $border-data;
  }
  &::after {
    top: 0; right: 0;
    border-top: $corner-width solid $border-data;
    border-right: $corner-width solid $border-data;
  }

  // 底部两角通过内嵌元素
  .panel-body::before,
  .panel-body::after {
    content: '';
    position: absolute;
    width: $corner-size;
    height: $corner-size;
    pointer-events: none;
    z-index: 2;
  }
  .panel-body::before {
    bottom: 0; left: 0;
    border-bottom: $corner-width solid $border-data;
    border-left: $corner-width solid $border-data;
  }
  .panel-body::after {
    bottom: 0; right: 0;
    border-bottom: $corner-width solid $border-data;
    border-right: $corner-width solid $border-data;
  }
}

.debt-panel:active {
  transform: scale(0.97);
  opacity: 0.92;
}
.debt-panel.settled { opacity: 0.4; }

// loan 类型装饰线
.debt-loan::before { border-top-color: $loan-1; border-left-color: $loan-1; }
.debt-loan::after { border-top-color: $loan-1; border-right-color: $loan-1; }
.debt-loan .panel-body::before { border-bottom-color: $loan-1; border-left-color: $loan-1; }
.debt-loan .panel-body::after { border-bottom-color: $loan-1; border-right-color: $loan-1; }

// study 类型装饰线
.debt-study::before { border-top-color: $study-1; border-left-color: $study-1; }
.debt-study::after { border-top-color: $study-1; border-right-color: $study-1; }
.debt-study .panel-body::before { border-bottom-color: $study-1; border-left-color: $study-1; }
.debt-study .panel-body::after { border-bottom-color: $study-1; border-right-color: $study-1; }

.panel-body {
  position: relative;
  padding: $sp-5 $sp-6 $sp-4;
}

.panel-top {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: $sp-4;
}

.panel-title-row {
  display: flex;
  align-items: center;
  gap: $sp-3;
}

.panel-name {
  font-size: 32rpx;
  font-weight: 600;
  color: $text-primary;
  letter-spacing: 0.5rpx;
}

.panel-deadline {
  font-size: 22rpx;
  color: $text-muted;
  padding: 2rpx $sp-3;
  background: rgba(245, 166, 35, 0.06);
  border-radius: $radius-xs;
}
.panel-deadline.overdue {
  color: $loan-1;
  background: $loan-soft;
}

.panel-data-row {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  margin-bottom: $sp-3;
}

.data-block {
  display: flex;
  align-items: baseline;
  gap: 0;
}

.data-value {
  font-family: $font-mono;
  font-size: 40rpx;
  font-weight: 700;
  color: $text-data;
  font-variant-numeric: tabular-nums;
  letter-spacing: 1rpx;
}

.data-value--loan { color: $loan-1; }
.data-value--study { color: $study-1; }

.data-sep {
  font-size: 28rpx;
  color: $text-muted;
  margin: 0 $sp-2;
  font-family: $font-mono;
}

.data-total {
  font-family: $font-mono;
  font-size: 28rpx;
  color: $text-secondary;
  font-variant-numeric: tabular-nums;
}

.data-unit {
  font-size: 22rpx;
  color: $text-muted;
  margin-left: $sp-2;
}

.panel-percent {
  font-family: $font-mono;
  font-size: 32rpx;
  font-weight: 700;
  letter-spacing: 1rpx;
  font-variant-numeric: tabular-nums;
}
.percent--loan { color: $loan-1; }
.percent--study { color: $study-1; }

.panel-progress-track {
  height: 6rpx;
  background: rgba(232, 230, 224, 0.06);
  border-radius: $radius-xs;
  overflow: hidden;
}

.panel-progress-fill {
  height: 100%;
  border-radius: $radius-xs;
  transition: width $duration-slow $ease-out-quart;
}
.fill--loan {
  background: $loan-1;
}
.fill--study {
  background: $study-1;
}

.settled-tag {
  position: absolute;
  top: $sp-3;
  right: $sp-4;
}
</style>
