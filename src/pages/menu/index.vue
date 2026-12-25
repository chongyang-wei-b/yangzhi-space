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
        <text class="diner-label">当前点菜人 · {{ cloudEnabled ? '云端账号' : '本机昵称' }}</text>
        <text class="diner-name">{{ identityLoading ? '正在登录…' : nickname || (identityError ? '登录失败，未识别身份' : '还未设置昵称') }}</text>
        <text v-if="identityError" class="identity-error">云端暂不可用，请到「我的」重试登录。</text>
      </view>
      <button class="profile-button" @tap="openProfile">{{ nickname ? '切换 / 编辑身份' : '前往设置昵称' }} ›</button>
    </view>

    <view class="menu-heading">
      <text class="section-title">挑选美食</text>
      <text class="section-count">{{ visibleDishes.length }} 道菜品</text>
    </view>
    <view class="custom-card">
      <button class="custom-toggle" @tap="showCustom = !showCustom">
        <view class="custom-toggle-icon">＋</view>
        <view class="custom-copy">
          <text class="custom-title">自定义菜品</text>
          <text class="custom-caption">想吃的没有？添加自己的菜谱</text>
        </view>
        <text class="custom-arrow">{{ showCustom ? '收起' : '添加 ›' }}</text>
      </button>
      <view v-if="showCustom" class="custom-form">
        <text class="field-label">菜品名称</text>
        <input class="form-input" v-model="customName" maxlength="40" placeholder="例如：妈妈做的红烧鱼" />
        <text class="form-help">食材与调味料（每份用量，可选）</text>
        <view class="ingredient-form-row" v-for="(row, index) in customIngredients" :key="index">
          <input class="form-input ingredient-name" v-model="row.name" maxlength="40" placeholder="食材 / 调料" />
          <input class="form-input ingredient-amount" v-model="row.amount" type="digit" maxlength="12" placeholder="用量" />
          <input class="form-input ingredient-unit" v-model="row.unit" maxlength="12" placeholder="单位" />
          <button class="remove-ingredient" @tap="removeIngredientRow(index)">−</button>
        </view>
        <button class="outline-button" @tap="addIngredientRow">＋ 添加食材或调料</button>
        <text class="form-help">例：青菜 200 克。若不知道食材，可以留空，采购清单会提示补充。</text>
        <button class="save-custom" @tap="saveCustomDish">添加到菜单</button>
      </view>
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
      <text v-if="visibleDishes.length === 0" class="dish-empty">还没有自定义菜品，点击上方添加吧。</text>
      <view v-for="dish in visibleDishes" :key="dish.id" class="dish">
        <view class="dish-art" :style="{ backgroundColor: dish.tint }">
          <text class="dish-emoji">{{ dish.emoji }}</text>
          <text v-if="dish.recommended" class="recommend-tag">推荐</text>
        </view>
        <view class="dish-content">
          <text class="dish-name">{{ dish.name }}</text>
          <text class="dish-description">{{ dish.description }}</text>
          <view class="dish-bottom">
            <text class="dish-recipe" :class="{ 'recipe-missing': !dish.ingredients.length }">{{ dish.ingredients.length ? (dish.custom ? '已填食材' : '参考食材') + ' · ' + dish.ingredients.length + ' 种' : '食材待补充' }}</text>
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

    <view v-if="totalCount > 0" class="shopping-card">
      <view class="shopping-heading">
        <view>
          <text class="shopping-title">食材采购清单</text>
          <text class="shopping-subtitle">按已选份数自动汇总，单位相同才合并</text>
        </view>
        <text class="shopping-count">{{ shoppingList.ingredients.length }} 项</text>
      </view>
      <view v-for="(ingredient, index) in shoppingList.ingredients" :key="index" class="shopping-row">
        <text class="shopping-name">{{ ingredient.name }}</text>
        <text class="shopping-quantity">{{ ingredient.quantity }} {{ ingredient.unit }}</text>
      </view>
      <text v-if="shoppingList.ingredients.length === 0" class="shopping-empty">暂无已填写的食材。</text>
      <view v-if="shoppingList.missing.length > 0" class="shopping-warning">
        <text class="warning-title">待补充食材</text>
        <text>{{ shoppingList.missing.join('、') }}（不计入清单，请按实际菜谱补充）</text>
      </view>
      <button class="copy-list" @tap="copyShoppingList">复制采购清单</button>
    </view>

    <view class="notes">
      <text class="notes-title">用餐小提示</text>
      <text>示例菜品的食材为每份参考估算，按实际菜谱调整；自定义菜品只使用你填写的食材。</text>
      <text class="mode-note">{{ cloudEnabled ? '确认的菜单同步到云端账号；自定义菜谱与未确认草稿保存在本机。' : '菜单确认后保存在本机，不会跨设备同步。' }}</text>
    </view>

    <view class="cart-dock">
      <view class="cart-top">
        <view class="cart-summary">
          <text class="cart-label">已选菜单</text>
          <view class="cart-quantity">{{ totalCount }}<text class="cart-unit"> 份 · {{ selectedDishes.length }} 道菜</text></view>
        </view>
        <button v-if="totalCount > 0" class="clear-button" @tap="clearMenu">清空</button>
        <button class="confirm-button" :disabled="totalCount === 0 || submitting || identityLoading" @tap="confirmMenu">{{ submitting ? '正在保存…' : '确认菜单' }} <text class="confirm-arrow">›</text></button>
      </view>
      <text v-if="totalCount === 0" class="cart-hint">先从喜欢的菜品开始添加吧</text>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import { aggregateIngredients, normalizeIngredient } from '../../data/recipes';
