/**
 * آزمون یکپارچه رابط کاربری — اجرای واقعی سناریوها روی DOM.
 *
 * این آزمون‌ها جایگزین بخشی از «آزمون دستی مرورگر» هستند: کامپوننت‌ها در یک DOM
 * واقعی (jsdom) سوار می‌شوند، کلیک و تایپ انجام می‌شود و نتیجه هم در رابط کاربری
 * و هم در لایه داده بررسی می‌گردد.
 *
 * اجرا: npm run test:ui
 */

import './support/jsdom-setup.ts'; // باید نخستین ایمپورت باشد

import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { App } from '../src/App.tsx';
import { StoreProvider } from '../src/lib/store/StoreProvider.tsx';
import { ThemeProvider } from '../src/lib/ui/theme.tsx';
import { buildSeedDatabase, SCHEMA_VERSION } from '../src/lib/store/seed.ts';
import * as svc from '../src/lib/domain/services.ts';
import type { DatabaseShape } from '../src/lib/domain/types.ts';
import { blurField, click, exactButton, fill, hasText, mustButton, mustFind } from './support/dom-helpers.ts';

const STORAGE_KEY = 'tarno.db.v1';

let passed = 0;
let failed = 0;

/** وضعیت ذخیره‌شده در حافظه مرورگر ساختگی */
const readDb = (): DatabaseShape => JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}');
const writeDb = (db: DatabaseShape) => localStorage.setItem(STORAGE_KEY, JSON.stringify(db));

const seedWithSession = (userId: string | null) => {
  writeDb({ ...buildSeedDatabase(), session: { userId } });
};

let container: HTMLElement;
let root: Root;

/** سوار کردن برنامه روی یک مسیر مشخص */
const mount = async (route: string) => {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  await act(async () => {
    root.render(
      <MemoryRouter initialEntries={[route]}>
        <ThemeProvider>
          <StoreProvider>
          <App />
          </StoreProvider>
        </ThemeProvider>
      </MemoryRouter>,
    );
  });
};

const unmount = async () => {
  await act(async () => {
    root.unmount();
  });
  container.remove();
};

/** هر تعامل باید درون act انجام شود تا React وضعیت را اعمال کند. */
const interact = async (fn: () => void) => {
  await act(async () => {
    fn();
  });
};

const test = async (id: string, title: string, fn: () => Promise<void>) => {
  // هر آزمون با حافظه و DOM تازه شروع می‌شود
  localStorage.clear();
  document.body.innerHTML = '';
  try {
    await fn();
    passed += 1;
    console.log(`  ✓ ${id} — ${title}`);
  } catch (e) {
    failed += 1;
    const msg = e instanceof Error ? e.message : String(e);
    console.log(`  × ${id} — ${title}\n      ${msg}`);
  }
};

const assert = (condition: boolean, message: string) => {
  if (!condition) throw new Error(message);
};

console.log('\n=== آزمون یکپارچه رابط کاربری (jsdom) ===\n');

/* ========================================================================== */
/* UI-01 — ورود با حساب دمو                                                   */
/* ========================================================================== */

await test('UI-01', 'ورود با نام کاربری و رمز، کاربر را به محیط نقش خودش می‌برد', async () => {
  seedWithSession(null);
  await mount('/mvp/login');
  assert(hasText('ورود به تارنو'), 'صفحه ورود نمایش داده نشد');

  // هیچ نام کاربری یا رمزی نباید در رابط کاربری دیده شود
  assert(!hasText('tarno1234'), 'رمز عبور نباید در صفحه ورود نمایش داده شود');
  assert(!hasText('seller1'), 'نام کاربری نمونه نباید در صفحه ورود نمایش داده شود');

  await interact(() => fill('login-username', 'seller1'));
  await interact(() => fill('login-pass', 'tarno1234'));
  const submit = document.querySelector('form button[type="submit"]');
  assert(!!submit, 'دکمه ارسال فرم ورود پیدا نشد');
  await interact(() => click(submit!));

  assert(readDb().session.userId === 'usr_seller_1', 'نشست فروشنده ثبت نشد');
  assert(hasText('نساجی رستگار'), 'داشبورد فروشنده پس از ورود نمایش داده نشد');
  await unmount();
});

/* ========================================================================== */
/* UI-01ب — رمز عبور به صورت متن ساده ذخیره نمی‌شود                            */
/* ========================================================================== */

await test('UI-01ب', 'رمز عبور در لایه داده به صورت متن ساده نگه داشته نمی‌شود', async () => {
  seedWithSession(null);
  await mount('/mvp/login');
  const raw = localStorage.getItem(STORAGE_KEY) ?? '';
  assert(!raw.includes('tarno1234'), 'رمز عبور نباید در حافظه مرورگر به صورت متن ساده باشد');
  const user = readDb().users.find((u) => u.username === 'seller1');
  assert(!!user?.passwordHash && user.passwordHash.length === 64, 'خلاصه درهم‌سازی رمز ثبت نشده است');
  assert(!!user?.passwordSalt, 'نمک رمز ثبت نشده است');
  await unmount();
});

/* ========================================================================== */
/* UI-02 — ورود نامعتبر                                                       */
/* ========================================================================== */

await test('UI-02', 'ورود با رمز نادرست پیام خطا می‌دهد و نشست نمی‌سازد', async () => {
  seedWithSession(null);
  await mount('/mvp/login');
  await interact(() => fill('login-username', 'seller1'));
  await interact(() => fill('login-pass', 'wrong-password'));
  const submit = document.querySelector('form button[type="submit"]');
  assert(!!submit, 'دکمه ارسال فرم ورود پیدا نشد');
  await interact(() => click(submit!));
  assert(hasText('نام کاربری یا رمز عبور نادرست است'), 'پیام خطای ورود نمایش داده نشد');
  assert(readDb().session.userId === null, 'نشست نباید ساخته شود');

  // پیام خطا نباید فاش کند که نام کاربری وجود دارد یا نه
  await interact(() => fill('login-username', 'no-such-user'));
  await interact(() => click(submit!));
  assert(hasText('نام کاربری یا رمز عبور نادرست است'), 'پیام خطا برای کاربر ناموجود یکسان نیست');
  await unmount();
});

/* ========================================================================== */
/* UI-03 — حالت خالی نتایج جستجو (جایگزین آزمون دستی T-10)                     */
/* ========================================================================== */

