/**
 * آزمون لایه دامنه — بدون مرورگر و بدون React.
 * اجرا:  npm run test:domain      (Node 22 با --experimental-strip-types)
 *
 * این آزمون‌ها همان قواعدی را می‌سنجند که در فهرست موارد آزمون پرونده آمده است.
 */

import assert from 'node:assert/strict';
import { buildSeedDatabase } from '../src/lib/store/seed.ts';
import type { DatabaseShape } from '../src/lib/domain/types.ts';
import * as svc from '../src/lib/domain/services.ts';
import { checkInvariant, ledgerOf } from '../src/lib/domain/inventory.ts';
import { filterListings, EMPTY_FILTER, auditInventory } from '../src/lib/domain/queries.ts';
import { priceFor } from '../src/lib/domain/pricing.ts';
import { notificationsFor, unreadCount } from '../src/lib/domain/notifications.ts';
import {
  COMMISSION_TIERS,
  SELLER_CASE_DEFAULTS,
  commissionFor,
  computeSellerCase,
  effectiveRate,
} from '../src/lib/content/economics.ts';

let passed = 0;
let failed = 0;
const results: { id: string; title: string; ok: boolean; error?: string }[] = [];

const test = (id: string, title: string, fn: () => void) => {
  try {
    fn();
    passed += 1;
    results.push({ id, title, ok: true });
    console.log(`  ✓ ${id} — ${title}`);
  } catch (e) {
    failed += 1;
    const msg = e instanceof Error ? e.message : String(e);
    results.push({ id, title, ok: false, error: msg });
    console.log(`  × ${id} — ${title}\n      ${msg}`);
  }
};

/** ناوردا باید پس از هر عملیات و برای هر آگهی برقرار باشد. */
const assertInvariant = (db: DatabaseShape, label: string) => {
  for (const l of db.listings) {
    assert.ok(
      checkInvariant(ledgerOf(l)),
      `نقض ناوردا در ${l.code} (${label}): ${l.totalQuantity} != ${l.availableQuantity}+${l.reservedQuantity}+${l.soldQuantity}`,
    );
  }
  assert.ok(auditInventory(db).every((a) => a.ok), `حسابرسی موجودی ناموفق (${label})`);
};

const SELLER = 'usr_seller_1';
const SELLER2 = 'usr_seller_2';
const BUYER = 'usr_buyer_1';
const BUYER2 = 'usr_buyer_2';
const ADMIN = 'usr_admin';

const validListing = (over: Partial<svc.CreateListingInput> = {}): svc.CreateListingInput => ({
  title: 'کرپ ویسکوز آزمایشی برای سناریو',
  categoryId: 'cat_apparel',
  description: 'موجودی مازاد آزمایشی با توضیح کافی برای گذراندن اعتبارسنجی حداقل بیست نویسه.',
  totalQuantity: 1000,
  minOrderQuantity: 100,
  pricePerUnit: 150000,
  qualityGrade: 'A',
  defects: '',
  province: 'یزد',
  city: 'یزد',
  negotiable: true,
  specs: { fiber: '۱۰۰٪ ویسکوز', width: 150, gsm: 135, color: 'نیلی', application: 'مانتو' },
  specsTyped: { fiber: '۱۰۰٪ ویسکوز', width: 150, gsm: 135, color: 'نیلی', application: 'مانتو' },
  images: [{ src: 'data:image/svg+xml;utf8,<svg/>', caption: 'نمونه', isDefectEvidence: false }],
  imageCount: 1,
  submitForReview: true,
  ...over,
});

console.log('\n=== آزمون لایه دامنه تارنو ===\n');

/* ---------------------------------- SC-01 --------------------------------- */

test('T-01', 'ثبت آگهی با داده معتبر', () => {
  const db = buildSeedDatabase();
  const res = svc.createListing(db, SELLER, validListing());
  assert.ok(res.ok, 'ثبت آگهی باید موفق باشد');
  if (!res.ok) return;
  assert.equal(res.data.status, 'pending');
  assert.equal(res.data.availableQuantity, 1000);
  assert.equal(res.data.reservedQuantity, 0);
  assert.equal(res.data.soldQuantity, 0);
  const tx = res.db.inventoryTransactions.find((t) => t.listingId === res.data.id && t.kind === 'initial');
  assert.ok(tx, 'تراکنش موجودی اولیه باید ثبت شود');
  assertInvariant(res.db, 'T-01');
});

test('T-02', 'رد آگهی با حداقل سفارش بزرگ‌تر از موجودی', () => {
  const db = buildSeedDatabase();
  const res = svc.createListing(db, SELLER, validListing({ totalQuantity: 100, minOrderQuantity: 500 }));
  assert.ok(!res.ok);
  if (res.ok) return;
  assert.ok(res.errors.minOrderQuantity, 'خطای فیلد حداقل سفارش باید اعلام شود');
});

test('T-03', 'رد آگهی درجه B بدون توصیف ایراد', () => {
  const db = buildSeedDatabase();
  const res = svc.createListing(db, SELLER, validListing({ qualityGrade: 'B', defects: '' }));
  assert.ok(!res.ok);
  if (res.ok) return;
  assert.ok(res.errors.defects);
});

test('T-04', 'رد مقادیر فنی خارج از دامنه صنعتی', () => {
  const db = buildSeedDatabase();
  const res = svc.createListing(
    db,
    SELLER,
    validListing({
      specs: { fiber: 'پنبه', width: 900, gsm: 5000, color: 'آبی', application: 'پیراهن' },
    }),
  );
  assert.ok(!res.ok);
  if (res.ok) return;
  assert.ok(res.errors['specs.width'], 'عرض خارج از بازه باید رد شود');
  assert.ok(res.errors['specs.gsm'], 'گراماژ خارج از بازه باید رد شود');
});

test('T-04ب', 'رد آگهی بدون تصویر و با قیمت منفی', () => {
  const db = buildSeedDatabase();
  const res = svc.createListing(db, SELLER, validListing({ images: [], imageCount: 0, pricePerUnit: -10 }));
  assert.ok(!res.ok);
  if (res.ok) return;
  assert.ok(res.errors.images);
  assert.ok(res.errors.pricePerUnit);
});

/* ---------------------------------- SC-02 --------------------------------- */

test('T-05', 'تأیید آگهی توسط مدیر سامانه', () => {
  const db = buildSeedDatabase();
  const created = svc.createListing(db, SELLER, validListing());
  assert.ok(created.ok);
  if (!created.ok) return;
  const res = svc.moderateListing(created.db, ADMIN, created.data.id, 'approve', 'بررسی شد');
  assert.ok(res.ok);
  if (!res.ok) return;
  assert.equal(res.data.status, 'active');
  const inMarket = filterListings(res.db.listings, EMPTY_FILTER, 'newest').some((l) => l.id === res.data.id);
  assert.ok(inMarket, 'آگهی تأییدشده باید در بازارگاه دیده شود');
});

test('T-06', 'رد آگهی بدون ذکر دلیل مسدود می‌شود', () => {
  const db = buildSeedDatabase();
  const res = svc.moderateListing(db, ADMIN, 'lst_9', 'reject', '');
  assert.ok(!res.ok);
  if (res.ok) return;
  assert.ok(res.errors.note);
});

