<template>
  <view class="page">
    <text class="eyebrow">YANGZHI SPACE / PROFILE</text>
    <text class="title">我的空间</text>
    <text class="subtitle">记录点菜人，按选中的菜单整理采购清单。</text>

    <view class="profile-card">
      <view class="profile-top">
        <view class="avatar">{{ savedNickname ? savedNickname.slice(0, 1) : '我' }}</view>
        <view><text class="profile-name">{{ savedNickname || '未设置昵称' }}</text><text class="profile-detail">{{ identityLabel }}</text></view>
      </view>
      <button v-if="cloudMode && !cloudSignedIn" class="save" :disabled="loading" @tap="refreshCloud">{{ loading ? '正在连接…' : '微信登录' }}</button>
      <view v-if="!cloudMode || cloudSignedIn">
        <text class="label">{{ cloudMode ? '点菜昵称（可选修改）' : '点菜昵称' }}</text>
        <input v-model="draft" class="nickname-input" maxlength="20" placeholder="例如：重阳、小魏" placeholder-class="placeholder" confirm-type="done" @confirm="saveProfile" />
        <button class="save" @tap="saveProfile" :disabled="saving">{{ saving ? '保存中…' : '保存昵称' }}</button>
        <button class="return-menu" @tap="goMenu">前往点菜助手 →</button>
      </view>
      <text class="note">{{ cloudMode ? '首次登录自动生成昵称，可随时修改；订单仅当前微信用户可读写。' : '当前为本地体验模式；微信云开发配置后可启用登录与云端记录。' }}</text>
      <text v-if="cloudError" class="warning">{{ cloudError }}</text>
    </view>
    <view class="history-title"><text>点菜记录</text><text class="history-count">{{ orders.length }} 笔</text></view>
    <view v-if="!orders.length" class="empty"><text class="empty-symbol">◎</text><text class="empty-title">还没有点菜记录</text><text class="empty-note">确认菜单后，可在这里选择记录生成采购清单。</text></view>
    <view v-if="orders.length" class="purchase-panel">
      <view class="purchase-head"><view><text class="purchase-title">食材采购清单</text><text class="note">选中同一餐的记录，自动合并相同食材和单位。</text></view><text class="purchase-count">{{ selectedOrders.length }} 笔</text></view>
      <view class="select-actions"><text @tap="selectAll">全选</text><text @tap="selectedIds = []">清空</text></view>
      <view v-if="!selectedOrders.length" class="note">请先勾选要采购的点菜记录。</view>
      <view v-for="ingredient in purchase.ingredients" :key="ingredient.name + '|' + ingredient.unit" class="ingredient"><text>{{ ingredient.name }}</text><text>{{ ingredient.quantity }} {{ ingredient.unit }}</text></view>
      <view v-if="purchase.missing.length" class="warning">待补充食材：{{ purchase.missing.join('、') }}。旧记录或未填写配料的菜品请人工确认。</view>
      <text v-if="purchase.ingredients.length" class="note">菜单预设用量为每份参考值，可结合实际人数调整；调料按需采购。</text>
      <button class="return-menu" :disabled="!selectedOrders.length" @tap="copyList">复制采购清单</button>
    </view>
    <view v-for="order in orders" :key="order.id" class="order-card" @tap="toggleOrder(order.id)">
      <view class="order-top"><view class="order-details"><view :class="['check', { checked: selectedIds.includes(order.id) }]">{{ selectedIds.includes(order.id) ? '✓' : '' }}</view><view><text class="order-name">{{ order.nickname }}</text><text class="order-time">{{ formatDate(order.createdAt) }}</text></view></view><text class="amount">{{ countItems(order.items) }} 份</text></view>
      <view v-for="item in order.items" :key="item.id" class="order-item"><text>{{ item.name }}</text><text>× {{ item.quantity }}</text></view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { onShow, onHide } from '@dcloudio/uni-app';