await test('UI-03', 'فیلتر بیش از حد محدودکننده، حالت خالی معنادار نشان می‌دهد', async () => {
  seedWithSession(null);
  await mount('/mvp');
  assert(hasText('آگهی یافت شد'), 'شمارنده نتایج نمایش داده نشد');

  await interact(() => click(mustButton('فیلتر فنی')));
  await interact(() => fill('f-minq', '999999'));

  assert(hasText('هیچ آگهی‌ای با این معیارها پیدا نشد'), 'حالت خالی نمایش داده نشد');
  assert(
    hasText('محدودکننده‌ترین معیار'),
    'پیام راهنمای حالت خالی (پیشنهاد حذف محدودکننده‌ترین فیلتر) نمایش داده نشد',
  );

  // بازنشانی فیلترها باید کادر عددی را هم خالی کند
  await interact(() => click(mustButton('بازنشانی فیلترها')));
  const minq = document.getElementById('f-minq') as HTMLInputElement | null;
  assert(!minq || minq.value === '', 'کادر فیلتر عددی پس از بازنشانی خالی نشد');
  assert(!hasText('هیچ آگهی‌ای با این معیارها پیدا نشد'), 'نتایج پس از بازنشانی برنگشت');
  await unmount();
});

/* ========================================================================== */
/* UI-04 — ثبت آگهی از طریق فرم + اعتبارسنجی                                   */
/* ========================================================================== */

await test('UI-04', 'ثبت آگهی از فرم: ابتدا رد با خطا، سپس ثبت موفق', async () => {
  seedWithSession('usr_seller_1');
  await mount('/mvp/seller/new');
  assert(hasText('ثبت شناسنامه فنی موجودی مازاد'), 'فرم ثبت آگهی نمایش داده نشد');

  // انتخاب دسته «پارچه مبلمان» تا فیلد «چرخه سایش» الزامی شود
  await interact(() => click(mustFind('پارچه مبلمان', 'button')));
  assert(
    document.getElementById('spec-rubCycles') !== null,
    'فیلد وابسته به دسته (چرخه سایش مارتیندیل) ساخته نشد',
  );

  // تلاش اول: حداقل سفارش بزرگ‌تر از موجودی + درجه B بدون توصیف ایراد
  const typeInto = async (entries: [string, string][]) => {
    for (const [id, value] of entries) await interact(() => fill(id, value));
  };
  await typeInto([
    ['l-title', 'مخمل مبلی آزمایشی برای سناریوی یکپارچه'],
    ['l-desc', 'موجودی مازاد آزمایشی با توضیح کافی برای گذراندن اعتبارسنجی بیست نویسه.'],
    ['spec-fiber', '۱۰۰٪ پلی‌استر'],
    ['spec-width', '۱۴۰'],
    ['spec-gsm', '۳۴۰'],
    ['spec-color', 'خاکی'],
    ['spec-rubCycles', '۴۵۰۰۰'],
    ['l-total', '۱۰۰'],
    ['l-moq', '۵۰۰'],
    ['l-price', '۳۹۵۰۰۰'],
    ['l-prov', 'یزد'],
    ['l-city', 'یزد'],
  ]);
  await interact(() => click(mustFind('درجه B', 'button')));
  await interact(() => click(exactButton('ثبت آگهی')));

  assert(readDb().listings.length === 10, 'آگهی نامعتبر نباید ثبت شود');
  assert(
    hasText('حداقل سفارش نمی‌تواند از موجودی کل بیشتر باشد'),
    'خطای حداقل سفارش نمایش داده نشد',
  );
  assert(
    hasText('برای درجه کیفی B و C، توصیف ایراد'),
    'خطای الزام توصیف ایراد برای درجه B نمایش داده نشد',
  );

  // اصلاح ورودی‌ها و ثبت موفق
  await typeInto([
    ['l-total', '۱۲۰۰'],
    ['l-moq', '۵۰'],
    ['l-defects', 'اختلاف نیم شید رنگ در دو طاقه؛ بافت سالم است.'],
  ]);
  await interact(() => blurField('l-defects'));
  await interact(() => click(exactButton('ثبت آگهی')));

  const db = readDb();
  assert(db.listings.length === 11, 'آگهی معتبر ثبت نشد');
  const created = db.listings[0];
  assert(created.status === 'pending', 'آگهی باید در وضعیت «در انتظار تأیید» باشد');
  assert(created.totalQuantity === 1200, 'موجودی کل درست ثبت نشد');
  assert(created.availableQuantity === 1200, 'موجودی قابل عرضه باید برابر موجودی کل باشد');
  assert(created.specs.rubCycles === 45000, 'مشخصه فنی وابسته به دسته ثبت نشد');
  assert(
    db.inventoryTransactions.some((t) => t.listingId === created.id && t.kind === 'initial'),
    'تراکنش موجودی اولیه ثبت نشد',
  );
  await unmount();
});

/* ========================================================================== */
/* UI-05 — چرخه کامل معامله از رابط کاربری                                    */
/* ========================================================================== */

