// Сценарии покупателя в браузере (десктоп и телефон).
import { test, expect, type Page } from '@playwright/test';

const KEY_PAGES = ['', 'catalog/', 'catalog/rannie/', 'catalog/remontantnye/albion/', 'cart/', 'order/', 'faq/', 'about/', 'prototypes/'];

const openMenuIfMobile = async (page: Page) => {
  const burger = page.locator('.burger');
  if (await burger.isVisible()) await burger.click();
};

test('ключевые страницы открываются без ошибок в консоли', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  for (const p of KEY_PAGES) {
    const res = await page.goto(p);
    expect(res?.status(), p).toBe(200);
    await expect(page.locator('main h1')).toHaveCount(1);
  }
  expect(errors).toEqual([]);
});

test('меню ведёт на все разделы', async ({ page }) => {
  await page.goto('');
  for (const label of ['Каталог', 'Доставка', 'Вопросы', 'О нас', 'Корзина', 'ПРОТОТИПЫ']) {
    await openMenuIfMobile(page);
    await page.locator('nav.main a', { hasText: label }).click();
    await expect(page.locator('nav.main a[aria-current="page"]')).toContainText(label);
  }
});

test('каталог: поиск, фильтр наличия, переключение вида', async ({ page }) => {
  await page.goto('catalog/');
  const rows = page.locator('[data-pane="table"] tr[data-item]:visible');
  const all = await rows.count();
  expect(all).toBe(99);
  await page.getByRole('button', { name: 'Только в наличии' }).click();
  const avail = await rows.count();
  expect(avail).toBeLessThan(all);
  expect(avail).toBeGreaterThan(50);
  await page.getByLabel('Поиск сорта').fill('альб');
  await expect(rows).toHaveCount(2); // Альба, Альбион
  await page.getByRole('button', { name: 'Фото' }).click();
  await expect(page.locator('[data-pane="tiles"] .pcard:visible')).toHaveCount(2);
  await page.getByLabel('Поиск сорта').fill('несуществующий');
  await expect(page.locator('[data-empty]')).toBeVisible();
});

test('заказ: от каталога до текста заявки', async ({ page }) => {
  await page.goto('catalog/remontantnye/albion/');
  await page.locator('#qty').fill('20');
  await page.getByRole('button', { name: 'Добавить в корзину' }).click();
  await page.locator('#deliveryPicker [value=minsk]').check();
  await page.getByText('Подтвердить добавление').click();
  await expect(page.locator('#toast')).toContainText('Альбион, 20 шт');
  await page.goto('catalog/ultrarannie/');
  await page.locator('tr', { hasText: 'Альба' }).getByRole('button', { name: 'В корзину' }).click();
  await expect(page.locator('[data-cart-count]').first()).toHaveText('25');

  await page.goto('cart/');
  await expect(page.locator('.cart-row')).toHaveCount(2);
  await expect(page.locator('#cartTotal')).toHaveText('72,50');
  await expect(page.locator('#minWarn')).toBeHidden();
  const plus = page.locator('.cart-row', { hasText: 'Альба' }).getByRole('button', { name: 'Больше' });
  for (let n = 0; n < 5; n++) await plus.click();
  await expect(page.locator('#cartTotal')).toHaveText('85,00');
  await expect(page.locator('#minWarn')).toBeHidden();

  await page.getByRole('button', { name: 'Сформировать текст заявки' }).click();
  await expect(page.locator('#fName')).toBeFocused();
  await page.getByLabel('Имя').fill('Ольга');
  await page.getByLabel('Телефон', {exact:true}).fill('+375 29 111-45-67');
  await page.locator('#orderForm').getByText('Белпочта').click();
  await page.getByLabel('Город, посёлок').fill('Борисов');
  await page.getByRole('button', { name: 'Сформировать текст заявки' }).click();

  await expect(page.locator('#postalWarn')).toContainText('Индекс, Улица, дом, квартира, ФИО получателя');
  await expect(page.locator('#orderResult')).toBeHidden();
  await page.locator('#fIndex').fill('222000');
  await page.locator('#fAddress').fill('Тест 7');
  await page.locator('#fReceiver').fill('Тест Тест Тест');
  await page.getByRole('button', { name: 'Сформировать текст заявки' }).click();
  await expect(page.locator('#orderNum')).toContainText('Заявка не отправлена');
  const text = await page.locator('#orderText').inputValue();
  expect(text).toContain('Хочу заказать рассаду.');
  expect(text).toContain('Получение: Белпочта');
  expect(text).toContain('Адрес: 222000, Борисов, Тест 7, Тест Тест Тест');
  expect(text).toContain('Альбион: 20 шт × 3,00 = 60,00 руб');
  expect(text).toContain('Альба: 10 шт × 2,50 = 25,00 руб');
  expect(text).toContain('Всего: 30 шт на 85,00 руб');

  await page.locator('.cart-row', { hasText: 'Альба' }).getByRole('button', { name: 'Убрать из корзины' }).click();
  await expect(page.locator('.cart-row')).toHaveCount(1);
  await expect(page.locator('#orderResult')).toBeHidden();
});

