import { readFileSync } from 'node:fs';
import { test, expect, type Page } from '@playwright/test';

const picks = 'alba asia malwina brila aprika clery aleksandra kupchiha-zemklubnika murano vivara molling-stoletie genri chamora-turusi vivaldi rozariya rabunda kimberli eliane sandra roksana'.split(' ');
const retired = 'tvist avrora-munira rubi-dzhem olimpiya primi antea randevu fronteras allegro dali gloriel dzhusi klodiya florida-brilliance francheska darselekt sapore osiris leyr flaminiya manon-de-frez bianka hanselola verona florens skala dzholi magnus edvina audzhi valiant petra aniya kapri florida-byuti ksante rikas fevori monterrey'.split(' ');

async function fits(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
}

test('family picks, Aprica availability and retired varieties', async ({page}) => {
  await page.goto('');
  const cards = page.locator('article.pcard');
  expect(await cards.locator('a.name').evaluateAll(links => links.map(a => a.getAttribute('href')?.split('/').at(-2)))).toEqual(picks);
  await expect(cards.nth(4).locator('[data-add]')).toBeEnabled();
  expect(await cards.evaluateAll(items => items.every(item => item.querySelector('a.ph')?.getAttribute('href') === item.querySelector('a.name')?.getAttribute('href')))).toBe(true);
  await page.goto('catalog/');
  for (const selector of ['tr[data-item]', 'article.pcard']) {
    const stopped = page.locator(selector, {hasText:'Отказались от выращивания'});
    expect(await stopped.evaluateAll(rows => rows.map(row => row.querySelector('a')?.pathname.split('/').at(-2)).sort())).toEqual([...retired].sort());
    await expect(stopped.locator('[data-add]')).toHaveCount(0);
  }
  await expect(page.locator('tr[data-avail=yes]')).toHaveCount(56);
  await expect(page.locator('tr[data-item]', {hasText:'на испытании'})).toHaveCount(4);
});

for (const path of ['catalog/', 'catalog/golubika/']) {
  test(path + ' names and photos link to matching pages in both views', async ({page}) => {
    await page.goto(path);
    const rows = await page.locator('tr[data-item]').evaluateAll(items => items.map(row => {
      const link = row.querySelector('a.product')!.cloneNode(true) as HTMLAnchorElement;
      link.querySelectorAll('small').forEach(el => el.remove());
      return [link.textContent?.trim(), link.getAttribute('href')];
    }));
    expect(rows.length).toBe(path === 'catalog/' ? 99 : 15);
    await fits(page);
    await page.getByRole('button',{name:'Фото'}).click();
    const cards = await page.locator('article[data-item]').evaluateAll(items => items.map(card => ({
      name:card.querySelector('.name')!.textContent!,
      href:card.querySelector('.name')!.closest('a')!.getAttribute('href'),
      photo:card.querySelector('.ph')!.closest('a')!.getAttribute('href'),
    })));
    expect(cards).toHaveLength(rows.length);
    for (const {name,href,photo} of cards) {
      expect(photo).toBe(href);
      expect(rows.find(row => row[1] === href)?.[0]).toBe(name);
      const html = readFileSync('dist/' + href!.slice(href!.indexOf('catalog/')) + 'index.html', 'utf8');
      expect(html.match(/<h1[^>]*>([^<]+)/)?.[1]?.trim()).toBe(name);
    }
    await fits(page);
  });
}