import type { Ingredient, OrderItem } from '../../data/recipes';
import { isCloudConfigured, signIn, saveCloudOrder } from '../../services/cloud';

type Category = 'all' | 'hot' | 'staple' | 'drink' | 'custom';

interface Dish {
  id: string;
  category: Exclude<Category, 'all'>;
  name: string;
  description: string;
  ingredients: Ingredient[];
  emoji: string;
  tint: string;
  recommended?: boolean;
  custom?: boolean;
}

interface IngredientFormRow {
  name: string;
  amount: string;
  unit: string;
}

interface LocalOrder {
  id: string;
  nickname: string;
  createdAt: string;
  items: OrderItem[];
}

const categories: { id: Category; label: string }[] = [
  { id: 'all', label: '全部' },
  { id: 'hot', label: '家常热菜' },
  { id: 'staple', label: '主食' },
  { id: 'drink', label: '清爽饮品' },
  { id: 'custom', label: '自定义' }
];

const builtInDishes: Dish[] = [
  {
    id: 'tomato-egg', category: 'hot', name: '番茄炒蛋', description: '酸甜鲜嫩 · 经典家常', emoji: '🍅', tint: '#fae8df', recommended: true,
    ingredients: [{ name: '番茄', quantity: 200, unit: '克' }, { name: '鸡蛋', quantity: 2, unit: '个' }, { name: '食用油', quantity: 10, unit: '毫升' }, { name: '盐', quantity: 2, unit: '克' }]
  },
  {
    id: 'braised-pork', category: 'hot', name: '红烧肉', description: '软糯入味 · 浓香下饭', emoji: '🍖', tint: '#f4e6d4', recommended: true,
    ingredients: [{ name: '五花肉', quantity: 250, unit: '克' }, { name: '生抽', quantity: 15, unit: '毫升' }, { name: '老抽', quantity: 5, unit: '毫升' }, { name: '冰糖', quantity: 10, unit: '克' }, { name: '生姜', quantity: 10, unit: '克' }]
  },
  {
    id: 'greens', category: 'hot', name: '清炒时蔬', description: '清脆爽口 · 营养均衡', emoji: '🥬', tint: '#e5edda',
    ingredients: [{ name: '青菜', quantity: 250, unit: '克' }, { name: '食用油', quantity: 10, unit: '毫升' }, { name: '盐', quantity: 2, unit: '克' }, { name: '大蒜', quantity: 2, unit: '瓣' }]
  },
  {
    id: 'rice', category: 'staple', name: '香米饭', description: '粒粒饱满 · 热乎刚出锅', emoji: '🍚', tint: '#f3eee2',
    ingredients: [{ name: '大米', quantity: 75, unit: '克' }]
  },
  {
    id: 'noodles', category: 'staple', name: '葱油拌面', description: '葱香扑鼻 · 简单满足', emoji: '🍜', tint: '#f8ead0',
    ingredients: [{ name: '面条', quantity: 120, unit: '克' }, { name: '小葱', quantity: 20, unit: '克' }, { name: '食用油', quantity: 15, unit: '毫升' }, { name: '生抽', quantity: 10, unit: '毫升' }]
  },
  {
    id: 'lemon-tea', category: 'drink', name: '鲜柠檬茶', description: '清新解腻 · 酸甜适宜', emoji: '🍋', tint: '#f5eed0',
    ingredients: [{ name: '柠檬', quantity: 2, unit: '片' }, { name: '红茶', quantity: 3, unit: '克' }, { name: '白糖', quantity: 10, unit: '克' }]
  },
  {
    id: 'soy-milk', category: 'drink', name: '原味豆浆', description: '细滑香浓 · 暖胃日常', emoji: '🥛', tint: '#eae9df',
    ingredients: [{ name: '黄豆', quantity: 30, unit: '克' }]
  }
];

