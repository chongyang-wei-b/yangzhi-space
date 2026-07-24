<template>
  <view class="page">
    <!-- 顶部数据面板 -->
    <view class="hero-panel panel">
      <view class="hero-inner panel-inner ambient-amber">
        <ProgressRing
          :percent="stats.overallProgress"
          :size="260"
          :stroke-width="18"
          color="#f5a623"
          color-end="#ffc040"
        >
          <text class="ring-percent">{{ stats.overallProgress }}<text class="ring-sign">%</text></text>
          <text class="ring-label">完成度</text>
        </ProgressRing>

        <view class="stats-grid">
          <view class="stat-block">
            <text class="data-label">已还款</text>
            <text class="data-value data-value--loan">{{ stats.paidLoan }}</text>
            <text class="stat-total">/{{ stats.totalLoan }} 元</text>
          </view>
          <view class="stat-divider"></view>
          <view class="stat-block">
            <text class="data-label">已学时</text>
            <text class="data-value data-value--study">{{ stats.paidStudy }}</text>
            <text class="stat-total">/{{ stats.totalStudy }} 分钟</text>
          </view>
        </view>
      </view>
    </view>

    <!-- 债务列表 -->
    <view class="list-section">
      <view class="section-header">
        <text class="section-title">待还债务</text>
        <view class="count-badge tag tag--amber">
          <text>{{ activeDebts.length }}</text>
        </view>
      </view>

      <view v-if="activeDebts.length === 0" class="empty-state">
        <text class="empty-icon">--</text>
        <text class="empty-text">暂无待还债务</text>
        <text class="empty-hint">点击 + 新增债务</text>
      </view>

      <DebtCard
        v-for="debt in activeDebts"
        :key="debt._id"
        :debt="debt"
        @click="onDebtClick"
      />

      <!-- 已结清折叠区 -->
      <view v-if="settledDebts.length > 0" class="settled-section">
        <view class="settled-header pressable" @click="showSettled = !showSettled">
          <text class="settled-title data-label" style="color: $study-1">已结清</text>
          <view class="tag tag--study">{{ settledDebts.length }}</view>
          <text class="settled-arrow">{{ showSettled ? '收起' : '展开' }}</text>
        </view>
        <view v-if="showSettled">
          <DebtCard
            v-for="debt in settledDebts"
            :key="debt._id"
            :debt="debt"
          />
        </view>
      </view>
    </view>

    <!-- 底部还款按钮 -->
    <view class="bottom-actions">
      <view class="repay-btn pressable" @click="openRepay">
        <text class="repay-text">还款</text>
      </view>
    </view>

    <!-- 悬浮新增按钮 -->
    <view class="fab-add pressable" @click="goAdd">
      <text class="fab-plus">+</text>
    </view>

    <!-- 还一笔弹窗 -->
    <RepayModal
      :visible="repayVisible"
      :debts="debts"
      @close="repayVisible = false"
      @confirm="onRepayConfirm"
    />

    <!-- 撒花动画 -->
    <Confetti :show="confettiVisible" @dismiss="confettiVisible = false" />

    <view class="bottom-placeholder"></view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import type { Debt, DebtDisplay, DebtType } from '@/types/debt';
import { toDisplay, calcStats } from '@/utils/helpers';
import { getDebts, updateDebtPaid, addRecord, checkAndInit } from '@/utils/cloud-db';
import ProgressRing from '@/components/progress-ring.vue';
import DebtCard from '@/components/debt-card.vue';
import RepayModal from '@/components/repay-modal.vue';
import Confetti from '@/components/confetti.vue';

const debts = ref<Debt[]>([]);
const repayVisible = ref(false);
const confettiVisible = ref(false);
const showSettled = ref(false);
const loading = ref(false);

const displayDebts = computed<DebtDisplay[]>(() =>
  debts.value.map(toDisplay).sort((a, b) => a.deadline - b.deadline)
);

const activeDebts = computed(() => displayDebts.value.filter(d => !d.isSettled));
const settledDebts = computed(() => displayDebts.value.filter(d => d.isSettled));

const stats = computed(() => calcStats(debts.value));

async function loadData() {
  if (loading.value) return;
  loading.value = true;
  try {
    await checkAndInit();
    debts.value = await getDebts();
  } catch (e: any) {
    uni.showToast({ title: e.message || '加载失败', icon: 'none' });
  } finally {
    loading.value = false;
  }
}

function openRepay() {
  if (activeDebts.value.length === 0) {
    uni.showToast({ title: '暂无待还债务', icon: 'none' });
    return;
  }
  repayVisible.value = true;
}

