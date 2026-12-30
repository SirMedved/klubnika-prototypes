import sharp from 'sharp';
import { test, expect } from '@playwright/test';

test('a whole berry crosses the top of the catalogue caption', async ({page}) => {
  await page.clock.install();
  await page.goto('catalog/');
  await page.evaluate(() => document.fonts.ready);
  await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now()) + 500));
  const top = await page.locator('.cats .cap').evaluate(async caption => {
    caption.scrollIntoView({block:'center'});
    const {x,y,width} = caption.getBoundingClientRect();
    const canvas = document.querySelector<HTMLCanvasElement>('#berryField')!;
    const berry = new Image();
    berry.src = canvas.dataset.sprite!;
    await berry.decode();
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0,0,innerWidth,innerHeight);
    const left = Math.round(x + width/2);
    ctx.drawImage(berry,left-25,Math.round(y)-25,50,50);
    return {left:left-10,top:Math.round(y)-9};
  });
  const image = await page.screenshot({scale:'css'});
  const pixels = await sharp(image).extract({...top,width:20,height:12}).removeAlpha().raw().toBuffer();
  for (let row=0; row<12; row++) {
    const stripe = pixels.subarray(row*60,(row+1)*60);
    expect(stripe.some((r,i) => i%3===0 && r>190 && stripe[i+1]!<90 && stripe[i+2]!<90), 'row '+row).toBe(true);
  }
});

test('pickup, planting season and manual sending instructions agree', async ({page}) => {
  const pickup = 'Минск, возле магазина «Материк» (со стороны «Садового мира»)';
  await page.goto('order/');
  await expect(page.locator('.cards3 b').first()).toHaveText(pickup);
  await expect(page.locator('.cards3 dd').first()).toHaveText('четверг, 18:00-19:00');
  await expect(page.locator('meta[name=description]')).toHaveAttribute('content', /Материк.*Садового мира/);
  await expect(page.locator('.steps')).toContainText('Telegram, Viber или WhatsApp');
  await expect(page.locator('footer')).toContainText('Любители Клубники! Все цены, указанные на сайте, имеют информационный характер. Сайт не является интернет-магазином.');
  await expect(page.locator('footer')).toContainText('Сайт https://klubnika-minsk.by/ является ИНТЕРНЕТ-ВИТРИНОЙ, носит рекламно-информационный характер.');
  await expect(page.locator('footer')).toContainText('Наличие и итоговую стоимость подтвердим по телефону или в переписке.');
  await expect(page.locator('.foot-bottom')).toContainText('Согласуем заказ по телефону или в переписке.');
  await page.goto('faq/');
  const faq = page.locator('.faq');
  await faq.getByText('Где забрать заказ в Минске?').click();
  await expect(faq.getByText(pickup+', четверг, 18:00-19:00.')).toBeVisible();
  await faq.getByText(/Когда лучше сажать/).click();
  await expect(faq.getByText(/до поздней осени.*погода.*до ноября/)).toBeVisible();
  await faq.getByText('Как оплатить заказ?').click();
  await expect(faq.getByText(/Скопируйте заявку.*Telegram, Viber или WhatsApp.*Отправить/)).toBeVisible();
});

test('both tree examples follow the demo and stop on request', async ({page}) => {
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('prototypes/');
  await page.locator('#show-trees').click();
  const trees = page.locator('#tree-view');
  const bears = trees.locator('.bh-logo');
  await expect(trees).toBeVisible();
  await expect(trees.locator('.fall')).toHaveCount(20);
  for (const reducedMotion of ['reduce','no-preference','reduce'] as const) {
    await page.emulateMedia({reducedMotion});
    const positions = () => trees.locator('.fall').evaluateAll(fruit=>fruit.map(f=>f.getBoundingClientRect().top));
    const before = await positions();
    await expect.poll(async () => {
      const now = await positions();
      return [0,10].map(i=>Math.abs(now[i]! - before[i]!) > 1);
    }).toEqual([true,true]);
  }
  await bears.last().click();
  await expect(bears.last().locator('.tree')).toHaveCSS('animation-name','none');
  await expect(bears.first().locator('.tree')).toHaveCSS('animation-name','shake');
  await bears.last().click();
  await trees.getByText('Пауза').click();
  for (const bear of await bears.all()) await expect(bear).toBeDisabled();
  await expect(page.locator('#berryField')).toBeHidden();
  const paused = await page.locator('.bh-logo .fall').evaluateAll(fruit=>fruit.map(f=>getComputedStyle(f).animationName));
  expect(paused).toEqual(Array(30).fill('none'));
  await trees.getByText('Продолжить').click();

  const seek = (ms:number) => trees.evaluate(async (el,time) => {
    const animations = el.getAnimations({subtree:true});
    for (const a of animations) a.pause();
    await Promise.all(animations.map(a=>a.ready));
    for (const a of animations) a.currentTime = time + Number(a.effect!.getTiming().delay);
  },ms);
  await seek(2500);
  const scene = (await bears.last().locator('.scene').boundingBox())!;
  const top = Math.ceil(scene.y + scene.height) + 10;
  const pixels = await sharp(await page.screenshot({scale:'css'})).extract({
    left: Math.floor(scene.x), top, width: Math.floor(scene.width), height:page.viewportSize()!.height-top
  }).removeAlpha().raw().toBuffer();
  expect(pixels.some((red,i)=> i%3===0 && red>190 && pixels[i+1]!<90 && pixels[i+2]!<90)).toBe(true);
  await seek(3020);
  const bottoms = await trees.evaluate(el => {
    return [...el.querySelectorAll('.bh-logo')].map(logo=>{
      const ground = logo.getBoundingClientRect().bottom;
      return [...logo.querySelectorAll('.fall')].map(f => {
        const {top,bottom} = f.getBoundingClientRect();
        return [bottom<=ground, top<innerHeight && bottom>=innerHeight-20 && getComputedStyle(f).opacity==='1'];
      });
    });
  });
  expect(bottoms[0]).toEqual(Array(10).fill([true,false]));
  expect(bottoms[1]).toEqual(Array(10).fill([false,true]));
  await page.keyboard.press('Escape');
  await expect(page.locator('#show-trees')).toBeFocused();
});