import { aggregateIngredients, type OrderItem } from '../../data/recipes';
import { isCloudConfigured, signIn, saveCloudProfile, listCloudOrders } from '../../services/cloud';
interface Order { id:string; nickname:string; createdAt:string; items:OrderItem[] }
const cloudMode = isCloudConfigured();
const cloudSignedIn = ref(false);
const cloudError = ref('');
const loading = ref(false);
const saving = ref(false);
const savedNickname = ref('');
const draft = ref('');
const orders = ref<Order[]>([]);
const selectedIds = ref<string[]>([]);
let requestVersion = 0;
const selectedOrders = computed(() => orders.value.filter(order => selectedIds.value.includes(order.id)));
const purchase = computed(() => aggregateIngredients(selectedOrders.value.flatMap(o => o.items)));
const identityLabel = computed(() => cloudMode ? cloudSignedIn.value ? '微信登录 · 云端身份' : '尚未连接微信身份' : '当前设备 · 本地身份');
function setOrders(value: unknown) {
  orders.value = Array.isArray(value) ? value.filter((o): o is Order => !!o && typeof o.id === 'string' && typeof o.nickname === 'string' && Array.isArray(o.items)).sort((a: Order,b: Order) => String(b.createdAt).localeCompare(String(a.createdAt))) : [];
  // Default to the latest order, not all historical meals.
  selectedIds.value = orders.value.length ? [orders.value[0].id] : [];
}
async function refreshCloud() {
  const version = ++requestVersion;
  loading.value = true;
  cloudError.value = '';
  cloudSignedIn.value = false;
  savedNickname.value = '';
  draft.value = '';
  setOrders([]);
  try {
    const profile = await signIn();
    const data = await listCloudOrders();
    if (version !== requestVersion) return;
    savedNickname.value = profile.nickname || '';
    draft.value = savedNickname.value;
    cloudSignedIn.value = true;
    setOrders(data);
  } catch {
    if (version === requestVersion) cloudError.value = '云端连接失败，请检查云开发环境及网络后重试。';
  } finally { if (version === requestVersion) loading.value = false; }
}
onShow(() => {
  if (cloudMode) { void refreshCloud(); return; }
  try {
    const profile = uni.getStorageSync('yangzhi.profile');
    savedNickname.value = typeof profile?.nickname === 'string' ? profile.nickname : '';
    draft.value = savedNickname.value;
    setOrders(uni.getStorageSync('yangzhi.orders'));
  } catch { setOrders([]); }
});
onHide(() => { ++requestVersion; loading.value = false; saving.value = false; });
async function saveProfile() {
  if (saving.value) return;
  const name = draft.value.trim().slice(0,20);
  if (!name) { uni.showToast({ title:'请输入昵称', icon:'none' }); return; }
  const version = requestVersion;
  saving.value = true;
  try {
    if (cloudMode) await saveCloudProfile(name);
    else uni.setStorageSync('yangzhi.profile',{ nickname:name });
    if (version !== requestVersion) return;
    savedNickname.value = name;
    draft.value = name;
    uni.showToast({ title:'昵称已保存', icon:'success' });
  } catch { uni.showToast({ title:'保存失败，请重试', icon:'none' }); }
  finally { if (version === requestVersion) saving.value = false; }
}
function goMenu() { uni.navigateTo({ url:'/pages/menu/index' }); }
function toggleOrder(id: string) { selectedIds.value = selectedIds.value.includes(id) ? selectedIds.value.filter(v => v !== id) : [...selectedIds.value,id]; }
function selectAll() { selectedIds.value = orders.value.map(o => o.id); }
function countItems(items:OrderItem[]) { return items.reduce((sum,item) => sum + (Number.isFinite(item.quantity) ? item.quantity : 0), 0); }
function copyList() {
  if (!selectedOrders.value.length) return;
  const lines = ['食材采购清单（参考用量）', ...purchase.value.ingredients.map(i => i.name + ' ' + i.quantity + ' ' + i.unit)];
  if (purchase.value.missing.length) lines.push('待补充食材：' + purchase.value.missing.join('、'));
  uni.setClipboardData({ data: lines.join('\n') });
}
function formatDate(value:string) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  const p = (n:number) => String(n).padStart(2,'0');
  return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())+' '+p(d.getHours())+':'+p(d.getMinutes());
}
</script>
<style scoped lang="scss">
.page{min-height:100vh;box-sizing:border-box;background:#f6f7f3;padding:44rpx 32rpx;color:#182d27}
.eyebrow,.title,.subtitle,.profile-name,.profile-detail,.label,.note,.empty-symbol,.empty-title,.empty-note,.order-name,.order-time,.purchase-title,.warning{display:block}
.eyebrow{font-size:19rpx;letter-spacing:3rpx;color:#5e796b;font-weight:600}
.title{font-size:52rpx;font-weight:750;margin:12rpx 0 8rpx}
.subtitle{font-size:25rpx;color:#697d70;margin-bottom:35rpx}
.profile-card,.purchase-panel{background:#fff;border:1rpx solid #e8ece4;border-radius:32rpx;padding:30rpx}
.profile-top{display:flex;align-items:center;gap:22rpx;margin-bottom:35rpx}
.avatar{width:96rpx;height:96rpx;border-radius:50%;background:#e1ebe1;color:#34694f;display:flex;align-items:center;justify-content:center;font-size:39rpx;font-weight:700}
.profile-name{font-size:32rpx;font-weight:700}.profile-detail{color:#7c877e;font-size:23rpx;margin-top:5rpx}
.label{font-size:25rpx;font-weight:600;margin-bottom:12rpx}
.nickname-input{box-sizing:border-box;background:#f5f7f3;border:1rpx solid #dce5d9;border-radius:19rpx;padding:0 24rpx;height:88rpx;font-size:28rpx}
.placeholder{color:#9aa59b}
.save,.return-menu{border-radius:19rpx;font-weight:600;font-size:28rpx;margin-top:22rpx;line-height:1.45;padding:23rpx 16rpx}
.save{color:#fff;background:#244e3e}.return-menu{color:#34694f;background:#e6f0e4}
.save::after,.return-menu::after{border:0}
.note{font-size:22rpx;line-height:1.6;color:#6d7c70;margin-top:14rpx}
.warning{font-size:23rpx;line-height:1.6;color:#9a601f;background:#f7efdf;padding:18rpx;border-radius:12rpx;margin-top:15rpx}
.history-title{display:flex;justify-content:space-between;align-items:center;font-size:32rpx;font-weight:700;margin:40rpx 0 20rpx}
.history-count{color:#6b7d6e;font-size:24rpx;font-weight:400}
.empty{padding:55rpx 18rpx;background:#fff;border:1rpx dashed #cfdace;border-radius:26rpx;text-align:center}
.empty-symbol{color:#6a9779;font-size:50rpx}.empty-title{font-weight:600;font-size:29rpx;margin:10rpx 0}.empty-note{color:#7c877e;font-size:23rpx}
.purchase-panel{margin-bottom:18rpx}
.purchase-head{display:flex;justify-content:space-between;gap:24rpx}
.purchase-title{font-size:31rpx;font-weight:700}.purchase-count{background:#e1f0e2;color:#244e3e;border-radius:999rpx;padding:8rpx 16rpx;white-space:nowrap;align-self:flex-start;font-size:22rpx}
.select-actions{display:flex;gap:30rpx;justify-content:flex-end;color:#34694f;font-size:24rpx;margin:20rpx 0}
.ingredient{display:flex;justify-content:space-between;gap:20rpx;padding:12rpx 0;border-bottom:1rpx solid #edf0e8;font-size:26rpx}
.order-card{background:#fff;border:1rpx solid #e8ece4;border-radius:25rpx;padding:26rpx;margin-bottom:18rpx}
.order-top,.order-details{display:flex;align-items:center;gap:16rpx}.order-top{justify-content:space-between;padding-bottom:16rpx;border-bottom:1rpx solid #e8ece4;margin-bottom:11rpx}
.check{width:38rpx;height:38rpx;box-sizing:border-box;border-radius:10rpx;border:2rpx solid #b8c9bb;display:flex;justify-content:center;align-items:center;font-size:26rpx;font-weight:700;flex:none}.check.checked{background:#244e3e;color:#fff;border-color:#244e3e}
.order-name{font-weight:700;font-size:29rpx}.order-time{font-size:21rpx;color:#7c877e;margin-top:4rpx}.amount{font-weight:700;color:#244e3e;font-size:27rpx}
.order-item{display:flex;justify-content:space-between;gap:15rpx;color:#566b5b;font-size:25rpx;margin-top:10rpx}
</style>
