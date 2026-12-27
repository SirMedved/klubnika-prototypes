import { test, expect, type Page } from '@playwright/test';

async function seed(page: Page, rows: [string, string, number, number][]) {
  await page.goto('');
  await page.evaluate(rows => localStorage.setItem('km-cart-v2', JSON.stringify(
    rows.map(([slug, name, qty, price]) => ({slug, name, qty, price, type:'', href:'#'}))
  )), rows);
}

test('returning customer gets current prices, eligibility, notice and draft even without storage writes', async ({page}) => {
  await seed(page, [['alba','Альба',30,2]]);
  await page.addInitScript(() => {
    const write = Storage.prototype.setItem;
    Storage.prototype.setItem = function(key, value) {
      if (key === 'km-cart-v2') throw new DOMException('Quota exceeded','QuotaExceededError');
      write.call(this, key, value);
    };
  });
  await page.goto('cart/');
  await expect(page.locator('#cartTotal')).toHaveText('75,00');
  await expect(page.locator('#priceNotice')).toContainText('Альба');
  await expect(page.locator('#priceNotice')).toContainText('2,00');
  await expect(page.locator('#priceNotice')).toContainText('2,50');
  await page.locator('[value=minsk]').check();
  await expect(page.locator('#minWarn')).toBeHidden();
  await expect(page.locator('[data-short=post]')).toBeEmpty();
  await page.locator('#fName').fill('Тест');
  await page.locator('#fPhone').fill('0000000');
  await page.locator('#orderForm [type=submit]').click();
  await expect(page.locator('#orderText')).toHaveValue(/Альба: 30 шт × 2,50 = 75,00 руб\n\nВсего: 30 шт на 75,00 руб/);
});

test('picker and cart use current prices for both Flair spellings', async ({page}) => {
  await seed(page, [['fler','Флер',15,4],['fler-ultra','Флёр',13,2.5]]);
  await page.goto('catalog/ultrarannie/alba/');
  await page.locator('.sortcard [data-add]').click();
  await expect(page.locator('#pendingItem')).toContainText('72,50');
  await expect(page.locator('[data-short=minsk]')).toContainText('2,50');
  await page.locator('[value=minsk]').check();
  await page.getByText('Подтвердить добавление').click();
  await expect(page.locator('#toast')).toBeVisible();
  await page.goto('cart/');
  await expect(page.locator('#priceNotice')).toContainText('Флёр');
  await expect(page.locator('#cart-fler-ultra')).toHaveValue('28');
  await expect(page.locator('#cartTotal')).toHaveText('72,50');
  await expect(page.locator('#minWarn')).toBeVisible();
});

test('retired varieties have labels without prices, offers or purchase and can be removed', async ({page}) => {
  await seed(page, [['aniya','Ания',30,3]]);
  await page.goto('catalog/');
  for (const selector of ['tr[data-item]', 'article.pcard']) {
    const retired = page.locator(selector,{hasText:'Отказались от выращивания'});
    expect(await retired.count()).toBeGreaterThan(0);
    expect((await retired.allTextContents()).filter(t => /руб/.test(t))).toEqual([]);
  }
  await page.goto('catalog/remontantnye/aniya/');
  await expect(page.locator('.sortcard')).toContainText('Отказались от выращивания');
  await expect(page.locator('.sortcard')).not.toContainText('руб');
  await expect(page).not.toHaveTitle(/руб/);
  const product = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!);
  expect(product.name).toContain('Ания');
  expect(product).not.toHaveProperty('offers');
  await page.goto('cart/');
  await expect(page.locator('.cart-row')).toContainText('Отказались от выращивания');
  await expect(page.locator('.cart-row')).not.toContainText('руб');
  await expect(page.locator('#cartTotal')).toHaveText('0,00');
  await page.locator('.del').click();
  await expect(page.locator('[data-cart-empty]')).toBeVisible();
});

test('help fits a phone and decoration stays outside the reading area after resize', async ({page}) => {
  await page.setViewportSize({width:320,height:640});
  await page.goto('catalog/ultrarannie/alba/');
  const help = page.getByRole('button',{name:'Нужна помощь?'});
  const box = (await help.boundingBox())!;
  expect(box.width).toBeLessThanOrEqual(56);
  expect(box.height).toBeGreaterThanOrEqual(44);
  await expect(help.locator('svg')).toBeVisible();
  await help.click();
  const links = page.locator('#phone-help a:visible');
  expect(await links.evaluateAll(a => a.map(x => x.getAttribute('href')))).toEqual(['tel:+375296409298','tel:+375291803282']);
  await page.keyboard.press('Escape');
  await page.locator('.sortcard').scrollIntoViewIfNeeded();
  expect((await help.boundingBox())!.y + box.height).toBeLessThanOrEqual((await page.locator('main').boundingBox())!.y);
  await expect(page.locator('#berryField')).toBeHidden();
  await page.setViewportSize({width:1600,height:900});
  await expect(page.locator('#berryField')).toBeVisible();
  await expect.poll(() => page.evaluate(() => {
    const c = document.querySelector<HTMLCanvasElement>('#berryField')!;
    const ctx = c.getContext('2d')!;
    const rect = document.querySelector('.page')!.getBoundingClientRect();
    const x = Math.ceil(rect.left * c.width / innerWidth);
    const w = Math.floor(rect.width * c.width / innerWidth);
    return [ctx.getImageData(x,0,w,c.height).data.some(Boolean), ctx.getImageData(0,0,x,c.height).data.some(Boolean)];
  })).toEqual([false,true]);
});

test('seasonal prices remain visible, unknown saved varieties cannot contribute', async ({page}) => {
  await seed(page, [['aprika','Априка',1,2],['unknown','Старый сорт',40,3],['alba','Альба',1,2.5]]);
  await page.goto('cart/');
  await expect(page.locator('[data-slug=aprika] .tp')).toHaveText('появится: август');
  await expect(page.locator('[data-slug=aprika] .pr')).toHaveText('2,50 руб');
  await expect(page.locator('[data-slug=unknown] .tp')).toHaveText('Нет в каталоге');
  await expect(page.locator('[data-slug=unknown] .pr')).toBeEmpty();
  await expect(page.locator('#cartTotal')).toHaveText('2,50');
  await expect(page.locator('#priceNotice')).toBeHidden();
});

test('wide phone help remains clickable over the footer', async ({page}) => {
  await page.setViewportSize({width:1440,height:800});
  await page.goto('catalog/');
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  const help = page.getByRole('button',{name:'Нужна помощь?'});
  expect(await help.evaluate(button => {
    const {x,y,width,height} = button.getBoundingClientRect();
    return document.elementFromPoint(x+width/2,y+height/2)?.closest('button') === button;
  })).toBe(true);
  await help.click();
  await expect(page.locator('#phone-help a:visible')).toHaveCount(2);
});
