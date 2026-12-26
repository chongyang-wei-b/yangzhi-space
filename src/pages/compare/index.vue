<template>
  <view class="page">
    <view class="intro">
      <text class="eyebrow">YANGZHI SPACE / SMART SHOPPING</text>
      <text class="title">买得更划算</text>
      <text class="subtitle">拍下价格标签、净含量和件数，按照真实单位价格比较同类商品。</text>
    </view>
    <view class="panel">
      <view class="panel-head"><text class="heading">1 · 上传商品图片</text><text class="muted">{{ photos.length }}/{{ maxImages }}</text></view>
      <view class="photos">
        <view v-for="(photo, i) in photos" :key="photo" class="photo">
          <image :src="photo" mode="aspectFill" @tap="preview(i)" />
          <text class="photo-index">{{ i + 1 }}</text>
          <view v-if="!loading" class="remove-photo" @tap.stop="removePhoto(i)">×</view>
        </view>
        <view v-if="photos.length < maxImages && !loading" class="photo add-photo" @tap="choosePhotos">
          <text class="plus">＋</text><text>拍照 / 相册</text>
        </view>
      </view>
      <text class="note">建议把同一类商品的价格标签、总净含量和包装数量拍清楚。可选择 1–4 张图。</text>
      <text class="note privacy">点击「AI 识别」会将压缩图片发送至已配置的 AI 网关进行分析。请勿上传个人信息、订单地址等私密内容；本工具不主动保存图片。网关可能按量计费。</text>
      <button class="primary" :disabled="!cloudMode || !photos.length || loading" :loading="loading" @tap="analyze">{{ loading ? '正在识别图片…' : 'AI 识别商品' }}</button>
      <view v-if="!cloudMode" class="warning">当前未连接微信云开发，暂时只能手动填写商品数据。</view>
      <view v-if="error" class="warning">{{ error }}</view>
    </view>
    <view class="panel">
      <view class="panel-head"><text class="heading">2 · 核对商品资料</text><text class="action" @tap="addProduct">＋ 手动添加</text></view>
      <text class="note">核对 AI 识别结果或直接填写。仅比较相同分类、相同计量类型的商品；数量填写整包总量（例如 12×100g 填 1200g），价格为这一整包的人民币实付价。</text>
      <view v-if="!products.length" class="empty">暂时没有商品。添加图片识别或手动填写。</view>
      <view v-for="(product, index) in products" :key="product.id" class="product">
        <view class="product-top"><text>商品 {{ index + 1 }}</text><text class="action" @tap="removeProduct(index)">删除</text></view>
        <text class="field-label">商品名称</text>
        <input class="field" v-model="product.name" maxlength="80" placeholder="例如：原味酸奶" @input="invalidate" />
        <text class="field-label">比较分类（同类填写相同名称）</text>
        <input class="field" v-model="product.group" maxlength="40" placeholder="例如：原味酸奶" @input="invalidate" />
        <view class="fields">
          <view><text class="field-label">总价（元）</text><input class="field" v-model="product.price" type="digit" placeholder="待确认" @input="invalidate" /></view>
          <view><text class="field-label">总量</text><input class="field" v-model="product.quantity" type="digit" placeholder="待确认" @input="invalidate" /></view>
          <view><text class="field-label">单位</text><picker :range="unitOptions" :value="unitOptions.indexOf(product.unit)" @change="changeUnit(index, $event)"><view class="field unit-picker">{{ product.unit }} ▾</view></picker></view>
        </view>
        <text v-if="product.evidence" class="evidence">图片依据：{{ product.evidence }}</text>
        <text v-if="product.notes" class="note warning-note">待留意：{{ product.notes }}</text>
      </view>
      <button class="secondary" :disabled="products.length < 1 || loading" @tap="compare">确认资料并计算</button>
    </view>
    <view v-if="ranking" class="panel">
      <view class="panel-head"><text class="heading">3 · 单位价格排名</text><text class="muted">按价格计算</text></view>
      <text class="note">推荐只依据每单位价格，低价不等于品质更好。不同种类、配料差异、保质期及优惠条件需要你自己判断。</text>
      <view v-for="(group, g) in ranking.groups" :key="g" class="ranking-group">
        <view class="group-head"><text>{{ group.category }}</text><text>{{ group.label }}</text></view>
        <text v-if="group.products.length < 2" class="note">仅一款可计算，暂不能比较。</text>
        <view v-for="(product, i) in group.products" :key="product.id" :class="['rank', { winner: group.winnerIds.includes(product.id) }]">
          <view><text class="rank-name">{{ i + 1 }}. {{ product.name }}</text><text v-if="group.winnerIds.includes(product.id)" class="badge">{{ group.winnerIds.length > 1 ? '并列最低' : '单价最低' }}</text><text class="note">{{ product.price }} 元 / {{ product.quantity }} {{ product.unit }}</text></view>
          <text class="rank-price">{{ priceShown(product.unitPrice) }} {{ product.priceLabel }}</text>
        </view>
      </view>
      <view v-if="ranking.incomplete.length" class="warning">有 {{ ranking.incomplete.length }} 个商品信息还不完整或格式有误，未参与排名。请核对名称、分类、总价、总量和单位。</view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { analyzePhotos, isCloudConfigured, MAX_IMAGES } from './analysis';
