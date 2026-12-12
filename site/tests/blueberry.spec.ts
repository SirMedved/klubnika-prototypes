import { test, expect } from '@playwright/test';

test('blueberry list, methods and photos', async ({page}) => {
  await page.goto('');
  await page.getByRole('link',{name:/Голубика/}).click();
  const cards = page.locator('article:visible');
  await expect(cards).toHaveCount(15);
  await page.locator('main summary').click();
  await expect(page.getByText(/С маточного куста/)).toBeVisible();
  for (const img of await cards.locator('img').all()) {
    await img.scrollIntoViewIfNeeded();
    await img.evaluate((el: HTMLImageElement) => el.decode());
  }
  await page.getByRole('button',{name:'Черенковые (5)'}).click();
  await expect(cards.locator('h2')).toHaveText(['Дюк','Ханна Чойс','Блюкроп','Дениз Блю','Цукер Траубе']);
  await page.getByRole('button',{name:'In vitro (10)'}).click();
  await expect(cards).toHaveCount(10);
  await expect(cards.first().locator('h2')).toHaveText('Река');
  await expect(page.locator('main [data-add]')).toHaveCount(0);
});