test('не продающийся сорт нельзя положить в корзину', async ({ page }) => {
  await page.goto('catalog/remontantnye/');
  const row = page.locator('tr[data-item]', { has: page.getByRole('link', {name:'Ания', exact:true}) });
  await expect(row.getByRole('button', { name: 'Отказались от выращивания' })).toBeDisabled();
});

test('пустая корзина подсказывает путь в каталог', async ({ page }) => {
  await page.goto('cart/');
  await expect(page.locator('[data-cart-empty]')).toBeVisible();
  await expect(page.locator('[data-cart-full]')).toBeHidden();
});

test('варианты оформления можно сочетать и назвать голосом', async ({page}) => {
  await page.goto('');
  await page.locator('nav.main').getByText('ПРОТОТИПЫ').click({timeout:3000});
  const main = page.locator('main');
  await expect(main).not.toContainText(/мам|пап|пришли|скинь|родител|перешли/i);
  await expect(main.getByRole('radio')).toHaveCount(13);
  for (const code of ['1Б','2Г','3В']) await main.getByRole('radio',{name:code}).check();
  await expect(main.locator('output')).toHaveText('1Б, 2Г, 3В');
  await expect(main.locator('#combination')).toContainText('Любимый сорт уже выбрали?');
  await expect(main.locator('#combination img').first()).toHaveAttribute('alt','Синяя буква К');
  await main.getByRole('radio',{name:'1А'}).check();
  await expect(main.locator('output')).toHaveText('1А, 2Г, 3В');
  await expect(main.locator('#combination img').first()).toHaveAttribute('alt','Чёрный с красным');
  await expect(main.locator('#combination img').last()).toHaveAttribute('alt','КМ на ленте');
  await expect(main.locator('video[controls]')).toHaveCount(2);
  for (const clip of await main.locator('video').all()) {
    await clip.evaluate(async (video: HTMLVideoElement) => {
      const poster = new Image();
      poster.src = video.poster;
      await poster.decode();
      await video.play();
    });
    await expect.poll(() => clip.evaluate((video: HTMLVideoElement) => video.currentTime)).toBeGreaterThan(0);
    await clip.evaluate((video: HTMLVideoElement) => video.pause());
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('подсказка корзины оставляет доступной нижнюю строку меню', async ({page}) => {
  await page.setViewportSize({width:760,height:1800});
  await page.goto('catalog/ultrarannie/');
  await page.locator('tr',{hasText:'Альба'}).getByRole('button',{name:'В корзину'}).click();
  await page.locator('#deliveryPicker [value=pickup]').check();
  await page.getByText('Подтвердить добавление').click();
  await expect(page.locator('nav.main a[href$="cart/"]')).toBeInViewport();
  await expect(page.locator('#toast .cart-point')).toHaveText('Перейти в корзину',{timeout:1500});
});
