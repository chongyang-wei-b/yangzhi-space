<template>
  <view v-if="visible" class="modal-mask" @click="close">
    <view class="modal-sheet" @click.stop>
      <!-- 顶部 amber 标记线 -->
      <view class="sheet-accent"></view>
      <view class="sheet-handle"></view>

      <view class="sheet-header">
        <text class="sheet-title">还款</text>
        <text class="sheet-subtitle">每次还款，离自由更近一步</text>
      </view>

      <!-- 选择类型 -->
      <view class="field-group">
        <text class="data-label">类型</text>
        <view class="type-switch">
          <view
            class="type-option pressable"
            :class="{ 'active-loan': selectedType === 'loan' }"
            @click="selectedType = 'loan'; selectedDebtId = ''"
          >
            <text>贷款</text>
          </view>
          <view
            class="type-option pressable"
            :class="{ 'active-study': selectedType === 'study' }"
            @click="selectedType = 'study'; selectedDebtId = ''"
          >
            <text>学习</text>
          </view>
        </view>
      </view>

      <!-- 选择债务项 -->
      <view class="field-group">
        <text class="data-label">目标</text>
        <picker
          v-if="filteredDebts.length > 0"
          :range="filteredDebts"
          range-key="name"
          :value="pickerIndex"
          @change="onPickerChange"
        >
          <view class="picker-display">
            <text :class="{ placeholder: !selectedDebtId }">
              {{ selectedDebtName || '请选择...' }}
            </text>
            <text class="picker-arrow">></text>
          </view>
        </picker>
        <view v-else class="picker-empty">
          <text>暂无{{ selectedType === 'loan' ? '贷款' : '学习' }}债务</text>
        </view>
      </view>

      <!-- 输入还款量 -->
      <view v-if="selectedDebtId" class="field-group">
        <text class="data-label">{{ selectedType === 'loan' ? '金额 (元)' : '时长 (分钟)' }}</text>
        <view class="amount-input-row">
          <view v-if="selectedType === 'study'" class="step-btn pressable" @click="adjustAmount(-5)">-5</view>
          <input
            class="amount-input"
            type="digit"
            v-model="amountStr"
            :placeholder="selectedType === 'loan' ? '0.00' : '0'"
            placeholder-class="input-placeholder"
            @input="onAmountInput"
          />
          <view v-if="selectedType === 'study'" class="step-btn pressable" @click="adjustAmount(5)">+5</view>
        </view>
        <view v-if="selectedDebt" class="amount-hint">
          <text class="hint-text">已还 {{ selectedDebt.paid }}/{{ selectedDebt.total }}</text>
          <text v-if="validAmount > 0 && selectedType === 'study'" class="hint-convert">≈ {{ studyMoney }} 元</text>
        </view>
      </view>

      <!-- 确认按钮 -->
      <view
        class="confirm-btn pressable"
        :class="[{ disabled: !canConfirm }, selectedType === 'loan' ? 'btn-loan' : 'btn-study']"
        @click="confirm"
      >
        <text>确认</text>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import type { Debt, DebtType } from '@/types/debt';
import { studyToMoney, calcRemaining, remainingText } from '@/utils/helpers';

const props = defineProps<{
  visible: boolean;
  debts: Debt[];
}>();

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'confirm', payload: { debtId: string; amount: number; type: DebtType }): void;
}>();

const selectedType = ref<DebtType>('loan');
const selectedDebtId = ref('');
const amountStr = ref('');

const filteredDebts = computed(() =>
  props.debts
    .filter(d => d.type === selectedType.value && d.paid < d.total)
    .map(d => ({ ...d, _id: d._id || '' }))
);

const pickerIndex = computed(() => {
  const idx = filteredDebts.value.findIndex(d => d._id === selectedDebtId.value);
  return idx >= 0 ? idx : 0;
});

const selectedDebt = computed(() =>
  filteredDebts.value.find(d => d._id === selectedDebtId.value)
);

const selectedDebtName = computed(() => {
  if (!selectedDebt.value) return '';
  const rem = calcRemaining(selectedDebt.value.deadline);
  return `${selectedDebt.value.name} (${remainingText(rem)})`;
});

const validAmount = computed(() => {
  const n = parseFloat(amountStr.value);
  return isNaN(n) || n <= 0 ? 0 : n;
});

const studyMoney = computed(() => studyToMoney(validAmount.value));

const canConfirm = computed(() => {
  if (!selectedDebtId.value || validAmount.value <= 0) return false;
  return true;
});

function onPickerChange(e: any) {
  const idx = e.detail.value;
  const d = filteredDebts.value[idx];
  if (d) {
    selectedDebtId.value = d._id || '';
  }
}

function adjustAmount(delta: number) {
  const cur = parseInt(amountStr.value) || 0;
  const next = Math.max(0, cur + delta);
  amountStr.value = String(next);
}

function onAmountInput(e: any) {
  amountStr.value = e.detail.value;
}

