import { isCloudConfigured, nativeCloud } from '../../services/cloud';
import { units, type Product, type Unit } from './comparison';

export const MAX_IMAGES = 4;
const MAX_ENCODED = 160000;
interface ImageFS {
  stat(options: { path: string; success(result: { stats: { size: number } }): void; fail(): void }): void;
  readFile(options: { filePath: string; encoding: 'base64'; success(result: { data: string }): void; fail(): void }): void;
}
interface NativeWechat {
  compressImage(options: { src: string; quality: number; compressedWidth?: number; success(result: { tempFilePath: string }): void; fail(): void }): void;
  getFileSystemManager(): ImageFS;
}
declare const wx: NativeWechat;
export { isCloudConfigured };

function compress(path: string, width: number, quality: number) {
  return new Promise<string>((resolve, reject) => {
    wx.compressImage({ src: path, quality, compressedWidth: width,
      success: value => resolve(value.tempFilePath), fail: () => reject(new Error('图片压缩失败')) });
  });
}
async function readEncoded(path: string) {
  const fs = wx.getFileSystemManager();
  const size = await new Promise<number>((resolve, reject) => {
    fs.stat({ path, success: result => resolve(result.stats.size), fail: () => reject(new Error('无法确认图片大小')) });
  });
  if (!Number.isFinite(size) || size <= 0 || size > MAX_ENCODED * 3 / 4) throw new Error('图片过大或无效');
  return new Promise<string>((resolve, reject) => {
    fs.readFile({ filePath: path, encoding: 'base64',
      success: result => typeof result.data === 'string' ? resolve(result.data) : reject(new Error('读取图片失败')),
      fail: () => reject(new Error('读取图片失败')) });
  });
}
async function encodePhoto(path: string): Promise<string> {
  for (const [width, quality] of [[1200, 76], [1000, 60], [840, 48]]) {
    try {
      const encoded = await readEncoded(await compress(path, width, quality));
      if (encoded.length <= MAX_ENCODED && encoded.length > 0) return encoded;
    } catch { /* Try a smaller image; the original is never sent unbounded. */ }
  }
  // Allow already-small photos, e.g. compressed screenshots.
  const raw = await readEncoded(path).catch(() => '');
  if (raw && raw.length <= MAX_ENCODED) return raw;
  throw new Error('图片过大或无法读取，请裁剪到价格/规格区域后重试');
}
function cleanString(value: unknown, max: number) {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}
function asNumber(value: unknown): string {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 && value <= 100000000 ? String(value) : '';
}

export async function analyzePhotos(paths: string[]): Promise<Product[]> {
  if (!isCloudConfigured()) throw new Error('当前未配置微信云开发；可先手动填商品信息');
  if (paths.length < 1 || paths.length > MAX_IMAGES) throw new Error('请选择 1 到 4 张照片');
  // #ifdef MP-WEIXIN
  const images: string[] = [];
  for (const path of paths) images.push(await encodePhoto(path));
  let timer: ReturnType<typeof setTimeout> | undefined;
  const response = await Promise.race([
    nativeCloud().callFunction({ name: 'yangzhiProductCompare', data: { action: 'analyze', images } }),
    new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error('图片分析等待超时，云端请求可能仍在执行，请勿连续点击重试')), 45000);
    })
  ]).finally(() => { if (timer !== undefined) clearTimeout(timer); });
  const reply = response.result as { ok: boolean; data?: unknown; message?: string } | undefined;
  if (!reply || typeof reply.ok !== 'boolean') throw new Error('云服务返回异常，请检查部署');
  if (!reply.ok) throw new Error(cleanString(reply.message, 100) || '图片分析失败');
  if (!Array.isArray(reply.data)) throw new Error('图片分析结果异常');
  const products = reply.data.slice(0, 12).map((item: unknown, i): Product => {
    const p = item && typeof item === 'object' ? item as Record<string, unknown> : {};
    return {
      id: 'ai-' + i, name: cleanString(p.name, 80), group: cleanString(p.group, 40),
      price: p.currency === 'CNY' ? asNumber(p.price) : '',
      quantity: asNumber(p.quantity), unit: units.includes(p.unit as Unit) ? p.unit as Unit : '未知',
      evidence: cleanString(p.evidence, 180),
      notes: [cleanString(p.notes, 180), p.currency !== 'CNY' && typeof p.price === 'number' ? '币种不确定，请按人民币实际价格补填。' : ''].filter(Boolean).join(' ')
    };
  });
  if (!products.length) throw new Error('没有识别到商品，请拍清楚价格、数量和规格后重试');
  return products;
  // #endif
  throw new Error('AI 图片分析仅支持已配置的微信小程序');
}
