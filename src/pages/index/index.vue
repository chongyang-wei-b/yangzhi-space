<template>
  <view class="page">
    <view class="intro">
      <text class="eyebrow">YANGZHI SPACE</text>
      <text class="title">从这里，开始创造</text>
      <text class="description">Wot UI 组件体验</text>
    </view>

    <view class="panel">
      <text class="section-title">认识你的空间</text>
      <text class="section-description">试着输入昵称，体验表单与弹出层。</text>
      <wd-input v-model="nickname" label="昵称" placeholder="请输入你的昵称" clearable :maxlength="20" />
      <view class="switch-row">
        <text>在欢迎语中显示昵称</text>
        <wd-switch v-model="showNickname" />
      </view>
      <wd-button block round @click="showWelcome = true">打开欢迎卡片</wd-button>
    </view>

    <view class="panel">
      <text class="section-title">按钮样式</text>
      <text class="section-description">不同状态，保持一致的交互体验。</text>
      <view class="button-row">
        <wd-button size="small" @click="notify('主要按钮')">主要按钮</wd-button>
        <wd-button size="small" variant="plain" @click="notify('描边按钮')">描边按钮</wd-button>
        <wd-button size="small" variant="soft" type="success" @click="notify('柔和按钮')">柔和按钮</wd-button>
      </view>
    </view>

    <text class="footer">让每一个小想法，都有自己的空间</text>

    <wd-popup v-model="showWelcome" position="bottom" closable round>
      <view class="welcome">
        <text class="section-title">{{ welcomeTitle }}</text>
        <text class="section-description">欢迎来到你的空间，开始记录生活中的小美好。</text>
        <wd-button block round @click="showWelcome = false">开始体验</wd-button>
      </view>
    </wd-popup>
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';

const nickname = ref('');
const showNickname = ref(true);
const showWelcome = ref(false);
const welcomeTitle = computed(() => {
  const name = nickname.value.trim();
  return showNickname.value && name ? `你好，${name}` : '你好，新朋友';
});

function notify(label: string) {
  uni.showToast({ title: `你点击了${label}`, icon: 'none' });
}
</script>

<style lang="scss" scoped>
.page {
  min-height: 100vh;
  box-sizing: border-box;
  padding: 64rpx 32rpx;
  background: linear-gradient(180deg, #edf3ff 0%, #f6f8fc 520rpx);
  color: #202b45;
}

.intro {
  padding: 20rpx 8rpx 48rpx;
}

.eyebrow,
.title,
.description,
.section-title,
.section-description,
.footer {
  display: block;
}

.eyebrow {
  color: #5576bd;
  font-size: 22rpx;
  letter-spacing: 4rpx;
}

.title {
  margin-top: 20rpx;
  font-size: 48rpx;
  font-weight: 600;
}

.description {
  margin-top: 16rpx;
  color: #74819b;
}

.panel {
  margin-bottom: 28rpx;
  padding: 32rpx;
  border-radius: 28rpx;
  background: #ffffff;
  box-shadow: 0 12rpx 40rpx rgba(38, 65, 112, 0.04);
}

.section-title {
  font-size: 32rpx;
  font-weight: 600;
}

.section-description {
  margin: 12rpx 0 28rpx;
  color: #74819b;
  font-size: 25rpx;
}

.switch-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 28rpx 0 36rpx;
  font-size: 26rpx;
}

.button-row {
  display: flex;
  flex-wrap: wrap;
  gap: 20rpx;
}

.footer {
  margin-top: 40rpx;
  color: #8d98ad;
  font-size: 23rpx;
  text-align: center;
}

.welcome {
  padding: 64rpx 40rpx;
  padding-bottom: calc(48rpx + env(safe-area-inset-bottom));
}
</style>
