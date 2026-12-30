import { test, expect } from '@playwright/test';

test('one rapid purchase, independent quantity steps and guided checkout', async ({page}) => {
  await page.goto('catalog/ultrarannie/alba/');
  const buy = page.locator('.sortcard [data-add]');
  await buy.click();
  await page.locator('#deliveryPicker [value=pickup]').check();
  await page.getByText('Подтвердить добавление').click();
  await expect(page.locator('#toast a')).toBeVisible();
  await page.locator('.sortcard .qty input').fill('1');
  await buy.dblclick({delay:40});
  await page.locator('#toast a').click();
  const amount = page.locator('#cart-alba');
  await expect(amount).toHaveValue('6');
  await page.locator('.cart-row [data-step="1"]').click();
  await expect(amount).toHaveValue('7');
  await page.locator('.cart-row [data-step="1"]').dblclick();
  await expect(amount).toHaveValue('9');
  await page.locator('#nextAction').click();
  await expect(amount).toBeFocused();
  await amount.fill('15');
  await amount.blur();
  await page.locator('#nextAction').click();
  await expect(page.locator('#fName')).toBeFocused();
  await page.locator('#fName').fill('Проверка');
  await page.locator('#fPhone').fill('+375291111111');
  await page.locator('#nextAction').click();
  await expect(page.locator('#orderResult')).toBeVisible();
  await expect(page.locator('#orderText')).not.toHaveValue(/рос\. руб/);
  await amount.fill('16');
  await expect(page.locator('#orderResult')).toBeHidden();
});

for (const width of [320,390,768,1024,1280,1440]) test('header, fruit and fields at '+width, async ({page})=>{
  await page.setViewportSize({width,height:844});
  await page.goto('cart/');
  await page.evaluate(()=>document.fonts.ready);
  for (const area of ['header','footer']) {
    const social = page.locator(area+' .social');
    const link = social.getByRole('link',{name:'WhatsApp'});
    await expect(link).toHaveAttribute('href','https://wa.me/375291803282');
    await expect(link.locator('svg')).toBeVisible();
    expect(await social.evaluate(el=>el.scrollWidth <= el.clientWidth)).toBe(true);
    expect(await social.locator('a').evaluateAll(nodes=>new Set(nodes.map(n=>n.getBoundingClientRect().top)).size)).toBe(1);
  }
  const photo = (await page.locator('.bh-photo').boundingBox())!;
  const medal = (await page.locator('.photo-wrap .brand').boundingBox())!;
  expect(medal.x).toBeLessThan(photo.x+photo.width);
  expect(medal.y).toBeLessThan(photo.y+photo.height);
  expect(medal.x+medal.width).toBeGreaterThan(photo.x+photo.width);
  expect(medal.y+medal.height).toBeGreaterThan(photo.y+photo.height);
  expect(await page.locator('.bh-contacts a[href^="tel:"]').first().evaluate(n=>parseFloat(getComputedStyle(n).fontSize))).toBeCloseTo(Math.min(60,Math.max(52,width*.042)));
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
  await page.evaluate(()=>localStorage.setItem('km-cart-v2',JSON.stringify([{slug:'alba',qty:15,name:'Альба',type:'',price:2.5,href:'/'}])));
  await page.reload();
  const name = (await page.locator('#fName').boundingBox())!;
  const phone = (await page.locator('#fPhone').boundingBox())!;
  if(width>700) expect(phone.y).toBe(name.y);
  else expect(phone.y).toBeGreaterThan(name.y+name.height);
});

test('the walkthrough and trial cart never write an order', async ({page})=>{
  await page.goto('prototypes/');
  const tour = page.locator('.tour');
  await tour.locator('summary').click();
  for (const step of [1,2,3,4]) {
    await expect(tour.locator('section:visible')).toContainText(step+' из 4');
    await tour.locator('button').last().click();
  }
  await expect(tour.locator('section:visible')).toHaveCount(0);
  await expect(page.locator('#example-hint')).toContainText('ещё 1 шт.');
  await page.locator('#example-more').click();
  await expect(page.locator('#example-hint')).toContainText('имя и телефон');
  const go = page.locator('#tour-go');
  for(const label of ['Клубника','Альба','В корзину','Самовывоз','Подтвердить добавление','Перейти в корзину','Добавить ещё 10 кустов']) {
    await expect(go).toHaveText(label);
    await go.click();
  }
  await expect(page.locator('#tour-hint')).toContainText('15 кустов');
  await expect(page.locator('.blue-samples a')).toHaveCount(15);
  expect(await page.evaluate(()=>localStorage.getItem('km-cart-v2'))).toBeNull();
});

test('the rim has no stripe through the face and cannot widen the phone viewport', async ({page})=>{
  await page.setViewportSize({width:390,height:820});
  await page.goto('');
  await page.evaluate(()=>document.fonts.ready);
  const frames = await page.locator('.photo-wrap .coin').evaluate(coin=>{
    const animations = coin.getAnimations({subtree:true});
    return [0,220,440,650,1024,1200,1600,2390,2624,2900].map(t=>{
      for (const a of animations) {a.pause();a.currentTime=t;}
      return [document.documentElement.scrollWidth,Number(getComputedStyle(coin,'::before').opacity)];
    });
  });
  expect(frames.map(f=>f[0])).toEqual(frames.map(()=>390));
  expect(frames.map(f=>f[1])).toEqual([0,0,0,0,1,0,0,0,1,0]);
});

test('all category buttons are reachable on short screens', async ({page})=>{
  await page.setViewportSize({width:1280,height:768});
  await page.goto('catalog/');
  const last = page.locator('.cats .blueberry');
  await last.evaluate(el=>el.scrollIntoView({block:'center'}));
  await expect(last).toBeInViewport({ratio:1});
});
