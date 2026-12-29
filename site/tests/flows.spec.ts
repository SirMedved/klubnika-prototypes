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
  for (const label of ['КЛУБНИКА', 'ГОЛУБИКА', 'Доставка', 'Вопросы', 'О нас', 'Корзина', 'ПРОТОТИПЫ']) {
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
  await expect(main.locator('input[name=logo]')).toHaveCount(5);
  await expect(main.locator('[name=text],video')).toHaveCount(0);
  for (const code of ['1Д','2Б','15Б','19Б','11А']) await main.locator('[value="'+code+'"]').check();
  await expect(main.locator('output')).toHaveText('1Д, 2Б, 15Б, 19Б, 11А');
  await main.locator('.pickbar a').first().click();
  const header = page.locator('.brand-preview:visible');
  await expect(header).toBeInViewport();
  await expect(header.locator('.mark')).toHaveAttribute('data-design','1Д');
  await expect(header.locator('.under img')).toHaveAttribute('src',/berry.svg$/);
  await expect(header.locator('.coin img').first()).toHaveAttribute('src',/medal1.svg$/);
  await expect(header.locator('.coin')).toHaveCSS('animation-name','flip-coin');
  await expect(page.locator('.site-header .fall').first()).not.toHaveCSS('animation-name','to-ground');
  await page.locator('.site-header .back-to-choices:visible').click();
  await main.locator('[value="1В"]').check();
  await main.locator('[value="15А"]').check();
  await expect(main.locator('output')).toHaveText('1В, 2Б, 15А, 19Б, 11А');
  await expect(header.locator('.sample img')).toHaveAttribute('src',/logo2.svg$/);
  const glint = () => header.locator('.coin').evaluate(e=>getComputedStyle(e,'::after').animationName);
  expect(await glint()).toBe('glint');
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect.poll(glint).toBe('none');
  await expect(page.locator('.fall').first()).toHaveCSS('animation-name','none');
  await main.locator('#clear-choices').click();
  await expect(main.locator('input:checked')).toHaveCount(0);
  await expect(page.locator('.brand-preview:visible')).toHaveCount(0);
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

test('примерка цветов, фото и подсказок в прототипах', async ({page}) => {
  await page.goto('prototypes/');
  const pick = (code:string) => page.locator('#choices [value="'+code+'"]').check();
  for (const code of ['1Д','21А','16Б','17В','18Б','20В']) await pick(code);
  const logo = page.locator('.brand-preview:visible');
  for (const part of ['.word','.word em','.under']) await expect(logo.locator(part)).toHaveCSS('color','rgb(8, 117, 62)');
  await page.locator('a[href="#sample-blueberry"]').click();
  await expect(page.locator('.cats .blueberry')).toBeInViewport();
  await expect(page.locator('.cats .blueberry')).toHaveCSS('background-color','rgb(24, 115, 67)');
  await page.locator('.cats a[href="#choice-16"]').click();
  await expect(page.locator('#choice-16')).toBeInViewport();
  await page.locator('a[href="#sample-footer"]').click();
  await expect(page.locator('footer')).toBeInViewport();
  await expect(page.locator('footer')).toHaveCSS('background-color','rgb(241, 223, 192)');
  await page.locator('footer a[href="#choice-18"]').click();
  await expect(page.locator('#choice-18')).toBeInViewport();
  await page.locator('a[href="#sample-alba"]').click();
  const link = page.locator('#sample-alba .product');
  await expect(link).toBeInViewport();
  await expect(link).toHaveCSS('color','rgb(22, 100, 60)');
  await expect(link).toHaveAttribute('href',/ultrarannie\/alba\/$/);
  await expect(link).toHaveText('Альба');
  await link.locator('img').evaluate((img:HTMLImageElement) => img.decode());
  await expect(page.locator('#sample-alba .hint-sample:visible')).toContainText('Нажмите на фото');
  await pick('20Б');
  await expect(page.locator('#sample-alba .hint-sample:visible')).toContainText('Откройте каталог');
  await pick('20А');
  await expect(page.locator('#sample-alba .hint-sample:visible')).toHaveCount(0);
  await page.locator('#clear-choices').click();
  await expect(page.locator('footer')).toHaveCSS('background-color','rgb(22, 59, 102)');
  await expect(page.locator('.cats .blueberry')).toHaveCSS('background-color','rgb(32, 94, 166)');
});

test('падение ягод за пределы дерева видно на отдельном экране', async ({page}) => {
  await page.goto('prototypes/');
  await page.locator('[value="19Б"]').check();
  const dialog = page.locator('#tree-preview');
  await page.locator('.try-tree').click();
  await expect(dialog).toBeVisible();
  const positions = (ms:number) => dialog.evaluate((el,time) => {
    for (const animation of el.getAnimations({subtree:true})) { animation.pause(); animation.currentTime = time; }
    return [...el.querySelectorAll('.fall')].map(f => f.getBoundingClientRect().y);
  },ms);
  const start = await positions(1500);
  expect(start).toHaveLength(10);
  const height = (await dialog.boundingBox())!.height;
  const falling = await positions(3500);
  expect(falling.every((y,i) => y > start[i] + height * .4 && y < height)).toBe(true);
  await dialog.getByRole('button',{name:'Закрыть'}).click();
  await expect(page.locator('header .bh-logo')).toBeVisible();
  await page.locator('#pause-motion').click();
  await page.locator('.try-tree').click();
  await expect(dialog.locator('.fall').first()).toHaveCSS('animation-name','none');
  await page.keyboard.press('Escape');
  await page.locator('#pause-motion').click();
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.locator('.try-tree').click();
  await expect(dialog.locator('.fall').first()).toHaveCSS('animation-name','none');
});
