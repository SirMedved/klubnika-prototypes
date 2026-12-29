// Каталог сортов: чтение и проверка src/data/sorts.yaml на сборке.
// Данные проверяются здесь, на границе; дальше по коду типы считаются надёжными.
import { FLAIR } from './flair';
import YAML from 'yaml';
import raw from '../data/sorts.yaml?raw';
import type { ImageMetadata } from 'astro';

export const CATEGORY_IDS = ['ultra', 'early', 'mid', 'late', 'rem'] as const;
export type CategoryId = (typeof CATEGORY_IDS)[number];

export interface Category {
  id: CategoryId;
  /** часть URL: /catalog/<path>/ */
  path: string;
  /** «Ультрараннего срока созревания» (подпись кнопки левой колонки) */
  long: string;
  /** «Ультраранние» (фильтр, хлебные крошки) */
  short: string;
  /** заголовок страницы раздела */
  title: string;
}

export const CATEGORIES: readonly Category[] = [
  { id: 'ultra', path: 'ultrarannie', long: 'Ультрараннего срока созревания', short: 'Ультраранние', title: 'Ультраранние сорта клубники' },
  { id: 'early', path: 'rannie', long: 'Раннего срока созревания', short: 'Ранние', title: 'Ранние сорта клубники' },
  { id: 'mid', path: 'srednie', long: 'Среднего срока созревания', short: 'Средние', title: 'Средние сорта клубники' },
  { id: 'late', path: 'pozdnie', long: 'Позднего срока созревания', short: 'Поздние', title: 'Поздние сорта клубники' },
  { id: 'rem', path: 'remontantnye', long: 'Ремонтантная', short: 'Ремонтантные', title: 'Ремонтантные сорта клубники' },
];

export const categoryById = (id: CategoryId): Category => {
  const c = CATEGORIES.find((x) => x.id === id);
  if (!c) throw new Error(`unknown category ${id}`);
  return c;
};

const STATUS_IDS = ['available', 'trial', 'season', 'retired'] as const;
export type StatusId = (typeof STATUS_IDS)[number];

export interface Sort {
  name: string;
  slug: string;
  category: CategoryId;
  routeSlug: string;
  /** срок созревания словами, как у родителей: «средне-ранняя» */
  term: string;
  type: 'КСД' | 'НСД';
  priceByn: number;
  priceRub: number;
  status: StatusId;
  /** для status = season: когда появится («август») */
  season?: string;
  novelty: boolean;
}

function parseSort(r: Record<string, unknown>, i: number): Sort {
  const fail = (f: string) => { throw new Error(`sorts.yaml #${i} (${String(r.name)}): bad ${f}`); };
  if (typeof r.name !== 'string' || !r.name) fail('name');
  if (typeof r.slug !== 'string' || !/^[a-z0-9-]+$/.test(r.slug)) fail('slug');
  if (!CATEGORY_IDS.includes(r.category as CategoryId)) fail('category');
  if (r.type !== 'КСД' && r.type !== 'НСД') fail('type');
  if (typeof r.price_byn !== 'number' || typeof r.price_rub !== 'number') fail('price');
  if (!STATUS_IDS.includes(r.status as StatusId)) fail('status');
  if (r.status === 'season' && typeof r.season !== 'string') fail('season');
  return {
    name: r.name as string,
    slug: r.slug as string,
    category: r.category as CategoryId,
    routeSlug: r.slug as string,
    term: String(r.term ?? ''),
    type: r.type as Sort['type'],
    priceByn: r.price_byn as number,
    priceRub: r.price_rub as number,
    status: r.status as StatusId,
    season: r.season as string | undefined,
    novelty: r.novelty === true,
  };
}

export const SORTS: readonly Sort[] = (() => {
  const list = (YAML.parse(raw) as Record<string, unknown>[]).map(parseSort);
  const slugs = new Set<string>();
  for (const s of list) {
    if (slugs.has(s.slug)) throw new Error(`duplicate slug ${s.slug}`);
    slugs.add(s.slug);
  }
  const flair = list.find(s => s.slug === FLAIR.slug);
  if (!flair || flair.category !== 'ultra' || flair.name !== FLAIR.name || slugs.has(FLAIR.alias))
    throw new Error('Expected one canonical Flair variety and a free early alias');
  return list;
})();

export const sortBySlug = (slug: string): Sort => {
  const canonical = slug === FLAIR.alias ? FLAIR.slug : slug;
  const s = SORTS.find((x) => x.slug === canonical);
  if (!s) throw new Error(`unknown sort ${slug}`);
  return s;
};

