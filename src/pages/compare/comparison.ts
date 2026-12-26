export const units = ['g', 'kg', 'ml', 'L', '个', '份', '未知'] as const;
export type Unit = typeof units[number];
export interface Product {
  id: string;
  name: string;
  group: string;
  price: string;
  quantity: string;
  unit: Unit;
  evidence: string;
  notes: string;
}
export interface RankedProduct extends Product {
  unitPrice: number;
  priceLabel: string;
}
export interface RankingGroup {
  category: string;
  label: string;
  products: RankedProduct[];
  winnerIds: string[];
}

const normalize = (s: string) => s.trim().replace(/\s+/g, '').toLowerCase();
function positive(value: string): number | null {
  const clean = value.trim();
  if (!/^\d+(?:\.\d{1,6})?$/.test(clean)) return null;
  const n = Number(clean);
  return Number.isFinite(n) && n > 0 && n <= 100000000 ? n : null;
}

// Only compare within an explicitly confirmed group and the same dimension.
// Prices/quantities are calculated from user-confirmed total values, not AI judgments.
export function rankProducts(products: Product[]): { groups: RankingGroup[]; incomplete: string[] } {
  const grouped = new Map<string, RankingGroup>();
  const incomplete: string[] = [];
  for (const p of products) {
    const group = normalize(p.group);
    const price = positive(p.price);
    const quantity = positive(p.quantity);
    const name = p.name.trim();
    if (!group || !name || price === null || quantity === null || p.unit === '未知') {
      incomplete.push(p.id);
      continue;
    }
    const kind = p.unit === 'g' || p.unit === 'kg' ? 'mass' :
      p.unit === 'ml' || p.unit === 'L' ? 'volume' : p.unit;
    if ((kind === '个' || kind === '份') && !Number.isInteger(quantity)) {
      incomplete.push(p.id); continue;
    }
    const converted = quantity * (p.unit === 'kg' || p.unit === 'L' ? 1000 : 1);
    const factor = kind === 'mass' || kind === 'volume' ? 100 : 1;
    const value = price / converted * factor;
    const label = kind === 'mass' ? '元/100g' : kind === 'volume' ? '元/100ml' : '元/' + kind;
    const key = group + '|' + kind;
    if (!grouped.has(key)) grouped.set(key, { category: p.group.trim(), label, products: [], winnerIds: [] });
    grouped.get(key)!.products.push({ ...p, unitPrice: value, priceLabel: label });
  }
  const groups = Array.from(grouped.values());
  for (const group of groups) {
    group.products.sort((a, b) => a.unitPrice - b.unitPrice);
    if (group.products.length >= 2) {
      const best = group.products[0].unitPrice;
      group.winnerIds = group.products.filter(p => Math.abs(p.unitPrice - best) <= 1e-10 * Math.max(1, best)).map(p => p.id);
    }
  }
  return { groups, incomplete };
}
export function displayPrice(value: number) {
  if (value > 0 && value < 0.0001) return value.toExponential(2);
  return value.toFixed(value < 0.01 ? 4 : 2);
}
