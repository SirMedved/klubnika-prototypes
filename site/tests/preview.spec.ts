import { test, expect } from '@playwright/test';
import { validateOrder, isDelivery } from '../src/lib/delivery';

test('plant counts and full boxes govern eligibility', () => {
  for (const method of ['minsk', 'pickup'] as const) {
    expect(validateOrder(method, [{ name: 'Альба', qty: 14 }]).hint).toContain('ещё 1 шт.');
    expect(validateOrder(method, [{ name: 'Альба', qty: 15 }]).problems).toEqual([]);
  }
  expect(validateOrder('post', [{ name: 'Альба', qty: 29 }, { name: 'Ания', qty: 1, unavailable: 'Нет' }]).hint).toContain('ещё 1 шт.');
  expect(validateOrder('post', [{ name: 'Альба', qty: 35 }]).hint).toContain('ещё 25 шт.');
  expect(validateOrder('post', [{ name: 'Альба', qty: 30 }]).payment).toContain('наложенным платежом');
  expect(validateOrder('post', [{ name: 'Альба', qty: 60 }]).payment).toContain('по телефону');
  expect(validateOrder('post', [{ name: 'Альба', qty: 90 }]).problems).toEqual([]);
  expect(isDelivery('market')).toBe(false);
});

test('независимые строки, отмена, смена способа и ручное копирование', async ({page}) => {
  await page.goto('catalog/');
  await page.evaluate(() => localStorage.setItem('km-delivery','market'));
  const alba = page.locator('#row-alba');
  const add = page.locator('tr [data-slug=alba]');
  const dialog = page.getByRole('dialog');
  await expect(alba).toHaveValue('5');
  for (const invalid of ['0','-1','1.5','4','']) {
    await alba.fill(invalid);
    await add.click();
    await expect(dialog).toBeHidden();
  }
  await alba.fill('7');
  await page.locator('#row-albion').fill('3');
  await add.click();
  await expect(dialog.locator('[data-short=post]')).toHaveText('До полной коробки добавьте ещё 23 шт.');
  await dialog.locator('[value=post]').check();
  await page.keyboard.press('Escape');
  await expect(add).toBeFocused();
  await expect(page.locator('[data-cart-count]').first()).toHaveText('0');
  await add.click();
  await dialog.locator('[value=post]').check();
  await dialog.getByText('Подтвердить добавление').click();
  await expect(page.locator('#toast')).toContainText('Альба, 7 шт.');
  await page.locator('#toast a').click();
  await page.reload();
  await expect(page.locator('#cartRows input')).toHaveValue('7');
  await expect(page.locator('[value=post]')).toBeChecked();
  await expect(page.locator('label:has(:checked) [data-short]')).toContainText('ещё 23 шт.');
  await page.locator('#fName').fill('Тест');
  await page.locator('#fPhone').fill('+375291234567');
  const submit = page.locator('[type=submit]');
  await submit.click();
  await expect(page.locator('#orderResult')).toBeHidden();
  await page.locator('[value=pickup]').check();
  await expect(page.locator('#minWarn')).toContainText('ещё 8 шт.');
  await page.locator('#cart-alba').fill('15');
  await expect(page.locator('#minWarn')).toBeHidden();
  await submit.click();
  await expect(page.locator('#orderText')).toHaveValue(/Самовывоз в Дзержинске.*Альба: 15 шт/s);
  await page.evaluate(() => Object.defineProperty(navigator,'clipboard',{value:undefined}));
  await page.locator('#copyBtn').click();
  await expect(page.locator('#copyBtn')).toContainText('Выделено');
  expect(await page.locator('#orderText').evaluate((el: HTMLTextAreaElement) => el.selectionEnd - el.selectionStart === el.value.length)).toBe(true);
  await expect(page.locator('#orderResult a[href^="tel:"]')).toBeVisible();
  await page.locator('#fComment').fill('Вопрос');
  await expect(page.locator('#orderResult')).toBeHidden();
  await page.locator('[value=minsk]').check();
  await expect(page.locator('label:has(:checked) [data-short]')).toBeEmpty();
});