test('T-07', 'کاربر غیرمدیر مجاز به داوری نیست', () => {
  const db = buildSeedDatabase();
  const res = svc.moderateListing(db, SELLER, 'lst_9', 'approve', 'تأیید');
  assert.ok(!res.ok);
});

/* ---------------------------------- SC-03 --------------------------------- */

test('T-08', 'فیلتر چندمعیاره', () => {
  const db = buildSeedDatabase();
  const out = filterListings(
    db.listings,
    { ...EMPTY_FILTER, categoryId: 'cat_upholstery', grades: ['A'], minAvailable: 500 },
    'newest',
  );
  assert.ok(out.length > 0, 'باید حداقل یک نتیجه برگردد');
  for (const l of out) {
    assert.equal(l.categoryId, 'cat_upholstery');
    assert.equal(l.qualityGrade, 'A');
    assert.ok(l.availableQuantity >= 500);
  }
  // آگهی در وضعیت «در انتظار تأیید» نباید در بازارگاه دیده شود
  assert.ok(!out.some((l) => l.status === 'pending'));
});

test('T-09', 'اصلاح خودکار بازه قیمت معکوس', () => {
  const db = buildSeedDatabase();
  const normal = filterListings(db.listings, { ...EMPTY_FILTER, minPrice: 100000, maxPrice: 500000 }, 'newest');
  const reversed = filterListings(db.listings, { ...EMPTY_FILTER, minPrice: 500000, maxPrice: 100000 }, 'newest');
  assert.deepEqual(
    reversed.map((l) => l.id),
    normal.map((l) => l.id),
    'بازه معکوس باید همان نتیجه بازه درست را بدهد',
  );
});

test('T-09ب', 'مرتب‌سازی بر اساس قیمت', () => {
  const db = buildSeedDatabase();
  const asc = filterListings(db.listings, EMPTY_FILTER, 'price-asc');
  for (let i = 1; i < asc.length; i += 1) assert.ok(asc[i].pricePerUnit >= asc[i - 1].pricePerUnit);
});

/* ---------------------------------- SC-04 --------------------------------- */

test('T-11', 'ثبت درخواست خرید معتبر', () => {
  const db = buildSeedDatabase();
  // آگهی lst_3 انتخاب شده است چون داده پایه هیچ درخواست بازی روی آن ندارد.
  const before = db.listings.find((l) => l.id === 'lst_3')!.availableQuantity;
  const res = svc.submitPurchaseRequest(db, BUYER, 'lst_3', { quantity: 300, message: 'آزمون' });
  assert.ok(res.ok);
  if (!res.ok) return;
  assert.equal(res.data.status, 'pending');
  const after = res.db.listings.find((l) => l.id === 'lst_3')!.availableQuantity;
  assert.equal(after, before, 'ثبت درخواست نباید موجودی را تغییر دهد');
  assertInvariant(res.db, 'T-11');
});

test('T-11ب', 'داده پایه، درخواست باز تکراری را روی همان آگهی مسدود می‌کند', () => {
  const db = buildSeedDatabase();
  // در داده پایه، REQ-10202 یک درخواست باز از همین خریدار روی lst_1 است.
  const res = svc.submitPurchaseRequest(db, BUYER, 'lst_1', { quantity: 300, message: '' });
  assert.ok(!res.ok, 'درخواست دوم روی آگهی با درخواست باز باید رد شود');
  if (res.ok) return;
  assert.ok(res.errors._form?.includes('REQ-10202'));
});

test('T-12', 'رد مقدار کمتر از حداقل سفارش', () => {
  const db = buildSeedDatabase();
  const res = svc.submitPurchaseRequest(db, BUYER, 'lst_1', { quantity: 50, message: '' });
  assert.ok(!res.ok);
  if (res.ok) return;
  assert.ok(res.errors.quantity);
});

test('T-13', 'رد مقدار بیشتر از موجودی قابل عرضه', () => {
  const db = buildSeedDatabase();
  const listing = db.listings.find((l) => l.id === 'lst_1')!;
  const res = svc.submitPurchaseRequest(db, BUYER, 'lst_1', {
    quantity: listing.availableQuantity + 1,
    message: '',
  });
  assert.ok(!res.ok);
  if (res.ok) return;
  assert.ok(res.errors.quantity);
});

test('T-13ب', 'رد مقدار صفر و منفی', () => {
  const db = buildSeedDatabase();
  assert.ok(!svc.submitPurchaseRequest(db, BUYER, 'lst_1', { quantity: 0, message: '' }).ok);
  assert.ok(!svc.submitPurchaseRequest(db, BUYER, 'lst_1', { quantity: -5, message: '' }).ok);
  assert.ok(!svc.submitPurchaseRequest(db, BUYER, 'lst_1', { quantity: NaN, message: '' }).ok);
});

test('T-14', 'فروشنده نمی‌تواند آگهی خودش را بخرد', () => {
  const db = buildSeedDatabase();
  const res = svc.submitPurchaseRequest(db, SELLER, 'lst_1', { quantity: 300, message: '' });
  assert.ok(!res.ok);
});

test('T-15', 'جلوگیری از درخواست تکراری باز', () => {
  const db = buildSeedDatabase();
  const first = svc.submitPurchaseRequest(db, BUYER, 'lst_3', { quantity: 300, message: '' });
  assert.ok(first.ok);
  if (!first.ok) return;
  const second = svc.submitPurchaseRequest(first.db, BUYER, 'lst_3', { quantity: 200, message: '' });
  assert.ok(!second.ok);
  if (second.ok) return;
  assert.ok(second.errors._form?.includes('REQ'), 'پیام باید کد درخواست باز را اعلام کند');
});

test('T-15ب', 'درخواست روی آگهی غیرفعال رد می‌شود', () => {
  const db = buildSeedDatabase();
  const res = svc.submitPurchaseRequest(db, BUYER, 'lst_9', { quantity: 200, message: '' });
  assert.ok(!res.ok, 'آگهی در انتظار تأیید نباید درخواست بپذیرد');
});

/* ---------------------------------- SC-05 --------------------------------- */

test('T-16', 'پذیرش درخواست با پیشنهاد قیمت', () => {
  const db = buildSeedDatabase();
  const listingBefore = db.listings.find((l) => l.id === 'lst_2')!;
  const res = svc.respondToRequest(db, SELLER, 'req_seed_1', {
    kind: 'accept',
    unitPrice: 380000,
    quantity: 150,
    note: 'تحویل از انبار یزد',
  });
  assert.ok(res.ok);
  if (!res.ok) return;
  assert.equal(res.data.status, 'awaiting_buyer');
  assert.ok(res.data.priceOfferId, 'رکورد پیشنهاد قیمت باید ساخته شود');
  const listingAfter = res.db.listings.find((l) => l.id === 'lst_2')!;
  assert.equal(
    listingAfter.availableQuantity,
    listingBefore.availableQuantity,
    'پذیرش فروشنده نباید موجودی را رزرو کند',
  );
  assertInvariant(res.db, 'T-16');
});

test('T-17', 'رد درخواست بدون دلیل مسدود می‌شود', () => {
  const db = buildSeedDatabase();
  const res = svc.respondToRequest(db, SELLER, 'req_seed_1', { kind: 'reject', reason: '' });
  assert.ok(!res.ok);
  if (res.ok) return;
  assert.ok(res.errors.reason);
});