function close() {
  selectedDebtId.value = '';
  amountStr.value = '';
  emit('close');
}

function confirm() {
  if (!canConfirm.value || !selectedDebtId.value) return;
  emit('confirm', {
    debtId: selectedDebtId.value,
    amount: validAmount.value,
    type: selectedType.value,
  });
  selectedDebtId.value = '';
  amountStr.value = '';
}

watch(selectedType, () => {
  selectedDebtId.value = '';
  amountStr.value = '';
});
</script>

<style lang="scss" scoped>
.modal-mask {
  position: fixed;
  top: 0; left: 0; right: 0; bottom: 0;
  background: rgba(12, 11, 15, 0.85);
  z-index: 1000;
  display: flex;
  align-items: flex-end;
}

.modal-sheet {
  width: 100%;
  background: $bg-page;
  border-radius: $radius-lg $radius-lg 0 0;
  padding: $sp-4 $sp-7 calc($sp-7 + env(safe-area-inset-bottom));
  animation: slideUp $duration-slow $ease-out-quart;
  position: relative;

  // 顶部 amber 标记线
  .sheet-accent {
    position: absolute;
    top: 0;
    left: $sp-7;
    right: $sp-7;
    height: 2rpx;
    background: $amber-1;
  }
}

@keyframes slideUp {
  from { transform: translateY(100%); }
  to { transform: translateY(0); }
}

.sheet-handle {
  width: 64rpx;
  height: 4rpx;
  background: $border-strong;
  border-radius: 2rpx;
  margin: 0 auto $sp-5;
}

.sheet-header {
  margin-bottom: $sp-7;
}
.sheet-title {
  font-size: 40rpx;
  font-weight: 800;
  color: $amber-3;
  display: block;
}
.sheet-subtitle {
  font-size: 24rpx;
  color: $text-muted;
  margin-top: $sp-2;
  display: block;
}

.field-group {
  margin-bottom: $sp-6;
}

.type-switch {
  display: flex;
  gap: $sp-3;
}

.type-option {
  flex: 1;
  text-align: center;
  padding: $sp-5 0;
  border-radius: $radius-md;
  background: $bg-panel;
  color: $text-secondary;
  font-size: 28rpx;
  border: 1rpx solid $border;
  font-weight: 600;
  transition: all $duration-fast $ease-out-quart;
}

.type-option.active-loan {
  background: $loan-soft;
  color: $loan-1;
  border-color: rgba(212, 64, 80, 0.3);
}

.type-option.active-study {
  background: $study-soft;
  color: $study-1;
  border-color: rgba(45, 170, 110, 0.3);
}

.picker-display {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: $bg-panel;
  border: 1rpx solid $border;
  border-radius: $radius-md;
  padding: $sp-5 $sp-6;
  font-size: 28rpx;
  color: $text-primary;
  font-family: $font-mono;
  letter-spacing: 0.04em;
}
.picker-display .placeholder { color: $text-muted; }
.picker-arrow {
  color: $amber-1;
  font-size: 32rpx;
  font-family: $font-mono;
}

.picker-empty {
  background: $bg-panel;
  border: 1rpx solid $border;
  border-radius: $radius-md;
  padding: $sp-5 $sp-6;
  color: $text-muted;
  font-size: 26rpx;
  text-align: center;
}

.amount-input-row {
  display: flex;
  align-items: center;
  gap: $sp-3;
}

.step-btn {
  width: 88rpx;
  height: 88rpx;
  border-radius: $radius-md;
  background: $bg-panel;
  border: 1rpx solid $border;
  color: $study-1;
  font-size: 26rpx;
  font-weight: 600;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  font-family: $font-mono;
}

.amount-input {
  flex: 1;
  background: $bg-panel;
  border: 1rpx solid $border;
  border-radius: $radius-md;
  padding: $sp-5 $sp-6;
  font-size: 40rpx;
  color: $text-data;
  font-weight: 700;
  font-family: $font-mono;
  letter-spacing: 2rpx;
  font-variant-numeric: tabular-nums;
}

.input-placeholder {
  color: $text-muted;
  font-weight: 400;
  font-size: 28rpx;
  font-family: $font-mono;
}

.amount-hint {
  margin-top: $sp-3;
  display: flex;
  justify-content: space-between;
  font-size: 22rpx;
}
.hint-text { color: $text-muted; }
.hint-convert { color: $amber-3; font-weight: 600; }

.confirm-btn {
  border-radius: $radius-md;
  padding: $sp-6 0;
  text-align: center;
  font-size: 32rpx;
  font-weight: 700;
  margin-top: $sp-4;
}
.confirm-btn.btn-loan {
  background: $loan-1;
  color: $bg-base;
}
.confirm-btn.btn-study {
  background: $study-1;
  color: $bg-base;
}
.confirm-btn.disabled {
  background: $bg-panel !important;
  color: $text-muted !important;
  border: 1rpx solid $border !important;
}
</style>
