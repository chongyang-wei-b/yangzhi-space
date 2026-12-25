<template>
  <view class="page">
    <view class="top">
      <view>
        <text class="eyebrow">YANGZHI SPACE / 01</text>
        <text class="title">工具空间</text>
        <text class="subtitle">日常的小事，交给好用的工具。</text>
      </view>
      <view class="avatar" @tap="openMine" aria-label="我的">{{ nickname ? nickname.slice(0, 1) : '我' }}</view>
    </view>

    <view class="hero" @tap="openTool(featured)" aria-label="打开点菜助手">
      <view class="orbit orbit-one"></view><view class="orbit orbit-two"></view>
      <view class="hero-copy">
        <view class="hero-tag"><view class="live-dot"></view> 今日推荐</view>
        <text class="hero-title">今天吃什么？</text>
        <text class="hero-desc">把想吃的菜加入清单，轻松安排一餐。</text>
        <view class="hero-action">开始点菜 <text class="arrow">→</text></view>
      </view>
      <view class="plate-art">
        <view class="plate"><view class="plate-inner"><text>餐</text></view></view>
        <view class="utensil fork"></view><view class="utensil knife"></view>
        <view class="leaf leaf-one"></view><view class="leaf leaf-two"></view>
      </view>
    </view>

    <view class="section-head">
      <view><text class="section-title">全部工具</text><text class="section-description">一个入口，连接不同的小工具</text></view>
      <text class="count">{{ activeCount }} 个已上线</text>
    </view>
    <scroll-view class="filters" scroll-x :show-scrollbar="false">
      <view class="filter-row">
        <view v-for="category in categories" :key="category" :class="['filter', { selected: currentCategory === category }]" @tap="currentCategory = category">{{ category }}</view>
      </view>
    </scroll-view>
    <view class="tool-grid">
      <view v-for="tool in filteredTools" :key="tool.id" class="tool-card" @tap="openTool(tool)">
        <view class="tool-top">
          <view :class="['tool-icon', 'icon-' + tool.color]">{{ tool.icon }}</view>
          <text :class="['status', { ready: tool.route }]">{{ tool.route ? '可使用' : '规划中' }}</text>
        </view>
        <text class="tool-name">{{ tool.name }}</text>
        <text class="tool-desc">{{ tool.description }}</text>
        <text class="tool-link">{{ tool.route ? '打开工具 →' : '敬请期待' }}</text>
      </view>
    </view>
    <view class="footer"><view class="footer-dot"></view><text>持续更新 · 让日常更简单</text></view>
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import { spaceTools, type SpaceTool, type ToolCategory } from '../../data/tools';
import { isCloudConfigured } from '../../services/cloud';

const categories: Array<'全部' | ToolCategory> = ['全部', '生活', '效率', '开发'];
const currentCategory = ref<'全部' | ToolCategory>('全部');
const nickname = ref('');
const featured = spaceTools[0];
const activeCount = computed(() => spaceTools.filter(tool => !!tool.route).length);
const filteredTools = computed(() => currentCategory.value === '全部' ? spaceTools : spaceTools.filter(t => t.category === currentCategory.value));

onShow(() => {
  if (isCloudConfigured()) { nickname.value = ''; return; }
  const profile = uni.getStorageSync('yangzhi.profile');
  nickname.value = typeof profile?.nickname === 'string' ? profile.nickname : '';
});
function openTool(tool: SpaceTool) {
  if (tool.route) {
    uni.navigateTo({ url: tool.route });
  } else {
    uni.showToast({ title: '这个工具还在规划中', icon: 'none' });
  }
}
function openMine() {
  uni.switchTab({ url: '/pages/mine/index' });
}
</script>

