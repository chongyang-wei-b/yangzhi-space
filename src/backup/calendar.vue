<template>
  <view class="page">
    <view class="header-row">
      <text class="month-label">{{ monthLabel }}</text>
      <text class="streak-badge">🔥 连续 {{ streak }} 天</text>
    </view>
    <view class="calendar-grid">
      <view v-for="d in days" :key="d.day" class="day-cell" :class="{ checked: d.checked, today: d.isToday }" @click="toggleDay(d)">
        <text class="day-num">{{ d.day }}</text>
        <view v-if="d.checked" class="day-dot"></view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';

const now = new Date();
const currentMonth = ref(now.getMonth());
const currentYear = ref(now.getFullYear());
const today = now.getDate();

const checkedDays = ref<Set<string>>(new Set([`${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`]));

const monthLabel = computed(() => `${currentYear.value}年${currentMonth.value + 1}月`);

const days = computed(() => {
  const total = new Date(currentYear.value, currentMonth.value + 1, 0).getDate();
  return Array.from({ length: total }, (_, i) => {
    const d = i + 1;
    const key = `${currentYear.value}-${currentMonth.value}-${d}`;
    return {
      day: d,
      isToday: d === today && currentMonth.value === now.getMonth() && currentYear.value === now.getFullYear(),
      checked: checkedDays.value.has(key),
    };
  });
});

const streak = computed(() => {
  let count = 0;
  const d = new Date();
  while (true) {
    const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
    if (checkedDays.value.has(key)) { count++; d.setDate(d.getDate() - 1); }
    else break;
  }
  return count;
});

function toggleDay(d: { day: number; checked: boolean }) {
  const key = `${currentYear.value}-${currentMonth.value}-${d.day}`;
  if (checkedDays.value.has(key)) {
    checkedDays.value.delete(key);
  } else {
    checkedDays.value.add(key);
  }
  checkedDays.value = new Set(checkedDays.value);
}
</script>

<style lang="scss" scoped>
.page { padding: 32rpx 28rpx 60rpx; min-height: 100vh; box-sizing: border-box; }
.header-row { display: flex; justify-content: space-between; align-items: center; margin-bottom: 28rpx; }
.month-label { font-size: 36rpx; font-weight: 700; color: #4a4543; }
.streak-badge { font-size: 26rpx; color: #c4a882; font-weight: 500; background: #ede9e3; border-radius: 20rpx; padding: 8rpx 20rpx; }
.calendar-grid { display: flex; flex-wrap: wrap; gap: 12rpx; background: #ede9e3; border-radius: 28rpx; padding: 24rpx 18rpx; box-shadow: 0 2px 12px rgba(74,69,67,0.06); }
.day-cell {
  width: calc((100% - 72rpx) / 7);
  aspect-ratio: 1;
  border-radius: 16rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: #f7f5f2;
  position: relative;
  transition: transform 0.12s;
}
.day-cell:active { transform: scale(0.93); }
.day-cell.today { border: 2rpx solid #c4a882; }
.day-cell.checked { background: #a3b5a6; }
.day-num { font-size: 24rpx; color: #4a4543; font-weight: 500; }
.day-cell.checked .day-num { color: #fff; }
.day-dot {
  width: 8rpx; height: 8rpx; border-radius: 50%; background: #fff;
  position: absolute; bottom: 8rpx; opacity: 0.7;
}
</style>