async function onRepayConfirm(payload: { debtId: string; amount: number; type: DebtType }) {
  repayVisible.value = false;
  try {
    const debt = debts.value.find(d => d._id === payload.debtId);
    if (!debt) return;

    const newPaid = debt.paid + payload.amount;

    await updateDebtPaid(payload.debtId, newPaid);

    await addRecord({
      debtId: payload.debtId,
      debtName: debt.name,
      amount: payload.amount,
      type: payload.type,
      date: Date.now(),
    });

    debt.paid = newPaid;
    debts.value = [...debts.value];

    uni.vibrateShort({ type: 'medium' });
    uni.showToast({ title: '还款成功', icon: 'success' });

    const allSettled = debts.value.every(d => d.paid >= d.total);
    if (allSettled && debts.value.length > 0) {
      setTimeout(() => { confettiVisible.value = true; }, 800);
    }
  } catch (e: any) {
    uni.showToast({ title: e.message || '操作失败', icon: 'none' });
  }
}

function onDebtClick(debt: DebtDisplay) {
  if (debt.isSettled) return;
  repayVisible.value = true;
}

function goAdd() {
  uni.navigateTo({ url: '/pages/add/add' });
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

/* 顶部数据面板 */
.hero-panel {
  margin-bottom: $sp-7;
  padding: $sp-7 $sp-6 $sp-6;

  .hero-inner {
    display: flex;
    flex-direction: column;
    align-items: center;
  }
}

.ring-percent {
  font-size: 72rpx;
  font-weight: 800;
  color: $amber-3;
  letter-spacing: 2rpx;
  font-family: $font-mono;
  font-variant-numeric: tabular-nums;
}
.ring-sign {
  font-size: 36rpx;
  font-weight: 600;
  color: $amber-1;
  font-family: $font-mono;
}
.ring-label {
  font-size: 22rpx;
  color: $text-muted;
  margin-top: $sp-2;
  font-weight: 500;
}

.stats-grid {
  display: flex;
  align-items: center;
  gap: $sp-7;
  margin-top: $sp-7;
  width: 100%;
  justify-content: center;
}
.stat-block {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: $sp-2;
}
.stat-total {
  font-size: 22rpx;
  color: $text-muted;
  font-variant-numeric: tabular-nums;
}
.stat-divider {
  width: 1rpx;
  height: 80rpx;
  background: $border;
}

/* 列表区域 */
.list-section {
  margin-bottom: 200rpx;
}
.section-header {
  display: flex;
  align-items: center;
  gap: $sp-3;
  margin-bottom: $sp-5;
}
.section-title {
  font-size: 28rpx;
  font-weight: 700;
  color: $text-primary;
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: $sp-9 0;
}
.empty-icon {
  font-size: 60rpx;
  margin-bottom: $sp-5;
  color: $text-muted;
  font-family: $font-mono;
}
.empty-text {
  font-size: 28rpx;
  color: $text-secondary;
}
.empty-hint {
  font-size: 22rpx;
  color: $text-muted;
}

/* 已结清折叠区 */
.settled-section {
  margin-top: $sp-7;
}
.settled-header {
  display: flex;
  align-items: center;
  gap: $sp-3;
  padding: $sp-4 0;
}
.settled-arrow {
  font-size: 22rpx;
  color: $text-muted;
  margin-left: auto;
}

/* 底部还款按钮 */
.bottom-actions {
  position: fixed;
  left: $sp-6;
  right: $sp-6;
  bottom: calc(100rpx + env(safe-area-inset-bottom) + $sp-4);
  z-index: 100;
}
.repay-btn {
  background: $amber-1;
  border-radius: $radius-md;
  padding: $sp-6 0;
  display: flex;
  align-items: center;
  justify-content: center;
  color: $bg-base;
  font-size: 32rpx;
  font-weight: 700;
  letter-spacing: 0.06em;
  box-shadow: $shadow-amber;
}
.repay-text {
  font-family: $font-mono;
}

/* 悬浮新增按钮 */
.fab-add {
  position: fixed;
  right: $sp-6;
  bottom: calc(230rpx + env(safe-area-inset-bottom));
  width: 104rpx;
  height: 104rpx;
  border-radius: $radius-lg;
  background: $bg-panel;
  border: 1rpx solid $border-data;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 101;

  // 四角 amber 装饰线
  &::before {
    content: '';
    position: absolute;
    top: 0; left: 0;
    width: $corner-size;
    height: $corner-size;
    border-top: $corner-width solid $amber-1;
    border-left: $corner-width solid $amber-1;
  }
  &::after {
    content: '';
    position: absolute;
    bottom: 0; right: 0;
    width: $corner-size;
    height: $corner-size;
    border-bottom: $corner-width solid $amber-1;
    border-right: $corner-width solid $amber-1;
  }
}
.fab-plus {
  font-size: 52rpx;
  color: $amber-3;
  font-weight: 300;
  font-family: $font-mono;
  margin-top: -4rpx;
}

.bottom-placeholder {
  height: 260rpx;
}
</style>