<style scoped lang="scss">
.page { min-height: 100vh; box-sizing: border-box; background: #f6f7f3; padding: 38rpx 32rpx 32rpx; color: #182d27; }
.top { display:flex; align-items:center; justify-content:space-between; padding: 6rpx 4rpx 34rpx; }
.eyebrow,.title,.subtitle,.hero-title,.hero-desc,.section-title,.section-description,.tool-name,.tool-desc,.tool-link { display:block; }
.eyebrow { color:#5e796b; font-size:19rpx; font-weight:600; letter-spacing:3rpx; }
.title { margin-top:10rpx; font-size:58rpx; font-weight:750; letter-spacing:-1rpx; line-height:1.3; }
.subtitle { font-size:24rpx; color:#6d7c72; margin-top:10rpx; }
.avatar { align-self:flex-start; width:76rpx; height:76rpx; border-radius:50%; background:#e1ebe1; border:2rpx solid #fff; display:flex; justify-content:center; align-items:center; font-weight:700; color:#34694f; font-size:31rpx; }
.hero { position:relative; overflow:hidden; border-radius:36rpx; padding:32rpx; min-height:328rpx; box-sizing:border-box; background:linear-gradient(135deg,#204c3c,#15372e); color:#fff; box-shadow:0 18rpx 36rpx rgba(35,74,53,.13); }
.hero-copy { position:relative; z-index:2; width:65%; }
.hero-tag { display:inline-flex; align-items:center; gap:10rpx; border:1rpx solid rgba(225,240,217,.24); border-radius:100rpx; padding:8rpx 17rpx; font-size:20rpx; color:#d3e7cc; }
.live-dot { width:12rpx; height:12rpx; background:#b6db85; border-radius:50%; }
.hero-title { margin-top:24rpx; font-size:42rpx; font-weight:700; line-height:1.25; }
.hero-desc { margin-top:13rpx; font-size:24rpx; color:#c4d6cb; line-height:1.6; }
.hero-action { display:inline-flex; align-items:center; gap:16rpx; background:#d4ebac; color:#183f32; border-radius:100rpx; font-size:25rpx; font-weight:650; margin-top:28rpx; padding:15rpx 24rpx; }
.arrow { font-size:29rpx; line-height:1; }
.orbit { position:absolute; width:400rpx; height:400rpx; border:1rpx solid rgba(213,235,172,.13); border-radius:50%; right:-92rpx; top:-36rpx; }
.orbit-two { width:500rpx; height:500rpx; right:-148rpx; top:-83rpx; }
.plate-art { position:absolute; z-index:1; width:210rpx; height:210rpx; right:22rpx; top:72rpx; transform:rotate(-10deg); }
.plate { position:absolute; top:15rpx; left:20rpx; width:160rpx; height:160rpx; border-radius:50%; background:#ecedce; box-shadow:0 15rpx 25rpx rgba(0,0,0,.25); display:flex; align-items:center; justify-content:center; }
.plate-inner { width:115rpx; height:115rpx; border-radius:50%; border:3rpx solid #c4cfa8; background:#e3e8c3; display:flex; align-items:center; justify-content:center; color:#34634c; font-weight:700; font-size:56rpx; }
.utensil { position:absolute; width:10rpx; height:145rpx; background:#d0d8b7; border-radius:10rpx; top:25rpx; }
.fork { left:0; }.knife { right:10rpx; }
.leaf { position:absolute; width:34rpx; height:61rpx; border-radius:100% 0 100% 0; background:#80b967; transform:rotate(42deg); }
.leaf-one { top:6rpx; right:37rpx; }.leaf-two { top:26rpx; right:8rpx; background:#a7cc7e; transform:rotate(85deg); }
.section-head { display:flex; justify-content:space-between; align-items:center; margin:46rpx 2rpx 24rpx; }
.section-title {font-size:34rpx;font-weight:720;line-height:1.4;}
.section-description { color:#7c877e;font-size:23rpx;margin-top:6rpx; }
.count { color:#52715d; font-size:22rpx; white-space:nowrap; }
.filters { white-space:nowrap; margin-bottom:24rpx; }
.filter-row { display:flex; gap:12rpx; }
.filter { padding:12rpx 29rpx; border:1rpx solid #e4e8df; background:#fff; border-radius:100rpx; color:#68766a; font-size:24rpx; }
.filter.selected { background:#244e3e; border-color:#244e3e; color:#fff; font-weight:600; }
.tool-grid { display:flex; flex-wrap:wrap; gap:18rpx; }
.tool-card { width:calc((100% - 18rpx) / 2); box-sizing:border-box; padding:25rpx; border-radius:25rpx; background:#fff; border:1rpx solid #e8ece4; min-height:238rpx; }
.tool-top { display:flex; align-items:center; justify-content:space-between; margin-bottom:19rpx; }
.tool-icon { width:65rpx; height:65rpx; border-radius:19rpx; display:flex; align-items:center; justify-content:center; font-size:31rpx; font-weight:700; }
.icon-green {color:#367657;background:#e1f0e2;}.icon-amber {color:#9b651f;background:#f7ebd1;}.icon-blue {color:#3b7188;background:#deedf4;}.icon-purple {color:#7160a1;background:#eee7f8;}
.status { font-size:19rpx; color:#7c867c; }.status.ready { color:#35805b; }
.tool-name {font-size:29rpx;font-weight:700;margin-bottom:4rpx;}
.tool-desc {color:#6f7e72;font-size:21rpx;line-height:1.5;min-height:64rpx;}
.tool-link {color:#3d6e55;font-size:22rpx;font-weight:500;margin-top:13rpx;}
.footer { display:flex; align-items:center; justify-content:center; gap:10rpx; margin:38rpx 0 10rpx; color:#8b988e; font-size:21rpx;}
.footer-dot { width:10rpx; height:10rpx; border-radius:50%; background:#9ab59d; }
</style>
