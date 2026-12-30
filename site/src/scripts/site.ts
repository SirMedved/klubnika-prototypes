// Общее поведение всех страниц: меню, бейдж корзины, кнопки «В корзину», матрица ягод.
import { MIN_VARIETY, isDelivery, type Delivery } from '../lib/delivery';
import { availableItems, checkOrder, getCart, showDeficits, getDelivery, rememberDelivery, total, fmt, add, count, onCartChange, qtyOf } from './cart';

// Pages is a demo even when Astro is built with production optimizations.
const system = matchMedia('(prefers-reduced-motion: reduce)');
const pause = document.querySelector<HTMLButtonElement>('#pause-motion');
let userPaused = false;
function syncMotion() {
  const restricted = !document.body.dataset.demo && system.matches;
  const paused = userPaused || restricted;
  document.body.classList.toggle('motion-paused', paused);
  document.dispatchEvent(new Event('motionchange'));
  if (!pause) return;
  pause.hidden = restricted;
  pause.setAttribute('aria-pressed', String(paused));
  pause.textContent = paused ? 'Продолжить' : 'Пауза';
}
pause?.addEventListener('click', () => { userPaused = !userPaused; syncMotion(); });
system.addEventListener('change', syncMotion);
syncMotion();

// ---------- бейдж корзины и «в корзине: N шт» ----------
function renderCartMarks(): void {
  const items = availableItems();
  const n = count(items);
  document.querySelectorAll<HTMLElement>('[data-cart-count]').forEach((el) => {
    el.textContent = String(n);
    el.hidden = n === 0;
  });
  document.querySelectorAll<HTMLElement>('[data-add]').forEach(btn => {
    const input = document.getElementById(btn.dataset.qtyFrom!) as HTMLInputElement;
    input.min = String(Math.max(1, MIN_VARIETY - qtyOf(btn.dataset.slug!, items)));
  });
  document.querySelectorAll<HTMLElement>('[data-incart-for]').forEach((el) => {
    const q = qtyOf(el.dataset.incartFor ?? '', items);
    el.textContent = q ? `в корзине: ${q} шт` : '';
  });
}
onCartChange(renderCartMarks);
window.addEventListener("pageshow", renderCartMarks);
renderCartMarks();

// ---------- всплывашка «добавлено» ----------
let toastTimer = 0;
let pointed = false;
function pointToCart(link: HTMLAnchorElement) {
  if (pointed) return;
  pointed = true;
  try {
    if (sessionStorage.getItem('cart.pointed')) return;
    sessionStorage.setItem('cart.pointed', '1');
  } catch { /* page only */ }
  const navCart = document.querySelector<HTMLAnchorElement>('nav.main a[href$="cart/"]');
  const box = navCart?.getBoundingClientRect();
  // A callout below a wrapped menu can cover the next row or the pause button.
  const first = navCart?.parentElement?.firstElementChild?.getBoundingClientRect();
  const singleRow = box && first && Math.abs(first.top - box.top) < 5;
  const target = singleRow && navCart && box && box.width && box.top >= 0 && box.bottom < innerHeight - 55 ? navCart : link;
  target.classList.add('cart-point');
  setTimeout(() => target.classList.remove('cart-point'), 3500);
}
function toast(text: string, added = false): void {
  let el = document.getElementById('toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'toast';
    el.setAttribute('role', 'status');
    el.style.cssText = 'position:fixed;left:50%;bottom:76px;width:max-content;transform:translateX(-50%);z-index:20;background:#1C1B1A;color:#fff;padding:12px 18px;border-radius:10px;font-size:16px;box-shadow:0 4px 14px rgba(0,0,0,.3);max-width:calc(100% - 24px)';
    document.body.append(el);
  }
  el.innerHTML = '';
  el.append(document.createTextNode(text + ' '));
  el.hidden = false;
  if (added) {
    const a = document.createElement('a');
    a.href = document.querySelector<HTMLAnchorElement>('nav.main a[href$="cart/"]')?.href ?? '#';
    a.textContent = 'Перейти в корзину';
    a.style.cssText = 'color:#E8F04D;font-weight:600';
    el.append(a);
    pointToCart(a);
  }
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => { if (el) el.hidden = true; }, 6500);
}

