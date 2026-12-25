'use strict';

const cloud = require('wx-server-sdk');
const { createHash } = require('crypto');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

const USERS = 'yangzhi_users';
const ORDERS = 'yangzhi_orders';
const PAGE_SIZE = 50;
const ID_PATTERN = /^[a-zA-Z0-9_-]{1,128}$/;
const HASH_PATTERN = /^[a-f0-9]{32}$/;

class UserError extends Error {}
function invalid(message) {
  throw new UserError(message);
}

function hash(...parts) {
  return createHash('sha256').update(JSON.stringify(parts)).digest('hex').slice(0, 32);
}
function cleanText(value, max, message) {
  if (typeof value !== 'string') invalid(message);
  const clean = value.trim();
  if (!clean || clean.length > max || /[\x00-\x1f\x7f]/.test(clean)) invalid(message);
  return clean;
}
function identity() {
  const { OPENID, APPID } = cloud.getWXContext();
  if (typeof OPENID !== 'string' || !OPENID || typeof APPID !== 'string' || !APPID) {
    invalid('请从微信小程序发起登录');
  }
  // The identifier comes from the trusted platform invocation context, not event fields.
  // Keep the owner pseudonymous and include the AppID for environments shared by multiple apps.
  return hash('owner', APPID, OPENID);
}
function normalizeItems(items) {
  if (!Array.isArray(items) || items.length < 1 || items.length > 100) invalid('菜品数量无效');
  const ids = new Set();
  return items.map(item => {
    if (!item || typeof item !== 'object' || typeof item.id !== 'string' || !ID_PATTERN.test(item.id) || ids.has(item.id)) {
      invalid('菜品标识无效或重复');
    }
    ids.add(item.id);
    const name = cleanText(item.name, 80, '菜品名称无效');
    if (!Number.isSafeInteger(item.quantity) || item.quantity < 1 || item.quantity > 99) invalid('菜品份数无效');
    const raw = item.ingredients === undefined ? [] : item.ingredients;
    if (!Array.isArray(raw) || raw.length > 50) invalid('配料数量无效');
    const ingredients = raw.map(value => {
      if (!value || typeof value !== 'object') invalid('配料格式无效');
      const name = cleanText(value.name, 80, '配料名称无效');
      const unit = cleanText(value.unit, 20, '配料单位无效');
      const quantity = value.quantity;
      if (typeof quantity !== 'number' || !Number.isFinite(quantity) || quantity <= 0 || quantity > 1e6) {
        invalid('配料用量无效');
      }
      return { name, quantity, unit };
    });
    return { id: item.id, name, quantity: item.quantity, ingredients };
  });
}
function normalizeOrder(order) {
  if (!order || typeof order !== 'object' || typeof order.id !== 'string' || !ID_PATTERN.test(order.id)) {
    invalid('订单标识无效');
  }
  const items = normalizeItems(order.items);
  if (Buffer.byteLength(JSON.stringify(items), 'utf8') > 128 * 1024) invalid('订单内容过大');
  return { id: order.id, items };
}
async function findOne(collection, query) {
  const result = await db.collection(collection).where(query).limit(1).get();
  if (!Array.isArray(result.data)) throw new Error('Invalid database response');
  return result.data[0] || null;
}
async function currentProfile(ownerKey) {
  return findOne(USERS, { _id: ownerKey, ownerKey });
}
async function login(ownerKey) {
  const profile = await currentProfile(ownerKey);
  return { nickname: typeof (profile && profile.nickname) === 'string' ? profile.nickname : '' };
}
async function saveProfile(ownerKey, nickname) {
  const clean = cleanText(nickname, 20, '请输入 1 至 20 字昵称');
  await db.collection(USERS).doc(ownerKey).set({
    data: { ownerKey, nickname: clean, updatedAt: new Date().toISOString() }
  });
  return null;
}
async function saveOrder(ownerKey, rawOrder) {
  const { id, items } = normalizeOrder(rawOrder);
  const recordId = hash('order', ownerKey, id);
  const payloadHash = hash('payload', items);
  // A retry from the same authenticated account and client-generated ID cannot
  // create a second order or overwrite a previous confirmed order.
  const matches = async () => {
    const existing = await findOne(ORDERS, { _id: recordId, ownerKey });
    if (!existing) return false;
    if (existing.clientOrderId !== id || existing.payloadHash !== payloadHash) invalid('订单编号已使用，请重新点菜');
    return true;
  };
  if (await matches()) return null;
  const profile = await currentProfile(ownerKey);
  if (!profile || typeof profile.nickname !== 'string' || !profile.nickname.trim()) invalid('请先设置昵称');
  try {
    await db.collection(ORDERS).add({
      data: {
        _id: recordId,
        ownerKey,
        clientOrderId: id,
        payloadHash,
        nickname: profile.nickname,
        createdAt: new Date().toISOString(),
        items
      }
    });
  } catch (error) {
    // Handles a concurrent identical retry or ambiguous network failure. Fail
    // closed on other DB errors rather than pretending to save anything.
    if (await matches()) return null;
    throw error;
  }
  return null;
}
async function listOrders(ownerKey, cursor) {
  if (typeof cursor !== 'string' || (cursor && !HASH_PATTERN.test(cursor))) invalid('分页参数无效');
  const query = { ownerKey };
  if (cursor) query._id = db.command.gt(cursor);
  const result = await db.collection(ORDERS).where(query).orderBy('_id', 'asc').limit(PAGE_SIZE).get();
  if (!Array.isArray(result.data)) throw new Error('Invalid database response');
  const records = result.data;
  return {
    orders: records.map(record => ({
      id: record.clientOrderId,
      nickname: record.nickname,
      createdAt: record.createdAt,
      items: record.items
    })),
    cursor: records.length === PAGE_SIZE ? records[records.length - 1]._id : ''
  };
}

exports.main = async (event = {}) => {
  try {
    const ownerKey = identity();
    let data;
    switch (event.action) {
      case 'login': data = await login(ownerKey); break;
      case 'saveProfile': data = await saveProfile(ownerKey, event.nickname); break;
      case 'saveOrder': data = await saveOrder(ownerKey, event.order); break;
      case 'listOrders': data = await listOrders(ownerKey, event.cursor === undefined ? '' : event.cursor); break;
      default: invalid('操作未支持');
    }
    return { ok: true, data };
  } catch (error) {
    // Do not expose SDK errors, input, identifiers or stack traces to clients.
    if (error instanceof UserError) return { ok: false, message: error.message };
    console.error('yangzhiGateway failed:', error && (error.errCode || error.code) || 'unknown');
    return { ok: false, message: '云服务操作失败，请稍后重试或检查云开发配置' };
  }
};
