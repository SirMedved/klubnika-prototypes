import { test, expect } from '@playwright/test';

test('preview choices persist without changing the order', async ({ page }) => {
  await page.goto('');
  await page.locator('.preview summary').click();
  await page.getByText('3. Поле и небо', { exact: true }).last().click();
  await expect(page.locator('html')).toHaveCSS('background-color', 'rgb(248, 226, 146)');
  await page.goto('catalog/ultrarannie/');
  await expect(page.locator('.preview summary')).toContainText('Поле и небо');
  await page.locator('tr', { hasText: 'Альба' }).getByRole('button', { name: 'В корзину' }).click();
  await page.goto('cart/');
  const quantity = page.getByLabel('Количество', { exact: true });
  await expect(quantity).toHaveValue('1');
  await page.getByText('Б. Ещё кнопки 5, 10, 15').click();
  await page.getByRole('button', { name: '15 шт', exact: true }).click();
  await expect(page.locator('#cartTotal')).toHaveText('37,50');
  await page.reload();
  await page.getByRole('button', { name: '5 шт', exact: true }).click();
  await expect(quantity).toHaveValue('5');
  await page.getByText('А. Поле и −/+').click();
  await expect(page.getByText('15 шт', { exact: true })).toBeHidden();
  await quantity.fill('');
  await quantity.blur();
  await expect(quantity).toHaveValue('5');
  await expect(page.locator('#cartTotal')).toHaveText('12,50');
});
