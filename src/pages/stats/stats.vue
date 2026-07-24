<template>
  <view class="page">
    <!-- 本月总览 -->
    <view class="panel overview-panel">
      <view class="panel-inner overview-inner">
        <text class="section-title">本月总览</text>
        <view class="overview-row">
          <view class="overview-item overview-loan">
            <text class="data-label">已还贷款</text>
            <text class="data-value data-value--loan">{{ monthLoanPaid }}</text>
            <text class="stat-total">/{{ monthLoanTotal }} 元</text>
          </view>
          <view class="overview-item overview-study">
            <text class="data-label">学习时长</text>
            <text class="data-value data-value--study">{{ monthStudyPaid }}</text>
            <text class="stat-total">/{{ monthStudyTotal }} 分钟</text>
          </view>
        </view>
      </view>
    </view>

    <!-- 日历视图 -->
    <view class="panel calendar-panel">
      <view class="panel-inner calendar-inner">
        <view class="calendar-header">
          <view class="cal-arrow pressable" @click="changeMonth(-1)"><</view>
          <text class="cal-month">{{ year }}.{{ String(month + 1).padStart(2, '0') }}</text>
          <view class="cal-arrow pressable" @click="changeMonth(1)">></view>
        </view>

        <view class="cal-weekdays">
          <text class="cal-wd" v-for="w in weekdays" :key="w">{{ w }}</text>
        </view>

        <view class="cal-grid">
          <view
            v-for="(day, i) in calendarDays"
            :key="i"
            class="cal-day"
            :class="{
              'cal-empty': !day,
              'cal-today': day && isToday(day),
              'cal-has-loan': day && hasRecord(day, 'loan'),
              'cal-has-study': day && hasRecord(day, 'study'),
              'cal-has-both': day && hasRecord(day, 'loan') && hasRecord(day, 'study'),
            }"
          >
            <text v-if="day" class="cal-day-num">{{ String(day).padStart(2, '0') }}</text>
            <view v-if="day && hasRecord(day, 'loan')" class="cal-dot cal-dot--loan"></view>
            <view v-if="day && hasRecord(day, 'study')" class="cal-dot cal-dot--study"></view>
          </view>
        </view>

        <view class="cal-legend">
          <view class="legend-item">
            <view class="legend-dot legend-dot--loan"></view>
            <text class="legend-text">贷款</text>
          </view>
          <view class="legend-item">
            <view class="legend-dot legend-dot--study"></view>
            <text class="legend-text">学习</text>
          </view>
        </view>
      </view>
    </view>

    <!-- 励志换算 -->
    <view class="panel motivation-panel">
      <view class="panel-inner motivation-inner">
        <text class="section-title">学习价值</text>
        <view class="motivation-body">
          <view class="motivation-row">
            <text class="motivation-label">今日学习</text>
            <text class="motivation-highlight">{{ todayStudyMinutes }} 分钟</text>
          </view>
          <text class="motivation-equal">≈</text>
          <view class="motivation-row">
            <text class="motivation-label">折算收入</text>
            <text class="motivation-money">{{ todayStudyMoney }} 元</text>
          </view>
          <text class="motivation-formula">换算: ¥80/时</text>
        </view>
      </view>
    </view>

    <!-- 最近记录 -->
    <view class="panel records-panel">
      <view class="panel-inner records-inner">
        <text class="section-title">最近记录</text>
        <view v-if="recentRecords.length === 0" class="records-empty">
          <text class="records-empty-text">暂无记录</text>
        </view>
        <view v-for="rec in recentRecords" :key="rec._id" class="record-item">
          <view class="record-bar" :class="'bar--' + rec.type"></view>
          <view class="record-info">
            <text class="record-name">{{ rec.debtName }}</text>
            <text class="record-date">{{ formatDateTime(rec.date) }}</text>
          </view>
          <text class="record-amount" :class="'amount--' + rec.type">
            {{ rec.type === 'loan' ? '-' + rec.amount : '+' + rec.amount }}
            {{ rec.type === 'loan' ? '元' : '分钟' }}
          </text>
        </view>
      </view>
    </view>

    <!-- 导出按钮 -->
    <view class="export-btn pressable" @click="exportData">
      <text class="export-text">导出数据</text>
    </view>

    <view class="bottom-placeholder"></view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import type { Record } from '@/types/debt';
import { formatDateTime, studyToMoney, isSameDay, daysInMonth } from '@/utils/helpers';
import { getRecordsThisMonth, getAllRecords, exportAllData } from '@/utils/cloud-db';