test('T-17ب', 'رد درخواست با دلیل معتبر', () => {
  const db = buildSeedDatabase();
  const res = svc.respondToRequest(db, SELLER, 'req_seed_1', {
    kind: 'reject',
    reason: 'این متراژ برای مشتری دیگری رزرو شده است.',
  });
  assert.ok(res.ok);
  if (!res.ok) return;
  assert.equal(res.data.status, 'rejected');
  assert.ok(res.data.rejectionReason);
});

test('T-17ج', 'پذیرش مقدار بیشتر از موجودی رد می‌شود', () => {
  const db = buildSeedDatabase();
  const res = svc.respondToRequest(db, SELLER, 'req_seed_1', {
    kind: 'accept',
    unitPrice: 380000,
    quantity: 999999,
    note: '',
  });
  assert.ok(!res.ok);
});

test('T-17د', 'فروشنده دیگر نمی‌تواند به این درخواست پاسخ دهد', () => {
  const db = buildSeedDatabase();
  const res = svc.respondToRequest(db, SELLER2, 'req_seed_1', {
    kind: 'accept',
    unitPrice: 380000,
    quantity: 150,
    note: '',
  });
  assert.ok(!res.ok);
});

/* ---------------------------------- SC-06 --------------------------------- */

const acceptedChain = () => {
  const db = buildSeedDatabase();
  const accepted = svc.respondToRequest(db, SELLER, 'req_seed_1', {
    kind: 'accept',
    unitPrice: 380000,
    quantity: 150,
    note: '',
  });
  assert.ok(accepted.ok);
  if (!accepted.ok) throw new Error('زنجیره آزمون ساخته نشد');
  return accepted.db;
};

test('T-18', 'تأیید خریدار، ایجاد سفارش و رزرو موجودی', () => {
  const db = acceptedChain();
  const before = db.listings.find((l) => l.id === 'lst_2')!;
  const res = svc.confirmOfferAndCreateOrder(db, BUYER2, 'req_seed_1');
  assert.ok(res.ok);
  if (!res.ok) return;
  const after = res.db.listings.find((l) => l.id === 'lst_2')!;
  assert.equal(res.data.status, 'awaiting_payment');
  assert.equal(after.availableQuantity, before.availableQuantity - 150);
  assert.equal(after.reservedQuantity, before.reservedQuantity + 150);
  assert.equal(after.soldQuantity, before.soldQuantity);
  assert.equal(res.data.totalAmount, 150 * 380000);
  const tx = res.db.inventoryTransactions.find((t) => t.kind === 'reserve' && t.refId === res.data.id);
  assert.ok(tx, 'تراکنش رزرو باید ثبت شود');
  assertInvariant(res.db, 'T-18');
});

test('T-19', 'نگهبان بیش‌فروشی در لحظه تأیید', () => {
  const db = acceptedChain();
  // کاهش دستی موجودی قابل عرضه برای شبیه‌سازی مصرف شدن آن توسط معامله دیگر
  const idx = db.listings.findIndex((l) => l.id === 'lst_2');
  const l = db.listings[idx];
  const shrunk: DatabaseShape = {
    ...db,
    listings: db.listings.map((x, i) =>
      i === idx
        ? {
            ...x,
            availableQuantity: 10,
            soldQuantity: x.soldQuantity + (l.availableQuantity - 10),
          }
        : x,
    ),
  };
  assertInvariant(shrunk, 'T-19 pre');
  const res = svc.confirmOfferAndCreateOrder(shrunk, BUYER2, 'req_seed_1');
  assert.ok(!res.ok, 'تأیید باید رد شود');
  const after = shrunk.listings.find((x) => x.id === 'lst_2')!;
  assert.equal(after.availableQuantity, 10, 'دفتر موجودی نباید تغییر کند');
});

test('T-19ب', 'تأیید درخواست کاربر دیگر مجاز نیست', () => {
  const db = acceptedChain();
  const res = svc.confirmOfferAndCreateOrder(db, BUYER, 'req_seed_1');
  assert.ok(!res.ok);
});

test('T-19ج', 'تأیید دوباره یک درخواست تبدیل‌شده رد می‌شود', () => {
  const db = acceptedChain();
  const first = svc.confirmOfferAndCreateOrder(db, BUYER2, 'req_seed_1');
  assert.ok(first.ok);
  if (!first.ok) return;
  const second = svc.confirmOfferAndCreateOrder(first.db, BUYER2, 'req_seed_1');
  assert.ok(!second.ok);
});

/* ---------------------------------- SC-07 --------------------------------- */

const orderedChain = () => {
  const db = acceptedChain();
  const order = svc.confirmOfferAndCreateOrder(db, BUYER2, 'req_seed_1');
  assert.ok(order.ok);
  if (!order.ok) throw new Error('زنجیره سفارش ساخته نشد');
  return { db: order.db, order: order.data };
};

test('T-20', 'پرداخت موفق — انتقال رزرو به فروخته‌شده', () => {
  const { db, order } = orderedChain();
  const before = db.listings.find((l) => l.id === 'lst_2')!;
  const res = svc.settlePayment(db, BUYER2, order.id, 'success');
  assert.ok(res.ok);
  if (!res.ok) return;
  const after = res.db.listings.find((l) => l.id === 'lst_2')!;
  assert.equal(res.data.order.status, 'paid');
  assert.equal(res.data.payment.status, 'success');
  assert.equal(after.reservedQuantity, before.reservedQuantity - 150);
  assert.equal(after.soldQuantity, before.soldQuantity + 150);
  assert.equal(after.availableQuantity, before.availableQuantity);
  assert.ok(res.db.inventoryTransactions.some((t) => t.kind === 'commit' && t.refId === order.id));
  assertInvariant(res.db, 'T-20');
});

test('T-21', 'پرداخت ناموفق — آزادسازی رزرو', () => {
  const { db, order } = orderedChain();
  const before = db.listings.find((l) => l.id === 'lst_2')!;
  const res = svc.settlePayment(db, BUYER2, order.id, 'failure');
  assert.ok(res.ok);
  if (!res.ok) return;
  const after = res.db.listings.find((l) => l.id === 'lst_2')!;
  assert.equal(res.data.order.status, 'payment_failed');
  assert.equal(after.availableQuantity, before.availableQuantity + 150);
  assert.equal(after.reservedQuantity, before.reservedQuantity - 150);
  assert.equal(after.soldQuantity, before.soldQuantity);
  assert.ok(res.db.inventoryTransactions.some((t) => t.kind === 'release' && t.refId === order.id));
  assertInvariant(res.db, 'T-21');
});

test('T-22', 'انصراف از پرداخت — آزادسازی رزرو و لغو سفارش', () => {
  const { db, order } = orderedChain();
  const before = db.listings.find((l) => l.id === 'lst_2')!;
  const res = svc.settlePayment(db, BUYER2, order.id, 'cancel');
  assert.ok(res.ok);
  if (!res.ok) return;
  assert.equal(res.data.order.status, 'cancelled');
  const after = res.db.listings.find((l) => l.id === 'lst_2')!;
  assert.equal(after.availableQuantity, before.availableQuantity + 150);
  assertInvariant(res.db, 'T-22');
});