import { units, rankProducts, displayPrice, type Product, type Unit } from './comparison';
const cloudMode = isCloudConfigured();
const maxImages = MAX_IMAGES;
const unitOptions: Unit[] = [...units];
const photos = ref<string[]>([]);
const products = ref<Product[]>([]);
const loading = ref(false);
const error = ref('');
const ranking = ref<ReturnType<typeof rankProducts> | null>(null);
let idSequence = 0;
const invalidate = () => { ranking.value = null; };
const priceShown = displayPrice;
function choosePhotos() {
  if (loading.value) return;
  const count = maxImages - photos.value.length;
  if (!count) return;
  uni.chooseImage({ count, sizeType: ['compressed'], sourceType: ['album','camera'], success(result) {
    const chosen = Array.isArray(result.tempFilePaths) ? result.tempFilePaths : [result.tempFilePaths];
    photos.value = Array.from(new Set([...photos.value, ...chosen])).slice(0, maxImages);
    error.value = '';
  } });
}
function preview(index: number) { uni.previewImage({ urls: photos.value, current: photos.value[index] }); }
function removePhoto(index: number) { if (!loading.value) photos.value.splice(index, 1); }
function addProduct() {
  if (loading.value) return;
  if (products.value.length >= 12) { uni.showToast({ title: '最多比较 12 件商品', icon: 'none' }); return; }
  products.value.push({ id: 'manual-' + (++idSequence), name: '', group: '', price: '', quantity: '', unit: '未知', evidence: '', notes: '' });
  invalidate();
}
function removeProduct(index: number) { products.value.splice(index, 1); invalidate(); }
function changeUnit(index: number, event: { detail: { value: number | string } }) {
  products.value[index].unit = unitOptions[Number(event.detail.value)] || '未知';
  invalidate();
}
function compare() { ranking.value = rankProducts(products.value); }
async function analyze() {
  if (!cloudMode || !photos.value.length || loading.value) return;
  if (products.value.length) {
    const confirm = await new Promise<boolean>(resolve => uni.showModal({
      title: '重新识别', content: '识别成功后将替换现有商品资料，是否继续？', success: r => resolve(r.confirm), fail: () => resolve(false)
    }));
    if (!confirm || loading.value) return;
  }
  loading.value = true;
  error.value = '';
  try { products.value = await analyzePhotos([...photos.value]); invalidate(); }
  catch (err) { error.value = err instanceof Error ? err.message : '服务连接失败，请检查云开发和网关配置'; }
  finally { loading.value = false; }
}
</script>

