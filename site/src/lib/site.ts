// Общие данные сайта: контакты, меню, адреса страниц. Единственный источник для шапки и футера.

const BASE = import.meta.env.BASE_URL.replace(/\/?$/, '/');

/** Ссылка внутри сайта с учётом base: url('catalog/') -> /klubnika-prototypes/variant2/catalog/ */
export const url = (path = ''): string => BASE + path.replace(/^\//, '');

export const ROOT_IMAGE = url('prototypes/roots-4.webp');

export const CONTACTS = {
  orders: { phone: '+375 29 180 32 82', tel: '+375291803282', who: 'Рита', role: 'приём заказов' },
  consult: { phone: '+375 29 640 92 98', tel: '+375296409298', who: 'Владимир', role: 'консультация' },
  email: 'klubnika.minsk.v@gmail.com',
  instagram: 'https://www.instagram.com/klubnika_minsk/',
  telegram: 'https://t.me/klubnika_minsk',
  viber: 'viber://chat?number=%2B375291803282',
} as const;

export { DELIVERY, VARIETY_RULE, POST_PAYMENT } from './delivery';

export type NavId = 'home' | 'catalog' | 'blueberry' | 'order' | 'faq' | 'about' | 'cart' | 'prototypes';

export const NAV: readonly { id: NavId; label: string; path: string }[] = [
  { id: 'home', label: 'Главная', path: '' },
  { id: 'catalog', label: 'Клубника', path: 'catalog/' },
  { id: 'blueberry', label: 'Голубика', path: 'catalog/golubika/' },
  { id: 'order', label: 'Доставка', path: 'order/' },
  { id: 'faq', label: 'Вопросы', path: 'faq/' },
  { id: 'about', label: 'О нас', path: 'about/' },
  { id: 'cart', label: 'Корзина', path: 'cart/' },
  { id: 'prototypes', label: 'ПРОТОТИПЫ', path: 'prototypes/#content' },
];

export const SITE_NAME = 'Клубника-Минск';