const records = ref<Record[]>([]);
const year = ref(new Date().getFullYear());
const month = ref(new Date().getMonth());
const weekdays = ['日', '一', '二', '三', '四', '五', '六'];

const recentRecords = computed(() => records.value.slice(0, 20));

const monthLoanPaid = computed(() =>
  records.value
    .filter(r => r.type === 'loan' && isThisMonth(r.date))
    .reduce((sum, r) => sum + r.amount, 0)
);
const monthStudyPaid = computed(() =>
  records.value
    .filter(r => r.type === 'study' && isThisMonth(r.date))
    .reduce((sum, r) => sum + r.amount, 0)
);
const monthLoanTotal = ref(0);
const monthStudyTotal = ref(0);

const todayStudyMinutes = computed(() =>
  records.value
    .filter(r => r.type === 'study' && isSameDay(r.date, Date.now()))
    .reduce((sum, r) => sum + r.amount, 0)
);
const todayStudyMoney = computed(() => studyToMoney(todayStudyMinutes.value));

const calendarDays = computed(() => {
  const firstDay = new Date(year.value, month.value, 1).getDay();
  const total = daysInMonth(year.value, month.value);
  const arr: (number | null)[] = [];
  for (let i = 0; i < firstDay; i++) arr.push(null);
  for (let d = 1; d <= total; d++) arr.push(d);
  return arr;
});

function isThisMonth(ts: number): boolean {
  const d = new Date(ts);
  return d.getFullYear() === year.value && d.getMonth() === month.value;
}

function isToday(day: number): boolean {
  const now = new Date();
  return now.getFullYear() === year.value
    && now.getMonth() === month.value
    && now.getDate() === day;
}

function hasRecord(day: number, type: 'loan' | 'study'): boolean {
  return records.value.some(r => {
    const d = new Date(r.date);
    return d.getFullYear() === year.value
      && d.getMonth() === month.value
      && d.getDate() === day
      && r.type === type;
  });
}

function changeMonth(delta: number) {
  let m = month.value + delta;
  let y = year.value;
  if (m < 0) { m = 11; y--; }
  if (m > 11) { m = 0; y++; }
  month.value = m;
  year.value = y;
}

async function loadData() {
  try {
    records.value = await getAllRecords();
  } catch (e: any) {
    uni.showToast({ title: e.message || '加载失败', icon: 'none' });
  }
}

async function exportData() {
  try {
    const json = await exportAllData();
    const fs = uni.getFileSystemManager();
    const path = `${wx.env.USER_DATA_PATH}/debt_export_${Date.now()}.json`;
    fs.writeFile({
      filePath: path,
      data: json,
      encoding: 'utf8',
      success: () => {
        uni.showModal({
          title: '导出成功',
          content: `数据已保存到：${path}\n\n文件包含所有债务和还款记录。`,
          showCancel: false,
        });
      },
      fail: () => {
        uni.setClipboardData({
          data: json,
          success: () => {
            uni.showToast({ title: '已复制到剪贴板', icon: 'none' });
          },
        });
      },
    });
  } catch (e: any) {
    uni.showToast({ title: e.message || '导出失败', icon: 'none' });
  }
}

onMounted(() => { loadData(); });
onShow(() => { loadData(); });
</script>

<style lang="scss" scoped>
.page {
  padding: $sp-5 $sp-6;
  min-height: 100vh;
  box-sizing: border-box;
}

.panel {
  margin-bottom: $sp-6;
}

.section-title {
  font-size: 28rpx;
  font-weight: 700;
  color: $amber-3;
  margin-bottom: $sp-5;
}

/* 本月总览 */
.overview-inner {
  padding: $sp-6;
}
.overview-row {
  display: flex;
  gap: $sp-5;
}
.overview-item {
  flex: 1;
  border-radius: $radius-md;
  padding: $sp-5 $sp-4;
  display: flex;
  flex-direction: column;
  gap: $sp-2;
}
.overview-loan {
  background: $loan-soft;
  border: 1rpx solid rgba(212, 64, 80, 0.15);
}
.overview-study {
  background: $study-soft;
  border: 1rpx solid rgba(45, 170, 110, 0.15);
}
.stat-total {
  font-size: 22rpx;
  color: $text-muted;
  font-variant-numeric: tabular-nums;
}

/* 日历 */
.calendar-inner {
  padding: $sp-6;
}
.calendar-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: $sp-5;
}
.cal-arrow {
  font-size: 36rpx;
  color: $amber-1;
  width: 64rpx;
  text-align: center;
  font-family: $font-mono;
  font-weight: 700;
}
.cal-month {
  font-size: 32rpx;
  font-weight: 700;
  color: $text-primary;
  letter-spacing: 0.08em;
  font-family: $font-mono;
}

