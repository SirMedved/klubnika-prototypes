import { test, expect } from '@playwright/test';

test('all berries follow the crown, fall in sequence, then return for the next shake', async ({page}) => {
  await page.goto('');
  const logo = page.locator('.bh-logo');
  await expect(logo).toBeVisible();
  const frame = (ms: number) => logo.evaluate((el, time) => {
    for (const a of el.getAnimations({subtree:true})) { a.pause(); a.currentTime = time; }
    return Array.from(el.querySelectorAll('.fall'), fruit => {
      const box = fruit.getBoundingClientRect();
      return {x:box.x, y:box.y, bottom:box.bottom, onBranch:new DOMMatrix(getComputedStyle(fruit).transform.replace('none','')).isIdentity};
    });
  }, ms);
  const initial = await frame(0);
  expect(initial).toHaveLength(10);
  const moving = await frame(150);
  expect(moving.every((f,i) => f.onBranch && f.x > initial[i].x + 1)).toBe(true);
  expect(await frame(750)).toEqual(initial);
  const falling = await frame(2000);
  expect(falling.every((f,i) => f.y > initial[i].y + 3)).toBe(true);
  const mid = await frame(2850);
  for (const side of [mid.filter(f => f.x < 100),mid.filter(f => f.x >= 100)]) {
    const ys = side.map(f=>f.y).sort((a,b)=>a-b);
    expect(ys).toHaveLength(5);
    expect(ys.slice(1).every((v,i)=>v-ys[i]>12)).toBe(true);
  }
  const landed = await Promise.all(initial.map(async (_, i) => (await frame(3600 + [0,1,0,1,2,3,4,2,3,4][i]*175))[i]));
  expect(landed.every((f,i) => f.y > falling[i].y)).toBe(true);
  const height = await page.evaluate(()=>innerHeight);
  for (const {bottom} of landed) expect(Math.abs(bottom - height)).toBeLessThan(3);
  expect(await frame(5000)).toEqual(initial);
  expect(await frame(5150)).toEqual(moving);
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

test('manual pause takes priority over the bear even with OS reduction', async ({page}) => {
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('');
  const bear = page.locator('.bh-logo');
  await page.locator('#pause-motion').click();
  await expect(bear).toBeDisabled();
  await expect(bear.locator('.tree')).toHaveCSS('animation-name','none');
  await page.locator('#pause-motion').click();
  await bear.click();
  await expect(bear.locator('.tree')).toHaveCSS('animation-name','none');
  await bear.click();
  await expect(bear.locator('.tree')).toHaveCSS('animation-name','shake');
});

test('demo starts on reload and ignores OS motion changes and legacy pause', async ({page}) => {
  await page.addInitScript(()=>sessionStorage.setItem('bear.paused','true'));
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('');
  await page.reload();
  for (const reducedMotion of ['reduce','no-preference','reduce'] as const) {
    await page.emulateMedia({reducedMotion});
    await expect(page.locator('.tree')).toHaveCSS('animation-duration','5s');
    await expect(page.locator('#berryField')).toBeVisible();
    await expect(page.locator('.track span').first()).toHaveCSS('animation-name','spring-scroll');
  }
});

test('after scrolling a visible tree the berries reach the new screen bottom', async ({page}) => {
  await page.goto('');
  await page.evaluate(()=>window.scrollTo(0,40));
  await page.waitForFunction(()=>scrollY===40);
  await expect.poll(()=>page.locator('.bh-logo').evaluate(logo=>{
    for(const animation of logo.getAnimations({subtree:true})) {
      animation.pause();
      animation.currentTime = 3600 + Number(animation.effect!.getTiming().delay);
    }
    const fruit = [...logo.querySelectorAll('.fall')];
    return fruit.filter(f=>Math.abs(f.getBoundingClientRect().bottom - innerHeight)<3).length;
  })).toBe(10);
});

test('outside the demo only the explicit production setting follows OS motion', async ({page}) => {
  await page.goto('');
  await page.evaluate(()=>delete document.body.dataset.demo);
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(page.locator('.tree')).toHaveCSS('animation-name','none');
  await expect(page.locator('#berryField')).toBeHidden();
  await expect(page.locator('.track span').first()).toHaveCSS('animation-name','none');
  await page.emulateMedia({reducedMotion:'no-preference'});
  await expect(page.locator('.tree')).toHaveCSS('animation-duration','5s');
  await expect(page.locator('#berryField')).toBeVisible();
});
