<template>
  <view class="menu-page">
    <view class="headline">
      <view class="headline-main">
        <text class="eyebrow">美食 · 生活工具</text>
        <text class="heading">好好吃饭</text>
        <text class="subtitle">把想吃的都放进今日的菜单里。</text>
      </view>
      <view class="headline-mark"><text>🍴</text></view>
    </view>

    <view class="hero">
      <view class="hero-copy">
        <text class="hero-kicker">TODAY'S MENU</text>
        <text class="hero-title">今天吃点什么？</text>
        <text class="hero-description">自由搭配，生成你的用餐清单。</text>
      </view>
      <view class="hero-art">
        <view class="plate"><text>🍲</text></view>
        <view class="plate-leaf leaf-one"></view>
        <view class="plate-leaf leaf-two"></view>
      </view>
    </view>

    <view class="diner-card">
      <view class="diner-copy">
        <text class="diner-label">当前点菜人</text>
        <text class="diner-name">{{ nickname || '还未设置昵称' }}</text>
      </view>
      <button class="profile-button" @tap="openProfile">{{ nickname ? '切换 / 编辑身份' : '前往设置昵称' }} ›</button>
    </view>

    <view class="menu-heading">
      <text class="section-title">挑选美食</text>
      <text class="section-count">{{ visibleDishes.length }} 道菜品</text>
    </view>
    <scroll-view class="categories" scroll-x :show-scrollbar="false">
      <view class="category-row">
        <button
          v-for="category in categories"
          :key="category.id"
          class="category"
          :class="{ 'category-active': activeCategory === category.id }"
          @tap="activeCategory = category.id"
        >{{ category.label }}</button>
      </view>
    </scroll-view>

    <view class="dish-list">
      <view v-for="dish in visibleDishes" :key="dish.id" class="dish">
        <view class="dish-art" :style="{ backgroundColor: dish.tint }">
          <text class="dish-emoji">{{ dish.emoji }}</text>
          <text v-if="dish.recommended" class="recommend-tag">推荐</text>
        </view>
        <view class="dish-content">
          <text class="dish-name">{{ dish.name }}</text>
          <text class="dish-description">{{ dish.description }}</text>
          <view class="dish-bottom">
            <view class="dish-price"><text class="currency">¥</text><text>{{ formatMoney(dish.price) }}</text></view>
            <view class="quantity-control">
              <template v-if="quantity(dish.id) > 0">
                <button class="quantity-button minus" @tap="changeQuantity(dish.id, -1)">−</button>
                <text class="quantity-text">{{ quantity(dish.id) }}</text>
              </template>
              <button class="quantity-button plus" @tap="changeQuantity(dish.id, 1)">+</button>
            </view>
          </view>
        </view>
      </view>
    </view>

    <view class="notes">
      <text class="notes-title">用餐小提示</text>
      <text>以上为示例菜品与价格，确认后仅保存在本机，不会产生真实订单或费用，也不会跨设备同步。</text>
    </view>

    <view class="cart-dock">
      <view class="cart-top">
        <view class="cart-summary">
          <text class="cart-label">已选菜单 · {{ totalCount }} 份</text>
          <view class="cart-price"><text class="cart-currency">¥</text>{{ formatMoney(totalPrice) }}</view>
        </view>
        <button v-if="totalCount > 0" class="clear-button" @tap="clearMenu">清空</button>
        <button class="confirm-button" :disabled="totalCount === 0" @tap="confirmMenu">确认菜单 <text class="confirm-arrow">›</text></button>
      </view>
      <text v-if="totalCount === 0" class="cart-hint">先从喜欢的菜品开始添加吧</text>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { onShow } from '@dcloudio/uni-app';

type Category = 'all' | 'hot' | 'staple' | 'drink';

interface Dish {
  id: string;
  category: Exclude<Category, 'all'>;
  name: string;
  description: string;
  price: number;
  emoji: string;
  tint: string;
  recommended?: boolean;
}

const categories: { id: Category; label: string }[] = [
  { id: 'all', label: '全部' },
  { id: 'hot', label: '家常热菜' },
  { id: 'staple', label: '主食' },
  { id: 'drink', label: '清爽饮品' }
];

