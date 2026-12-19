import { readFileSync } from 'node:fs';
import { test, expect, type Page } from '@playwright/test';

const picks = 'alba asia malwina brila aprika clery aleksandra kupchiha-zemklubnika murano vivara molling-stoletie genri chamora-turusi vivaldi rozariya rabunda kimberli eliane sandra roksana'.split(' ');
const retired = 'tvist avrora-munira rubi-dzhem olimpiya primi antea randevu fronteras allegro dali gloriel dzhusi klodiya florida-brilliance francheska darselekt sapore osiris leyr flaminiya manon-de-frez bianka hanselola verona florens skala dzholi magnus edvina audzhi valiant petra aniya kapri florida-byuti ksante rikas fevori monterrey'.split(' ');

async function fits(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
}

test('family picks, seasonal availability and retired varieties', async ({page}) => {
  await page.goto('');
  const cards = page.locator('article.pcard');
  expect(await cards.locator('a.name').evaluateAll(links => links.map(a => a.getAttribute('href')?.split('/').at(-2)))).toEqual(picks);
  await expect(cards.nth(4).locator('button:disabled')).toHaveText('появится: август');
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
      link.querySelectorAll('.initial,small').forEach(el => el.remove());
      return [link.textContent?.trim(), link.getAttribute('href')];
    }));
    expect(rows.length).toBe(path === 'catalog/' ? 100 : 15);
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
  await expect(buttons).toHaveCount(7);
  const photos = [
    [/\/nursery\/fair\.webp$/, 'Наш питомник на ярмарке. Знакомим покупателей с сортами клубники и помогаем выбрать рассаду.'],
    [/\/_astro\/plant\./, 'Наша плантация под Минском'],
    [/\/_astro\/main-box\./, 'Рассада в стаканчиках 0,4 л'],
    [/\/nursery\/pots\.webp$/, 'Рассада с закрытой корневой системой. Каждый саженец растёт в отдельном стаканчике.'],
    [/\/nursery\/roots\.webp$/, 'Корневая система крупным планом. Посмотрите, как корни оплетают земляной ком.'],
    [/\/_astro\/boxes\./, 'Коробки с рассадой перед отправкой'],
  ] as const;
  for (const [i, [source, caption]] of photos.entries()) {
    await buttons.nth(i).click();
    await expect(current.locator('figcaption')).toHaveText(caption);
    await expect.poll(() => current.locator('img').evaluate((img: HTMLImageElement) => img.currentSrc)).toMatch(source);
    await expect.poll(() => current.locator('img').evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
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
  await expect(current).toContainText('Наш питомник на ярмарке');
});

test('legacy cart uses current fruiting labels and excludes newly retired plants', async ({page}) => {
  await page.goto('');
  await page.evaluate(() => localStorage.setItem('km-cart-v2',JSON.stringify(
    ['alba','murano','primi'].map((slug,i) => ({slug,name:slug,qty:2,price:i===1?3:2.5,href:'#',type:i===1?'НСД':'однократного плодоношения (КСД)'}))
  )));
  await page.goto('cart/');
  await expect(page.locator('#cartRows .tp')).toHaveText(['однократного плодоношения','ремонтантный','Отказались от выращивания']);
  await expect(page.locator('#cartTotal')).toHaveText('11,00');
  await fits(page);
});