await test('UI-05', 'چرخه کامل: پذیرش فروشنده ← تأیید خریدار ← پرداخت موفق', async () => {
  /*
   * درخواست هدف این آزمون REQ-10202 است: تازه‌ترین درخواست داده پایه و بنابراین
   * نخستین کارت صفحه فروشنده. مربوط به آگهی TRN-1001 (lst_1) و خریدار آوین است.
   */
  seedWithSession('usr_seller_1');
  await mount('/mvp/seller/requests');
  assert(hasText('REQ-10202'), 'درخواست داده پایه در صفحه فروشنده دیده نشد');

  await interact(() => click(mustButton('پذیرش و پیشنهاد قیمت')));
  const priceField = [...document.querySelectorAll('input')].find((i) =>
    i.id.startsWith('of-price-'),
  );
  assert(!!priceField, 'فرم پیشنهاد قیمت باز نشد');
  assert(priceField!.id.endsWith('req_seed_2'), 'فرم پیشنهاد روی درخواست مورد انتظار باز نشد');
  await interact(() => fill(priceField!.id, '۱۴۰۰۰۰'));
  await interact(() => click(mustButton('ثبت پیشنهاد و ارسال به خریدار')));

  let db = readDb();
  const request = db.purchaseRequests.find((r) => r.code === 'REQ-10202')!;
  assert(request.status === 'awaiting_buyer', 'وضعیت درخواست به «در انتظار تأیید خریدار» نرفت');
  const listingAfterAccept = db.listings.find((l) => l.id === 'lst_1')!;
  assert(listingAfterAccept.reservedQuantity === 0, 'پذیرش فروشنده نباید رزرو ایجاد کند');
  await unmount();

  // گام ۲ — خریدار پیشنهاد را تأیید می‌کند و سفارش ساخته می‌شود
  writeDb({ ...readDb(), session: { userId: 'usr_buyer_1' } });
  await mount('/mvp/buyer/requests');
  assert(hasText('پیشنهاد نهایی فروشنده'), 'پیشنهاد فروشنده برای خریدار نمایش داده نشد');

  const availableBefore = readDb().listings.find((l) => l.id === 'lst_1')!.availableQuantity;
  await interact(() => click(mustButton('تأیید پیشنهاد و ایجاد سفارش')));

  db = readDb();
  const order = db.orders[0];
  assert(!!order, 'سفارش ایجاد نشد');
  assert(order.status === 'awaiting_payment', 'وضعیت سفارش «در انتظار پرداخت» نیست');
  assert(order.unitPrice === 140000, 'قیمت پیشنهادی فروشنده در سفارش اعمال نشد');
  assert(order.quantity === 300, 'مقدار سفارش درست نیست');
  const afterReserve = db.listings.find((l) => l.id === 'lst_1')!;
  assert(
    afterReserve.availableQuantity === availableBefore - 300,
    'موجودی قابل عرضه پس از رزرو کاهش نیافت',
  );
  assert(afterReserve.reservedQuantity === 300, 'مقدار رزروشده درست به‌روز نشد');

  // گام ۳ — پرداخت موفق
  await interact(() => click(mustButton('پرداخت شبیه‌سازی‌شده')));
  assert(hasText('درگاه ساختگی'), 'درگاه شبیه‌سازی‌شده باز نشد');
  await interact(() => click(mustButton('پرداخت موفق — انتقال رزرو به فروخته‌شده')));

  db = readDb();
  const paidOrder = db.orders.find((o) => o.id === order.id)!;
  const finalListing = db.listings.find((l) => l.id === 'lst_1')!;
  assert(paidOrder.status === 'paid', 'وضعیت سفارش به «پرداخت‌شده» نرفت');
  assert(finalListing.soldQuantity === 720, 'مقدار فروخته‌شده درست به‌روز نشد (۴۲۰ + ۳۰۰)');
  assert(finalListing.reservedQuantity === 0, 'مقدار رزروشده پس از قطعی‌سازی باید صفر باشد');
  assert(
    Math.abs(
      finalListing.totalQuantity -
        (finalListing.availableQuantity + finalListing.reservedQuantity + finalListing.soldQuantity),
    ) < 1e-6,
    'ناوردای دفتر موجودی نقض شد',
  );
  assert(db.payments[0]?.status === 'success', 'رکورد پرداخت موفق ثبت نشد');
  await unmount();
});

/* ========================================================================== */
/* UI-06 — پرداخت ناموفق، رزرو را آزاد می‌کند                                  */
/* ========================================================================== */

await test('UI-06', 'پرداخت ناموفق از رابط کاربری، رزرو را آزاد می‌کند', async () => {
  const db = buildSeedDatabase();
  const listing = db.listings.find((l) => l.id === 'lst_2')!;
  const availableBefore = listing.availableQuantity;

  // آماده‌سازی: درخواست پذیرفته‌شده و سفارش، با سرویس‌های دامنه ساخته می‌شود
  const { respondToRequest, confirmOfferAndCreateOrder } = await import(
    '../src/lib/domain/services.ts'
  );
  const accepted = respondToRequest(db, 'usr_seller_1', 'req_seed_1', {
    kind: 'accept',
    unitPrice: 380000,
    quantity: 150,
    note: '',
  });
  assert(accepted.ok, 'آماده‌سازی: پذیرش فروشنده ناموفق بود');
  if (!accepted.ok) return;
  const ordered = confirmOfferAndCreateOrder(accepted.db, 'usr_buyer_2', 'req_seed_1');
  assert(ordered.ok, 'آماده‌سازی: ایجاد سفارش ناموفق بود');
  if (!ordered.ok) return;
  writeDb({ ...ordered.db, session: { userId: 'usr_buyer_2' } });

  await mount('/mvp/buyer/orders');
  assert(hasText('در انتظار پرداخت'), 'سفارش در انتظار پرداخت نمایش داده نشد');
  await interact(() => click(mustButton('پرداخت شبیه‌سازی‌شده')));
  await interact(() => click(mustButton('پرداخت ناموفق — آزادسازی رزرو')));

  const after = readDb();
  const finalListing = after.listings.find((l) => l.id === 'lst_2')!;
  assert(after.orders[0].status === 'payment_failed', 'وضعیت سفارش «پرداخت ناموفق» نشد');
  assert(
    finalListing.availableQuantity === availableBefore,
    'موجودی قابل عرضه به مقدار پیش از رزرو برنگشت',
  );
  assert(finalListing.soldQuantity === listing.soldQuantity, 'مقدار فروخته‌شده نباید تغییر کند');
  assert(
    after.inventoryTransactions.some((t) => t.kind === 'release'),
    'تراکنش آزادسازی رزرو ثبت نشد',
  );
  await unmount();
});

/* ========================================================================== */
/* UI-07 — داوری آگهی توسط مدیر سامانه                                        */
/* ========================================================================== */

await test('UI-07', 'مدیر سامانه آگهی در انتظار را تأیید می‌کند و در بازارگاه ظاهر می‌شود', async () => {
  seedWithSession('usr_admin');
  await mount('/mvp/admin');
  assert(hasText('صف داوری آگهی‌ها'), 'پنل داوری نمایش داده نشد');
  assert(hasText('TRN-1009'), 'آگهی در انتظار تأیید در صف دیده نشد');
  assert(hasText('ناوردا در همه'), 'پنل پایش ناوردا نمایش داده نشد');

  await interact(() => click(mustButton('تأیید و انتشار')));
  const approved = readDb().listings.find((l) => l.code === 'TRN-1009')!;
  assert(approved.status === 'active', 'وضعیت آگهی پس از تأیید «فعال» نشد');
  await unmount();

  // بررسی نمایش در بازارگاه
  await mount('/mvp');
  assert(hasText('TRN-1009') || hasText('پارچه صندلی ضد شعله'), 'آگهی تأییدشده در بازارگاه دیده نشد');
  await unmount();
});

/* ========================================================================== */
/* UI-08 — رد آگهی بدون دلیل مسدود می‌شود                                      */
/* ========================================================================== */

await test('UI-08', 'رد آگهی بدون ذکر دلیل از رابط کاربری مسدود می‌شود', async () => {
  seedWithSession('usr_admin');
  await mount('/mvp/admin');
  await interact(() => click(mustButton('رد آگهی')));
  await interact(() => click(mustButton('ثبت رد آگهی')));
  assert(hasText('ذکر دلیل رد آگهی'), 'پیام الزام ذکر دلیل نمایش داده نشد');
  assert(
    readDb().listings.find((l) => l.code === 'TRN-1009')!.status === 'pending',
    'وضعیت آگهی نباید تغییر کند',
  );
  await unmount();
});

/* ========================================================================== */
/* UI-09 — پایداری داده پس از بازخوانی صفحه (جایگزین آزمون دستی T-26)          */
/* ========================================================================== */

