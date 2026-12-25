// All ingredient quantities are per serving. No cross-unit conversions are assumed.
export interface Ingredient {
  name: string;
  quantity: number;
  unit: string;
}

export interface OrderItem {
  id: string;
  name: string;
  quantity: number;
  ingredients?: Ingredient[];
}

const unitAliases: Record<string, string> = {
  g: '克', 克: '克', kg: '千克', 公斤: '千克', 千克: '千克',
  ml: '毫升', 毫升: '毫升', l: '升', 升: '升',
  个: '个', 瓣: '瓣', 根: '根', 片: '片', 勺: '勺',
  茶匙: '茶匙', 汤匙: '汤匙', 把: '把', 颗: '颗', 份: '份'
};

function cleanText(value: unknown): string {
  return typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '';
}

export function normalizeIngredient(value: unknown): Ingredient | null {
  if (!value || typeof value !== 'object') return null;
  const ingredient = value as Partial<Ingredient>;
  const name = cleanText(ingredient.name);
  const rawUnit = cleanText(ingredient.unit).toLowerCase();
  const unit = Object.prototype.hasOwnProperty.call(unitAliases, rawUnit) ? unitAliases[rawUnit] : rawUnit;
  const quantity = typeof ingredient.quantity === 'number' ? ingredient.quantity : NaN;
  if (!name || !unit || !Number.isFinite(quantity) || quantity <= 0) return null;
  return { name, unit, quantity };
}

export function aggregateIngredients(items: OrderItem[]): { ingredients: Ingredient[]; missing: string[] } {
  const totals = new Map<string, Ingredient>();
  const missing = new Set<string>();
  for (const item of Array.isArray(items) ? items : []) {
    if (!item || typeof item !== 'object' || !Number.isFinite(item.quantity) || item.quantity <= 0) continue;
    const dishName = cleanText(item.name) || '未命名菜品';
    if (!Array.isArray(item.ingredients) || item.ingredients.length === 0) {
      missing.add(dishName);
      continue;
    }
    for (const raw of item.ingredients) {
      const ingredient = normalizeIngredient(raw);
      if (!ingredient) {
        missing.add(dishName);
        continue;
      }
      const amount = ingredient.quantity * item.quantity;
      if (!Number.isFinite(amount) || amount <= 0) {
        missing.add(dishName);
        continue;
      }
      const key = JSON.stringify([ingredient.name.toLowerCase(), ingredient.unit]);
      const existing = totals.get(key);
      const next = (existing ? existing.quantity : 0) + amount;
      if (!Number.isFinite(next)) {
        missing.add(dishName);
        continue;
      }
      totals.set(key, { name: existing ? existing.name : ingredient.name, unit: ingredient.unit, quantity: Number(next.toPrecision(12)) });
    }
  }
  return { ingredients: Array.from(totals.values()), missing: Array.from(missing) };
}
