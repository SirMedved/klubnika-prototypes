import { test, expect } from '@playwright/test';

test('approved nursery choices reach the storefront', async ({page})=>{
  await page.goto('');
  await expect(page.locator('header')).not.toContainText('klubnika-minsk.by');
  await expect(page.locator('footer .brand')).toHaveText('Клубника-Минск');
  const green = 'rgb(0, 130, 48)';
  await expect(page.locator('.track')).toHaveCSS('color',green);
  const title = page.getByRole('heading',{name:'Рекомендуемые сорта'});
  await expect(title).toHaveCSS('color',green);
  for (const width of [320,375,376,390,540,700,701,768,1000,1001,1024,1440]) {
    await page.setViewportSize({width,height:844});
    await page.evaluate(()=>document.fonts.ready);
    const first = (await page.locator('.pcard').nth(0).boundingBox())!;
    const second = (await page.locator('.pcard').nth(1).boundingBox())!;
    const end = first.y === second.y ? second : first;
    const box = (await title.boundingBox())!;
    expect(box.x).toBeCloseTo(first.x,0);
    expect(box.x + box.width).toBeCloseTo(end.x + end.width,0);
    const line = await title.locator('span').evaluate(n=>{
      const text = document.createRange();
      text.selectNodeContents(n);
      return {lines:text.getClientRects().length, fits:n.scrollWidth<=n.clientWidth, size:parseFloat(getComputedStyle(n).fontSize)};
    });
    expect(line.lines).toBe(1);
    expect(line.fits).toBe(true);
    expect(line.size).toBeGreaterThan(width<=700 ? 21 : 25);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
  }
  await page.locator('.intro .root-button').click();
  await expect(page.locator('#root-detail img')).toHaveAttribute('src',/roots-4.webp$/);
  await page.goto('catalog/');
  await expect(page.locator('.lead strong')).toHaveCSS('color',green);
  await expect(page.locator('.lead')).toContainText('3,00 бел. руб. Минимальный заказ одного сорта');
  await expect(page.locator('.lead strong')).toContainText('5 штук');
});

test('the three updated blueberry photos are marked and credited', async ({page})=>{
  await page.goto('prototypes/');
  const marks = page.locator('.blue-samples a:has(small)');
  const background = await page.locator('html').evaluate(el=>getComputedStyle(el).backgroundColor);
  await expect(marks.first()).toHaveCSS('background-color',background);
  await expect(marks.locator('b')).toHaveText(['1. Дюк','5. Блюкроп','15. Легаси']);
  for (const [slug,host] of [['duke','www.fallcreeknursery.com'],['bluecrop','zpitomnik.ru'],['legacy','agro-landing.com.ua']]) {
    await page.goto('catalog/golubika/'+slug+'/');
    const credit = page.locator('.credit a');
    expect(new URL((await credit.getAttribute('href'))!).hostname).toBe(host);
    await expect(page.locator('.main-ph img')).toHaveAttribute('src',new RegExp('/'+slug+'[.]webp$'));
  }
});