await test('UI-09', 'داده پس از بازخوانی صفحه حفظ می‌شود', async () => {
  seedWithSession('usr_admin');
  await mount('/mvp/admin');
  await interact(() => click(mustButton('تأیید و انتشار')));
  assert(readDb().listings.find((l) => l.code === 'TRN-1009')!.status === 'active', 'تأیید اعمال نشد');
  await unmount();

  // «بازخوانی صفحه»: سوار کردن دوباره برنامه بدون دست زدن به حافظه
  await mount('/mvp/admin');
  assert(
    readDb().listings.find((l) => l.code === 'TRN-1009')!.status === 'active',
    'وضعیت پس از بازخوانی حفظ نشد',
  );
  assert(hasText('صف داوری خالی است'), 'صف داوری پس از بازخوانی درست بازسازی نشد');
  await unmount();
});

/* ========================================================================== */
/* UI-10 — بازنشانی داده پایه (جایگزین آزمون دستی T-27)                        */
/* ========================================================================== */

await test('UI-10', 'بازنشانی داده پایه همه تغییرها را برمی‌گرداند', async () => {
  seedWithSession('usr_admin');
  await mount('/mvp/admin');
  await interact(() => click(mustButton('تأیید و انتشار')));
  assert(readDb().listings.find((l) => l.code === 'TRN-1009')!.status === 'active', 'تأیید اعمال نشد');

  await unmount();

  // ابزار داده به پنل مدیر منتقل شده است و بازنشانی، گام تأیید دارد
  await mount('/mvp/admin/data');
  assert(hasText('ابزار داده و سلامت'), 'صفحه ابزار داده باز نشد');
  await interact(() => click(mustButton('بازنشانی داده پایه')));
  await interact(() => click(mustButton('بله، همه داده بازنشانی شود')));

  const db = readDb();
  assert(
    db.listings.find((l) => l.code === 'TRN-1009')!.status === 'pending',
    'داده به وضعیت پایه برنگشت',
  );
  assert(db.orders.length === 0, 'سفارش‌ها پس از بازنشانی باید خالی باشند');
  assert(db.session.userId === null, 'نشست پس از بازنشانی باید پاک شود');
  await unmount();
});

/* ========================================================================== */
/* UI-11 — ثبت مصاحبه در ابزار اعتبارسنجی (جایگزین آزمون دستی T-29)            */
/* ========================================================================== */

await test('UI-11', 'ثبت مصاحبه میدانی، وضعیت فرضیه‌ها را بازمحاسبه می‌کند', async () => {
  seedWithSession(null);
  await mount('/dossier');
  assert(hasText('مصاحبه میدانی هنوز اجرا نشده است'), 'اعلان وضعیت اعتبارسنجی نمایش داده نشد');
  assert(hasText('نمونه قالب'), 'رکوردهای نمونه قالب برچسب‌گذاری نشده‌اند');

  await interact(() => click(mustButton('مصاحبه جدید')));
  for (const [id, value] of [
    ['itv-alias', 'ف-۰۱'],
    ['itv-type', 'کارخانه نساجی'],
    ['itv-city', 'یزد'],
    ['itv-hours', '۱۴'],
  ] as [string, string][]) {
    await interact(() => fill(id, value));
  }

  // پاسخ «تأیید» به نخستین فرضیه
  const supportButtons = [...document.querySelectorAll('button')].filter(
    (b) => (b.textContent ?? '').trim() === 'تأیید',
  );
  assert(supportButtons.length >= 9, 'دکمه‌های پاسخ به فرضیه‌ها ساخته نشدند');
  await interact(() => click(supportButtons[0]));
  await interact(() => click(mustButton('ثبت مصاحبه')));

  const db = readDb();
  const recorded = db.interviews.filter((i) => i.provenance === 'field-recorded');
  assert(recorded.length === 1, 'رکورد مصاحبه میدانی ثبت نشد');
  assert(recorded[0].alias === 'ف-۰۱', 'کد مستعار درست ثبت نشد');
  assert(recorded[0].hoursPerDeal === 14, 'ارقام فارسی ورودی به عدد تبدیل نشد');
  assert(recorded[0].verdicts.H1 === 'support', 'پاسخ فرضیه ثبت نشد');
  assert(hasText('یافته میدانی'), 'برچسب «یافته میدانی» نمایش داده نشد');
  await unmount();
});

/* ========================================================================== */
/* UI-12 — ثبت مصاحبه بدون فیلدهای الزامی                                     */
/* ========================================================================== */

await test('UI-12', 'ثبت مصاحبه بدون کد مستعار، با خطا رد می‌شود', async () => {
  seedWithSession(null);
  await mount('/dossier');
  await interact(() => click(mustButton('مصاحبه جدید')));
  await interact(() => click(mustButton('ثبت مصاحبه')));
  assert(hasText('کد مستعار مصاحبه‌شونده را وارد کنید'), 'خطای فیلد کد مستعار نمایش داده نشد');
  assert(
    readDb().interviews.filter((i) => i.provenance === 'field-recorded').length === 0,
    'رکورد نامعتبر نباید ثبت شود',
  );
  await unmount();
});

/* ========================================================================== */
/* UI-13 — حذف رکوردهای نمونه قالب                                            */
/* ========================================================================== */

await test('UI-13', 'حذف یک‌جای رکوردهای «نمونه قالب» هر سه رکورد را پاک می‌کند', async () => {
  seedWithSession(null);
  await mount('/dossier');
  assert(
    readDb().interviews.filter((i) => i.provenance === 'template-sample').length === 3,
    'آماده‌سازی: سه رکورد نمونه قالب باید وجود داشته باشد',
  );
  await interact(() => click(mustButton('حذف نمونه‌های قالب')));
  assert(
    readDb().interviews.length === 0,
    'هر سه رکورد نمونه قالب باید در یک اقدام حذف شوند (آزمون نقص وضعیت کهنه)',
  );
  await unmount();
});

/* ========================================================================== */
/* UI-14 — بازسازی کنترل‌شده داده خراب (جایگزین آزمون دستی T-32)                */
/* ========================================================================== */

await test('UI-14', 'داده خراب در حافظه مرورگر، به جای خطا بازسازی می‌شود', async () => {
  localStorage.setItem(STORAGE_KEY, '{این یک JSON معتبر نیست');
  await mount('/mvp');
  const db = readDb();
  assert(db.listings?.length === 10, 'داده پایه بازسازی نشد');
  assert(db.schemaVersion === SCHEMA_VERSION, 'نسخه اسکیما درست ثبت نشد');
  assert(hasText('آگهی یافت شد'), 'بازارگاه پس از بازسازی داده رندر نشد');
  await unmount();

  // ناسازگاری نسخه اسکیما
  writeDb({ ...buildSeedDatabase(), schemaVersion: 99 } as DatabaseShape);
  await mount('/mvp');
  assert(readDb().schemaVersion === SCHEMA_VERSION, 'ناسازگاری نسخه اسکیما به بازسازی داده منتهی نشد');
  await unmount();
});