// Only the category and URL vary. Stock, photos and cart always use the canonical slug.
export function sortsIn(category: CategoryId): Sort[] {
  const sorts = SORTS.filter(s => s.category === category);
  if (category === 'early') {
    const afterMalling = sorts.findIndex(s => s.slug === 'molling-stoletie') + 1;
    sorts.splice(afterMalling, 0, { ...sortBySlug(FLAIR.slug), category, routeSlug: FLAIR.alias });
  }
  return sorts;
}

export const isOrderable = (s: Sort): boolean => s.status === 'available';

export const statusLabel = (s: Sort): string => {
  switch (s.status) {
    case 'available': return 'в наличии';
    case 'trial': return 'на испытании';
    case 'season': return `появится: ${s.season}`;
    case 'retired': return 'Отказались от выращивания';
  }
};

export const typeLabel = (s: Sort): string =>
  s.type === 'НСД' ? 'ремонтантный' : 'однократного плодоношения';

export const fmtPrice = (n: number): string => n.toFixed(2).replace('.', ',');

// ---------- описания и фото сортов ----------

export interface SortPhoto {
  src: ImageMetadata;
  alt: string;
  credit: string;
  sourcePage: string;
  license: string;
}

export interface SortDetails {
  nameOrig?: string;
  breeder?: string;
  origin?: string;
  berry?: string;
  plant?: string;
  nursery?: string;
  summary: string;
  cover: SortPhoto;
  photos: SortPhoto[];
}

interface DetailsJson {
  name_orig?: string;
  breeder?: string;
  origin_country?: string;
  berry?: string;
  plant?: string;
  nursery?: string;
  summary: string;
  facts_sources: string[];
  photos: { file: string; credit: string; source_page: string; license: string; what?: string }[];
}

const detailFiles = import.meta.glob<DetailsJson>('../data/sort-details/*.json', { eager: true, import: 'default' });
const photoFiles = import.meta.glob<ImageMetadata>('../assets/sorts/*/*.{jpg,jpeg,png,webp}', { eager: true, import: 'default' });

function loadDetails(s: Sort): SortDetails {
  const d = detailFiles[`../data/sort-details/${s.slug}.json`];
  if (!d?.summary?.trim()) throw new Error(`${s.slug}: missing summary`);
  if (!d.facts_sources?.length || !d.facts_sources.every(validSource)) throw new Error(`${s.slug}: missing evidence`);
  const photos: SortPhoto[] = [];
  for (const p of d.photos ?? []) {
    const src = photoFiles[`../assets/sorts/${s.slug}/${p.file}`];
    if (!src) throw new Error(`sort-details/${s.slug}.json: missing photo ${p.file}`);
    if (!p.credit?.trim() || !validSource(p.source_page) || !p.license?.trim())
      throw new Error(`${s.slug}: missing credit for ${p.file}`);
    photos.push({ src, alt: `Клубника ${s.name}${p.what ? `: ${p.what}` : ''}`, credit: p.credit, sourcePage: p.source_page, license: p.license });
  }
  const cover = photos[0];
  if (!cover) throw new Error(`${s.slug}: missing cover`);
  return {
    nameOrig: d.name_orig, breeder: d.breeder?.replace(/\s*\([^)]*\)/g, ''), origin: d.origin_country,
    berry: d.berry, plant: d.plant, nursery: d.nursery,
    summary: d.summary, cover, photos,
  };
}

export function validSource(value: string): boolean {
  return URL.canParse(value) && /^https?:\/\//.test(value);
}

const details = new Map(SORTS.map(s => [s.slug, loadDetails(s)]));
export const detailsFor = (s: Sort): SortDetails => details.get(s.slug)!;

/** Рекомендуемые сорта главной: порядок задаёт питомник. */
export const FEATURED_SLUGS = [
  'alba', 'asia', 'malwina', 'brila', 'aprika',
  'clery', 'aleksandra', 'kupchiha-zemklubnika', 'murano', 'vivara',
  'molling-stoletie', 'genri', 'chamora-turusi', 'vivaldi', 'rozariya',
  'rabunda', 'kimberli', 'eliane', 'sandra', 'roksana',
] as const;

// Never mix two cultivars' amounts or assume one price when the group has several.
export function groupPrice(type: Sort['type']): string {
  const amounts = SORTS.filter(s => s.type === type && isOrderable(s))
    .map(s => `${fmtPrice(s.priceByn)} бел. руб. / ${s.priceRub} рос. руб.`);
  return [...new Set(amounts)].join(' или ') || 'уточняйте в питомнике';
}