test('первое добавление из фото и сохранённый Твист', async ({page}) => {
  await page.goto('catalog/?view=tiles&q=альба');
  await page.locator('#card-alba').fill('7');
  await page.locator('[data-pane=tiles] [data-slug=alba]').click();
  await page.getByText('Отмена').click();
  await page.locator('[data-pane=tiles] [data-slug=alba]').click();
  await page.locator('[value=pickup]').check();
  await page.getByText('Подтвердить добавление').click();
  await expect(page.locator('#toast')).toContainText('Альба, 7 шт.');
  await page.evaluate(() => {
    const cart = JSON.parse(localStorage.getItem('km-cart-v2')!);
    localStorage.setItem('km-cart-v2',JSON.stringify([...cart,{...cart[0],name:'Твист',slug:'tvist'}]));
  });
  await page.goto('cart/');
  const retired = page.locator('.cart-row',{hasText:'Твист'});
  await expect(page.locator('[data-cart-count]').first()).toHaveText('7');
  await expect(retired).toContainText('Отказались от выращивания');
  await retired.locator('.del').click();
  await expect(page.locator('#cartTotal')).toHaveText('17,50');
});

test('блокировка записи не приводит к подтверждению добавления', async ({page}) => {
  await page.goto('catalog/ultrarannie/');
  await page.evaluate(() => {
    const write = Storage.prototype.setItem;
    Storage.prototype.setItem = function(key, value) {
      if (key === 'km-cart-v2') throw new DOMException('Quota exceeded','QuotaExceededError');
      write.call(this, key, value);
    };
  });
  const add = page.locator('tr [data-slug=alba]');
  await add.click();
  await page.locator('[value=pickup]').check();
  await page.getByText('Подтвердить добавление').click();
  await expect(page.locator('#toast')).toHaveText('Не удалось сохранить корзину. Проверьте настройки браузера и свободное место.');
  await expect(page.locator('[data-cart-count]').first()).toHaveText('0');
  await add.click();
  await expect(page.getByRole('dialog')).toBeVisible();
});

test('фокус количества и нажатие плюса сразу после ввода', async ({page}) => {
  await page.goto('catalog/ultrarannie/');
  await page.locator('tr [data-slug=alba]').click();
  await page.locator('[value=pickup]').check();
  await page.getByText('Подтвердить добавление').click();
  await page.locator('#toast a').click();
  const plus = page.getByRole('button', {name:'Больше'});
  const input = page.locator('#cart-alba');
  await input.fill('7');
  await plus.click();
  await expect(input).toHaveValue('8');
  await plus.focus();
  await page.keyboard.press('Enter');
  await expect(plus).toBeFocused();
  await page.keyboard.press('Space');
  await expect(plus).toBeFocused();
  await expect(input).toHaveValue('10');
  await expect(page.locator('.cart-row .sum')).toHaveText('25,00 бел. руб. 1250 рос. руб.');
  await page.reload();
  await expect(input).toHaveValue('10');
});

test('при ошибке сохранения способа изменение количества сохраняет выбор на странице', async ({page}) => {
  await page.goto('catalog/ultrarannie/');
  await page.locator('tr [data-slug=alba]').click();
  await page.locator('[value=minsk]').check();
  await page.getByText('Подтвердить добавление').click();
  await page.locator('#toast a').click();
  await page.evaluate(() => {
    const write = Storage.prototype.setItem;
    Storage.prototype.setItem = function(key, value) {
      if (key === 'km-delivery') throw new DOMException('Quota exceeded','QuotaExceededError');
      write.call(this, key, value);
    };
  });
  page.once('dialog', dialog => dialog.accept());
  await page.locator('[value=pickup]').check();
  await page.getByRole('button', {name:'Больше'}).click();
  await expect(page.locator('#cartTotal')).toHaveText('15,00');
  await expect(page.locator('[value=pickup]')).toBeChecked();
  await expect(page.locator('#minWarn')).toContainText('ещё 9 шт.');
});