/* ========================================================================== */
/* UI-15 — قاعده تضاد منافع در رابط کاربری                                     */
/* ========================================================================== */

await test('UI-15', 'فروشنده روی آگهی خودش فرم درخواست خرید نمی‌بیند', async () => {
  seedWithSession('usr_seller_1');
  await mount('/mvp/listing/lst_1');
  assert(hasText('تضاد منافع'), 'پیام تضاد منافع نمایش داده نشد');
  assert(!hasText('ثبت درخواست خرید') || !document.getElementById('req-qty'), 'فرم درخواست نباید در دسترس باشد');
  await unmount();

  // همان آگهی برای خریدار فرم فعال دارد
  seedWithSession('usr_buyer_2');
  await mount('/mvp/listing/lst_1');
  assert(document.getElementById('req-qty') !== null, 'فرم درخواست خرید برای خریدار نمایش داده نشد');
  await unmount();
});

/* ========================================================================== */
/* UI-16 — اعتبارسنجی مقدار درخواست خرید در رابط کاربری                        */
/* ========================================================================== */

await test('UI-16', 'مقدار کمتر از حداقل سفارش در فرم درخواست رد می‌شود', async () => {
  seedWithSession('usr_buyer_2');
  await mount('/mvp/listing/lst_1');
  await interact(() => fill('req-qty', '۵۰'));
  assert(hasText('کمتر از حداقل سفارش'), 'پیام خطای حداقل سفارش به صورت زنده نمایش داده نشد');
  await interact(() => click(mustButton('ثبت درخواست خرید')));
  assert(readDb().purchaseRequests.length === 2, 'درخواست نامعتبر نباید ثبت شود');

  // مقدار معتبر: مبلغ تقریبی محاسبه و درخواست ثبت می‌شود
  await interact(() => fill('req-qty', '۳۰۰'));
  assert(hasText('مبلغ تقریبی این درخواست'), 'پیش‌نمایش مبلغ نمایش داده نشد');
  await interact(() => click(mustButton('ثبت درخواست خرید')));
  const db = readDb();
  assert(db.purchaseRequests.length === 3, 'درخواست معتبر ثبت نشد');
  assert(db.purchaseRequests[0].quantity === 300, 'مقدار درخواست درست ثبت نشد');
  assert(
    db.listings.find((l) => l.id === 'lst_1')!.reservedQuantity === 0,
    'ثبت درخواست نباید موجودی را رزرو کند',
  );
  await unmount();
});

/* ========================================================================== */
/* UI-17 — ماشین‌حساب مدل اتلاف                                                */
/* ========================================================================== */

await test('UI-17', 'تغییر پارامتر ماشین‌حساب اتلاف، خروجی را بازمحاسبه می‌کند', async () => {
  seedWithSession(null);
  await mount('/dossier');
  const slider = document.getElementById('wp-suppliersContacted') as HTMLInputElement | null;
  assert(!!slider, 'اسلایدر پارامتر مدل اتلاف پیدا نشد');
  assert(slider!.value === '7', 'مقدار پیش‌فرض پارامتر درست نیست');

  const before = document.body.textContent ?? '';
  await interact(() => fill('wp-suppliersContacted', '20'));
  const after = document.body.textContent ?? '';
  assert(before !== after, 'تغییر پارامتر، خروجی مدل را بازمحاسبه نکرد');
  assert(
    (document.getElementById('wp-suppliersContacted') as HTMLInputElement).value === '20',
    'مقدار اسلایدر اعمال نشد',
  );
  await unmount();
});

/* ========================================================================== */
/* UI-18 — ناوبری دوگانه و دسترسی به هر دو بخش                                 */
/* ========================================================================== */

await test('UI-18', 'ناوبری دوگانه هر دو بخش پرونده و محصول را در دسترس می‌گذارد', async () => {
  seedWithSession(null);
  await mount('/');
  assert(hasText('پرونده کسب‌وکار'), 'پیوند محیط پرونده تحلیلی در ناوبری نیست');
  assert(hasText('بازارگاه'), 'پیوند محیط محصول (MVP) در ناوبری نیست');
  assert(hasText('موجودی مازاد، فرصت یک معامله جدید'), 'شعار کسب‌وکار در صفحه فرود نیست');
  assert(hasText('بازارگاه تخصصی مدیریت و فروش موجودی مازاد پارچه'), 'عنوان کسب‌وکار نمایش داده نشد');

  await interact(() => click(mustButton('مرور پرونده کسب‌وکار')));
  assert(hasText('این پرونده چه چیزی را ثابت می‌کند'), 'پیمایش به پرونده تحلیلی انجام نشد');
  await unmount();
});

/* ========================================================================== */
/* UI-19 — پیمایش ریل فهرست پرونده (آزمون بازگشتی باگ هدایت به صفحه نخست)      */
/* ========================================================================== */

