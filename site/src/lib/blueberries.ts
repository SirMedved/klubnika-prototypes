import data from '../data/blueberries.json';
import { url } from './site';
import { fmtPrice } from './sorts';

const seasons = ['Раннее', 'Среднераннее', 'Среднее', 'Среднепозднее', 'Позднее'];
export const methods = { vitro: 'In vitro', cutting: 'Черенковые' };

export const blueberries = data.map(b => {
  const season = seasons.indexOf(b.season);
  if (season < 0 || (b.method !== 'vitro' && b.method !== 'cutting')) throw new Error(b.slug);
  return {
    ...b,
    href: url(`catalog/golubika/${b.slug}/`),
    photo: url(`blueberry/${b.slug}.webp`),
    methodLabel: b.method === 'vitro' ? 'In vitro' : 'Черенковый',
    price: b.priceByn === null ? 'По запросу' : `${fmtPrice(b.priceByn)} руб`,
    search: `${b.name} ${b.original}`,
    seasonOrder: season,
  };
});
export type Blueberry = (typeof blueberries)[number];
