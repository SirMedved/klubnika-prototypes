import { test, expect } from '@playwright/test';

test('blueberry search, propagation filters and order survive switching views', async ({page}) => {
  await page.goto('');
  await page.getByRole('link',{name:/Голубика/}).click();
  const rows = page.locator('.ptable tbody tr:visible');
  await expect(rows).toHaveCount(15);
  await page.locator('main summary').click();
  await expect(page.getByText(/С маточного куста/)).toBeVisible();
  await page.getByRole('button',{name:'Черенковые'}).click();
  await expect(rows).toHaveCount(5);
  await page.selectOption('[data-sort]','asc');
  await expect(rows.first()).toContainText('Блюкроп');
  await page.getByRole('button',{name:'Фото'}).click();
  const cards = page.locator('article:visible');
  await expect(cards.locator('.name')).toHaveText(['Блюкроп','Дениз Блю','Дюк','Ханна Чойс','Цукер Траубе']);
  await page.selectOption('[data-sort]','season');
  await expect(cards.first()).toContainText('Дюк');
  await page.getByRole('button',{name:'In vitro'}).click();
  await expect(cards).toHaveCount(10);
  await page.selectOption('[data-sort]','desc');
  await expect(cards.first()).toContainText('Элизабет');
  const search = page.getByLabel('Поиск сорта');
  await search.fill('Northblue');
  await expect(cards).toHaveCount(1);
  await page.reload();
  await expect(cards.first()).toContainText('Норт Блю');
  await search.fill('неттакого');
  await expect(page.locator('[data-empty]')).toBeVisible();
  await search.fill('норт');
  await expect(cards).toHaveCount(2);
  await page.getByText('Прайс-таблица').click();
  await expect(rows).toHaveCount(2);
  await expect(page.locator('main [data-add]')).toHaveCount(0);
});

test('photo, tile body and table lead to blueberry details with photo credit only', async ({page}) => {
  const catalog = 'catalog/golubika/';
  for (const [view, selector] of [['table','.product img'],['tiles','.ph img'],['tiles','.meta']] as const) {
    await page.goto(catalog + '?view=' + view);
    await page.locator(`[data-pane="${view}"] ${selector}`).first().click();
    await expect(page).toHaveURL(/golubika\/duke\/$/);
    await expect(page.locator('h1')).toHaveText('Дюк');
    await expect(page.locator('.traits')).toContainText('Черенкование');
    await expect(page.locator('.traits')).toContainText('Раннее');
    await expect(page.locator('.price').first()).toHaveText('По запросу');
    await expect(page.locator('.credit a')).toContainText('Haley Sater');
    await expect(page.locator('main')).not.toContainText('Источник описания');
    await page.locator('.main-ph img').evaluate((el: HTMLImageElement) => el.decode());
    await page.getByText('Все сорта голубики').click();
    await expect(page.locator('main h1')).toHaveText('Саженцы голубики');
  }
});

test('на карточках обеих культур видны характеристики и открывается исходное фото', async ({page}) => {
  for (const [path, name] of [['golubika/duke', 'Дюк'], ['ultrarannie/alba', 'Альба']] as const) {
    await page.goto('catalog/' + path + '/');
    await expect(page.locator('.traits')).toBeVisible();
    await page.getByText('Полное описание').click();
    await expect(page.locator('details p')).toBeVisible();
    await page.getByRole('link', {name:'Увеличить фото: ' + name}).click();
    await expect(page.locator('body > img')).toBeVisible();
    expect(await page.locator('body > img').evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(400);
  }
  await page.goto('catalog/ultrarannie/fler-ultra/');
  await expect(page.locator('.traits')).toContainText('Созревание');
  await expect(page.getByText('Полное описание')).toHaveCount(0);
});