await test('UI-19', 'کلیک روی هر مورد فهرست پرونده، به همان لوح می‌رود و نه به صفحه نخست', async () => {
  seedWithSession(null);
  await mount('/dossier');

  const rail = document.querySelector('nav[aria-label="فهرست لوح‌های پرونده"]');
  assert(!!rail, 'ریل ناوبری پرونده پیدا نشد');
  const items = [...rail!.querySelectorAll('a')];
  assert(items.length >= 10, `ریل باید دست‌کم ۱۰ مورد داشته باشد، ${items.length} مورد پیدا شد`);

  // هر مورد ریل باید لوح متناظر خودش را در صفحه داشته باشد
  for (const item of items) {
    const id = (item.getAttribute('href') ?? '').split('#').pop() ?? '';
    assert(document.getElementById(id) !== null, `لوح متناظر مورد ریل «${id}» در صفحه نیست`);
  }

  /*
   * ریشه باگ: پیوندها به شکل href="#waste" بودند. سامانه روی HashRouter کار
   * می‌کند و کل مسیر در هش نشانی است؛ پس لنگر خام، مسیر را به «/waste» تبدیل
   * می‌کرد و مسیر ناشناخته به صفحه نخست هدایت می‌شد.
   */
  for (const item of items) {
    const href = item.getAttribute('href') ?? '';
    assert(
      href.startsWith('#/dossier#'),
      `پیوند ریل باید مسیرِ آگاه به HashRouter باشد، ولی «${href}» است`,
    );
  }

  // کلیک روی چند لوح مختلف: هر بار باید در پرونده بمانیم و هش هم‌زمان شود
  const expectHashAfterClick = async (index: number, id: string, headline: string) => {
    await interact(() => click(items[index]));
    assert(
      hasText('فهرست پرونده'),
      `پس از کلیک روی «${id}» ریل پرونده ناپدید شد — احتمالاً به صفحه دیگری هدایت شده‌ایم`,
    );
    assert(
      !hasText('موجودی مازاد، فرصت یک معامله جدید'),
      `کلیک روی «${id}» به صفحه نخست هدایت شد (شعار صفحه فرود نمایش داده شد)`,
    );
    assert(document.getElementById(id) !== null, `لوح «${id}» در صفحه موجود نیست`);
    assert(hasText(headline), `محتوای لوح «${id}» نمایش داده نشد`);
  };

  await expectHashAfterClick(2, 'waste', 'زمان و پولی که در مسیر سنتی خرج می‌شود');
  await expectHashAfterClick(4, 'validation', 'چارچوب و ابزار اعتبارسنجی');
  const revenueIndex = items.findIndex((a) => (a.getAttribute('href') ?? '').endsWith('#revenue'));
  await expectHashAfterClick(revenueIndex, 'revenue', 'معماری جریان درآمدی');
  await expectHashAfterClick(1, 'problem', 'هشت اصطکاک وضع موجود');

  // کلیک دوباره روی همان مورد نباید وضعیت را خراب کند
  await expectHashAfterClick(1, 'problem', 'هشت اصطکاک وضع موجود');
  await unmount();
});

/* ========================================================================== */
/* UI-20 — پیمایش به لوح پرونده از بیرون و رفت‌وبرگشت میان بخش‌ها               */
/* ========================================================================== */

await test('UI-20', 'پیوند مستقیم به یک لوح و بازگشت از بخش ب، درست کار می‌کند', async () => {
  seedWithSession(null);

  // پیوند عمیق مستقیم به یک لوح
  await mount('/dossier');
  assert(hasText('فهرست پرونده'), 'پرونده بارگذاری نشد');
  assert(document.getElementById('journey') !== null, 'لوح نقشه سفر در صفحه نیست');
  await unmount();

  // محیط کاری: نوار کناری جای نوار بالایی معرفی را گرفته است
  await mount('/mvp');
  assert(
    document.querySelector('nav[aria-label="منوی سامانه"]') !== null,
    'نوار کناری محیط کاری بارگذاری نشد',
  );
  assert(
    !hasText('بخش ب — محصول کمینه پذیرفتنی'),
    'ادبیات فازبندی نباید در محیط کاری دیده شود',
  );
  await unmount();

  // بازگشت به صفحه معرفی و پیمایش ریل پرونده
  await mount('/');
  const dossierLink = [...document.querySelectorAll('a')].find((a) =>
    (a.textContent ?? '').includes('پرونده کسب‌وکار'),
  );
  assert(!!dossierLink, 'پیوند پرونده کسب‌وکار در نوار بالای صفحه معرفی پیدا نشد');
  await interact(() => click(dossierLink!));
  assert(hasText('فهرست پرونده'), 'بازگشت به پرونده کسب‌وکار انجام نشد');

  const rail = document.querySelector('nav[aria-label="فهرست لوح‌های پرونده"]')!;
  const items = [...rail.querySelectorAll('a')];
  await interact(() => click(items[3]));
  assert(hasText('سفر کنونی خریدار، بدون تارنو'), 'کلیک ریل پس از جابه‌جایی بین بخش‌ها کار نکرد');
  assert(
    !hasText('موجودی مازاد، فرصت یک معامله جدید'),
    'کلیک ریل پس از جابه‌جایی بین بخش‌ها به صفحه نخست هدایت شد',
  );
  await unmount();
});

/* ========================================================================== */
/* UI-21 — تخفیف حجمی در صفحه آگهی و در درخواست ثبت‌شده (SC-08)                */
/* ========================================================================== */

await test('UI-21', 'تخفیف حجمی در پیش‌نمایش قیمت و در درخواست ثبت‌شده اعمال می‌شود', async () => {
  seedWithSession('usr_buyer_1');
  await mount('/mvp/listing/lst_2');
  assert(hasText('تخفیف حجمی این آگهی'), 'جدول پله‌های تخفیف در صفحه آگهی دیده نشد');

  // مقدار زیر آستانه نخست: بدون تخفیف
  await interact(() => fill('req-qty', '۱۰۰'));
  assert(!hasText('تخفیف حجمی ۴٪ اعمال شد'), 'زیر آستانه نباید تخفیفی اعلام شود');

  // بالای آستانه دوم: تخفیف ۸ درصد
  await interact(() => fill('req-qty', '۶۰۰'));
  assert(hasText('تخفیف حجمی ۸٪ اعمال شد'), 'اعلام تخفیف حجمی در پیش‌نمایش دیده نشد');

  await interact(() => fill('req-msg', 'برای سفارش مبلمان اداری، ۶۰۰ متر نیاز داریم.'));
  await interact(() => click(mustButton('ثبت درخواست خرید')));

  const db = readDb();
  const created = db.purchaseRequests.find((r) => r.listingId === 'lst_2' && r.quantity === 600);
  assert(!!created, 'درخواست خرید ثبت نشد');
  const listing = db.listings.find((l) => l.id === 'lst_2')!;
  assert(
    created!.quotedUnitPrice === Math.round(listing.pricePerUnit * 0.92),
    'قیمت ثبت‌شده در درخواست، تخفیف حجمی را اعمال نکرده است',
  );
  await unmount();
});

/* ========================================================================== */
/* UI-22 — اعلام نیاز خرید، پیشنهاد تأمین و پذیرش آن (SC-10)                   */
/* ========================================================================== */

