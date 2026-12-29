import { test, expect } from '@playwright/test';

test('all berries follow the crown, fall together, then return for the next shake', async ({page}) => {
  await page.goto('');
  const logo = page.locator('.bh-logo');
  await expect(logo).toBeVisible();
  const frame = (ms: number) => logo.evaluate((el, time) => {
    for (const a of el.getAnimations({subtree:true})) { a.pause(); a.currentTime = time; }
    return Array.from(el.querySelectorAll('.fall'), fruit => {
      const box = fruit.getBoundingClientRect();
      return {x:box.x, y:box.y, onBranch:new DOMMatrix(getComputedStyle(fruit).transform.replace('none','')).isIdentity};
    });
  }, ms);
  const initial = await frame(0);
  expect(initial).toHaveLength(10);
  const moving = await frame(300);
  expect(moving.every((f,i) => f.onBranch && f.x > initial[i].x + 1)).toBe(true);
  expect(await frame(1500)).toEqual(initial);
  const falling = await frame(2000);
  expect(falling.every((f,i) => f.y > initial[i].y + 3)).toBe(true);
  const landed = await frame(2600);
  expect(landed.every((f,i) => f.y > falling[i].y)).toBe(true);
  expect(await frame(10000)).toEqual(initial);
  expect(await frame(10300)).toEqual(moving);
});

test('phone help is opt-in and only the first addition points to the cart', async ({page}) => {
  await page.goto('catalog/ultrarannie/');
  const help = page.locator('#phone-help');
  await expect(help).toBeHidden();
  await page.getByRole('button',{name:'Нужна помощь?'}).click();
  await expect(help.locator('a[href^="tel:"]')).toHaveCount(2);
  await expect(help).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(help).toBeHidden();
  const add = page.locator('tr',{hasText:'Альба'}).getByRole('button',{name:'В корзину'});
  await add.click();
  await page.locator('#deliveryPicker [value=pickup]').check();
  await page.getByText('Подтвердить добавление').click();
  await expect(page.locator('.cart-point')).toBeInViewport();
  await page.reload();
  await add.click();
  await expect(page.locator('#toast')).toBeVisible();
  await expect(page.locator('.cart-point')).toHaveCount(0);
});

test('global pause and reduced motion take priority over clicking the bear', async ({page}) => {
  await page.goto('');
  const bear = page.locator('.bh-logo');
  for (const mode of ['pause','reduce']) {
    if (mode === 'pause') await page.locator('#pause-motion').click();
    else await page.emulateMedia({reducedMotion:'reduce'});
    await bear.scrollIntoViewIfNeeded();
    const box = (await bear.boundingBox())!;
    await page.mouse.click(box.x+box.width/2, box.y+box.height/2);
    await expect(bear.locator('.tree')).toHaveCSS('animation-name','none');
    if (mode === 'pause') await page.locator('#pause-motion').click();
    else await page.emulateMedia({reducedMotion:'no-preference'});
    await expect(bear.locator('.tree')).not.toHaveCSS('animation-name','none');
  }
});
