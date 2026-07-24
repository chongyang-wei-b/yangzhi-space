<template>
  <view class="page">
    <view class="form-panel panel">
      <view class="panel-inner form-inner">
        <!-- 债务名称 -->
        <view class="form-group">
          <text class="data-label">债务名称</text>
          <input
            class="form-input"
            v-model="form.name"
            placeholder="如 房贷、备考"
            placeholder-class="input-placeholder"
            maxlength="20"
          />
        </view>

        <!-- 债务类型 -->
        <view class="form-group">
          <text class="data-label">类型</text>
          <view class="type-switch">
            <view
              class="type-option pressable"
              :class="{ 'active-loan': form.type === 'loan' }"
              @click="form.type = 'loan'"
            >
              <text>贷款</text>
            </view>
            <view
              class="type-option pressable"
              :class="{ 'active-study': form.type === 'study' }"
              @click="form.type = 'study'"
            >
              <text>学习</text>
            </view>
          </view>
        </view>

        <!-- 总金额/总课时 -->
        <view class="form-group">
          <text class="data-label">{{ form.type === 'loan' ? '总金额 (元)' : '总课时' }}</text>
          <input
            class="form-input"
            type="digit"
            v-model="form.totalStr"
            :placeholder="form.type === 'loan' ? '0.00' : '0'"
            placeholder-class="input-placeholder"
          />
        </view>

        <!-- 已还/已学 -->
        <view class="form-group">
          <text class="data-label">{{ form.type === 'loan' ? '已还 (元)' : '已学 (课时)' }}</text>
          <input
            class="form-input"
            type="digit"
            v-model="form.paidStr"
            placeholder="0"
            placeholder-class="input-placeholder"
          />
        </view>

        <!-- 截止日期 -->
        <view class="form-group">
          <text class="data-label">截止日期</text>
          <picker mode="date" :value="form.deadlineStr" @change="onDateChange" :end="maxDate">
            <view class="form-picker">
              <text :class="{ 'input-placeholder': !form.deadlineStr }">
                {{ form.deadlineStr || '选择日期...' }}
              </text>
              <text class="picker-arrow">></text>
            </view>
          </picker>
        </view>

        <!-- 备注 -->
        <view class="form-group">
          <text class="data-label">备注 (可选)</text>
          <textarea
            class="form-textarea"
            v-model="form.remark"
            placeholder="补充说明..."
            placeholder-class="input-placeholder"
            maxlength="100"
            :auto-height="true"
          />
        </view>
      </view>
    </view>

    <!-- 保存按钮 -->
    <view class="save-btn pressable" :class="[{ disabled: !canSave || saving }, form.type === 'loan' ? 'btn-loan' : 'btn-study']" @click="save">
      <text>{{ saving ? '保存中...' : '保存' }}</text>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import type { DebtType } from '@/types/debt';
import { addDebt } from '@/utils/cloud-db';

const form = ref({
  name: '',
  type: 'loan' as DebtType,
  totalStr: '',
  paidStr: '',
  deadlineStr: '',
  remark: '',
});

const saving = ref(false);
const maxDate = '2099-12-31';

const canSave = computed(() => {
  return form.value.name.trim().length > 0
    && parseFloat(form.value.totalStr) > 0
    && form.value.deadlineStr.length > 0;
});

function onDateChange(e: any) {
  form.value.deadlineStr = e.detail.value;
}

async function save() {
  if (!canSave.value || saving.value) return;
  saving.value = true;

  try {
    const total = parseFloat(form.value.totalStr);
    const paid = parseFloat(form.value.paidStr) || 0;
    const deadline = new Date(form.value.deadlineStr + 'T23:59:59').getTime();

    await addDebt({
      name: form.value.name.trim(),
      type: form.value.type,
      total,
      paid,
      deadline,
      remark: form.value.remark.trim() || '',
      createTime: Date.now(),
    });

    uni.showToast({ title: '已新增', icon: 'success' });
    setTimeout(() => {
      uni.navigateBack();
    }, 1000);
  } catch (e: any) {
    uni.showToast({ title: e.message || '保存失败', icon: 'none' });
    saving.value = false;
  }
}
</script>

<style lang="scss" scoped>
.page {
  padding: $sp-5 $sp-6;
  min-height: 100vh;
  box-sizing: border-box;
}

.form-inner {
  padding: $sp-3 $sp-6 $sp-6;
}

.form-group {
  padding: $sp-5 0;
  border-bottom: 1rpx solid $border;
}
.form-group:last-child { border-bottom: none; }

.form-input {
  width: 100%;
  font-size: 34rpx;
  color: $text-data;
  background: transparent;
  font-family: $font-mono;
  font-variant-numeric: tabular-nums;
  font-weight: 500;
  letter-spacing: 0.04em;
}

.form-textarea {
  width: 100%;
  font-size: 28rpx;
  color: $text-primary;
  background: transparent;
  min-height: 80rpx;
}

.input-placeholder {
  color: $text-muted;
  font-size: 28rpx;
  font-weight: 400;
  font-family: $font-mono;
  letter-spacing: 0.04em;
}

.form-picker {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 34rpx;
  color: $text-data;
  font-family: $font-mono;
  letter-spacing: 0.04em;
}
.picker-arrow {
  color: $amber-1;
  font-size: 32rpx;
  font-family: $font-mono;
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
  background: $bg-panel-inner;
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

.save-btn {
  border-radius: $radius-md;
  padding: $sp-6 0;
  text-align: center;
  font-size: 32rpx;
  font-weight: 700;
  margin-top: $sp-6;
}
.save-btn.btn-loan {
  background: $loan-1;
  color: $bg-base;
}
.save-btn.btn-study {
  background: $study-1;
  color: $bg-base;
}
.save-btn.disabled {
  background: $bg-panel !important;
  color: $text-muted !important;
  border: 1rpx solid $border !important;
}
</style>