const dishes: Dish[] = [
  { id: 'tomato-egg', category: 'hot', name: '番茄炒蛋', description: '酸甜鲜嫩 · 经典家常', price: 1600, emoji: '🍅', tint: '#fae8df', recommended: true },
  { id: 'braised-pork', category: 'hot', name: '红烧肉', description: '软糯入味 · 浓香下饭', price: 3200, emoji: '🍖', tint: '#f4e6d4', recommended: true },
  { id: 'greens', category: 'hot', name: '清炒时蔬', description: '清脆爽口 · 营养均衡', price: 1200, emoji: '🥬', tint: '#e5edda' },
  { id: 'rice', category: 'staple', name: '香米饭', description: '粒粒饱满 · 热乎刚出锅', price: 300, emoji: '🍚', tint: '#f3eee2' },
  { id: 'noodles', category: 'staple', name: '葱油拌面', description: '葱香扑鼻 · 简单满足', price: 1500, emoji: '🍜', tint: '#f8ead0' },
  { id: 'lemon-tea', category: 'drink', name: '鲜柠檬茶', description: '清新解腻 · 酸甜适宜', price: 1000, emoji: '🍋', tint: '#f5eed0' },
  { id: 'soy-milk', category: 'drink', name: '原味豆浆', description: '细滑香浓 · 暖胃日常', price: 600, emoji: '🥛', tint: '#eae9df' }
];

const activeCategory = ref<Category>('all');
const selections = ref<Record<string, number>>({});
const nickname = ref('');
const submitting = ref(false);

interface LocalOrder {
  id: string;
  nickname: string;
  createdAt: string;
  totalFen: number;
  items: { id: string; name: string; priceFen: number; quantity: number }[];
}

onShow(() => {
  try {
    const profile = uni.getStorageSync('yangzhi.profile');
    nickname.value = profile && typeof profile.nickname === 'string' ? profile.nickname.trim() : '';
    const draft = uni.getStorageSync('yangzhi.menuDraft');
    if (draft && typeof draft === 'object' && !Array.isArray(draft)) {
      const restored: Record<string, number> = {};
      for (const dish of dishes) {
        const value = draft[dish.id];
        if (Number.isInteger(value) && value > 0 && value <= 99) restored[dish.id] = value;
      }
      selections.value = restored;
      uni.removeStorageSync('yangzhi.menuDraft');
    }
  } catch {
    nickname.value = '';
  }
});


const visibleDishes = computed(() =>
  activeCategory.value === 'all'
    ? dishes
    : dishes.filter(dish => dish.category === activeCategory.value)
);
const selectedDishes = computed(() =>
  dishes.filter(dish => quantity(dish.id) > 0)
);
const totalCount = computed(() =>
  selectedDishes.value.reduce((sum, dish) => sum + quantity(dish.id), 0)
);
const totalPrice = computed(() =>
  selectedDishes.value.reduce((sum, dish) => sum + dish.price * quantity(dish.id), 0)
);

function quantity(id: string): number {
  return selections.value[id] || 0;
}

function changeQuantity(id: string, delta: number) {
  const count = Math.max(0, Math.min(99, quantity(id) + delta));
  selections.value = { ...selections.value, [id]: count };
}

function formatMoney(cents: number): string {
  return (cents / 100).toFixed(2);
}

function clearMenu() {
  uni.showModal({
    title: '清空菜单？',
    content: '将移除所有已选菜品。',
    confirmColor: '#296548',
    success: result => {
      if (result.confirm) selections.value = {};
    }
  });
}

function openProfile() {
  try {
    uni.setStorageSync('yangzhi.menuDraft', selections.value);
  } catch {
    uni.showToast({ title: '未能保存当前菜单', icon: 'none' });
    return;
  }
  uni.switchTab({ url: '/pages/mine/index' });
}

