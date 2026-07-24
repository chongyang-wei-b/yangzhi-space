<template>
  <view class="page">
    <view class="header-row">
      <text class="title">便签</text>
      <text class="add-btn" @click="addNote">+ 新建</text>
    </view>
    <view v-if="notes.length === 0" class="empty">暂无便签，点击右上角新建 ✨</view>
    <view v-for="(note, idx) in notes" :key="idx" class="note-card" @click="editNote(idx)">
      <view class="note-header">
        <text class="note-time">{{ note.time }}</text>
        <text class="note-del" @click.stop="delNote(idx)">✕</text>
      </view>
      <text class="note-body">{{ note.text }}</text>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue';

const notes = ref<{ time: string; text: string }[]>([
  { time: '7月22日 14:30', text: '项目工具集第一版上线，包含待办、打卡、计数和便签四个核心模块。' },
]);

function addNote() {
  uni.showModal({
    title: '新建便签',
    editable: true,
    placeholderText: '输入内容',
    success: (res: any) => {
      if (res.confirm && res.content) {
        const now = new Date();
        const t = `${now.getMonth() + 1}月${now.getDate()}日 ${now.getHours()}:${String(now.getMinutes()).padStart(2, '0')}`;
        notes.value.unshift({ time: t, text: res.content });
      }
    },
  });
}

function editNote(idx: number) {
  uni.showModal({
    title: '编辑便签',
    editable: true,
    placeholderText: '修改内容',
    content: notes.value[idx].text,
    success: (res: any) => {
      if (res.confirm && res.content) {
        notes.value[idx].text = res.content;
      }
    },
  });
}

function delNote(idx: number) {
  notes.value.splice(idx, 1);
}
</script>

<style lang="scss" scoped>
.page { padding: 32rpx 28rpx 60rpx; min-height: 100vh; box-sizing: border-box; }
.header-row { display: flex; justify-content: space-between; align-items: center; margin-bottom: 28rpx; }
.title { font-size: 36rpx; font-weight: 700; color: #4a4543; }
.add-btn { font-size: 28rpx; color: #c4a882; font-weight: 500; }
.empty { text-align: center; color: #9ba9b5; font-size: 28rpx; margin-top: 120rpx; }
.note-card {
  background: #ede9e3; border-radius: 24rpx; padding: 24rpx 28rpx 20rpx;
  margin-bottom: 20rpx; box-shadow: 0 2px 12px rgba(74,69,67,0.06);
  transition: transform 0.12s;
}
.note-card:active { transform: scale(0.98); }
.note-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12rpx; }
.note-time { font-size: 24rpx; color: #9ba9b5; }
.note-del { font-size: 26rpx; color: #8c8580; padding: 4rpx 8rpx; }
.note-body { font-size: 28rpx; color: #4a4543; line-height: 1.6; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
</style>
