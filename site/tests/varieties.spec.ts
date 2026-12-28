import sharp from 'sharp';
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
  test(path + ' covers, summaries, traits and photo attribution', async ({page}) => {
    test.setTimeout(120_000);
    await page.goto(path);
    await decoded(page.locator('tr[data-item] .product img:visible'),count);
    const entries = await page.locator('tr[data-item]').evaluateAll(rows => rows.map(row => ({
      href: row.querySelector('a')!.href,
      orderable: (row as HTMLElement).dataset.avail === 'yes',
      status: row.querySelector('button:disabled')?.textContent,
    })));
    expect(new Set(entries.map(e => e.href)).size).toBe(count);
    await page.getByRole('button',{name:'Фото'}).click();
    await decoded(page.locator('article[data-item] .ph img:visible'),count);
    const summaries = new Set<string>();
    for (const {href, orderable, status} of entries) {
      await page.goto(href);
      const card = page.locator('.sortcard');
      const lead = card.locator('.desc');
      await expect(lead).toBeVisible();
      const text = await lead.innerText();
      expect(text, href).toMatch(/^[А-ЯЁ].{24,179}\.$/);
      expect(text, href).not.toMatch(/готовим|КСД|НСД|Brix|кг с куста/i);
      summaries.add(text);
      await expect(card.locator('[data-add]')).toHaveCount(orderable ? 1 : 0);
      if (status) await expect(card.locator('.badges')).toContainText(status);
      await decoded(card.locator('.main-ph img:visible'),1);
      const credit = card.locator('.credit:visible a').first();
      await expect(credit).toHaveAttribute('href',/^https?:\/\//);
      await expect(credit).toHaveText(/\S+/);
      await expect(card.locator('.traits')).toBeHidden();
      await fits(page);
      await card.getByText('Подробнее о сорте').press('Enter');
      await expect(card.locator('.traits')).toBeVisible();
      expect(await card.locator('.trait').count()).toBeGreaterThanOrEqual(3);
      await expect(card.locator('.traits')).not.toContainText(text);
      await expect(lead).toBeVisible();
      await fits(page);
    }
    expect(summaries.size).toBe(count);
  });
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