test('T-23', 'پرداخت مجدد سفارش پرداخت‌شده رد می‌شود', () => {
  const { db, order } = orderedChain();
  const paid = svc.settlePayment(db, BUYER2, order.id, 'success');
  assert.ok(paid.ok);
  if (!paid.ok) return;
  const again = svc.settlePayment(paid.db, BUYER2, order.id, 'success');
  assert.ok(!again.ok, 'گذار دوباره نباید مجاز باشد');
  const after = again.ok ? null : paid.db.listings.find((l) => l.id === 'lst_2')!;
  assert.ok(after && after.soldQuantity === 450, 'موجودی فروخته‌شده نباید دوباره افزایش یابد');
});

test('T-23ب', 'پرداخت سفارش کاربر دیگر رد می‌شود', () => {
  const { db, order } = orderedChain();
  const res = svc.settlePayment(db, BUYER, order.id, 'success');
  assert.ok(!res.ok);
});

/* ------------------------------- یکپارچگی ------------------------------- */

test('T-24', 'ناوردای موجودی در سراسر چرخه کامل', () => {
  let db = buildSeedDatabase();
  assertInvariant(db, 'گام ۰ — داده پایه');

  const created = svc.createListing(db, SELLER, validListing({ totalQuantity: 500, minOrderQuantity: 50 }));
  assert.ok(created.ok);
  if (!created.ok) return;
  db = created.db;
  assertInvariant(db, 'گام ۱ — ثبت آگهی');

  const approved = svc.moderateListing(db, ADMIN, created.data.id, 'approve', 'ok');
  assert.ok(approved.ok);
  if (!approved.ok) return;
  db = approved.db;
  assertInvariant(db, 'گام ۲ — تأیید');

  const req = svc.submitPurchaseRequest(db, BUYER, created.data.id, { quantity: 200, message: '' });
  assert.ok(req.ok);
  if (!req.ok) return;
  db = req.db;
  assertInvariant(db, 'گام ۳ — درخواست');

  const acc = svc.respondToRequest(db, SELLER, req.data.id, {
    kind: 'accept',
    unitPrice: 140000,
    quantity: 200,
    note: '',
  });
  assert.ok(acc.ok);
  if (!acc.ok) return;
  db = acc.db;
  assertInvariant(db, 'گام ۴ — پذیرش');

  const ord = svc.confirmOfferAndCreateOrder(db, BUYER, req.data.id);
  assert.ok(ord.ok);
  if (!ord.ok) return;
  db = ord.db;
  assertInvariant(db, 'گام ۵ — رزرو');

  const pay = svc.settlePayment(db, BUYER, ord.data.id, 'success');
  assert.ok(pay.ok);
  if (!pay.ok) return;
  db = pay.db;
  assertInvariant(db, 'گام ۶ — پرداخت');

  const final = db.listings.find((l) => l.id === created.data.id)!;
  assert.equal(final.totalQuantity, 500);
  assert.equal(final.soldQuantity, 200);
  assert.equal(final.availableQuantity, 300);
  assert.equal(final.reservedQuantity, 0);
});

test('T-25', 'فروش جزئی به دو خریدار مستقل بدون بیش‌فروشی', () => {
  let db = buildSeedDatabase();
  const created = svc.createListing(db, SELLER, validListing({ totalQuantity: 300, minOrderQuantity: 50 }));
  assert.ok(created.ok);
  if (!created.ok) return;
  db = created.db;
  const approved = svc.moderateListing(db, ADMIN, created.data.id, 'approve', 'ok');
  assert.ok(approved.ok);
  if (!approved.ok) return;
  db = approved.db;
  const lid = created.data.id;

  const run = (buyer: string, quantity: number) => {
    const r = svc.submitPurchaseRequest(db, buyer, lid, { quantity, message: '' });
    if (!r.ok) return r;
    db = r.db;
    const a = svc.respondToRequest(db, SELLER, r.data.id, {
      kind: 'accept',
      unitPrice: 150000,
      quantity,
      note: '',
    });
    if (!a.ok) return a;
    db = a.db;
    const o = svc.confirmOfferAndCreateOrder(db, buyer, r.data.id);
    if (!o.ok) return o;
    db = o.db;
    const p = svc.settlePayment(db, buyer, o.data.id, 'success');
    if (!p.ok) return p;
    db = p.db;
    return p;
  };

  assert.ok(run(BUYER, 200).ok, 'خرید اول باید موفق باشد');
  assertInvariant(db, 'T-25 پس از خرید اول');
  assert.ok(run(BUYER2, 100).ok, 'خرید دوم باید موفق باشد');
  assertInvariant(db, 'T-25 پس از خرید دوم');

  const l = db.listings.find((x) => x.id === lid)!;
  assert.equal(l.soldQuantity, 300);
  assert.equal(l.availableQuantity, 0);
  assert.equal(l.status, 'sold_out', 'با صفر شدن موجودی، وضعیت باید «موجودی تمام» شود');

  // تلاش سوم باید رد شود چون موجودی قابل عرضه صفر است
  const third = svc.submitPurchaseRequest(db, BUYER, lid, { quantity: 50, message: '' });
  assert.ok(!third.ok, 'درخواست پس از تمام شدن موجودی باید رد شود');
});

test('T-25ب', 'ابزار ثبت مصاحبه، رکورد را با برچسب میدانی ذخیره می‌کند', () => {
  const db = buildSeedDatabase();
  const res = svc.addInterview(db, {
    alias: 'ف-۰۱',
    side: 'seller',
    businessType: 'کارخانه نساجی',
    city: 'یزد',
    date: new Date().toISOString(),
    verdicts: { H1: 'support', H3: 'reject' },
    hoursPerDeal: 12,
    notes: 'آزمون',
  });
  assert.ok(res.ok);
  if (!res.ok) return;
  assert.equal(res.data.provenance, 'field-recorded');
  assert.equal(res.db.interviews.filter((i) => i.provenance === 'field-recorded').length, 1);
});

test('T-25ج', 'داده پایه از ابتدا ناوردا را رعایت می‌کند', () => {
  const db = buildSeedDatabase();
  assertInvariant(db, 'seed');
  assert.ok(db.listings.length >= 10, 'داده پایه باید حداقل ۱۰ آگهی داشته باشد');
  assert.ok(db.users.length >= 5, 'حساب‌های دمو برای هر سه نقش باید موجود باشد');
});

/* ---------------- SC-08 — تخفیف پلکانی حجمی روی آگهی ---------------- */

test('T-27الف', 'پله تخفیف حجمی، قیمت واحد و مبلغ کل را کاهش می‌دهد', () => {
  const db = buildSeedDatabase();
  const listing = db.listings.find((l) => l.id === 'lst_1')!;
  assert.ok(listing.volumeTiers.length >= 2, 'داده پایه باید آگهی دارای پله تخفیف داشته باشد');

  const below = priceFor(listing, 100);
  assert.equal(below.discountPercent, 0, 'زیر آستانه نباید تخفیفی اعمال شود');
  assert.equal(below.unitPrice, listing.pricePerUnit);

  const first = priceFor(listing, 400);
  assert.equal(first.discountPercent, 5);
  assert.equal(first.unitPrice, Math.round(listing.pricePerUnit * 0.95));

  const second = priceFor(listing, 1000);
  assert.equal(second.discountPercent, 9, 'بالاترین پله قابل اعمال باید انتخاب شود');
  assert.ok(second.savings > first.savings, 'صرفه‌جویی باید با حجم بیشتر، بیشتر شود');
});

