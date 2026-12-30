import { readFileSync } from 'node:fs';
import sharp from 'sharp';
import blueberries from '../src/data/blueberries.json' with { type: 'json' };
import { test, expect, type Locator, type Page } from '@playwright/test';

async function decoded(images: Locator, count: number) {
  const widths = await images.evaluateAll(async nodes => Promise.all(nodes.map(async n => {
    const img = n as HTMLImageElement;
    img.loading = 'eager';
    await img.decode();
    return img.naturalWidth;
  })));
  expect(widths).toHaveLength(count);
  expect(Math.min(...widths)).toBeGreaterThan(0);
}

async function fits(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), page.url()).toBe(true);
}

for (const [path, count] of [['catalog/', 99], ['catalog/golubika/', 15]] as const) {
  // Keep the catalogue-wide uniqueness check independent of browser batches.
  test(path + ' has distinct descriptions across all batches', async ({page}) => {
    await page.goto(path);
    const descriptions = await page.locator('tr[data-item] .product').evaluateAll(async links =>
      Promise.all(links.map(async link => {
        const response = await fetch((link as HTMLAnchorElement).href);
        const template = document.createElement('template');
        template.innerHTML = await response.text();
        return template.content.querySelector('.sortcard .desc')!.textContent!.trim();
      })));
    expect(descriptions).toHaveLength(count);
    expect(new Set(descriptions).size).toBe(count);
  });

  const batchSize = 25;
  for(let start = 0; start < count; start += batchSize) {
    const end = Math.min(count, start + batchSize);
    test(`${path} covers, summaries, traits and photo attribution ${start+1}–${end}`, async ({page}) => {
      test.setTimeout(120_000);
      await page.goto(path);
      await decoded(page.locator('tr[data-item] .product img:visible'),count);
      const entries = await page.locator('tr[data-item]').evaluateAll(rows => rows.map(row => ({
        href: row.querySelector('a')!.href,
        orderable: (row as HTMLElement).dataset.avail === 'yes',
        status: row.querySelector('button:disabled')?.textContent,
      })));
      expect(entries).toHaveLength(count);
      expect(new Set(entries.map(e => e.href)).size).toBe(count);
      await page.getByRole('button',{name:'Фото'}).click();
      await decoded(page.locator('article[data-item] .ph img:visible'),count);
      for (const {href, orderable, status} of entries.slice(start,end)) {
        await page.goto(href);
        const card = page.locator('.sortcard');
        const lead = card.locator('.desc');
        await expect(lead).toBeVisible();
        const text = await lead.innerText();
        expect(text, href).toMatch(/^[А-ЯЁ].{24,179}\.$/);
        expect(text, href).not.toMatch(/готовим|КСД|НСД|Brix|кг с куста/i);
        await expect(card.locator('[data-add]')).toHaveCount(orderable ? 1 : 0);
        if (status) await expect(card.locator('.badges')).toContainText(status);
        const slug = href.split('/').at(-2)!;
        const photos: { file:string; source_page:string; credit:string }[] = path === 'catalog/'
          ? JSON.parse(readFileSync('src/data/sort-details/' + slug + '.json', 'utf8')).photos
          : blueberries.filter(b => b.slug === slug).map(b => ({file:slug+'.webp',source_page:b.photoPage,credit:b.credit}));
        expect(photos.length).toBeGreaterThan(0);
        await expect(card.locator('.main-ph a')).toHaveCount(photos.length);
        const displayed = new Set<string>();
        for (const [index, photo] of photos.entries()) {
          if (photos.length > 1) {
            const thumb = card.getByRole('button',{name:'Фото ' + (index + 1),exact:true});
            await decoded(thumb.locator('img'),1);
            await thumb.click();
            await expect(thumb).toHaveAttribute('aria-current','true');
          }
          const image = card.locator('.main-ph img:visible');
          await decoded(image,1);
          displayed.add(await image.evaluate((img:HTMLImageElement) => img.currentSrc));
          const credit = card.locator('.credit:visible a').first();
          await expect(credit).toHaveAttribute('href',photo.source_page);
          await expect(credit).toHaveText(photo.credit);
          const zoom = await card.locator('.main-ph a:visible').getAttribute('href');
          const original = readFileSync(path === 'catalog/' ? 'src/assets/sorts/'+slug+'/'+photo.file : 'public/blueberry/'+photo.file);
          const enlarged = await page.request.get(zoom!);
          expect((await enlarged.body()).equals(original),href+' frame '+index).toBe(true);
        }
        expect(displayed.size,href).toBe(photos.length);
        await expect(card.locator('.traits')).toBeHidden();
        await fits(page);
        await card.getByText('Подробнее о сорте').press('Enter');
        await expect(card.locator('.traits')).toBeVisible();
        expect(await card.locator('.trait').count()).toBeGreaterThanOrEqual(3);
        await expect(card.locator('.traits')).not.toContainText(text);
        await expect(lead).toBeVisible();
        await fits(page);
      }
    });
  }
}

test('photo credit tracks the frame, including the open licence', async ({page}) => {
  await page.goto('catalog/rannie/clery/');
  const credit = page.locator('.credit:visible');
  await expect(credit).toContainText('CIV');
  await page.getByRole('button',{name:'Фото 2'}).click();
  await decoded(page.locator('.main-ph [data-photo="1"]:visible img'),1);
  await expect(credit).toContainText('4028mdk09');
  await expect(credit.getByText('CC BY-SA 3.0')).toHaveAttribute('href','https://creativecommons.org/licenses/by-sa/3.0/');
  await page.getByRole('button',{name:'Фото 1'}).click();
  await expect(credit).toContainText('CIV');
});