function confirmMenu() {
  if (!totalCount.value || submitting.value) return;
  if (!nickname.value) {
    uni.showToast({ title: '请先设置点菜人昵称', icon: 'none' });
    openProfile();
    return;
  }
  const items = selectedDishes.value.map(dish => ({
    id: dish.id,
    name: dish.name,
    priceFen: dish.price,
    quantity: quantity(dish.id)
  }));
  const totalFen = totalPrice.value;
  const diner = nickname.value;
  const summary = items.map(dish => `${dish.name} × ${dish.quantity}`).join('\n');
  submitting.value = true;
  uni.showModal({
    title: '确认用餐菜单',
    content: `点菜人：${diner}\n${summary}\n合计 ¥${formatMoney(totalFen)}\n仅保存到本机，不会付款。`,
    confirmText: '确认',
    confirmColor: '#296548',
    success: result => {
      if (!result.confirm) return;
      const order: LocalOrder = {
        id: `menu-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        nickname: diner,
        createdAt: new Date().toISOString(),
        totalFen,
        items
      };
      try {
        const stored = uni.getStorageSync('yangzhi.orders');
        const previous = Array.isArray(stored) ? stored : [];
        uni.setStorageSync('yangzhi.orders', [order, ...previous]);
        selections.value = {};
        uni.showToast({ title: '菜单已保存', icon: 'success' });
      } catch {
        uni.showToast({ title: '保存失败，请重试', icon: 'none' });
      }
    },
    complete: () => { submitting.value = false; }
  });
}
</script>

<style lang="scss" scoped>
.menu-page {
  min-height: 100vh;
  box-sizing: border-box;
  padding: 36rpx 32rpx calc(240rpx + env(safe-area-inset-bottom));
  color: #213a2b;
  background: #f7f7ef;
}
.headline {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 30rpx;
}
.headline-main { min-width: 0; }
.eyebrow, .heading, .subtitle { display: block; }
.eyebrow {
  font-size: 22rpx;
  color: #6d806b;
  font-weight: 600;
  letter-spacing: 2rpx;
}
.heading { margin-top: 8rpx; font-size: 54rpx; font-weight: 700; line-height: 1.15; }
.subtitle { margin-top: 13rpx; font-size: 26rpx; color: #7b8575; }
.headline-mark {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 84rpx;
  height: 84rpx;
  border-radius: 28rpx;
  background: #e4ebdc;
  flex-shrink: 0;
  margin-left: 16rpx;
  font-size: 42rpx;
}
.hero {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 32rpx 28rpx;
  border-radius: 32rpx;
  background: linear-gradient(120deg, #234c38 0%, #397254 100%);
  box-shadow: 0 16rpx 36rpx rgba(36, 78, 56, 0.17);
  margin-bottom: 22rpx;
  overflow: hidden;
}
.hero-copy { flex: 1; min-width: 0; position: relative; z-index: 1; }
.hero-kicker, .hero-title, .hero-description { display: block; }
.hero-kicker { color: #b6d49e; font-size: 20rpx; letter-spacing: 2rpx; font-weight: 600; }
.hero-title { margin-top: 13rpx; color: #fffdf3; font-size: 36rpx; font-weight: 700; }
.hero-description { margin-top: 12rpx; font-size: 23rpx; color: #dbe8d7; }
.hero-art {
  width: 156rpx;
  height: 156rpx;
  flex-shrink: 0;
  margin-left: 13rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
}
.plate {
  position: relative;
  width: 134rpx;
  height: 134rpx;
  border-radius: 50%;
  background: #faf3df;
  border: 9rpx solid #a6bf93;
  box-shadow: 0 8rpx 20rpx rgba(16, 37, 26, 0.35);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 2;
  font-size: 76rpx;
}
.plate-leaf {
  position: absolute;
  height: 44rpx;
  width: 26rpx;
  background-color: #83a880;
  border-radius: 85% 10% 85% 10%;
  z-index: 3;
}
.leaf-one { right: 3rpx; top: 1rpx; transform: rotate(30deg); }
.leaf-two { right: -8rpx; top: 29rpx; transform: rotate(85deg); }
.diner-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18rpx;
  background: #eef2e9;
  border-radius: 24rpx;
  padding: 21rpx 24rpx;
  margin-bottom: 32rpx;
}
.diner-copy { min-width: 0; flex: 1; }
.diner-label, .diner-name { display: block; }
.diner-label { font-size: 22rpx; color: #74856e; }
.diner-name {
  margin-top: 4rpx;
  color: #355b40;
  font-size: 28rpx;
  font-weight: 600;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.profile-button {
  flex-shrink: 0;
  margin: 0;
  padding: 0 4rpx;
  line-height: 58rpx;
  color: #527d59;
  font-size: 23rpx;
  background: transparent;
}
.profile-button::after { border: none; }
.menu-heading {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-bottom: 22rpx;
}
.section-title { font-size: 34rpx; color: #263c2e; font-weight: 700; }
.section-count { color: #879286; font-size: 23rpx; }
.categories { white-space: nowrap; width: 100%; margin-bottom: 28rpx; }
.category-row { display: inline-flex; align-items: center; gap: 12rpx; }
.category {
  font-size: 24rpx;
  font-weight: 500;
  height: 66rpx;
  line-height: 66rpx;
  padding: 0 27rpx;
  margin: 0;
  border-radius: 40rpx;
  color: #65806b;
  background: #e8ece3;
  border: none;
}
.category-active { background: #296548; color: #ffffff; }
.category::after, .quantity-button::after, .clear-button::after, .confirm-button::after { border: none; }
.dish-list { display: flex; flex-direction: column; gap: 19rpx; }
.dish {
  display: flex;
  align-items: center;
  padding: 21rpx;
  background: #fff;
  border-radius: 26rpx;
  border: 1rpx solid #eceee5;
}
.dish-art {
  width: 152rpx;
  height: 152rpx;
  border-radius: 20rpx;
  flex-shrink: 0;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}
.dish-emoji { font-size: 76rpx; }
.recommend-tag {
  position: absolute;
  left: 0;
  top: 0;
  font-size: 18rpx;
  background: #d5a35a;
  color: #fff;
  border-radius: 0 0 14rpx 0;
  padding: 3rpx 13rpx;
}
.dish-content { flex: 1; min-width: 0; margin-left: 23rpx; }
.dish-name { display: block; font-size: 31rpx; font-weight: 650; line-height: 1.4; color: #283b30; }
.dish-description { display: block; font-size: 23rpx; color: #90978c; margin-top: 7rpx; }
.dish-bottom {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 59rpx;
  margin-top: 19rpx;
}
.dish-price { color: #276647; font-weight: 700; font-size: 31rpx; display: flex; align-items: baseline; }
.currency { font-size: 22rpx; margin-right: 4rpx; }
.quantity-control { display: flex; align-items: center; }
.quantity-button {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 55rpx;
  height: 55rpx;
  padding: 0;
  margin: 0;
  border-radius: 50%;
  font-size: 44rpx;
  font-weight: 400;
  line-height: 1;
}
.plus { color: #fff; background: #296548; }
.minus { color: #296548; border: 2rpx solid #d5e1d5; background: #fff; }
.quantity-text { min-width: 50rpx; text-align: center; color: #395442; font-size: 25rpx; font-weight: 600; }
.notes {
  padding: 26rpx 20rpx;
  color: #7c887b;
  font-size: 23rpx;
  line-height: 1.65;
}
.notes-title { display: block; font-weight: 600; color: #5b715e; margin-bottom: 3rpx; }
.cart-dock {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  box-sizing: border-box;
  z-index: 5;
  padding: 23rpx 30rpx calc(20rpx + env(safe-area-inset-bottom));
  background: #fffefb;
  border-top: 1rpx solid #eeeede;
  box-shadow: 0 -8rpx 32rpx rgba(33, 58, 43, 0.07);
}
.cart-top { display: flex; align-items: center; gap: 15rpx; }
.cart-summary { flex: 1; min-width: 0; }
.cart-label { font-size: 23rpx; color: #849180; }
.cart-price { font-size: 43rpx; font-weight: 700; line-height: 1.1; color: #244c38; margin-top: 5rpx; }
.cart-currency { font-size: 25rpx; margin-right: 3rpx; }
.clear-button {
  margin: 0;
  padding: 0 10rpx;
  font-size: 24rpx;
  line-height: 70rpx;
  color: #7e8a78;
  background: transparent;
}
.confirm-button {
  flex-shrink: 0;
  margin: 0;
  padding: 0 32rpx;
  line-height: 85rpx;
  border-radius: 25rpx;
  font-size: 28rpx;
  font-weight: 600;
  color: #ffffff;
  background: #296548;
}
.confirm-button[disabled] { color: #9ba99c; background: #e1e8df; }
.confirm-arrow { margin-left: 12rpx; font-size: 35rpx; }
.cart-hint { display: block; margin-top: 8rpx; font-size: 20rpx; color: #9ba59a; }
</style>