test('T-27ب', 'پله بعدی و فاصله تا آن محاسبه می‌شود', () => {
  const db = buildSeedDatabase();
  const listing = db.listings.find((l) => l.id === 'lst_1')!;
  const p = priceFor(listing, 350);
  assert.ok(p.nextTier, 'پله بعدی باید اعلام شود');
  assert.equal(p.nextTier!.quantityGap, 50);
});

test('T-27ج', 'پله نامعتبر (غیرصعودی یا زیر حداقل سفارش) رد می‌شود', () => {
  const db = buildSeedDatabase();
  const listing = db.listings.find((l) => l.id === 'lst_3')!;

  const descending = svc.updateVolumeTiers(db, listing.sellerId, listing.id, [
    { minQuantity: listing.minOrderQuantity + 50, discountPercent: 10 },
    { minQuantity: listing.minOrderQuantity + 200, discountPercent: 4 },
  ]);
  assert.ok(!descending.ok, 'درصد تخفیف غیرصعودی باید رد شود');

  const tooLow = svc.updateVolumeTiers(db, listing.sellerId, listing.id, [
    { minQuantity: Math.max(1, listing.minOrderQuantity - 1), discountPercent: 5 },
  ]);
  assert.ok(!tooLow.ok, 'آستانه کمتر از حداقل سفارش باید رد شود');

  const valid = svc.updateVolumeTiers(db, listing.sellerId, listing.id, [
    { minQuantity: listing.minOrderQuantity + 100, discountPercent: 6 },
  ]);
  assert.ok(valid.ok, 'پله معتبر باید پذیرفته شود');
});

test('T-27د', 'تخفیف حجمی تا سفارش نهایی دنبال می‌شود', () => {
  let db = buildSeedDatabase();
  const listing = db.listings.find((l) => l.id === 'lst_2')!;
  const quantity = 600; // بالای آستانه پله دوم

  const req = svc.submitPurchaseRequest(db, BUYER, listing.id, { quantity, message: 'تست تخفیف' });
  assert.ok(req.ok);
  if (!req.ok) return;
  db = req.db;
  assert.equal(req.data.quotedUnitPrice, Math.round(listing.pricePerUnit * 0.92));

  const accept = svc.respondToRequest(db, listing.sellerId, req.data.id, {
    kind: 'accept',
    unitPrice: req.data.quotedUnitPrice,
    quantity,
    note: '',
  });
  assert.ok(accept.ok);
  if (!accept.ok) return;
  db = accept.db;

  const order = svc.confirmOfferAndCreateOrder(db, BUYER, req.data.id);
  assert.ok(order.ok);
  if (!order.ok) return;
  assert.equal(order.data.listUnitPrice, listing.pricePerUnit);
  assert.equal(order.data.totalAmount, quantity * req.data.quotedUnitPrice);
  assert.equal(order.data.platformFee, commissionFor(order.data.totalAmount));
  assertInvariant(order.db, 'پس از سفارش با تخفیف حجمی');
});

/* ---------------------- SC-09 — صدور پیش‌فاکتور ---------------------- */

/** چرخه کمکی: از درخواست تا سفارش پرداخت‌شده */
const makePaidOrder = (): { db: DatabaseShape; orderId: string } => {
  let db = buildSeedDatabase();
  const listing = db.listings.find((l) => l.id === 'lst_4')!;
  const req = svc.submitPurchaseRequest(db, BUYER, listing.id, {
    quantity: listing.minOrderQuantity,
    message: 'سفارش آزمون',
  });
  if (!req.ok) throw new Error('ثبت درخواست ناموفق');
  db = req.db;
  const acc = svc.respondToRequest(db, listing.sellerId, req.data.id, {
    kind: 'accept',
    unitPrice: listing.pricePerUnit,
    quantity: listing.minOrderQuantity,
    note: '',
  });
  if (!acc.ok) throw new Error('پذیرش ناموفق');
  db = acc.db;
  const ord = svc.confirmOfferAndCreateOrder(db, BUYER, req.data.id);
  if (!ord.ok) throw new Error('ساخت سفارش ناموفق');
  db = ord.db;
  const pay = svc.settlePayment(db, BUYER, ord.data.id, 'success');
  if (!pay.ok) throw new Error('پرداخت ناموفق');
  return { db: pay.db, orderId: ord.data.id };
};

test('T-28الف', 'پیش‌فاکتور با مقادیر منجمد صادر می‌شود', () => {
  const { db, orderId } = makePaidOrder();
  const res = svc.issueProforma(db, BUYER, orderId);
  assert.ok(res.ok);
  if (!res.ok) return;
  const order = db.orders.find((o) => o.id === orderId)!;
  assert.equal(res.data.snapshot.subtotal, order.totalAmount);
  assert.equal(res.data.snapshot.platformFee, order.platformFee);
  assert.ok(res.data.code.startsWith('PRF-'));
});

test('T-28ب', 'صدور دوباره، همان سند را برمی‌گرداند و سند تازه نمی‌سازد', () => {
  const { db, orderId } = makePaidOrder();
  const first = svc.issueProforma(db, BUYER, orderId);
  assert.ok(first.ok);
  if (!first.ok) return;
  const second = svc.issueProforma(first.db, BUYER, orderId);
  assert.ok(second.ok);
  if (!second.ok) return;
  assert.equal(second.data.id, first.data.id);
  assert.equal(second.db.proformas.length, 1);
});

test('T-28ج', 'شخص سوم و سفارش لغوشده پیش‌فاکتور نمی‌گیرند', () => {
  const { db, orderId } = makePaidOrder();
  const stranger = svc.issueProforma(db, BUYER2, orderId);
  assert.ok(!stranger.ok, 'کاربر بیرون از معامله نباید پیش‌فاکتور بگیرد');

  let fresh = buildSeedDatabase();
  const listing = fresh.listings.find((l) => l.id === 'lst_4')!;
  const req = svc.submitPurchaseRequest(fresh, BUYER, listing.id, {
    quantity: listing.minOrderQuantity,
    message: 'سفارش لغو',
  });
  assert.ok(req.ok);
  if (!req.ok) return;
  fresh = req.db;
  const acc = svc.respondToRequest(fresh, listing.sellerId, req.data.id, {
    kind: 'accept',
    unitPrice: listing.pricePerUnit,
    quantity: listing.minOrderQuantity,
    note: '',
  });
  assert.ok(acc.ok);
  if (!acc.ok) return;
  fresh = acc.db;
  const ord = svc.confirmOfferAndCreateOrder(fresh, BUYER, req.data.id);
  assert.ok(ord.ok);
  if (!ord.ok) return;
  const cancelled = svc.settlePayment(ord.db, BUYER, ord.data.id, 'cancel');
  assert.ok(cancelled.ok);
  if (!cancelled.ok) return;
  const res = svc.issueProforma(cancelled.db, BUYER, ord.data.id);
  assert.ok(!res.ok, 'سفارش لغوشده نباید پیش‌فاکتور بگیرد');
});

/* ------------- SC-10 — اعلام نیاز خرید و پیشنهاد تأمین‌کننده ------------- */

