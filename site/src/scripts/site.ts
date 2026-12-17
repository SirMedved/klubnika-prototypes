// Общее поведение всех страниц: меню, бейдж корзины, кнопки «В корзину», матрица ягод.
import { isDelivery, type Delivery } from '../lib/delivery';
import { availableItems, showDeficits, getDelivery, rememberDelivery, total, fmt, add, count, onCartChange, qtyOf } from './cart';

// ---------- бургер ----------
const burger = document.querySelector<HTMLButtonElement>('.burger');
const nav = document.getElementById('mainnav');
burger?.addEventListener('click', () => {
  const open = nav?.classList.toggle('open') ?? false;
  burger.setAttribute('aria-expanded', String(open));
});

// ---------- бейдж корзины и «в корзине: N шт» ----------
function renderCartMarks(): void {
  const items = availableItems();
  const n = count(items);
  document.querySelectorAll<HTMLElement>('[data-cart-count]').forEach((el) => {
    el.textContent = String(n);
    el.hidden = n === 0;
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
  const target = navCart && box && box.width && box.top >= 0 && box.bottom < innerHeight - 55 ? navCart : link;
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
  if (!btn || picker.open) return;
  const { slug, name, type, price, href, qtyFrom } = btn.dataset;
  if (!slug || !name || !type || !price || !href || !qtyFrom) return;
  const input = document.getElementById(qtyFrom);
  if (!(input instanceof HTMLInputElement) || !input.reportValidity()) return;
  const qty = input.valueAsNumber;
  const commit = (method?: Delivery) => {
    const result = add({ slug, name, type, href, price: Number(price) }, qty);
    if (result === 'invalid') return toast('Слишком большое количество.');
    if (result === 'storage') return toast('Не удалось сохранить корзину. Проверьте настройки браузера и свободное место.');
    const warning = method && !rememberDelivery(method) ? ' Выберите способ получения в корзине.' : '';
    toast(`Добавлено: ${name}, ${qty} шт.${warning}`, true);
  };
  if (getDelivery()) return commit();

  const amount = total(availableItems()) + qty * Number(price);
  const form = picker.querySelector('form')!;
  form.reset();
  picker.returnValue = '';
  picker.querySelector('#pendingItem')!.textContent = `${name}, ${qty} шт. В корзине будет на ${fmt(amount)} руб.`;
  showDeficits(picker, amount);
  picker.addEventListener('close', () => {
    const method = new FormData(form).get('delivery');
    if (picker.returnValue !== 'add' || !isDelivery(method)) return;
    commit(method);
  }, { once: true });
  picker.showModal();
});

// ---------- матрица падающих ягод ----------
// Прототип: системная настройка «уменьшить движение» сознательно игнорируется (решение Владимира).
// TODO прод: уважать prefers-reduced-motion.
function berryField(): void {
  const c = document.getElementById('berryField');
  if (!(c instanceof HTMLCanvasElement)) return;
  const ctx = c.getContext('2d');
  if (!ctx) return;
  const mobile = window.matchMedia('(max-width:700px)').matches;
  const img = new Image();
  img.src = c.dataset.sprite ?? '';
  const COUNT = mobile ? 14 : 34;
  const DPR = Math.min(window.devicePixelRatio || 1, mobile ? 1.25 : 2);
  let W = 0; let H = 0; let raf = 0; let last = 0;
  interface Berry { x: number; y: number; s: number; v: number; r: number; vr: number; sway: number }
  const make = (init: boolean): Berry => ({
    x: Math.random() * W, y: init ? Math.random() * H : -40,
    s: mobile ? 11 + Math.random() * 9 : 16 + Math.random() * 20,
    v: 12 + Math.random() * 22, r: Math.random() * Math.PI * 2,
    vr: (Math.random() - 0.5) * 0.8, sway: Math.random() * Math.PI * 2,
  });
  const resize = () => {
    W = window.innerWidth; H = window.innerHeight;
    c.width = W * DPR; c.height = H * DPR; c.style.width = `${W}px`; c.style.height = `${H}px`;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  };
  resize();
  const berries = Array.from({ length: COUNT }, () => make(true));
  const loop = (t: number) => {
    const dt = last ? Math.min((t - last) / 1000, 0.05) : 0;
    last = t;
    ctx.clearRect(0, 0, W, H);
    berries.forEach((b, i) => {
      b.y += b.v * dt; b.sway += dt * 0.7; b.x += Math.sin(b.sway) * 0.3; b.r += b.vr * dt;
      if (b.y > H + 50) berries[i] = make(false);
      if (img.complete && img.naturalWidth) {
        ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.r);
        ctx.drawImage(img, -b.s / 2, -b.s / 2, b.s, b.s); ctx.restore();
      }
    });
    raf = requestAnimationFrame(loop);
  };
  window.addEventListener('resize', resize, { passive: true });
  document.addEventListener('visibilitychange', () => {
    cancelAnimationFrame(raf);
    if (!document.hidden) { last = 0; raf = requestAnimationFrame(loop); }
  });
  raf = requestAnimationFrame(loop);
}
berryField();