.cal-weekdays {
  display: flex;
  margin-bottom: $sp-3;
}
.cal-wd {
  flex: 1;
  text-align: center;
  font-size: 22rpx;
  color: $text-muted;
  font-weight: 500;
}

.cal-grid {
  display: flex;
  flex-wrap: wrap;
  gap: $sp-2;
}
.cal-day {
  width: calc((100% - 24rpx) / 7);
  aspect-ratio: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  border-radius: $radius-xs;
  position: relative;
  border: 1rpx solid transparent;
}
.cal-empty { visibility: hidden; }
.cal-today {
  border-color: $border-data;
  background: $amber-soft;
}
.cal-has-loan { background: $loan-soft; }
.cal-has-study { background: $study-soft; }
.cal-has-both {
  background: linear-gradient(135deg, $loan-soft, $study-soft);
}
.cal-day-num {
  font-size: 24rpx;
  color: $text-primary;
  font-family: $font-mono;
  font-variant-numeric: tabular-nums;
}
.cal-dot {
  width: 6rpx;
  height: 6rpx;
  border-radius: 1rpx;
  margin-top: $sp-1;
}
.cal-dot--loan { background: $loan-1; }
.cal-dot--study { background: $study-1; }

.cal-legend {
  display: flex;
  gap: $sp-7;
  margin-top: $sp-5;
  justify-content: center;
}
.legend-item {
  display: flex;
  align-items: center;
  gap: $sp-2;
}
.legend-dot {
  width: 8rpx;
  height: 8rpx;
  border-radius: 1rpx;
}
.legend-dot--loan { background: $loan-1; }
.legend-dot--study { background: $study-1; }
.legend-text {
  font-size: 22rpx;
  color: $text-muted;
}

/* 励志换算 */
.motivation-inner {
  padding: $sp-6;
}
.motivation-body {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: $sp-3;
}
.motivation-row {
  display: flex;
  align-items: baseline;
  gap: $sp-3;
}
.motivation-label {
  font-size: 26rpx;
  color: $text-secondary;
}
.motivation-highlight {
  font-size: 44rpx;
  font-weight: 800;
  color: $study-1;
  font-family: $font-mono;
  font-variant-numeric: tabular-nums;
}
.motivation-equal {
  font-size: 36rpx;
  color: $text-muted;
  font-weight: 300;
  font-family: $font-mono;
}
.motivation-money {
  font-size: 48rpx;
  font-weight: 800;
  color: $amber-3;
  font-family: $font-mono;
  font-variant-numeric: tabular-nums;
  letter-spacing: 1rpx;
}
.motivation-formula {
  font-size: 22rpx;
  color: $text-muted;
}

/* 最近记录 */
.records-inner {
  padding: $sp-6;
}
.records-empty {
  text-align: center;
  padding: $sp-7 0;
}
.records-empty-text {
  color: $text-muted;
  font-size: 26rpx;
}
.record-item {
  display: flex;
  align-items: center;
  padding: $sp-4 0;
  border-bottom: 1rpx solid $border;
}
.record-item:last-child { border-bottom: none; }
.record-bar {
  width: 4rpx;
  height: 48rpx;
  margin-right: $sp-5;
  flex-shrink: 0;
  border-radius: 1rpx;
}
.bar--loan { background: $loan-1; }
.bar--study { background: $study-1; }

.record-info {
  flex: 1;
  display: flex;
  flex-direction: column;
}
.record-name {
  font-size: 28rpx;
  color: $text-primary;
  font-weight: 500;
}
.record-date {
  font-size: 22rpx;
  color: $text-muted;
  margin-top: $sp-1;
  font-family: $font-mono;
  letter-spacing: 0.04em;
}
.record-amount {
  font-size: 30rpx;
  font-weight: 700;
  font-family: $font-mono;
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.04em;
}
.amount--loan { color: $loan-1; }
.amount--study { color: $study-1; }

/* 导出按钮 */
.export-btn {
  background: $bg-panel;
  border: 1rpx solid $border-data;
  border-radius: $radius-md;
  padding: $sp-6 0;
  display: flex;
  align-items: center;
  justify-content: center;
  color: $amber-3;
  font-size: 28rpx;
  font-weight: 600;
  margin-bottom: $sp-5;
}

.bottom-placeholder { height: 120rpx; }
</style>