test('T-29الف', 'اعلام نیاز ثبت می‌شود و تکراری در همان دسته رد می‌شود', () => {
  const db = buildSeedDatabase();
  const input = {
    categoryId: 'cat_lining',
    title: 'نیاز به آستری ساده برای تولید کت',
    quantity: 800,
    maxUnitPrice: 120000,
    minQualityGrade: 'B' as const,
    specNotes: '',
    deadlineDays: 10,
  };
  const first = svc.createSourcingRequest(db, BUYER, input);
  assert.ok(first.ok);
  if (!first.ok) return;
  assert.ok(first.data.code.startsWith('NEED-'));

  const duplicate = svc.createSourcingRequest(first.db, BUYER, input);
  assert.ok(!duplicate.ok, 'اعلام نیاز باز تکراری در همان دسته باید رد شود');
});

test('T-29ب', 'پیشنهاد تأمین قواعد دسته، درجه کیفی، موجودی و سقف قیمت را رعایت می‌کند', () => {
  const db = buildSeedDatabase();
  const need = db.sourcingRequests.find((r) => r.id === 'need_seed_1')!;
  const wrongCategory = db.listings.find(
    (l) => l.status === 'active' && l.categoryId !== need.categoryId && l.sellerId === SELLER,
  );
  if (wrongCategory) {
    const res = svc.submitSupplyOffer(db, SELLER, need.id, {
      listingId: wrongCategory.id,
      quantity: wrongCategory.minOrderQuantity,
      unitPrice: need.maxUnitPrice,
      note: '',
    });
    assert.ok(!res.ok, 'آگهی خارج از دسته نباید پذیرفته شود');
  }

  const match = db.listings.find(
    (l) => l.status === 'active' && l.categoryId === need.categoryId,
  )!;
  const tooExpensive = svc.submitSupplyOffer(db, match.sellerId, need.id, {
    listingId: match.id,
    quantity: match.minOrderQuantity,
    unitPrice: need.maxUnitPrice + 1,
    note: '',
  });
  assert.ok(!tooExpensive.ok, 'قیمت بالاتر از سقف خریدار باید رد شود');

  const tooMuch = svc.submitSupplyOffer(db, match.sellerId, need.id, {
    listingId: match.id,
    quantity: match.availableQuantity + 1,
    unitPrice: need.maxUnitPrice,
    note: '',
  });
  assert.ok(!tooMuch.ok, 'مقدار بیش از موجودی قابل عرضه باید رد شود');

  const valid = svc.submitSupplyOffer(db, match.sellerId, need.id, {
    listingId: match.id,
    quantity: match.minOrderQuantity,
    unitPrice: need.maxUnitPrice - 1000,
    note: 'امکان ارسال نمونه',
  });
  assert.ok(valid.ok, 'پیشنهاد معتبر باید ثبت شود');
});

test('T-29ج', 'پذیرش پیشنهاد، چرخه درخواست خرید فاز اول را تغذیه می‌کند', () => {
  let db = buildSeedDatabase();
  const need = db.sourcingRequests.find((r) => r.id === 'need_seed_1')!;
  const match = db.listings.find(
    (l) => l.status === 'active' && l.categoryId === need.categoryId,
  )!;

  const offer = svc.submitSupplyOffer(db, match.sellerId, need.id, {
    listingId: match.id,
    quantity: match.minOrderQuantity,
    unitPrice: need.maxUnitPrice - 5000,
    note: '',
  });
  assert.ok(offer.ok);
  if (!offer.ok) return;
  db = offer.db;

  const accepted = svc.acceptSupplyOffer(db, need.buyerId, offer.data.id);
  assert.ok(accepted.ok);
  if (!accepted.ok) return;
  db = accepted.db;

  const request = db.purchaseRequests.find((r) => r.id === accepted.data.id)!;
  assert.equal(request.status, 'awaiting_buyer', 'درخواست باید در انتظار تأیید خریدار باشد');
  assert.ok(request.priceOfferId, 'پیشنهاد قیمت فروشنده باید ساخته شود');
  assert.equal(
    db.sourcingRequests.find((r) => r.id === need.id)!.status,
    'fulfilled',
    'اعلام نیاز باید تأمین‌شده علامت بخورد',
  );

  // ادامه همان زنجیره: تأیید خریدار ⇒ رزرو موجودی
  const order = svc.confirmOfferAndCreateOrder(db, need.buyerId, request.id);
  assert.ok(order.ok, 'سفارش باید از همان مسیر همیشگی ساخته شود');
  if (!order.ok) return;
  assert.equal(order.data.unitPrice, offer.data.unitPrice);
  assertInvariant(order.db, 'پس از پذیرش پیشنهاد تأمین');
});

/* ------------ SC-11 — ثبت ارسال، تأیید تحویل و امتیازدهی ------------ */

test('T-30الف', 'چرخه ارسال و تحویل تنها از مسیر مجاز پیش می‌رود', () => {
  const { db, orderId } = makePaidOrder();
  const order = db.orders.find((o) => o.id === orderId)!;

  const earlyDelivery = svc.confirmDelivery(db, order.buyerId, orderId);
  assert.ok(!earlyDelivery.ok, 'تأیید تحویل پیش از ثبت ارسال نباید ممکن باشد');

  const noTracking = svc.markOrderShipped(db, order.sellerId, orderId, '');
  assert.ok(!noTracking.ok, 'ثبت ارسال بدون شماره بارنامه باید رد شود');

  const shipped = svc.markOrderShipped(db, order.sellerId, orderId, 'بارنامه ۱۲۳۴۵');
  assert.ok(shipped.ok);
  if (!shipped.ok) return;
  assert.equal(shipped.data.status, 'shipped');
  assert.ok(shipped.data.shippedAt);

  const byStranger = svc.confirmDelivery(shipped.db, BUYER2, orderId);
  assert.ok(!byStranger.ok, 'کاربر دیگر نباید تحویل را تأیید کند');

  const delivered = svc.confirmDelivery(shipped.db, order.buyerId, orderId);
  assert.ok(delivered.ok);
  if (!delivered.ok) return;
  assert.equal(delivered.data.status, 'delivered');
  assertInvariant(delivered.db, 'پس از تحویل');
});

test('T-30ب', 'امتیازدهی پس از تحویل، یک بار برای هر طرف و با قاعده شفافیت', () => {
  const { db, orderId } = makePaidOrder();
  const order = db.orders.find((o) => o.id === orderId)!;

  const early = svc.rateDeal(db, order.buyerId, orderId, { score: 5, comment: '' });
  assert.ok(!early.ok, 'امتیازدهی پیش از تحویل نباید ممکن باشد');

  const shipped = svc.markOrderShipped(db, order.sellerId, orderId, 'بارنامه ۹۹۹');
  assert.ok(shipped.ok);
  if (!shipped.ok) return;
  const delivered = svc.confirmDelivery(shipped.db, order.buyerId, orderId);
  assert.ok(delivered.ok);
  if (!delivered.ok) return;
  let next = delivered.db;

  const lowNoReason = svc.rateDeal(next, order.buyerId, orderId, { score: 1, comment: 'بد' });
  assert.ok(!lowNoReason.ok, 'امتیاز ۱ بدون دلیل کافی باید رد شود');

  const outOfRange = svc.rateDeal(next, order.buyerId, orderId, { score: 9, comment: '' });
  assert.ok(!outOfRange.ok, 'امتیاز خارج از بازه ۱ تا ۵ باید رد شود');

  const byBuyer = svc.rateDeal(next, order.buyerId, orderId, {
    score: 5,
    comment: 'تحویل سر وقت و مطابق شناسنامه فنی.',
  });
  assert.ok(byBuyer.ok);
  if (!byBuyer.ok) return;
  next = byBuyer.db;
  assert.equal(byBuyer.data.toUserId, order.sellerId);

  const twice = svc.rateDeal(next, order.buyerId, orderId, { score: 4, comment: '' });
  assert.ok(!twice.ok, 'امتیاز دوم از همان کاربر باید رد شود');

  const bySeller = svc.rateDeal(next, order.sellerId, orderId, { score: 4, comment: '' });
  assert.ok(bySeller.ok, 'طرف مقابل باید بتواند امتیاز بدهد');
  if (!bySeller.ok) return;

  const summary = svc.ratingSummary(bySeller.db, order.sellerId);
  assert.equal(summary.count, 1);
  assert.equal(summary.average, 5);
});

