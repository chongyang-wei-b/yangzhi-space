'use strict';

const tcb = require('@cloudbase/node-sdk');
const { createHash } = require('crypto');
const app = tcb.init({ env: tcb.SYMBOL_CURRENT_ENV });
const db = app.rdb();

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
function identity(context) {
  // Use only this invocation's trusted context. Never fall back to event
  // fields or process-wide identity variables (reused/concurrent instances).
  let env;
  try {
    const parsed = tcb.parseContext(context);
    env = parsed.environment || parsed.environ;
  } catch (_) {
    invalid('请从微信小程序发起登录');
  }
  const appId = env && env.WX_APPID;
  const openId = env && env.WX_OPENID;
  if (typeof appId !== 'string' || appId !== 'wxb966d5b1b6f43a01' ||
      typeof openId !== 'string' || !openId) {
    invalid('请从微信小程序发起登录');
  }
  return hash('owner', appId, openId);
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
async function rpc(action, owner, args = {}) {
  const { data, error } = await db.rpc('yangzhi_gateway', {
    p_action: action,
    p_owner: owner,
    ...args
  });
  if (error) {
    const failure = new Error('Database RPC failed');
    failure.code = error.code || 'RPC_ERROR';
    throw failure;
  }
  if (!data || typeof data.ok !== 'boolean') throw new Error('Invalid database response');
  return data;
}

exports.main = async (event = {}, context) => {
  try {
    const owner = identity(context);
    switch (event.action) {
      case 'login':
        return await rpc('login', owner);
      case 'saveProfile':
        return await rpc('saveProfile', owner, { p_nickname: cleanText(event.nickname, 20, '请输入 1 至 20 字昵称') });
      case 'saveOrder': {
        const { id, items } = normalizeOrder(event.order);
        return await rpc('saveOrder', owner, {
          p_order_id: hash('order', owner, id), p_client_id: id,
          p_hash: hash('payload', items), p_items: items
        });
      }
      case 'listOrders': {
        const cursor = event.cursor === undefined ? '' : event.cursor;
        if (typeof cursor !== 'string' || (cursor && !HASH_PATTERN.test(cursor))) invalid('分页参数无效');
        return await rpc('listOrders', owner, { p_cursor: cursor });
      }
      default:
        invalid('操作未支持');
    }
  } catch (error) {
    if (error instanceof UserError) return { ok: false, message: error.message };
    console.error('yangzhiGateway failed:', error && (error.errCode || error.code) || 'unknown');
    return { ok: false, message: '云服务操作失败，请稍后重试或检查云开发配置' };
  }
};