await test('UI-22', 'جریان معکوس: پیشنهاد فروشنده به نیاز خریدار و پذیرش آن', async () => {
  // فروشنده به اعلام نیاز باز داده پایه پیشنهاد می‌دهد
  seedWithSession('usr_seller_1');
  await mount('/mvp/sourcing');
  assert(hasText('NEED-7701'), 'اعلام نیاز باز داده پایه در تابلو دیده نشد');

  const listingSelect = [...document.querySelectorAll('select')].find((el) =>
    el.id.startsWith('off-l-'),
  );
  assert(!!listingSelect, 'فرم پیشنهاد تأمین برای فروشنده باز نشد');
  const needId = listingSelect!.id.replace('off-l-', '');
  const option = [...listingSelect!.querySelectorAll('option')].find((o) => o.value !== '');
  assert(!!option, 'آگهی منطبقی برای پیشنهاد دادن وجود ندارد');

  await interact(() => {
    const el = listingSelect!;
    el.value = option!.value;
    el.dispatchEvent(new window.Event('change', { bubbles: true }));
  });
  await interact(() => fill(`off-q-${needId}`, '۲۰۰'));
  await interact(() => fill(`off-p-${needId}`, '۳۹۰۰۰۰'));
  await interact(() => click(mustButton('ثبت پیشنهاد تأمین')));

  let db = readDb();
  assert(db.supplyOffers.length === 1, 'پیشنهاد تأمین ثبت نشد');
  assert(db.supplyOffers[0].status === 'pending', 'پیشنهاد تازه باید در انتظار بررسی باشد');
  await unmount();

  // خریدار همان پیشنهاد را می‌پذیرد
  const stored = readDb();
  writeDb({ ...stored, session: { userId: 'usr_buyer_1' } });
  await mount('/mvp/sourcing');
  assert(hasText('پذیرش این پیشنهاد'), 'پیشنهاد دریافتی برای خریدار نمایش داده نشد');
  await interact(() => click(mustButton('پذیرش این پیشنهاد')));

  db = readDb();
  assert(db.supplyOffers[0].status === 'accepted', 'وضعیت پیشنهاد به پذیرفته‌شده تغییر نکرد');
  const need = db.sourcingRequests.find((r) => r.id === 'need_seed_1')!;
  assert(need.status === 'fulfilled', 'اعلام نیاز باید تأمین‌شده شود');
  const req = db.purchaseRequests.find((r) => r.id === db.supplyOffers[0].purchaseRequestId);
  assert(!!req && req.status === 'awaiting_buyer', 'درخواست خرید از پذیرش پیشنهاد ساخته نشد');
  await unmount();
});

/* ========================================================================== */
/* UI-23 — ارسال، تأیید تحویل، امتیازدهی و پیش‌فاکتور (SC-09 و SC-11)          */
/* ========================================================================== */

await test('UI-23', 'ارسال و تحویل سفارش، امتیازدهی و صدور پیش‌فاکتور', async () => {
  // چرخه کامل تا پرداخت موفق، با سرویس‌های دامنه ساخته می‌شود تا آزمون روی
  // همان بخشی تمرکز کند که تازه افزوده شده است.
  const base = buildSeedDatabase();
  const listing = base.listings.find((l) => l.id === 'lst_4')!;
  const req = svc.submitPurchaseRequest(base, 'usr_buyer_1', listing.id, {
    quantity: listing.minOrderQuantity,
    message: 'سفارش آزمون رابط کاربری',
  });
  assert(req.ok, 'ثبت درخواست ناموفق بود');
  if (!req.ok) return;
  const acc = svc.respondToRequest(req.db, listing.sellerId, req.data.id, {
    kind: 'accept',
    unitPrice: listing.pricePerUnit,
    quantity: listing.minOrderQuantity,
    note: '',
  });
  assert(acc.ok, 'پذیرش درخواست ناموفق بود');
  if (!acc.ok) return;
  const ord = svc.confirmOfferAndCreateOrder(acc.db, 'usr_buyer_1', req.data.id);
  assert(ord.ok, 'ساخت سفارش ناموفق بود');
  if (!ord.ok) return;
  const paid = svc.settlePayment(ord.db, 'usr_buyer_1', ord.data.id, 'success');
  assert(paid.ok, 'پرداخت ناموفق بود');
  if (!paid.ok) return;

  // فروشنده ارسال را ثبت می‌کند
  writeDb({ ...paid.db, session: { userId: listing.sellerId } });
  await mount('/mvp/seller/orders');
  assert(hasText(ord.data.code), 'سفارش در صفحه فروشنده دیده نشد');
  await interact(() => fill(`trk-${ord.data.id}`, 'بارنامه ۴۸۲۳۱ — باربری امین'));
  await interact(() => click(mustButton('ثبت ارسال محموله')));
  assert(readDb().orders[0].status === 'shipped', 'وضعیت سفارش به ارسال‌شده تغییر نکرد');
  await unmount();

  // خریدار دریافت را تأیید و امتیاز ثبت می‌کند
  writeDb({ ...readDb(), session: { userId: 'usr_buyer_1' } });
  await mount('/mvp/buyer/orders');
  await interact(() => click(mustButton('تأیید دریافت محموله')));
  assert(readDb().orders[0].status === 'delivered', 'تأیید تحویل ثبت نشد');
  assert(hasText('امتیاز شما به فروشنده'), 'فرم امتیازدهی پس از تحویل نمایش داده نشد');
  await interact(() => click(mustButton('ثبت امتیاز')));
  assert(readDb().ratings.length === 1, 'امتیاز ثبت نشد');
  await unmount();

  // صدور پیش‌فاکتور
  await mount(`/mvp/order/${ord.data.id}/proforma`);
  assert(hasText('صدور پیش‌فاکتور'), 'صفحه صدور پیش‌فاکتور باز نشد');
  await interact(() => click(mustButton('صدور پیش‌فاکتور')));
  const after = readDb();
  assert(after.proformas.length === 1, 'پیش‌فاکتور صادر نشد');
  assert(
    after.proformas[0].snapshot.subtotal === ord.data.totalAmount,
    'مبلغ پیش‌فاکتور با سفارش یکی نیست',
  );
  assert(hasText('پیش‌فاکتور فروش'), 'سند پیش‌فاکتور نمایش داده نشد');
  await unmount();
});

/* ========================================================================== */
/* UI-24 — ثبت‌نام سه‌مرحله‌ای با تأیید شماره موبایل                            */
/* ========================================================================== */

