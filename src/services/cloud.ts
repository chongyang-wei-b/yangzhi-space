/**
 * WeChat-native CloudBase connection, opt-in via VITE_CLOUDBASE_ENV.
 * H5 and unconfigured builds stay local; configured builds must surface cloud errors.
 */
import type { OrderItem } from '../data/recipes';

export interface CloudOrderInput {
  id: string;
  items: OrderItem[];
  nickname?: string;
  createdAt?: string;
}
interface NativeCloud {
  init(options: { env: string }): void;
  callFunction(options: { name: string; data: Record<string, unknown> }): Promise<{ result: unknown }>;
}
declare const wx: { cloud?: NativeCloud };
type Reply<T> = { ok: true; data: T } | { ok: false; message: string };

const envId = (import.meta.env.VITE_CLOUDBASE_ENV || '').trim();
let miniProgram = false;
// #ifdef MP-WEIXIN
miniProgram = true;
// #endif
let initialized = false;

export function isCloudConfigured(): boolean {
  return miniProgram && envId.length > 0;
}

export function nativeCloud(): NativeCloud {
  if (!isCloudConfigured()) throw new Error('当前未配置微信云开发环境');
  // #ifdef MP-WEIXIN
  if (typeof wx !== 'undefined' && wx.cloud) {
    if (!initialized) {
      wx.cloud.init({ env: envId });
      initialized = true;
    }
    return wx.cloud;
  }
  // #endif
  throw new Error('微信客户端不支持云开发，请更新微信或检查基础库版本');
}

async function call<T>(action: string, payload: Record<string, unknown> = {}): Promise<T> {
  const response = await nativeCloud().callFunction({
    name: 'yangzhiGateway',
    data: { ...payload, action }
  });
  const result = response.result as Reply<T> | undefined;
  if (!result || typeof result.ok !== 'boolean') throw new Error('云服务响应异常，请检查云函数部署');
  if (!result.ok) throw new Error(result.message || '云服务操作失败');
  return result.data;
}

/** WeChat CloudBase automatically authenticates the caller. Never trust client-supplied OpenID. */
let pendingSignIn: Promise<{ nickname: string }> | undefined;
export function signIn(): Promise<{ nickname: string }> {
  if (!pendingSignIn) {
    pendingSignIn = call<{ nickname: string }>('login').finally(() => { pendingSignIn = undefined; });
  }
  return pendingSignIn;
}

export async function saveCloudProfile(nickname: string): Promise<void> {
  await call('saveProfile', { nickname });
}

export async function saveCloudOrder(order: CloudOrderInput): Promise<void> {
  // Send only user-requested new order contents. Local history is never silently migrated.
  await call('saveOrder', { order: { id: order.id, items: order.items } });
}

export async function listCloudOrders(): Promise<unknown[]> {
  const orders: unknown[] = [];
  let cursor = '';
  for (let i = 0; i < 100; i += 1) {
    const page = await call<{ orders: unknown[]; cursor: string }>('listOrders', { cursor });
    if (!Array.isArray(page.orders) || typeof page.cursor !== 'string') throw new Error('云订单列表响应异常');
    orders.push(...page.orders);
    if (!page.cursor) return orders;
    if (page.cursor === cursor) throw new Error('云订单分页异常，请重试');
    cursor = page.cursor;
  }
  throw new Error('云订单数量过多，请按日期查询（待实现）');
}