const customDishes = ref<Dish[]>([]);
const showCustom = ref(false);
const customName = ref('');
const customIngredients = ref<IngredientFormRow[]>([]);
const activeCategory = ref<Category>('all');
const selections = ref<Record<string, number>>({});
const nickname = ref('');
const submitting = ref(false);
const cloudEnabled = ref(isCloudConfigured());
const identityLoading = ref(false);
const identityError = ref(false);
let pendingCloudOrder: LocalOrder | null = null;
let pendingSignature = '';

const dishes = computed(() => [...builtInDishes, ...customDishes.value]);
const visibleDishes = computed(() =>
  activeCategory.value === 'all'
    ? dishes.value
    : dishes.value.filter(dish => dish.category === activeCategory.value)
);
const selectedDishes = computed(() => dishes.value.filter(dish => quantity(dish.id) > 0));
const totalCount = computed(() => selectedDishes.value.reduce((sum, dish) => sum + quantity(dish.id), 0));
const orderItems = computed<OrderItem[]>(() => selectedDishes.value.map(dish => ({
  id: dish.id,
  name: dish.name,
  quantity: quantity(dish.id),
  ingredients: dish.ingredients.map(ingredient => ({ ...ingredient }))
})));
const shoppingList = computed(() => aggregateIngredients(orderItems.value));

onShow(async () => {
  cloudEnabled.value = isCloudConfigured();
  nickname.value = '';
  identityError.value = false;
  identityLoading.value = cloudEnabled.value;
  try {
    const storedDishes = uni.getStorageSync('yangzhi.customDishes');
    if (Array.isArray(storedDishes)) {
      customDishes.value = storedDishes.filter(dish =>
        dish && typeof dish.id === 'string' && dish.id.startsWith('custom-') &&
        typeof dish.name === 'string' && dish.name.trim()
      ).map(dish => ({
        id: dish.id,
        category: 'custom',
        name: dish.name.trim(),
        description: '我的菜谱 · 自定义菜品',
        emoji: '🍽️',
        tint: '#e5edda',
        custom: true,
        ingredients: Array.isArray(dish.ingredients)
          ? dish.ingredients.map(normalizeIngredient).filter((value: Ingredient | null): value is Ingredient => value !== null)
          : []
      }));
    }
    const draft = uni.getStorageSync('yangzhi.menuDraft');
    if (draft && typeof draft === 'object' && !Array.isArray(draft)) {
      const restored: Record<string, number> = {};
      for (const dish of dishes.value) {
        const value = draft[dish.id];
        if (Number.isInteger(value) && value > 0 && value <= 99) restored[dish.id] = value;
      }
      selections.value = restored;
      uni.removeStorageSync('yangzhi.menuDraft');
    }
  } catch {
    // The page still opens if local storage is unavailable.
  }
  try {
    if (cloudEnabled.value) {
      const profile = await signIn();
      nickname.value = profile && typeof profile.nickname === 'string' ? profile.nickname.trim() : '';
    } else {
      const profile = uni.getStorageSync('yangzhi.profile');
      nickname.value = profile && typeof profile.nickname === 'string' ? profile.nickname.trim() : '';
    }
  } catch {
    nickname.value = '';
    identityError.value = cloudEnabled.value;
  } finally {
    identityLoading.value = false;
  }
});

function quantity(id: string): number {
  return selections.value[id] || 0;
}

function changeQuantity(id: string, delta: number) {
  if (submitting.value) return;
  const count = Math.max(0, Math.min(99, quantity(id) + delta));
  if (count !== quantity(id)) {
    pendingCloudOrder = null;
    pendingSignature = '';
  }
  selections.value = { ...selections.value, [id]: count };
}

function addIngredientRow() {
  customIngredients.value.push({ name: '', amount: '', unit: '' });
}

function removeIngredientRow(index: number) {
  customIngredients.value.splice(index, 1);
}

