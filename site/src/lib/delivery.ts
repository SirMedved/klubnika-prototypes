// Предварительный порог прототипа. Условия ещё нужно подтвердить.
export const MIN_ORDER_BYN = 75;

export const DELIVERY = {
  minsk: { title: 'Минск, метро Каменная Горка', when: 'понедельник и четверг, 18:00-19:00', min: MIN_ORDER_BYN },
  pickup: { title: 'Самовывоз в Дзержинске', when: 'Место и время согласуем при заказе', min: null },
  post: { title: 'Белпочта', when: 'Отправляем по всей Беларуси', min: MIN_ORDER_BYN },
} as const;

export type Delivery = keyof typeof DELIVERY;

export function isDelivery(value: unknown): value is Delivery {
  return typeof value === 'string' && Object.hasOwn(DELIVERY, value);
}

export function deficit(method: Delivery, amount: number): number {
  return Math.max(0, (DELIVERY[method].min ?? 0) * 100 - Math.round(amount * 100)) / 100;
}