// ---------- кнопки «В корзину» ----------
let lastAdded: { slug: string; qty: number; time: number } | undefined;
let choosing = false;
const picker = document.querySelector<HTMLDialogElement>('#deliveryPicker')!;
document.addEventListener('click', (e) => {
  if (!(e.target instanceof Element)) return;
  const step = e.target.closest<HTMLButtonElement>('[data-step]');
  if (step) {
    const input = step.parentElement!.querySelector('input')!;
    if (step.dataset.step === '1') input.stepUp();
    else input.stepDown();
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
    return;
  }
  const btn = e.target.closest<HTMLElement>('[data-add]');
  if (!btn || choosing || picker.open) return;
  const { slug, name, type, price, href, qtyFrom } = btn.dataset;
  if (!slug || !name || !type || !price || !href || !qtyFrom) return;
  const input = document.getElementById(qtyFrom);
  if (!(input instanceof HTMLInputElement) || !input.reportValidity()) return;
  const qty = input.valueAsNumber;
  // Only debounce duplicate purchases. Quantity controls always count every press.
  if (lastAdded?.slug === slug && lastAdded.qty === qty && performance.now() - lastAdded.time < 400) return;
  const commit = (method?: Delivery) => {
    const result = add({ slug, name, type, href, price: Number(price) }, qty);
    if (result === 'invalid') return toast('Проверьте количество и наличие сорта.');
    if (result === 'storage') return toast('Не удалось сохранить корзину. Проверьте настройки браузера и свободное место.');
    lastAdded = { slug, qty, time: performance.now() };
    const warning = method && !rememberDelivery(method) ? ' Выберите способ получения в корзине.' : '';
    toast(`Добавлено: ${name}, ${qty} шт.${warning}`, true);
  };
  if (getDelivery()) return commit();

  const items = getCart();
  const existing = items.find(item => item.slug === slug);
  if (existing) existing.qty += qty;
  else items.push({ slug, name, type, href, price: Number(price), qty });
  const available = availableItems(items);
  const form = picker.querySelector('form')!;
  form.reset();
  picker.returnValue = '';
  picker.querySelector('#pendingItem')!.textContent = `${name}, ${qty} шт. В корзине будет ${count(available)} шт. на ${fmt(total(available))} руб. (Беларусь)`;
  const warning = picker.querySelector<HTMLElement>('#pendingWarning')!;
  warning.textContent = checkOrder(null, items).lineWarning;
  warning.hidden = !warning.textContent;
  showDeficits(picker, items);
  picker.addEventListener('close', () => {
    choosing = false;
    const method = new FormData(form).get('delivery');
    if (picker.returnValue !== 'add' || !isDelivery(method)) return;
    commit(method);
  }, { once: true });
  picker.showModal();
  choosing = true;
});

// Keep a few bright berries at the edges and a softer layer behind the text.
function berryField(): void {
  const c = document.querySelector<HTMLCanvasElement>('#berryField');
  const page = document.querySelector<HTMLElement>('.page');
  const ctx = c?.getContext('2d');
  if (!c || !page || !ctx) return;
  const img = new Image();
  img.src = c.dataset.sprite ?? '';
  const density = Math.max(32, Math.min(60, Math.round(innerWidth / 24)));
  const berries = Array.from({length: density}, (_, i) => ({
    edge: i < 6, right: i % 2, x: (i - 6 + Math.random()) / (density - 6),
    y: (i * .618034 + Math.random() / density) % 1 * innerHeight,
    size: 24 + Math.random() * 27, speed: 12 + Math.random() * 22, angle: Math.random() * 6,
  }));
  let raf = 0, last = 0, margin = 0, width = 0;
  let shade: CanvasGradient;
  const loop = (t: number) => {
    const dt = last ? Math.min((t - last) / 1000, 0.05) : 0;
    last = t;
    ctx.clearRect(0, 0, width, innerHeight);
    for (const b of berries) {
      b.y += b.speed * dt;
      if (b.y > innerHeight + 30) b.y = -30;
      b.angle += dt * 0.3;
      const size = b.size;
      const inset = size / 2;
      const x = b.edge ? (b.right ? width - inset : inset) : inset + b.x * (width - size);
      if (img.complete && img.naturalWidth) {
        ctx.save();
        ctx.translate(x, b.y);
        ctx.rotate(b.angle);
        ctx.drawImage(img, -size / 2, -size / 2, size, size);
        ctx.restore();
      }
    }
    // Fade even the parts of edge berries that cross the reading area.
    ctx.save();
    ctx.globalCompositeOperation = 'destination-in';
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, width, innerHeight);
    ctx.restore();
    raf = requestAnimationFrame(loop);
  };
  const resize = () => {
    cancelAnimationFrame(raf);
    width = document.documentElement.clientWidth;
    const rect = page.getBoundingClientRect();
    margin = Math.min(rect.left, width - rect.right);
    c.hidden = document.body.classList.contains('motion-paused');
    if (c.hidden || document.hidden) return;
    const dpr = Math.min(devicePixelRatio, 2);
    c.width = width * dpr;
    c.height = innerHeight * dpr;
    c.style.width = `${width}px`;
    c.style.height = `${innerHeight}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    shade = ctx.createLinearGradient(0, 0, width, 0);
    const edge = Math.max(0, Math.min(.5, margin / width));
    const bright = margin >= 60 ? '#000e' : '#0006';
    const fade = Math.max(0, edge - 45 / width);
    shade.addColorStop(fade, bright);
    shade.addColorStop(edge, '#0003');
    shade.addColorStop(1 - edge, '#0003');
    shade.addColorStop(1 - fade, bright);
    last = 0;
    raf = requestAnimationFrame(loop);
  };
  document.addEventListener('motionchange', resize);
  window.addEventListener('resize', resize, { passive: true });
  document.addEventListener('visibilitychange', resize);
  resize();
}
berryField();