/* ------------------- مدل اقتصادی: کارمزد و صرفه فروشنده ------------------- */

test('T-26الف', 'کارمزد پلکانی در پله نخست برابر نرخ همان پله است', () => {
  assert.equal(commissionFor(20_000_000), Math.round(20_000_000 * 0.05));
  assert.equal(commissionFor(50_000_000), Math.round(50_000_000 * 0.05));
});

test('T-26ب', 'کارمزد فقط روی سهم هر پله اعمال می‌شود، نه روی کل مبلغ', () => {
  // ۵۰ میلیون اول با ۵٪ و ۷۰ میلیون بعدی با ۴٪
  const expected = 50_000_000 * 0.05 + 70_000_000 * 0.04;
  assert.equal(commissionFor(120_000_000), Math.round(expected));
});

test('T-26ج', 'کارمزد در مرز پله‌ها پرش ندارد و یکنواخت صعودی است', () => {
  const border = COMMISSION_TIERS[0].upTo as number;
  assert.ok(
    commissionFor(border + 1) >= commissionFor(border),
    'کارمزد درست بالای مرز پله نباید کمتر از خود مرز شود',
  );
  let previous = 0;
  for (let v = 1_000_000; v <= 400_000_000; v += 7_000_000) {
    const current = commissionFor(v);
    assert.ok(current >= previous, `کارمزد در ${v} کاهش یافت`);
    previous = current;
  }
});

test('T-26د', 'نرخ مؤثر با بزرگ شدن سفارش کاهش می‌یابد و بین نرخ کمینه و بیشینه می‌ماند', () => {
  const small = effectiveRate(10_000_000);
  const large = effectiveRate(350_000_000);
  assert.ok(large < small, 'نرخ مؤثر باید با بزرگ شدن سفارش کاهش یابد');
  assert.ok(large >= 0.03 && small <= 0.05, 'نرخ مؤثر باید میان نرخ پله آخر و پله اول بماند');
  assert.equal(commissionFor(0), 0);
  assert.equal(commissionFor(-5), 0);
});

test('T-26ه', 'ماشین‌حساب صرفه فروشنده با پیش‌فرض‌ها، تفکیک هزینه‌ها را درست می‌دهد', () => {
  const r = computeSellerCase(SELLER_CASE_DEFAULTS);
  assert.equal(r.grossValue, SELLER_CASE_DEFAULTS.quantity * SELLER_CASE_DEFAULTS.unitPrice);
  assert.equal(r.tarno.commission, commissionFor(r.tarno.revenue));
  assert.equal(
    Math.round(r.tarno.net),
    Math.round(r.tarno.revenue - r.tarno.commission - r.tarno.holdingCost - r.tarno.capitalCost),
  );
  assert.equal(Math.round(r.advantage), Math.round(r.tarno.net - r.bulk.net));
});

test('T-26و', 'اگر تخفیف فروش یک‌جا صفر باشد، مسیر تارنو دیگر برتری ندارد', () => {
  const r = computeSellerCase({ ...SELLER_CASE_DEFAULTS, bulkDiscount: 0 });
  assert.ok(r.advantage < 0, 'بدون تخفیف اجباری، فروش یک‌جا باید به‌صرفه‌تر باشد');
  assert.equal(r.breakEvenRate, 0, 'نرخ سربه‌سر در این حالت باید صفر شود');
});

test('T-26ز', 'نرخ سربه‌سر، نقطه برابری عایدی دو مسیر را می‌دهد', () => {
  const r = computeSellerCase(SELLER_CASE_DEFAULTS);
  const netAtBreakEven =
    r.tarno.revenue - r.tarno.revenue * r.breakEvenRate - r.tarno.holdingCost - r.tarno.capitalCost;
  assert.ok(
    Math.abs(netAtBreakEven - r.bulk.net) < 1,
    'در نرخ سربه‌سر، عایدی خالص دو مسیر باید برابر شود',
  );
});


/* ------------------ احراز هویت، ثبت‌نام و تأیید شماره موبایل ------------------ */

test('T-31الف', 'رمز عبور به صورت متن ساده ذخیره نمی‌شود', () => {
  const db = buildSeedDatabase();
  const raw = JSON.stringify(db);
  assert.ok(!raw.includes('tarno1234'), 'رمز نباید در داده پایه به صورت متن ساده باشد');
  for (const user of db.users) {
    assert.equal(user.passwordHash.length, 64, `خلاصه رمز ${user.username} نادرست است`);
    assert.ok(user.passwordSalt.length >= 16, `نمک رمز ${user.username} کوتاه است`);
  }
});

test('T-31ب', 'ورود با نام کاربری و رمز درست، نشست می‌سازد', () => {
  const db = buildSeedDatabase();
  const res = svc.authenticate(db, 'seller1', 'tarno1234');
  assert.ok(res.ok);
  if (!res.ok) return;
  assert.equal(res.data.id, 'usr_seller_1');
  assert.equal(res.db.session.userId, 'usr_seller_1');
});

test('T-31ج', 'پیام خطای ورود، وجود یا نبود نام کاربری را فاش نمی‌کند', () => {
  const db = buildSeedDatabase();
  const wrongPass = svc.authenticate(db, 'seller1', 'bad-password');
  const noUser = svc.authenticate(db, 'ghost-user', 'bad-password');
  assert.ok(!wrongPass.ok && !noUser.ok);
  if (wrongPass.ok || noUser.ok) return;
  assert.equal(wrongPass.errors._form, noUser.errors._form);
  assert.equal(db.session.userId, null, 'ورود ناموفق نباید نشست بسازد');
});

test('T-32الف', 'درخواست کد تأیید، کد را درهم‌شده ذخیره می‌کند', () => {
  const db = buildSeedDatabase();
  const bad = svc.requestPhoneCode(db, '0912');
  assert.ok(!bad.ok, 'شماره نامعتبر باید رد شود');

  const res = svc.requestPhoneCode(db, '09121112233');
  assert.ok(res.ok);
  if (!res.ok) return;
  assert.equal(res.data.codeHash.length, 64);
  assert.notEqual(res.data.codeHash, res.data.demoCode);
  assert.equal(res.data.attempts, 0);
  assert.ok(new Date(res.data.expiresAt).getTime() > Date.now());
});