<style scoped lang="scss">
.page { min-height:100vh; box-sizing:border-box; padding:38rpx 32rpx 44rpx; color:#182d27; background:#f6f7f3; }
.intro { padding:8rpx 4rpx 28rpx; }
.eyebrow,.title,.subtitle,.note,.field-label,.evidence,.rank-name { display:block; }
.eyebrow { font-size:19rpx; font-weight:650; letter-spacing:3rpx; color:#5e796b; }
.title { margin-top:10rpx; font-weight:750; font-size:52rpx; line-height:1.35; }
.subtitle { font-size:25rpx; line-height:1.65; color:#68766c; margin-top:7rpx; }
.panel { padding:25rpx; border-radius:28rpx; background:white; border:1rpx solid #e5ebe3; margin-bottom:22rpx; }
.panel-head,.product-top,.group-head { display:flex; align-items:center; justify-content:space-between; gap:14rpx; margin-bottom:18rpx; }
.heading { font-size:30rpx; font-weight:700; }.muted,.note { color:#718074; font-size:23rpx; line-height:1.6; }
.photos { display:flex; flex-wrap:wrap; gap:14rpx; margin:14rpx 0; }
.photo { width:calc((100% - 14rpx) / 2); height:205rpx; position:relative; border-radius:18rpx; overflow:hidden; background:#edf2ec; box-sizing:border-box; }
.photo image { width:100%; height:100%; }.photo-index,.remove-photo { position:absolute; top:8rpx; background:rgba(16,55,39,.8); color:#fff; width:42rpx; height:42rpx; line-height:42rpx; border-radius:50%; text-align:center; }
.photo-index { left:8rpx; font-size:21rpx; }.remove-photo { right:8rpx; font-size:36rpx; }.add-photo { display:flex; align-items:center; justify-content:center; flex-direction:column; gap:8rpx; color:#406c50; font-size:22rpx; border:2rpx dashed #bdd2bd; }.plus { font-size:44rpx; line-height:1; }
.privacy { margin-top:12rpx; padding:12rpx; background:#f3f6f1; border-radius:12rpx; }
.primary,.secondary { font-size:27rpx; border-radius:100rpx; margin-top:20rpx; line-height:2.8; font-weight:650; background:#244e3e; color:white; }
.secondary { background:#ddecce; color:#244e3e; }.primary::after,.secondary::after { border:0; }.primary[disabled],.secondary[disabled] { opacity:.6; }
.warning { margin-top:14rpx; color:#a36224; background:#fff5e4; border-radius:12rpx; padding:15rpx; font-size:23rpx; line-height:1.6; }
.action { color:#367657; font-size:24rpx; white-space:nowrap; }.empty { padding:28rpx 8rpx; text-align:center; color:#86918a; font-size:24rpx; }
.product { border:1rpx solid #dfe8df; padding:20rpx; margin-top:20rpx; border-radius:20rpx; }
.product-top,.group-head { font-weight:650; font-size:26rpx; }
.field-label { color:#69776e; font-size:23rpx; margin:12rpx 0 7rpx; }
.field { background:#f4f6f2; border:1rpx solid #e2e8df; padding:0 14rpx; border-radius:12rpx; height:66rpx; box-sizing:border-box; font-size:25rpx; color:#182d27; line-height:66rpx; width:100%; }
.fields { display:flex; align-items:end; gap:12rpx; }.fields>view { flex:1; min-width:0; }.fields>view:last-child { flex:.65; }.unit-picker { white-space:nowrap; }
.evidence,.warning-note { margin-top:12rpx; font-size:23rpx; line-height:1.6; color:#69816f; overflow-wrap:anywhere; }.warning-note { color:#9d6b33; }
.ranking-group { margin-top:22rpx; }.group-head { color:#42674e; }.rank { border-radius:14rpx; padding:18rpx; margin-top:12rpx; background:#f4f6f2; display:flex; align-items:center; justify-content:space-between; gap:10rpx; }.rank.winner { background:#e2f1dc; border:1rpx solid #b9d3ad; }.rank-name { font-size:26rpx; font-weight:650; }.rank-price { color:#34694f; font-size:25rpx; font-weight:700; white-space:nowrap; }.badge { display:inline-block; color:#34694f; background:#f7fff2; border-radius:10rpx; padding:4rpx 9rpx; margin:5rpx 0; font-size:20rpx; }
</style>
