export const MIN_VARIETY = 5;
const MIN_COLLECTION = 15;
const BOX_SIZE = 30;
const collection = `от ${MIN_COLLECTION} кустов`;
export const DELIVERY = {
  minsk: { title: 'Минск, возле магазина «Материк» (со стороны «Садового мира»)', when: 'четверг, 18:00-19:00', quantity: collection },
  pickup: { title: 'Самовывоз в Дзержинске', when: 'Место и время согласуем при заказе', quantity: collection },
  post: { title: 'Белпочта', when: 'По всей Беларуси', quantity: `полные коробки по ${BOX_SIZE} кустов` },
} as const;

export const VARIETY_RULE = `От ${MIN_VARIETY} кустов каждого сорта. Дальше можно добавлять по одному.`;
const oneBox = 'Оплата наложенным платежом';
const moreBoxes = 'Об оплате договоримся по телефону';
export const POST_PAYMENT = `Одна коробка на ${BOX_SIZE} кустов оплачивается наложенным платежом. От двух коробок об оплате договоримся по телефону.`;

export type Delivery = keyof typeof DELIVERY;

export function isDelivery(value: unknown): value is Delivery {
  return typeof value === 'string' && Object.hasOwn(DELIVERY, value);
}

interface Line { name: string; qty: number; unavailable?: string }

export function validateOrder(method: Delivery | null, items: readonly Line[]) {
  const problems: string[] = [];
  let plants = 0;
  for (const item of items) {
    if (item.unavailable) {
      problems.push(`Уберите из корзины сорт «${item.name}». ${item.unavailable}.`);
      continue;
    }
    if (!Number.isSafeInteger(item.qty) || item.qty < 1) {
      problems.push(`«${item.name}». Укажите целое число кустов от ${MIN_VARIETY}.`);
      continue;
    }
    if (item.qty < MIN_VARIETY) {
      problems.push(`«${item.name}». Добавьте ещё ${MIN_VARIETY - item.qty} шт. или уберите сорт.`);
    }
    plants += item.qty;
  }
  if (!Number.isSafeInteger(plants)) problems.push('Слишком большое количество кустов.');
  const gap = method === 'post'
    ? plants ? (BOX_SIZE - plants % BOX_SIZE) % BOX_SIZE : BOX_SIZE
    : Math.max(0, MIN_COLLECTION - plants);
  const hint = !method ? 'Выберите способ получения.'
    : !gap ? '' : method === 'post'
    ? `До полной коробки добавьте ещё ${gap} шт.${plants > BOX_SIZE ? ` Или уберите ${plants % BOX_SIZE} шт.` : ''}`
    : `До ${MIN_COLLECTION} кустов добавьте ещё ${gap} шт.`;
  const lineWarning = problems.join(' ');
  if (hint) problems.push(hint);
  const payment = method === 'post' && !problems.length ? plants === BOX_SIZE ? oneBox : moreBoxes : '';
  return { problems, lineWarning, hint, payment };
}