test('T-32ب', 'درخواست کد تازه پیش از پایان مهلت، رد می‌شود', () => {
  const first = svc.requestPhoneCode(buildSeedDatabase(), '09121112233');
  assert.ok(first.ok);
  if (!first.ok) return;
  const again = svc.requestPhoneCode(first.db, '09121112233');
  assert.ok(!again.ok, 'درخواست پیاپی باید محدود شود');
});

test('T-32ج', 'کد نادرست شمارنده تلاش را بالا می‌برد و سقف تلاش اعمال می‌شود', () => {
  let state = svc.requestPhoneCode(buildSeedDatabase(), '09121112233');
  assert.ok(state.ok);
  if (!state.ok) return;
  let db = state.db;
  const id = state.data.id;

  for (let i = 0; i < svc.OTP_MAX_ATTEMPTS; i += 1) {
    const attempt = svc.verifyPhoneCode(db, id, '000000');
    assert.ok(!attempt.ok, 'کد نادرست نباید پذیرفته شود');
    if (attempt.ok) return;
    assert.ok(attempt.db, 'وضعیت تازه باید حتی در شکست برگردانده شود');
    db = attempt.db as typeof db;
  }
  assert.equal(db.phoneVerifications[0].attempts, svc.OTP_MAX_ATTEMPTS);

  const blocked = svc.verifyPhoneCode(db, id, state.data.demoCode);
  assert.ok(!blocked.ok, 'پس از پایان تلاش‌ها، حتی کد درست هم نباید پذیرفته شود');
});

test('T-33الف', 'ثبت‌نام بدون تأیید شماره ممکن نیست', () => {
  const started = svc.requestPhoneCode(buildSeedDatabase(), '09121112233');
  assert.ok(started.ok);
  if (!started.ok) return;
  const res = svc.registerAccount(started.db, {
    verificationId: started.data.id,
    phone: '09121112233',
    username: 'tester1',
    password: 'tarno12345',
    passwordRepeat: 'tarno12345',
    role: 'buyer',
    fullName: 'کاربر آزمون',
    businessName: 'کسب‌وکار آزمون',
  });
  assert.ok(!res.ok, 'بدون تأیید شماره نباید حساب ساخته شود');
});

test('T-33ب', 'ثبت‌نام کامل، حساب و پرونده کسب‌وکار می‌سازد', () => {
  const started = svc.requestPhoneCode(buildSeedDatabase(), '09121112233');
  assert.ok(started.ok);
  if (!started.ok) return;
  const verified = svc.verifyPhoneCode(started.db, started.data.id, started.data.demoCode);
  assert.ok(verified.ok);
  if (!verified.ok) return;

  const input = {
    verificationId: started.data.id,
    phone: '09121112233',
    username: 'Tester1',
    password: 'tarno12345',
    passwordRepeat: 'tarno12345',
    role: 'seller' as const,
    fullName: 'کاربر آزمون',
    businessName: 'کسب‌وکار آزمون',
  };
  const res = svc.registerAccount(verified.db, input);
  assert.ok(res.ok);
  if (!res.ok) return;
  assert.equal(res.data.username, 'tester1', 'نام کاربری باید به حروف کوچک ذخیره شود');
  assert.equal(res.data.role, 'seller');
  assert.ok(res.db.businessProfiles.some((b) => b.ownerUserId === res.data.id));
  assert.ok(
    res.db.users.find((u) => u.id === res.data.id)!.passwordHash.length === 64,
    'رمز باید درهم‌شده ذخیره شود',
  );
  assert.ok(svc.authenticate(res.db, 'tester1', 'tarno12345').ok, 'ورود با حساب تازه کار نکرد');

  // رکورد تأیید مصرف شده و دوباره قابل استفاده نیست
  const again = svc.registerAccount(res.db, { ...input, username: 'tester2' });
  assert.ok(!again.ok, 'رکورد تأیید مصرف‌شده نباید دوباره حساب بسازد');
});

test('T-33ج', 'نقش مدیر سامانه از مسیر ثبت‌نام عمومی قابل گرفتن نیست', () => {
  const started = svc.requestPhoneCode(buildSeedDatabase(), '09121112233');
  assert.ok(started.ok);
  if (!started.ok) return;
  const verified = svc.verifyPhoneCode(started.db, started.data.id, started.data.demoCode);
  assert.ok(verified.ok);
  if (!verified.ok) return;
  const res = svc.registerAccount(verified.db, {
    verificationId: started.data.id,
    phone: '09121112233',
    username: 'tester3',
    password: 'tarno12345',
    passwordRepeat: 'tarno12345',
    // ورودی دست‌کاری‌شده: نقش بیرون از دو گزینه مجاز
    role: 'admin' as unknown as 'buyer',
    fullName: 'کاربر آزمون',
    businessName: 'کسب‌وکار آزمون',
  });
  // یا رد می‌شود یا با نقش خریدار ساخته می‌شود؛ در هیچ حالتی نقش مدیر نمی‌گیرد.
  if (res.ok) assert.notEqual(res.data.role, 'admin');
});

test('T-34', 'تغییر رمز عبور با رمز فعلی درست انجام و با نادرست رد می‌شود', () => {
  const db = buildSeedDatabase();
  const wrong = svc.changePassword(db, 'usr_buyer_1', {
    current: 'bad',
    next: 'tarno98765',
    repeat: 'tarno98765',
  });
  assert.ok(!wrong.ok);

  const weak = svc.changePassword(db, 'usr_buyer_1', {
    current: 'tarno1234',
    next: 'short',
    repeat: 'short',
  });
  assert.ok(!weak.ok, 'رمز ضعیف باید رد شود');

  const res = svc.changePassword(db, 'usr_buyer_1', {
    current: 'tarno1234',
    next: 'tarno98765',
    repeat: 'tarno98765',
  });
  assert.ok(res.ok);
  if (!res.ok) return;
  assert.ok(svc.authenticate(res.db, 'buyer1', 'tarno98765').ok, 'ورود با رمز تازه کار نکرد');
  assert.ok(!svc.authenticate(res.db, 'buyer1', 'tarno1234').ok, 'رمز قدیمی نباید کار کند');
});

test('T-35', 'اعلان‌ها بر اساس نقش و وضعیت واقعی داده ساخته می‌شوند', () => {
  const db = buildSeedDatabase();
  const seller = notificationsFor(db, 'usr_seller_1');
  assert.ok(seller.length >= 2, 'فروشنده باید اعلان درخواست‌های باز را ببیند');
  assert.ok(seller.every((n) => !n.read), 'اعلان‌های تازه نباید خوانده‌شده باشند');

  const admin = notificationsFor(db, 'usr_admin');
  assert.ok(
    admin.some((n) => n.title.includes('داوری')),
    'مدیر باید اعلان صف داوری را ببیند',
  );

  const marked = svc.markNotificationsRead(db, 'usr_seller_1', [seller[0].key]);
  assert.ok(marked.ok);
  if (!marked.ok) return;
  const after = notificationsFor(marked.db, 'usr_seller_1');
  assert.ok(after.find((n) => n.key === seller[0].key)?.read, 'وضعیت خوانده‌شدن اعمال نشد');
  assert.equal(unreadCount(marked.db, 'usr_seller_1'), seller.length - 1);
});

/* --------------------------------- گزارش --------------------------------- */

console.log(`\n=== نتیجه: ${passed} موفق، ${failed} ناموفق از ${passed + failed} مورد ===\n`);
if (failed > 0) process.exit(1);
