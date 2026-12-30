import sharp from 'sharp';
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
  await page.locator('#fPhone').fill('+79991234567');
  await page.locator('#orderForm [type=submit]').click();
  await expect(page.locator('#orderText')).toHaveValue(/Альба: 30 шт × 2,50 = 75,00 руб.*Беларусь\)\n\nВсего: 30 шт на 75,00 руб.*Беларусь/);
});

test('picker and cart use current prices for both Flair spellings', async ({page}) => {
  await seed(page, [['fler','Флер',15,4],['fler-ultra','Флёр',13,2.5]]);
  await page.goto('catalog/ultrarannie/alba/');
  await page.locator('.sortcard [data-add]').click();
  await expect(page.locator('#pendingItem')).toContainText('82,50');
  await expect(page.locator('[data-short=post]')).toContainText('ещё 27 шт.');
  await page.locator('[value=minsk]').check();
  await page.getByText('Подтвердить добавление').click();
  await expect(page.locator('#toast')).toBeVisible();
  await page.goto('cart/');
  await expect(page.locator('#priceNotice')).toContainText('Флёр');
  await expect(page.locator('#cart-fler-ultra')).toHaveValue('28');
  await expect(page.locator('#cartTotal')).toHaveText('82,50');
  await expect(page.locator('#minWarn')).toBeHidden();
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

test('help fits a phone and decoration spans both margins and the reading area after resize', async ({page}) => {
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
  const field = page.locator('#berryField');
  for (const width of [320,390,1280,1440]) {
    await page.setViewportSize({width,height:800});
    await page.locator('.sortcard').scrollIntoViewIfNeeded();
    await expect(field).toBeVisible();
    await expect.poll(() => field.evaluate((c: HTMLCanvasElement) => {
      const ctx = c.getContext('2d')!;
      const rect = document.querySelector('.page')!.getBoundingClientRect();
      const scale = c.width / document.documentElement.clientWidth;
      const start = Math.ceil(rect.left * scale), end = Math.floor(rect.right * scale);
      if (!start) return false;
      const visible = (x:number, w:number) => ctx.getImageData(x,0,w,c.height).data.some(Boolean);
      return [visible(0,start), visible(start,end-start), visible(end,c.width-end)];
    })).toEqual([true,true,true]);
    // Expose the canvas over white and sample the centre, where the old mask faded red to pink.
    const frame = await page.screenshot({ scale:'css', style:
      'html{background:white!important}body>*:not(canvas){visibility:hidden!important}' });
    const pixels = await sharp(frame).extract({left:width/4|0, top:0, width:width/2|0, height:800}).removeAlpha().raw().toBuffer();
    expect(pixels.some((red,i)=> i%3===0 && red>190 && pixels[i+1]!<90 && pixels[i+2]!<90)).toBe(true);
    const snapshot = () => field.evaluate((c:HTMLCanvasElement) => c.toDataURL());
    const before = await snapshot();
    await expect.poll(async () => await snapshot() !== before).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }
});

test('Aprica can be ordered, unknown saved varieties cannot contribute', async ({page}) => {
  await seed(page, [['aprika','Априка',1,2],['unknown','Старый сорт',40,3],['alba','Альба',1,2.5]]);
  await page.goto('cart/');
  await expect(page.locator('[data-slug=aprika] .tp')).toHaveText('');
  await expect(page.locator('[data-slug=aprika] .pr')).toHaveText('2,50 бел. руб.');
  await expect(page.locator('[data-slug=unknown] .tp')).toHaveText('Нет в каталоге');
  await expect(page.locator('[data-slug=unknown] .pr')).toBeEmpty();
  await expect(page.locator('#cartTotal')).toHaveText('5,00');
  await expect(page.locator('#priceNotice')).toContainText('Априка');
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

test('one basket switches from collection to full postal boxes, with payment and manual sending', async ({page}) => {
  await seed(page, [['alba','Альба',14,2.5]]);
  await page.goto('cart/');
  const quantity = page.locator('#cart-alba');
  const warning = page.locator('#minWarn');
  const draft = page.locator('#orderText');
  const submit = page.locator('[type=submit]');
  await page.locator('#fName').fill('Ирина');
  await page.locator('#fPhone').fill('+375291234567');
  for (const method of ['minsk','pickup']) {
    await page.locator('[value=' + method + ']').check();
    await quantity.fill('14');
    await expect(warning).toContainText('ещё 1 шт.');
    await submit.click();
    await expect(draft).toBeHidden();
    await quantity.fill('15');
    await expect(warning).toBeHidden();
    await submit.click();
    await expect(draft).toHaveValue(/Всего: 15 шт на 37,50 руб/);
    await expect(draft).toHaveValue(method === 'minsk' ? /Минск, возле магазина «Материк» \(со стороны «Садового мира»\), четверг, 18:00-19:00/ : /Самовывоз в Дзержинске/);
    if (method === 'pickup') await expect(draft).not.toHaveValue(/Материк|Садового/);
  }
  await page.locator('[value=post]').check();
  await expect(draft).toBeHidden();
  await page.locator('#fIndex').fill('220000');
  await page.locator('#fCity').fill('Минск');
  await page.locator('#fAddress').fill('Тест 7');
  const form = page.locator('#orderForm');
  await expect(form.getByText('Имя и телефон нужны, чтобы уточнить заказ. Для отправки Белпочтой укажите также индекс, населённый пункт, адрес и ФИО получателя.')).toBeVisible();
  await expect(form.getByText('Сайт подготовит текст на вашем устройстве. Мы получим заявку, когда вы сами отправите её в Telegram, Viber или WhatsApp.')).toBeVisible();
  await page.locator('#fReceiver').fill('Ирина');
  for (const [qty, gap] of [[29,1],[30,0],[35,25],[60,0],[90,0]] as const) {
    await quantity.fill(String(qty));
    await expect(draft).toBeHidden();
    if (gap) {
      await expect(warning).toContainText('ещё ' + gap + ' шт.');
      await submit.click();
      await expect(draft).toBeHidden();
    } else {
      await expect(warning).toBeHidden();
      const payment = qty === 30 ? /наложенным платежом/ : /по телефону/;
      await expect(page.locator('#orderForm [data-payment]')).toHaveText(payment);
      await submit.click();
      await expect(draft).toHaveValue(payment);
      await expect(draft).not.toHaveValue(/Материк|Садового/);
      await expect(draft).toHaveValue(new RegExp('Всего: ' + qty + ' шт'));
    }
  }
  const expected = await draft.inputValue();
  await page.evaluate(() => Object.defineProperty(navigator,'clipboard',{value:{
    writeText: async (value: string) => sessionStorage.setItem('test-copy',value)
  }}));
  await expect(page.locator('#copyBtn')).toHaveText('Скопировать заявку на заказ');
  await page.locator('#copyBtn').click();
  await expect(page.locator('#copyBtn')).toContainText('Скопировано');
  expect(await page.evaluate(() => sessionStorage.getItem('test-copy'))).toBe(expected);
  await expect(page.locator('#copyStatus')).toContainText('Отправьте');
  await expect(page.locator('#copyStatus')).toContainText('WhatsApp');
  await expect(page.locator('#orderResult')).toContainText('Вставьте текст и нажмите «Отправить»');
  const links = page.locator('#orderResult .msg');
  await expect(links).toHaveText(['Открыть Telegram','Открыть Viber','Открыть WhatsApp']);
  expect(await links.evaluateAll(nodes => nodes.map(n=>n.getAttribute('href')))).toEqual([
    'https://t.me/klubnika_minsk','viber://chat?number=%2B375291803282','https://wa.me/375291803282'
  ]);
  // Intercept the external navigation before it can leave the browser.
  await page.context().setOffline(true);
  await page.context().route(url => url.protocol === 'https:', route=>route.fulfill({body:'',contentType:'text/html'}));
  const popup = page.waitForEvent('popup');
  await page.getByRole('link',{name:'Открыть WhatsApp'}).click();
  const chat = await popup;
  await expect(chat).toHaveURL('https://wa.me/375291803282');
  await chat.close();
  await expect(draft).toHaveValue(expected);
  await page.locator('[value=pickup]').check();
  await expect(draft).toHaveValue('');
  await expect(page.locator('#copyStatus')).toBeEmpty();
});

test('saved short and unavailable lines stay visible until the buyer corrects them', async ({page}) => {
  await seed(page, [['alba','Альба',4,2.5],['murano','Мурано',11,3],['aniya','Ания',30,3]]);
  await page.goto('cart/');
  await page.locator('[value=pickup]').check();
  await page.locator('#fName').fill('Ирина');
  await page.locator('#fPhone').fill('+375291234567');
  await expect(page.locator('#cart-alba')).toHaveValue('4');
  await expect(page.locator('#cartCount')).toHaveText('15 шт.');
  await expect(page.locator('#minWarn')).toContainText('Ания');
  await page.locator('[data-slug=aniya] .del').click();
  await expect(page.locator('#minWarn')).toContainText('Альба');
  await page.locator('[type=submit]').click();
  await expect(page.locator('#orderResult')).toBeHidden();
  await page.locator('#cart-alba').fill('6');
  await page.locator('#cart-murano').fill('9');
  await page.locator('[type=submit]').click();
  await expect(page.locator('#orderText')).toHaveValue(/Альба: 6 шт.*Мурано: 9 шт.*Всего: 15 шт/s);
});

test('editing another row keeps invalid input visible and blocks a draft', async ({page}) => {
  await seed(page,[['alba','Альба',10,2.5],['murano','Мурано',5,3]]);
  await page.goto('cart/');
  await page.locator('[value=pickup]').check();
  await page.locator('#fName').fill('Ирина');
  await page.locator('#fPhone').fill('+375291234567');
  await page.locator('#cart-alba').clear();
  await page.locator('[data-slug=murano] [data-step="1"]').click();
  await expect(page.locator('#cart-alba')).toHaveValue('');
  await expect(page.locator('#minWarn')).toContainText('Альба');
  await page.locator('[type=submit]').click();
  await expect(page.locator('#orderResult')).toBeHidden();
  await page.locator('#cart-alba').fill('9');
  await page.locator('[type=submit]').click();
  await expect(page.locator('#orderText')).toHaveValue(/Альба: 9 шт.*Мурано: 6 шт/s);
});

test('picker identifies a short saved line even at the total minimum', async ({page}) => {
  await seed(page,[['alba','Альба',4,2.5]]);
  await page.goto('catalog/');
  await page.locator('#row-murano').fill('11');
  await page.locator('tr [data-slug=murano]').click();
  await expect(page.getByRole('dialog')).toContainText('«Альба». Добавьте ещё 1 шт.');
});

test('only +375 and +7 produce a valid draft with current BYN prices', async ({page}) => {
  await seed(page, [['alba','Альба',15,2]]);
  await page.goto('cart/');
  await page.locator('[value=minsk]').check();
  await page.locator('#fName').fill('Тест');
  const phone = page.locator('#fPhone'), draft = page.locator('#orderText');
  const submit = page.locator('#orderForm [type=submit]');
  for (const number of ['+375 29 123-45-67', '+7 (999) 123-45-67']) {
    await phone.fill(number);
    await submit.click();
    await expect(draft).toHaveValue(/37,50 руб.*Беларусь/);
    await expect(draft).not.toHaveValue(/рос\. руб/);
    expect(await draft.inputValue()).toContain(number);
  }
  for (const number of ['', '+7', '+375', '89111234567','+48 1234567','3+751234567','+7+3751234567']) {
    await phone.fill(number);
    await expect(draft).toHaveValue('');
    await submit.click();
    await expect(page.locator('#orderResult')).toBeHidden();
    await expect(phone).toBeFocused();
  }
});

test('BYN amounts follow edits and removals at the narrowest width', async ({page}) => {
  await page.setViewportSize({width:320,height:820});
  await seed(page,[['alba','Альба',6,2.50],['murano','Мурано',9,3]]);
  await page.goto('cart/');
  await expect(page.locator('#cartTotal')).toHaveText('42,00');
  await expect(page.locator('main')).not.toContainText('рос. руб');
  await page.locator('#cart-alba').fill('7');
  await page.locator('#cart-alba').blur();
  await expect(page.locator('#cartTotal')).toHaveText('44,50');
  await page.locator('[data-slug=murano] .del').click();
  await expect(page.locator('#cartTotal')).toHaveText('17,50');
  await expect(page.locator('#cartRub')).toHaveCount(0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320);
});