function saveCustomDish() {
  if (submitting.value) return;
  const name = customName.value.trim();
  if (!name) {
    uni.showToast({ title: '请填写菜品名称', icon: 'none' });
    return;
  }
  const ingredients: Ingredient[] = [];
  for (const row of customIngredients.value) {
    if (!row.name.trim() && !String(row.amount).trim() && !row.unit.trim()) continue;
    const ingredient = normalizeIngredient({ name: row.name, quantity: Number(row.amount), unit: row.unit });
    if (!ingredient) {
      uni.showToast({ title: '请填写完整且大于零的食材用量', icon: 'none' });
      return;
    }
    ingredients.push(ingredient);
  }
  const dish: Dish = {
    id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    category: 'custom',
    name,
    description: '我的菜谱 · 自定义菜品',
    ingredients,
    emoji: '🍽️',
    tint: '#e5edda',
    custom: true
  };
  try {
    const next = [...customDishes.value, dish];
    uni.setStorageSync('yangzhi.customDishes', next);
    customDishes.value = next;
    changeQuantity(dish.id, 1);
    customName.value = '';
    customIngredients.value = [];
    showCustom.value = false;
    activeCategory.value = 'custom';
    uni.showToast({ title: '已添加并选中', icon: 'success' });
  } catch {
    uni.showToast({ title: '保存菜品失败，请重试', icon: 'none' });
  }
}

function copyShoppingList() {
  if (!totalCount.value) return;
  const lines = ['食材采购清单', ...shoppingList.value.ingredients.map(ingredient =>
    `${ingredient.name} ${ingredient.quantity} ${ingredient.unit}`
  )];
  if (shoppingList.value.missing.length) {
    lines.push(`待补充：${shoppingList.value.missing.join('、')}`);
  }
  lines.push('示例菜品为参考用量，请按实际菜谱调整。');
  uni.setClipboardData({ data: lines.join('\n') });
}

function clearMenu() {
  if (submitting.value) return;
  uni.showModal({
    title: '清空菜单？',
    content: '将移除所有已选菜品。',
    confirmColor: '#296548',
    success: result => {
      if (result.confirm) {
        selections.value = {};
        pendingCloudOrder = null;
        pendingSignature = '';
      }
    }
  });
}

function openProfile() {
  if (submitting.value) return;
  try {
    uni.setStorageSync('yangzhi.menuDraft', selections.value);
  } catch {
    uni.showToast({ title: '未能保存当前菜单', icon: 'none' });
    return;
  }
  uni.switchTab({ url: '/pages/mine/index' });
}