test('manual nursery gallery, playback and pause', async ({page}) => {
  const media: string[] = [];
  page.on('request', r => { if (/\.(mp4|webm)$/.test(r.url())) media.push(r.url()); });
  await page.goto('');
  const buttons = page.locator('#heroDots button');
  const current = page.locator('#heroAcc figure:visible');
  await expect(buttons).toHaveCount(6);
  await expect(current.locator("img")).toHaveAttribute("src",/fair\.webp$/);
  expect(await buttons.last().evaluate(b => Math.abs(b.getBoundingClientRect().right - b.parentElement!.getBoundingClientRect().right))).toBeLessThan(.5);
  const photos = [
    [/\/nursery\/fair\.webp$/, 'Дожинки 2026'],
    [/\/_astro\/plant\./, 'Часть нашей плантации'],
    [/\/nursery\/pots\.webp$/, 'Рассада Мурано в стаканчиках по 0,4 л. Видно, как корни оплели ком земли.'],
    [/\/_astro\/boxes\./, 'Коробки с рассадой перед отправкой'],
    [/\/_astro\/pickup\./, 'Отправка по почте'],
  ] as const;
  for (const [i, [source, caption]] of photos.entries()) {
    await buttons.nth(i).click();
    await expect(current.locator('figcaption')).toHaveText(caption);
    await expect.poll(() => current.locator('img').evaluate((img: HTMLImageElement) => img.currentSrc)).toMatch(source);
    await expect.poll(() => current.locator('img').evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
    if ([0,1,4].includes(i)) {
      const label = (await current.locator('figcaption').boundingBox())!;
      const photo = (await current.locator('img').boundingBox())!;
      expect(label.y).toBeGreaterThan(photo.y);
      expect(label.y+label.height).toBeLessThan(photo.y+photo.height);
    }
    await current.locator('button').click();
    const zoom = page.locator('#gallery-view');
    await expect(zoom).toBeVisible();
    await expect(zoom.locator('img')).toHaveAttribute('src', source);
    await expect(zoom.locator('.caption')).toHaveText(caption);
    await zoom.locator('img').evaluate((img:HTMLImageElement)=>img.decode());
    const renderedWidth = (img:HTMLImageElement) => Math.min(img.clientWidth,img.clientHeight*img.naturalWidth/img.naturalHeight);
    expect(await zoom.locator('img').evaluate(renderedWidth)).toBeGreaterThan(await current.locator('img').evaluate(renderedWidth));
    await page.keyboard.press('Escape');
    await fits(page);
  }
  await buttons.last().click();
  await expect(current.locator('figcaption')).toHaveText('Видео с ярмарки. Наши саженцы и плодоносящие кусты клубники.');
  const video = page.locator('video');
  await expect(video).toHaveAttribute('poster', /\/nursery\/poster\.webp$/);
  await expect(video).toBeVisible();
  for (const ext of ['webm', 'mp4']) {
    const response = await page.request.head('nursery/fair.' + ext);
    expect(response.headers()['content-type']).toBe('video/' + ext);
  }
  await expect(video).toHaveJSProperty('controls',true);
  await expect(video).toHaveJSProperty('muted',false);
  await expect(video).toHaveJSProperty('paused',true);
  expect(media).toEqual([]);
  await video.evaluate((v: HTMLVideoElement) => v.play());
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime)).toBeGreaterThan(0);
  await expect.poll(() => video.evaluate(v => (v as HTMLVideoElement & { webkitAudioDecodedByteCount: number }).webkitAudioDecodedByteCount)).toBeGreaterThan(0);
  await buttons.last().click();
  await expect(video).toHaveJSProperty('paused',false);
  await buttons.first().click();
  await expect(video).toHaveJSProperty('paused',true);
  await expect(current).toContainText('Дожинки 2026');
});

test('the postal label stays inside the portrait photo in a short window', async ({page})=>{
  await page.setViewportSize({width:1440,height:400});
  await page.goto('');
  await page.locator('#heroDots button').nth(4).click();
  await page.evaluate(()=>document.fonts.ready);
  for (const selector of ['#heroAcc figure:visible','#gallery-view']) {
    const view=page.locator(selector);
    const label=(await view.getByText('Отправка по почте').boundingBox())!;
    const photo=(await view.locator('img').boundingBox())!;
    expect(label.x).toBeGreaterThanOrEqual(photo.x);
    expect(label.x+label.width).toBeLessThanOrEqual(photo.x+photo.width);
    if (selector.startsWith('#hero')) await view.locator('button').click();
    await page.locator('#gallery-view img').evaluate((n:HTMLImageElement)=>n.decode());
  }
});

test('legacy cart omits fruiting labels and excludes newly retired plants', async ({page}) => {
  await page.goto('');
  await page.evaluate(() => localStorage.setItem('km-cart-v2',JSON.stringify(
    ['alba','murano','primi'].map((slug,i) => ({slug,name:slug,qty:2,price:i===1?3:2.5,href:'#',type:i===1?'НСД':'однократного плодоношения (КСД)'}))
  )));
  await page.goto('cart/');
  await expect(page.locator('#cartRows .tp')).toHaveText(['','','Отказались от выращивания']);
  await expect(page.locator('#cartTotal')).toHaveText('11,00');
  await fits(page);
});

test('spring controls, selected roots and reduced motion', async ({page}) => {
  await page.goto('catalog/');
  const ticker = page.locator('.track span').first();
  await expect(ticker).toHaveCSS('animation-name','spring-scroll');
  const pause = page.locator('#pause-motion');
  await pause.click();
  await expect(ticker).toHaveCSS('animation-name','none');
  await expect(pause).toHaveText('Продолжить');
  await expect(page.locator('.bh-logo .tree')).toHaveCSS('animation-name','none');
  await pause.click();
  await expect(ticker).toHaveCSS('animation-name','spring-scroll');
  const root = page.locator('tr[data-name="априка"] .roots');
  await expect(root).toBeVisible();
  await expect(root).toHaveAttribute('src',/roots-4\.webp$/);
  expect(await root.evaluate(async (el:HTMLImageElement) => { await el.decode(); return el.height; })).toBeGreaterThan(30);
  await expect(page.locator('tr[data-item] .product + button .roots')).toHaveCount(99);
  await page.emulateMedia({ reducedMotion:'reduce' });
  await expect(pause).toBeVisible();
  await expect(page.locator('.bh-logo .tree')).toHaveCSS('animation-name','shake');
  await expect(page.locator('#berryField')).toBeVisible();
  await expect(ticker).toHaveCSS('animation-name','spring-scroll');
  await expect(page.locator('nav.main a').first()).toHaveCSS('animation-name','spring-press');
  await page.goto('cart/');
  await expect(page.locator('nav.main [aria-current]')).toHaveText('Корзина', {useInnerText:true});
});