await test('UI-24', 'ثبت‌نام: شماره موبایل ← تأیید کد ← ساخت حساب', async () => {
  seedWithSession(null);
  await mount('/mvp/signup');
  assert(hasText('ثبت‌نام در تارنو'), 'صفحه ثبت‌نام باز نشد');

  // گام ۱ — شماره نامعتبر رد می‌شود
  await interact(() => fill('su-phone', '12345'));
  await interact(() => click(mustButton('دریافت کد تأیید')));
  assert(hasText('شماره موبایل باید ۱۱ رقم'), 'اعتبارسنجی شماره موبایل انجام نشد');
  assert(readDb().phoneVerifications.length === 0, 'برای شماره نامعتبر نباید کد ساخته شود');

  // گام ۱ — شماره معتبر
  await interact(() => fill('su-phone', '09121112233'));
  await interact(() => click(mustButton('دریافت کد تأیید')));
  const verification = readDb().phoneVerifications[0];
  assert(!!verification, 'رکورد تأیید شماره ساخته نشد');
  assert(verification.codeHash.length === 64, 'کد باید به صورت درهم‌شده ذخیره شود');
  assert(hasText('حالت نمایشی'), 'برچسب حالت نمایشی برای کد نمایش داده نشد');

  // گام ۲ — کد نادرست
  await interact(() => fill('su-code', '000000'));
  await interact(() => click(mustButton('تأیید شماره موبایل')));
  assert(hasText('کد وارد‌شده درست نیست'), 'کد نادرست باید رد شود');
  assert(readDb().phoneVerifications[0].attempts === 1, 'شمار تلاش ثبت نشد');

  // گام ۲ — کد درست
  await interact(() => fill('su-code', verification.demoCode));
  await interact(() => click(mustButton('تأیید شماره موبایل')));
  assert(readDb().phoneVerifications[0].verified, 'تأیید شماره ثبت نشد');

  // گام ۳ — ساخت حساب
  await interact(() => click(mustFind('فروشنده', 'button')));
  await interact(() => fill('su-name', 'آزمون تارنو'));
  await interact(() => fill('su-biz', 'بافندگی آزمون'));
  await interact(() => fill('su-username', 'tester1'));
  await interact(() => fill('su-pass', 'short'));
  await interact(() => fill('su-pass2', 'short'));
  await interact(() => click(mustButton('ساخت حساب کاربری')));
  assert(hasText('رمز عبور باید دست‌کم ۸ نویسه باشد'), 'رمز کوتاه باید رد شود');
  assert(readDb().users.length === 5, 'با ورودی نامعتبر نباید حساب ساخته شود');

  await interact(() => fill('su-pass', 'tarno12345'));
  await interact(() => fill('su-pass2', 'tarno12345'));
  await interact(() => click(mustButton('ساخت حساب کاربری')));

  const db = readDb();
  assert(db.users.length === 6, 'حساب تازه ساخته نشد');
  const created = db.users.find((u) => u.username === 'tester1')!;
  assert(created.role === 'seller', 'نقش انتخاب‌شده ثبت نشد');
  assert(created.phone === '09121112233', 'شماره تأییدشده به حساب وصل نشد');
  assert(db.session.userId === created.id, 'کاربر پس از ثبت‌نام وارد نشد');
  assert(db.phoneVerifications[0].consumedAt !== null, 'رکورد تأیید باید مصرف‌شده علامت بخورد');
  await unmount();
});

/* ========================================================================== */
/* UI-25 — اعلان‌های نقش‌محور و ثبت «خوانده شد»                                 */
/* ========================================================================== */

await test('UI-25', 'اعلان‌ها از وضعیت واقعی داده ساخته و خوانده‌شده علامت می‌خورند', async () => {
  seedWithSession('usr_seller_1');
  await mount('/mvp/notifications');
  // داده پایه دو درخواست خرید باز برای این فروشنده دارد
  assert(hasText('REQ-10201') || hasText('REQ-10202'), 'اعلان درخواست خرید ساخته نشد');
  assert(hasText('نیازمند اقدام'), 'دسته اعلان نمایش داده نشد');

  await interact(() => click(mustButton('علامت زدن همه به‌عنوان خوانده‌شده')));
  const db = readDb();
  assert(db.notificationReads.length >= 2, 'وضعیت خوانده‌شدن اعلان‌ها ثبت نشد');
  assert(
    db.notificationReads.every((r) => r.userId === 'usr_seller_1'),
    'وضعیت خوانده‌شدن باید به همان کاربر محدود باشد',
  );
  await unmount();
});

/* ========================================================================== */
/* UI-26 — جزئیات آگهی در پنل مدیر از مسیر کلیک روی ردیف جدول                   */
/* ========================================================================== */

await test('UI-26', 'ردیف جدول آگهی‌ها قابل کلیک است و جزئیات را باز می‌کند', async () => {
  seedWithSession('usr_admin');
  await mount('/mvp/admin');

  const rows = [...document.querySelectorAll('tr[role="link"]')];
  assert(rows.length >= 10, `ردیف‌های جدول باید قابل کلیک باشند، ${rows.length} ردیف پیدا شد`);
  await unmount();

  // صفحه جزئیات، اقدام داوری را در اختیار مدیر می‌گذارد
  const pending = readDb().listings.find((l) => l.status === 'pending')!;
  await mount(`/mvp/admin/listing/${pending.id}`);
  assert(hasText(pending.code), 'کد آگهی در صفحه جزئیات دیده نشد');
  assert(hasText('دفتر موجودی'), 'تفکیک موجودی در صفحه جزئیات نیست');
  assert(hasText('شناسنامه فنی'), 'مشخصات فنی در صفحه جزئیات نیست');

  await interact(() => click(mustButton('تأیید و انتشار آگهی')));
  assert(
    readDb().listings.find((l) => l.id === pending.id)!.status === 'active',
    'تأیید آگهی از صفحه جزئیات انجام نشد',
  );
  await unmount();
});

/* ========================================================================== */
/* UI-27 — پروفایل: ویرایش کسب‌وکار و تغییر رمز                                 */
/* ========================================================================== */

await test('UI-27', 'پروفایل، پرونده کسب‌وکار و رمز عبور را تغییر می‌دهد', async () => {
  seedWithSession('usr_buyer_1');
  await mount('/mvp/profile');
  assert(hasText('پروفایل کاربری'), 'صفحه پروفایل باز نشد');

  await interact(() => fill('pf-biz', 'تولیدی پوشاک آوین — شعبه دو'));
  await interact(() => click(mustButton('ذخیره تغییرات')));
  assert(
    readDb().businessProfiles.find((p) => p.ownerUserId === 'usr_buyer_1')!.businessName ===
      'تولیدی پوشاک آوین — شعبه دو',
    'نام کسب‌وکار به‌روز نشد',
  );

  // رمز فعلی نادرست باید رد شود
  await interact(() => fill('pf-cur', 'wrong-pass'));
  await interact(() => fill('pf-new', 'tarno98765'));
  await interact(() => fill('pf-rep', 'tarno98765'));
  await interact(() => click(mustButton('تغییر رمز عبور')));
  assert(hasText('رمز عبور فعلی درست نیست'), 'بررسی رمز فعلی انجام نشد');

  const before = readDb().users.find((u) => u.id === 'usr_buyer_1')!.passwordHash;
  await interact(() => fill('pf-cur', 'tarno1234'));
  await interact(() => click(mustButton('تغییر رمز عبور')));
  const after = readDb().users.find((u) => u.id === 'usr_buyer_1')!.passwordHash;
  assert(before !== after, 'خلاصه رمز پس از تغییر باید عوض شود');
  await unmount();
});

/* --------------------------------- گزارش --------------------------------- */

console.log(`\n=== نتیجه: ${passed} موفق، ${failed} ناموفق از ${passed + failed} مورد ===\n`);
if (failed > 0) process.exit(1);