function confirmMenu() {
  if (!totalCount.value || submitting.value || identityLoading.value) return;
  if (!nickname.value) {
    uni.showToast({ title: identityError.value ? '请先重试云端登录' : '请先设置点菜人昵称', icon: 'none' });
    openProfile();
    return;
  }
  const items = orderItems.value;
  const diner = nickname.value;
  const summary = items.map(dish => `${dish.name} × ${dish.quantity}`).join('\n');
  const missing = shoppingList.value.missing.length ? '\n部分菜品待补充食材。' : '';
  submitting.value = true;
  uni.showModal({
    title: '确认用餐菜单',
    content: `点菜人：${diner}\n${summary}${missing}\n${cloudEnabled.value ? '菜单和食材清单将保存到云端账号。' : '菜单和食材清单仅保存在本机。'}`,
    confirmText: '确认',
    confirmColor: '#296548',
    success: async result => {
      if (!result.confirm) {
        submitting.value = false;
        return;
      }
      const signature = JSON.stringify({ diner, items });
      const useCloud = cloudEnabled.value;
      const order: LocalOrder = useCloud && pendingCloudOrder && pendingSignature === signature
        ? pendingCloudOrder
        : {
            id: `menu-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            nickname: diner,
            createdAt: new Date().toISOString(),
            items
          };
      try {
        if (useCloud) {
          pendingCloudOrder = order;
          pendingSignature = signature;
          await saveCloudOrder(order);
        } else {
          const stored = uni.getStorageSync('yangzhi.orders');
          const previous = Array.isArray(stored) ? stored : [];
          uni.setStorageSync('yangzhi.orders', [order, ...previous]);
        }
        selections.value = {};
        pendingCloudOrder = null;
        pendingSignature = '';
        uni.showToast({ title: '菜单已保存', icon: 'success' });
      } catch {
        uni.showToast({ title: useCloud ? '云端未确认保存，请重试' : '保存失败，请重试', icon: 'none' });
      } finally {
        submitting.value = false;
      }
    },
    fail: () => { submitting.value = false; }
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
.identity-error { display: block; margin-top: 6rpx; font-size: 21rpx; color: #a3773e; }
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
.custom-card {
  background: #fff;
  border-radius: 24rpx;
  margin-bottom: 22rpx;
  border: 1rpx solid #e6eadf;
  overflow: hidden;
}
.custom-toggle {
  margin: 0; padding: 22rpx; border: none; background: #fff;
  display: flex; align-items: center; text-align: left; line-height: 1.5;
  gap: 16rpx;
}
.custom-toggle::after, .remove-ingredient::after, .outline-button::after,
.save-custom::after, .copy-list::after { border: none; }
.custom-toggle-icon {
  width: 66rpx; height: 66rpx; border-radius: 20rpx; flex-shrink: 0;
  display: flex; align-items: center; justify-content: center;
  background: #dcebdd; color: #296548; font-size: 36rpx;
}
.custom-copy { min-width: 0; flex: 1; }
.custom-title, .custom-caption { display: block; }
.custom-title { font-size: 28rpx; color: #284d35; font-weight: 650; }
.custom-caption { color: #879286; font-size: 22rpx; margin-top: 2rpx; }
.custom-arrow { flex-shrink: 0; color: #527d59; font-size: 23rpx; }
.custom-form { padding: 0 22rpx 25rpx; }
.field-label { display: block; color: #415f46; font-size: 24rpx; font-weight: 600; margin-bottom: 9rpx; }
.form-input {
  box-sizing: border-box; background: #f2f4ee; color: #284d35;
  border-radius: 13rpx; padding: 0 16rpx; font-size: 24rpx; height: 70rpx; min-width: 0;
}
.form-help { display: block; font-size: 22rpx; color: #879286; line-height: 1.6; margin: 17rpx 0 12rpx; }
.ingredient-form-row { display: flex; align-items: center; gap: 8rpx; margin-bottom: 12rpx; }
.ingredient-name { flex: 1; }
.ingredient-amount { width: 112rpx; flex-shrink: 0; }
.ingredient-unit { width: 110rpx; flex-shrink: 0; }
.remove-ingredient {
  margin: 0; padding: 0; width: 50rpx; height: 50rpx; flex-shrink: 0;
  line-height: 50rpx; color: #a66b58; font-size: 30rpx; background: #f9ede7; border-radius: 16rpx;
}
.outline-button {
  margin: 0; color: #296548; font-size: 24rpx; background: #edf3e8;
  line-height: 64rpx; border-radius: 15rpx;
}
.save-custom {
  margin: 0; line-height: 76rpx; border-radius: 19rpx; background: #296548;
  color: white; font-size: 27rpx; font-weight: 600;
}
.shopping-card {
  margin-top: 32rpx; background: #fff; border-radius: 26rpx;
  border: 1rpx solid #dce8d5; padding: 25rpx;
}
.shopping-heading { display: flex; align-items: flex-start; justify-content: space-between; gap: 12rpx; padding-bottom: 22rpx; }
.shopping-title { display: block; font-weight: 700; color: #284d35; font-size: 31rpx; }
.shopping-subtitle { display: block; margin-top: 6rpx; color: #879286; font-size: 23rpx; }
.shopping-count { font-size: 22rpx; color: #537a51; background: #e6eedf; border-radius: 30rpx; padding: 6rpx 14rpx; white-space: nowrap; }
.shopping-row { display: flex; justify-content: space-between; gap: 12rpx; padding: 17rpx 0; border-top: 1rpx solid #eff1ea; font-size: 26rpx; }
.shopping-name { color: #405e45; min-width: 0; flex: 1; overflow-wrap: break-word; }
.shopping-quantity { color: #296548; font-weight: 600; flex-shrink: 0; }
.shopping-empty { display: block; font-size: 24rpx; color: #879286; padding: 8rpx 0; }
.shopping-warning { margin: 16rpx 0; background: #f8efdd; border-radius: 14rpx; padding: 18rpx; color: #a3773e; font-size: 23rpx; line-height: 1.6; }
.warning-title { display: block; font-weight: 700; margin-bottom: 4rpx; }
.copy-list { margin: 22rpx 0 0; background: #e6efdf; color: #296548; font-size: 25rpx; line-height: 70rpx; border-radius: 16rpx; }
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
.dish-empty { display: block; text-align: center; padding: 40rpx 20rpx; color: #879286; font-size: 25rpx; }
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
.dish-recipe { color: #65806b; font-size: 22rpx; font-weight: 500; }
.recipe-missing { color: #a3773e; }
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
.mode-note { display: block; margin-top: 8rpx; }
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
.cart-quantity { font-size: 43rpx; font-weight: 700; line-height: 1.1; color: #244c38; margin-top: 5rpx; }
.cart-unit { font-size: 24rpx; font-weight: 500; }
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
