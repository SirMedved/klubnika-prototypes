import { DELIVERY, type Delivery } from '../lib/delivery';
import { fmt, total, priceRub, totalRub, type CartItem } from './cart';

export interface OrderInput {
  items: readonly CartItem[];
  name: string;
  phone: string;
  delivery: Delivery;
  payment: string;
  address?: string;
  comment?: string;
  consult: boolean;
}

export function buildOrder(o: OrderInput): string {
  const lines = [
    'Хочу заказать рассаду.',
    `Имя: ${o.name}`,
    `Телефон: ${o.phone}`,
    `Получение: ${DELIVERY[o.delivery].title}${o.delivery === 'minsk' ? `, ${DELIVERY.minsk.when}` : ''}`,
  ];
  if (o.payment) lines.push(o.payment);
  if (o.address) lines.push(`Адрес: ${o.address}`);
  lines.push('', 'Сорта:');
  o.items.forEach((i, k) => lines.push(`${k + 1}. ${i.name}: ${i.qty} шт × ${fmt(i.price)} = ${fmt(i.qty * i.price)} руб. (Беларусь) / ${priceRub(i.slug)} × ${i.qty} = ${priceRub(i.slug) * i.qty} рос. руб.`));
  lines.push('', `Всего: ${o.items.reduce((s, i) => s + i.qty, 0)} шт на ${fmt(total([...o.items]))} руб. (Беларусь) / ${totalRub(o.items)} рос. руб.`);
  if (o.comment) lines.push(`Комментарий: ${o.comment}`);
  if (o.consult) lines.push('Нужна консультация');
  return lines.join('\n');
}