test('both Flair routes use one basket line, including old saved items', async ({page}) => {
  const canonical = 'catalog/ultrarannie/fler-ultra/';
  const alias = 'catalog/rannie/fler/';
  for (const [catalog, route] of [['catalog/',canonical],['catalog/rannie/',alias],['catalog/ultrarannie/',canonical]] as const) {
    await page.goto(catalog + '?q=Флер');
    const row = page.locator('tr[data-item]:visible');
    await expect(row).toHaveCount(1);
    await expect(row).toContainText('Флёр');
    await row.locator('.product').click();
    expect(page.url()).toContain(route);
    await expect(page.locator('.orig')).toHaveText('Flair');
    await expect(page.locator('.badges .st-type').first()).toHaveText('ультраранняя');
    if (route === alias) await expect(page.locator('.crumbs')).toContainText('Подборка «Ранние»');
    await page.locator('.variety-details summary').click();
    await expect(page.locator('.trait').filter({hasText:'Созревание'})).toContainText('Ультраранняя');
    await expect(page.locator('.desc')).toContainText('одной из первых');
  }
  await page.evaluate(({alias,canonical}) => {
    localStorage.setItem('km-delivery','minsk');
    const common = {type:'однократного плодоношения',price:2.5};
    localStorage.setItem('km-cart-v2',JSON.stringify([
      {...common,slug:'fler',name:'Флер',qty:3,href:alias},
      {...common,slug:'fler-ultra',name:'Флёр',qty:2,href:canonical},
    ]));
  },{alias,canonical});
  for (const path of [alias,canonical]) {
    await page.goto(path);
    await page.locator('.sortcard [data-add]').click();
  }
  await page.goto('cart/');
  await expect(page.locator('.cart-row')).toHaveCount(1);
  await expect(page.locator('.cart-row input')).toHaveValue('15');
  await expect(page.locator('#cartTotal')).toHaveText('37,50');
});

test('early Flair keeps both original neighbors', async ({page}) => {
  await page.goto('catalog/rannie/fler/');
  const neighbors = page.locator('.neighbors a');
  await expect(neighbors.first()).toHaveAttribute('href',/\/rannie\/molling-stoletie\/$/);
  await expect(neighbors.last()).toHaveAttribute('href',/\/rannie\/asia\/$/);
});

test('Flair keeps both basket rows when the sum is unsafe', async ({page}) => {
  await page.addInitScript(() => {
    const common = {type:'однократного плодоношения',price:2.5};
    localStorage.setItem('km-cart-v2',JSON.stringify([
      {...common,slug:'fler',name:'Флер',qty:1,href:'catalog/rannie/fler/'},
      {...common,slug:'fler-ultra',name:'Флёр',qty:Number.MAX_SAFE_INTEGER,href:'catalog/ultrarannie/fler-ultra/'},
    ]));
  });
  await page.goto('cart/');
  await expect(page.locator('#cart-fler')).toHaveValue('1');
  await expect(page.locator('#cart-fler-ultra')).toHaveValue('9007199254740991');
});

test('Alba uses the basket photo in every layout', async ({page}) => {
  // Compare decoded pixels at a common size because Astro resizes and recompresses each view.
  const sample = (input: string | Buffer) => sharp(input).resize(16,16,{fit:'fill'}).raw().toBuffer();
  const expected = await sample('src/assets/sorts/alba/3.jpg');
  const tile = 'a.ph[href$="/alba/"] img';
  for (const [path, selector] of [
    ['catalog/', 'a.product[href$="/alba/"] img'],
    ['catalog/?view=tiles', tile],
    ['', tile],
    ['catalog/ultrarannie/sandra/', tile],
    ['catalog/ultrarannie/alba/', '.main-ph img:visible'],
  ] as const) {
    await page.goto(path);
    const image = page.locator(selector);
    await expect(image).toBeVisible();
    await decoded(image,1);
    const src = await image.evaluate((img: HTMLImageElement) => img.currentSrc);
    const actual = await sample(await (await page.request.get(src)).body());
    const difference = actual.reduce((sum, pixel, i) => sum + Math.abs(pixel - expected[i]!), 0);
    expect(difference / expected.length, src).toBeLessThan(8);
  }
});

test('updated galleries only offer the reviewed ripe cover and its original credit', async ({page}) => {
  for (const [route, credit] of [
    ['rannie/elli', 'Цветы для жизни'],
    ['rannie/kimberli', 'Алекс и Н'],
    ['pozdnie/genri', 'ВАСХНИЛ'],
    ['remontantnye/vivara', 'CIV'],
    ['rannie/molling-stoletie', 'NIAB / Malling Fruits'],
    ['srednie/valter', 'Ферма.Эксперт'],
  ] as const) {
    await page.goto('catalog/' + route + '/');
    await expect(page.locator('.credit a')).toHaveText(credit);
    if (route === 'rannie/molling-stoletie') await expect(page.locator('.credit a')).toHaveAttribute('href', /Malling_Centenary_grower_guidelines_final_Jan_23\.pdf#page=11$/);
    await decoded(page.locator('.main-ph img'),1);
    await page.locator('.main-ph a').click();
    await decoded(page.locator('body > img'),1);
  }
});

test('nursery observations and trial results stay inside the expanded description', async ({page}) => {
  for (const [path, fact] of [
    ['ultrarannie/alba', 'цветоносы у нас обычно сгибаются'],
    ['ultrarannie/sandra', 'в Италии в 2024 году'],
    ['golubika/denise-blue', 'на неделю позже Блюкропа'],
  ] as const) {
    await page.goto('catalog/'+path+'/');
    const detail = page.locator('.traits').getByText(fact);
    await expect(detail).toBeHidden();
    await page.locator('summary').filter({hasText:'Подробнее о сорте'}).click();
    await expect(detail).toBeVisible();
  }
});
