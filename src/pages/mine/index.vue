<template>
  <view class="page">
    <text class="eyebrow">YANGZHI SPACE / PROFILE</text>
    <text class="title">我的空间</text>
    <text class="subtitle">设置昵称，点菜记录就能区分是谁下单。</text>

    <view class="profile-card">
      <view class="profile-top">
        <view class="avatar">{{ savedNickname ? savedNickname.slice(0, 1) : '我' }}</view>
        <view><text class="profile-name">{{ savedNickname || '未设置昵称' }}</text><text class="profile-detail">当前设备 · 本地身份</text></view>
      </view>
      <text class="label">点菜昵称</text>
      <input v-model="draft" class="nickname-input" maxlength="20" placeholder="例如：重阳、小魏" placeholder-class="placeholder" confirm-type="done" @confirm="saveProfile" />
      <button class="save" @tap="saveProfile">保存昵称</button>
      <button class="return-menu" @tap="goMenu">前往点菜助手 →</button>
      <text class="note">昵称用于区分本机点菜记录，不代表微信登录。暂不支持跨设备共享订单。</text>
    </view>
    <view class="history-title"><text>点菜记录</text><text class="history-count">{{ orders.length }} 笔</text></view>
    <view v-if="!orders.length" class="empty"><text class="empty-symbol">◎</text><text class="empty-title">还没有点菜记录</text><text class="empty-note">确认菜单后，记录会保存在这台设备。</text></view>
    <view v-for="order in orders" :key="order.id" class="order-card">
      <view class="order-top"><view><text class="order-name">{{ order.nickname }}</text><text class="order-time">{{ formatDate(order.createdAt) }}</text></view><text class="amount">¥{{ (order.totalFen / 100).toFixed(2) }}</text></view>
      <view v-for="item in order.items" :key="item.id" class="order-item"><text>{{ item.name }}</text><text>× {{ item.quantity }}</text></view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { onShow } from '@dcloudio/uni-app';
interface OrderItem { id:string; name:string; priceFen:number; quantity:number }
interface Order { id:string; nickname:string; createdAt:string; totalFen:number; items:OrderItem[] }
const savedNickname = ref('');
const draft = ref('');
const orders = ref<Order[]>([]);
onShow(() => {
  const profile = uni.getStorageSync('yangzhi.profile');
  savedNickname.value = typeof profile?.nickname === 'string' ? profile.nickname : '';
  draft.value = savedNickname.value;
  const data = uni.getStorageSync('yangzhi.orders');
  orders.value = Array.isArray(data) ? data.filter((order: Order) => !!order && Array.isArray(order.items) && typeof order.totalFen === 'number').sort((a: Order,b: Order) => String(b.createdAt).localeCompare(String(a.createdAt))) : [];
});
function saveProfile() {
  const name = draft.value.trim().slice(0,20);
  if (!name) { uni.showToast({ title:'请输入昵称', icon:'none' }); return; }
  try {
    uni.setStorageSync('yangzhi.profile',{ nickname:name });
    savedNickname.value = name;
    draft.value = name;
    uni.showToast({ title:'昵称已保存', icon:'success' });
  } catch { uni.showToast({ title:'保存失败，请重试', icon:'none' }); }
}
function goMenu() { uni.navigateTo({ url:'/pages/menu/index' }); }
function formatDate(value:string) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  const p = (n:number) => String(n).padStart(2,'0');
  return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())+' '+p(d.getHours())+':'+p(d.getMinutes());
}
</script>
<style scoped lang="scss">
.page{min-height:100vh;box-sizing:border-box;background:#f6f7f3;padding:44rpx 32rpx;color:#182d27}
.eyebrow,.title,.subtitle,.profile-name,.profile-detail,.label,.note,.empty-symbol,.empty-title,.empty-note,.order-name,.order-time{display:block}
.eyebrow{font-size:19rpx;letter-spacing:3rpx;color:#5e796b;font-weight:600}
.title{font-size:52rpx;font-weight:750;margin:12rpx 0 8rpx}
.subtitle{font-size:25rpx;color:#697d70;margin-bottom:35rpx}
.profile-card{background:#fff;border:1rpx solid #e8ece4;border-radius:32rpx;padding:32rpx}
.profile-top{display:flex;align-items:center;gap:22rpx;margin-bottom:35rpx}
.avatar{width:96rpx;height:96rpx;border-radius:50%;background:#e1ebe1;color:#34694f;display:flex;align-items:center;justify-content:center;font-size:39rpx;font-weight:700}
.profile-name{font-size:32rpx;font-weight:700}.profile-detail{color:#7c877e;font-size:23rpx;margin-top:5rpx}
.label{font-size:25rpx;font-weight:600;margin-bottom:12rpx}
.nickname-input{box-sizing:border-box;background:#f5f7f3;border:1rpx solid #dce5d9;border-radius:19rpx;padding:0 24rpx;height:88rpx;font-size:28rpx}
.placeholder{color:#9aa59b}
.save,.return-menu{border-radius:19rpx;font-weight:600;font-size:28rpx;margin-top:22rpx;line-height:1.45;padding:23rpx 16rpx}
.save{color:#fff;background:#244e3e}.return-menu{color:#34694f;background:#e6f0e4}
.save::after,.return-menu::after{border:0}
.note{font-size:22rpx;line-height:1.6;color:#7b897d;margin-top:19rpx}
.history-title{display:flex;justify-content:space-between;align-items:center;font-size:32rpx;font-weight:700;margin:40rpx 0 20rpx}
.history-count{color:#6b7d6e;font-size:24rpx;font-weight:400}
.empty{padding:55rpx 18rpx;background:#fff;border:1rpx dashed #cfdace;border-radius:26rpx;text-align:center}
.empty-symbol{color:#6a9779;font-size:50rpx}.empty-title{font-weight:600;font-size:29rpx;margin:10rpx 0}.empty-note{color:#7c877e;font-size:23rpx}
.order-card{background:#fff;border:1rpx solid #e8ece4;border-radius:25rpx;padding:26rpx;margin-bottom:18rpx}
.order-top{display:flex;align-items:center;justify-content:space-between;padding-bottom:16rpx;border-bottom:1rpx solid #e8ece4;margin-bottom:11rpx}
.order-name{font-weight:700;font-size:29rpx}.order-time{font-size:21rpx;color:#7c877e;margin-top:4rpx}.amount{font-weight:700;color:#244e3e;font-size:34rpx}
.order-item{display:flex;justify-content:space-between;gap:15rpx;color:#566b5b;font-size:25rpx;margin-top:10rpx}
</style>