test('root ball opens large enough to inspect, without following the variety link', async ({page}) => {
  await page.goto('catalog/?q=Априка');
  for (const selector of ['tr[data-item]', 'article.pcard']) {
    const trigger = page.locator(selector+':visible').getByRole('button',{name:/корни/i});
    const name = page.locator(selector+':visible').locator('.product span, .name');
    const label = (await name.boundingBox())!, button = (await trigger.boundingBox())!;
    expect(button.x).toBeGreaterThan(label.x + label.width);
    expect(Math.abs(button.y + button.height/2 - label.y - label.height/2)).toBeLessThan(2);
    await trigger.click();
    const modal = page.getByRole('dialog',{name:/рассада/i});
    await expect(modal).toBeVisible();
    expect((await modal.locator('img').boundingBox())!.width).toBeGreaterThan(220);
    await modal.getByRole('button',{name:'Закрыть'}).click();
    await expect(trigger).toBeFocused();
    await page.getByRole('button',{name:'Фото'}).click();
  }
});

test('both catalogs identify the active crop on details without duplicate navigation', async ({page}) => {
  for (const [path, name] of [['golubika/duke', 'Голубика'],['rannie/fler','Клубника']] as const) {
    await page.goto('catalog/' + path + '/');
    await expect(page.locator('nav.main [aria-current]')).toHaveText(name);
    await expect(page.locator('.spring a')).toHaveCount(0);
    await expect(page.locator('nav.main a')).toHaveCount(8);
  }
});

test('the category outlines move and the announcement can be read in full on pause', async ({page}) => {
  await page.goto('catalog/');
  const cats = page.locator('.cats .cat');
  const outlines = () => cats.evaluateAll(nodes => nodes.map(n => getComputedStyle(n,'::before').backgroundImage));
  const before = await outlines();
  expect(before).toHaveLength(6);
  await expect.poll(async () => (await outlines()).every((v,i) => v !== before[i])).toBe(true);
  await expect(cats.first()).toHaveCSS('background-color','rgb(236, 203, 96)');
  await expect(cats.nth(1)).toHaveCSS('background-color','rgb(67, 133, 190)');
  expect((await cats.last().boundingBox())!.y).toBeLessThan((await page.locator('main').boundingBox())!.y + 800);
  const pause = page.locator('#pause-motion');
  await pause.click();
  const track = page.locator('.track');
  await expect(track.locator('span:visible')).toHaveText('Уважаемые друзья! Мы начинаем приём предзаказов на рассаду клубники и голубики на весну 2027 года. Выбирайте сорта для своей грядки.');
  expect(await track.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  await expect(page.locator('#berryField')).toBeHidden();
  expect(await cats.evaluateAll(nodes => nodes.map(n => n.getAnimations({subtree:true}).length))).toEqual([0,0,0,0,0,0]);
  await pause.click();
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(page.locator('#berryField')).toBeVisible();
  const resumed = await outlines();
  await expect.poll(async () => (await outlines()).every((v,i) => v !== resumed[i])).toBe(true);
});

test('postal terms and the telephone order line are easy to find', async ({page}) => {
  await page.goto('order/');
  const fifth = page.locator('.steps .s').nth(4);
  await expect(fifth.locator('strong')).toHaveText('Приём заказов');
  await expect(fifth.locator('a')).toHaveAttribute('href','tel:+375291803282');
  const post = page.locator('.cards3 .c',{hasText:'Белпочта'}).locator('dd strong');
  await expect(post).toHaveText(['(полные коробки по 30 кустов)', '(Одна коробка на 30 кустов оплачивается наложенным платежом. От двух коробок об оплате договоримся по телефону.)']);
  for (const el of [fifth.locator('strong'), post.first(), post.last()]) {
    await expect(el).toHaveCSS('font-weight','800');
    await expect(el).toHaveCSS('color','rgb(28, 27, 26)');
  }
  await expect(page.locator('figure:has(img[src*="pickup"]) figcaption')).toHaveText('Привезли коробки с рассадой на почту');
  await fits(page);
});

test('nursery story opens the same photo and the ticker completes a seamless cycle', async ({page}) => {
  await page.goto('');
  await page.locator('.intro .root-button').click();
  await expect(page.locator('#root-detail')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.evaluate(() => document.fonts.ready);
  const positions = await page.locator('.track').evaluate(track => {
    const [first, next] = [...track.querySelectorAll('span')];
    const animations = track.getAnimations({subtree:true});
    const at = (fraction:number) => {
      for (const a of animations) {
        a.pause();
        a.currentTime = Number(a.effect!.getTiming().duration) * fraction;
      }
      return [first!.getBoundingClientRect().left, next!.getBoundingClientRect().left];
    };
    return [at(0),at(.5),at(.99999)];
  });
  const [start,middle,end] = positions;
  expect(middle![0]).toBeLessThan(start![0]! - 500);
  expect(Math.abs(end![1]! - start![0]!)).toBeLessThan(1);
});