test('the original wordmark stays still while the new lettering cycles and pauses', async ({page}) => {
  await page.goto('prototypes/');
  await page.emulateMedia({reducedMotion:'reduce'});
  const current = page.locator('#wordmark + p');
  await expect(current).toContainText('В шапке сейчас логотип 26А и ярко-зелёные номера 27Б.');
  await expect(current.getByRole('link')).toHaveAttribute('href','/klubnika-prototypes/variant2/');
  const marks = page.locator('.comparison .wordmark');
  await expect(marks).toHaveCount(2);
  const old = marks.first(), rainbow = marks.last();
  const original = await old.screenshot();
  const before = await rainbow.screenshot();
  expect(before.equals(original)).toBe(false);
  await expect.poll(async ()=>before.equals(await rainbow.screenshot())).toBe(false);
  expect(original.equals(await old.screenshot())).toBe(true);
  await page.locator('#pause-motion').click();
  const paused = await rainbow.screenshot();
  await page.emulateMedia({reducedMotion:'no-preference'});
  expect(paused.equals(await rainbow.screenshot())).toBe(true);
  await page.locator('#pause-motion').click();
  await expect.poll(async ()=>paused.equals(await rainbow.screenshot())).toBe(false);
  const phones = page.locator('.phone-sample');
  for (const sample of await phones.all()) {
    await expect(sample.locator('strong')).toHaveText(['+375 29 180 32 82','+375 29 640 92 98']);
  }
  await expect(phones.first().locator('strong').first()).toHaveCSS('color','rgb(219, 16, 22)');
  await expect(phones.last().locator('strong').first()).toHaveCSS('color','rgb(0, 166, 51)');
});

test('the header line fits the logo and every navigation rim moves until paused', async ({page})=>{
  await page.goto('');
  const subtitle=page.locator('.bh-sub');
  await expect(subtitle).toHaveText('РАССАДА КЛУБНИКИ В БЕЛАРУСИ');
  await expect(subtitle).toHaveCSS('color',await page.locator('nav.main a').first().evaluate(n=>getComputedStyle(n).backgroundColor));
  await page.evaluate(()=>document.fonts.ready);
  for(const width of [320,390,661,768,1024,1111,1440]){
    await page.setViewportSize({width,height:844});
    const ratio=await subtitle.evaluate(n=>{
      const r=document.createRange();
      r.selectNodeContents(n);
      return r.getBoundingClientRect().width/n.clientWidth;
    });
    expect(ratio).toBeGreaterThan(.88);
    expect(ratio).toBeLessThanOrEqual(1);
  }
  const rims=()=>page.locator('nav.main a').evaluateAll(nodes=>nodes.map(n=>getComputedStyle(n,'::before').backgroundImage));
  const before=await rims();
  expect(before.filter(s=>s.includes('conic-gradient'))).toHaveLength(8);
  await expect.poll(async()=>(await rims()).filter((r,i)=>r!==before[i]).length).toBe(8);
  await page.locator('#pause-motion').click();
  const stopped=await rims();
  await page.waitForTimeout(150);
  expect(await rims()).toEqual(stopped);
});

test('the nursery caption describes the custom containers', async ({page}) => {
  await page.goto('about/');
  const photo = page.locator('figure:has(img[src*="sort-tray"])');
  await expect(photo.locator('figcaption')).toHaveText('Процесс выращивания клубники осуществляется в специально разработанных и изготовленных нами контейнерах');
  await expect(photo.locator('img')).toHaveAttribute('alt','Кусты клубники с ягодами в специальных контейнерах');
  await expect(photo.locator('figcaption')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
});

test('the header keeps 26А and both telephone links use 27Б', async ({page}) => {
  await page.goto('');
  await expect(page.locator('.bh-name img')).toHaveAttribute('src', /\/prototypes\/logo2\.svg$/);
  const links = page.locator('.bh-contacts > div > a[href^="tel:"]').filter({hasText:/375/});
  await expect(links).toHaveText(['+375 29 180 32 82', '+375 29 640 92 98']);
  await expect(links.first()).toHaveAttribute('href','tel:+375291803282');
  await expect(links.last()).toHaveAttribute('href','tel:+375296409298');
  for (const link of await links.all()) {
    await expect(link).toHaveCSS('color','rgb(0, 166, 51)');
    await expect(link).toHaveCSS('-webkit-text-stroke-color','rgb(255, 252, 240)');
    await expect(link.locator('span')).toHaveCSS('color','rgb(0, 166, 51)');
  }
  await expect(page.locator('.bh-contacts .lbl')).toHaveText(['Рита, приём заказов', 'Владимир, консультация']);
});
