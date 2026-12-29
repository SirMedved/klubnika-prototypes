import { FLAIR } from '../lib/flair';
import { url } from '../lib/site';
import { MIN_VARIETY, validateOrder, isDelivery, type Delivery } from '../lib/delivery';
// Корзина: хранится в localStorage браузера покупателя, сервер не нужен.
// Данные из localStorage считаются внешними и проверяются при чтении.

export interface CartItem {
  slug: string;
  name: string;
  /** адрес страницы сорта */
  href: string;
  type: string;
  price: number;
  previousPrice?: number;
  qty: number;
}

const METHOD_KEY = 'km-delivery';
const KEY = 'km-cart-v2';
const listeners = new Set<() => void>();

function isCartItem(x: unknown): x is CartItem {
  if (typeof x !== 'object' || x === null) return false;
  const o = x as Record<string, unknown>;
  return typeof o.slug === 'string' && typeof o.name === 'string' && typeof o.href === 'string' && typeof o.type === 'string'
    && typeof o.price === 'number' && Number.isFinite(o.price)
    && typeof o.qty === 'number' && Number.isSafeInteger(o.qty) && o.qty > 0;
}

const prices = new Map<string, [number, number]>(JSON.parse(document.body.dataset.prices!));
const statuses = new Map(Object.entries<string>(JSON.parse(document.body.dataset.unavailable!)));
const canonicalSlug = (slug: string) => slug === FLAIR.alias ? FLAIR.slug : slug;

export const catalogPrice = (slug: string) => prices.get(canonicalSlug(slug))?.[0];
// Use the same live catalogue for both amounts, including baskets saved before RUB display.
export function priceRub(slug: string): number {
  const pair = prices.get(canonicalSlug(slug));
  if (!pair) throw new Error('Сорт отсутствует в прайсе');
  return pair[1];
}
export const totalRub = (items: readonly CartItem[]) => items.reduce((sum, i) => sum + priceRub(i.slug) * i.qty, 0);

export function unavailable(slug: string) {
  const id = canonicalSlug(slug);
  return statuses.get(id) ?? (prices.has(id) ? undefined : 'Нет в каталоге');
}

// Reconcile in memory, even when storage is read-only. Keep the notice across additions.
function reprice(item: CartItem) {
  const current = catalogPrice(item.slug);
  if (current === undefined) return;
  if (current !== item.price) item.previousPrice = item.price;
  if (!Number.isFinite(item.previousPrice) || item.previousPrice === current) delete item.previousPrice;
  item.price = current;
}

export function getCart(): CartItem[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    if (!Array.isArray(parsed)) return [];
    const items = parsed.filter(isCartItem);
    items.forEach(reprice);
    const legacy = items.find(item => item.slug === FLAIR.alias);
    if (!legacy) return items;
    const canonical = items.find(item => item.slug === FLAIR.slug);
    if (canonical) {
      const qty = canonical.qty + legacy.qty;
      if (!Number.isSafeInteger(qty)) return items;
      canonical.qty = qty;
      canonical.previousPrice ??= legacy.previousPrice;
      return items.filter(item => item !== legacy);
    }
    legacy.slug = FLAIR.slug;
    legacy.name = FLAIR.name;
    legacy.href = url(`catalog/ultrarannie/${FLAIR.slug}/`);
    return items;
  } catch {
    return [];
  }
}

function save(items: CartItem[]): boolean {
  try { localStorage.setItem(KEY, JSON.stringify(items)); } catch { return false; }
  listeners.forEach((fn) => fn());
  return true;
}

export const onCartChange = (fn: () => void): void => { listeners.add(fn); };

export function add(item: Omit<CartItem, 'qty'>, qty = MIN_VARIETY): 'added' | 'invalid' | 'storage' {
  const items = getCart();
  const found = items.find((i) => i.slug === item.slug);
  if (!Number.isSafeInteger(qty) || qty < 1 || !Number.isSafeInteger((found?.qty ?? 0) + qty)) return 'invalid';
  if (unavailable(item.slug) || (found?.qty ?? 0) + qty < MIN_VARIETY) return 'invalid';
  if (found) found.qty += qty;
  else items.push({ ...item, qty });
  return save(items) ? 'added' : 'storage';
}

export function setQty(slug: string, qty: number): boolean {
  if (!Number.isSafeInteger(qty) || qty < 0) return false;
  const items = getCart();
  const next = qty < 1 ? items.filter((i) => i.slug !== slug) : items.map((i) => (i.slug === slug ? { ...i, qty } : i));
  return save(next);
}

export const remove = (slug: string): boolean => setQty(slug, 0);
export const clear = (): boolean => save([]);

export const count = (items = getCart()): number => items.reduce((s, i) => s + i.qty, 0);
export const total = (items = getCart()): number => items.reduce((s, i) => s + i.qty * i.price, 0);
export const qtyOf = (slug: string, items = getCart()): number => items.find((i) => i.slug === slug)?.qty ?? 0;

export const fmt = (n: number): string => n.toFixed(2).replace('.', ',');

// синхронизация между вкладками
window.addEventListener('storage', (e) => { if (e.key === KEY || e.key === METHOD_KEY || e.key === null) listeners.forEach((fn) => fn()); });

export function getDelivery(): Delivery | null {
  try {
    const value = localStorage.getItem(METHOD_KEY);
    return isDelivery(value) ? value : null;
  } catch { return null; }
}

export function rememberDelivery(method: Delivery) {
  try { localStorage.setItem(METHOD_KEY, method); return true; } catch { return false; }
}

export function availableItems(items = getCart()) {
  return items.filter(item => !unavailable(item.slug));
}

export function checkOrder(method: Delivery | null, items: CartItem[]) {
  return validateOrder(method, items.map(item => ({
    name: item.name, qty: item.qty, unavailable: unavailable(item.slug),
  })));
}

export function showDeficits(root: HTMLElement, items: CartItem[]) {
  root.querySelectorAll<HTMLElement>('[data-short]').forEach(el => {
    const method = el.dataset.short;
    if (!isDelivery(method)) return;
    const { hint, payment } = checkOrder(method, items);
    el.textContent = hint;
    if (method === 'post') root.querySelector('[data-payment]')!.textContent = payment;
  });
}
