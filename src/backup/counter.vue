<template>
  <view class="page">
    <view class="counter-display">{{ count }}</view>
    <view class="label-row">
      <text class="label-text">{{ label || '点击计数' }}</text>
      <text class="label-edit" @click="editLabel">✎</text>
    </view>
    <view class="btn-area">
      <view class="circle-btn plus" @click="count++">+</view>
      <view class="circle-btn minus" @click="count--">−</view>
    </view>
    <view class="action-row">
      <view class="action-btn" @click="count = 0">归零</view>
      <view class="action-btn" @click="undo">撤销</view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue';

const count = ref(0);
const label = ref('点击计数');
const history = ref<number[]>([]);

function editLabel() {
  uni.showModal({
    title: '修改名称',
    editable: true,
    placeholderText: '输入计数名称',
    success: (res: any) => {
      if (res.confirm && res.content) label.value = res.content;
    },
  });
}

function undo() {
  if (history.value.length > 0) {
    count.value = history.value.pop()!;
  }
}

const originalPlus = count;
</script>

<style lang="scss" scoped>
.page { padding: 60rpx 28rpx; display: flex; flex-direction: column; align-items: center; min-height: 100vh; box-sizing: border-box; }
.counter-display {
  font-size: 120rpx; font-weight: 700; color: #4a4543;
  background: #ede9e3; border-radius: 40rpx;
  padding: 40rpx 80rpx; margin-bottom: 20rpx;
  box-shadow: 0 2px 12px rgba(74,69,67,0.06);
  min-width: 320rpx; text-align: center;
}
.label-row { display: flex; align-items: center; gap: 12rpx; margin-bottom: 48rpx; }
.label-text { font-size: 30rpx; color: #8c8580; }
.label-edit { font-size: 28rpx; color: #c4a882; }
.btn-area { display: flex; gap: 40rpx; margin-bottom: 48rpx; }
.circle-btn {
  width: 120rpx; height: 120rpx; border-radius: 50%;
  display: flex; align-items: center; justify-content: center;
  font-size: 56rpx; font-weight: 300; color: #fff;
  box-shadow: 0 4px 20px rgba(74,69,67,0.12);
  transition: transform 0.12s;
}
.circle-btn:active { transform: scale(0.92); }
.plus { background: #a3b5a6; }
.minus { background: #c4a882; }
.action-row { display: flex; gap: 24rpx; }
.action-btn {
  background: #ede9e3; border-radius: 40rpx; padding: 18rpx 44rpx;
  font-size: 28rpx; color: #4a4543; box-shadow: 0 2px 8px rgba(74,69,67,0.06);
  transition: transform 0.12s;
}
.action-btn:active { transform: scale(0.95); }
</style>
