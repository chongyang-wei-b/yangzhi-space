<script setup lang="ts">
import { onLaunch, onShow, onHide } from '@dcloudio/uni-app';

onLaunch(() => {
  // 初始化微信云开发
  if (typeof wx !== 'undefined' && wx.cloud) {
    wx.cloud.init({
      env: 'debt-life',
      traceUser: true,
    });
  }
  console.log('[还债人生] App Launch');
});

onShow(() => { console.log('[还债人生] App Show'); });
onHide(() => { console.log('[还债人生] App Hide'); });
</script>

<style lang="scss">
@import './uni.scss';

page {
  background: $bg-base;
  background-image:
    linear-gradient($grid-color 1rpx, transparent 1rpx),
    linear-gradient(90deg, $grid-color 1rpx, transparent 1rpx);
  background-size: $grid-size $grid-size;
  background-attachment: fixed;
  font-family: $font-sans;
  color: $text-primary;
  font-size: 28rpx;
  -webkit-font-smoothing: antialiased;
  line-height: 1.6;
}

::-webkit-scrollbar {
  display: none;
}

// ─── 全局工具类 ───

// 面板边角装饰（核心差异化）
.panel {
  position: relative;
  background: $bg-panel;
  border: 1rpx solid $border;
  border-radius: $radius-md;

  // 四角 L 形装饰线
  &::before,
  &::after {
    content: '';
    position: absolute;
    width: $corner-size;
    height: $corner-size;
    pointer-events: none;
  }

  &::before {
    top: 0; left: 0;
    border-top: $corner-width solid $corner-color;
    border-left: $corner-width solid $corner-color;
  }

  &::after {
    top: 0; right: 0;
    border-top: $corner-width solid $corner-color;
    border-right: $corner-width solid $corner-color;
  }

  // 内部元素补全底部两角
  .panel-inner {
    position: relative;

    &::before,
    &::after {
      content: '';
      position: absolute;
      width: $corner-size;
      height: $corner-size;
      pointer-events: none;
    }

    &::before {
      bottom: 0; left: 0;
      border-bottom: $corner-width solid $corner-color;
      border-left: $corner-width solid $corner-color;
    }

    &::after {
      bottom: 0; right: 0;
      border-bottom: $corner-width solid $corner-color;
      border-right: $corner-width solid $corner-color;
    }
  }
}

// 面板变体 — loan 装饰线
.panel--loan {
  &::before {
    border-top-color: $loan-1;
    border-left-color: $loan-1;
  }
  &::after {
    border-top-color: $loan-1;
    border-right-color: $loan-1;
  }
  .panel-inner::before {
    border-bottom-color: $loan-1;
    border-left-color: $loan-1;
  }
  .panel-inner::after {
    border-bottom-color: $loan-1;
    border-right-color: $loan-1;
  }
}

// 面板变体 — study 装饰线
.panel--study {
  &::before {
    border-top-color: $study-1;
    border-left-color: $study-1;
  }
  &::after {
    border-top-color: $study-1;
    border-right-color: $study-1;
  }
  .panel-inner::before {
    border-bottom-color: $study-1;
    border-left-color: $study-1;
  }
  .panel-inner::after {
    border-bottom-color: $study-1;
    border-right-color: $study-1;
  }
}

// 数据标签
.data-label {
  font-size: 22rpx;
  color: $text-muted;
  font-weight: 500;
}

// 数据数值 — monospace + bright
.data-value {
  font-family: $font-mono;
  font-size: 36rpx;
  color: $text-data;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

// Amber 高亮数值
.data-value--amber {
  color: $amber-3;
}

// 语义色数值
.data-value--loan {
  color: $loan-1;
}
.data-value--study {
  color: $study-1;
}

// 分隔线
.divider {
  border: none;
  height: 1rpx;
  background: $border;
  margin: $sp-5 0;
}

// 状态标签
.tag {
  font-size: 20rpx;
  padding: 2rpx $sp-3;
  border-radius: $radius-xs;
  font-weight: 500;
}

.tag--loan {
  color: $loan-1;
  background: $loan-soft;
  border: 1rpx solid rgba(212, 64, 80, 0.2);
}

.tag--study {
  color: $study-1;
  background: $study-soft;
  border: 1rpx solid rgba(45, 170, 110, 0.2);
}

.tag--amber {
  color: $amber-3;
  background: $amber-soft;
  border: 1rpx solid rgba(245, 166, 35, 0.2);
}

// 交互态
.pressable {
  transition: transform $duration-fast $ease-out-quart, opacity $duration-fast;

  &:active {
    transform: scale(0.97);
    opacity: 0.9;
  }
}

// 微弱 amber 背景光
.ambient-amber {
  background: linear-gradient(135deg, rgba(245, 166, 35, 0.04) 0%, transparent 60%);
}
</style>
