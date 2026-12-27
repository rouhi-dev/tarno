/**
 * سرویس‌های دامنه — قواعد کسب‌وکار سناریوهای سامانه.
 *
 * هر سرویس یک تابع «خالص» است: وضعیت فعلی پایگاه داده را می‌گیرد و وضعیت جدید
 * را برمی‌گرداند؛ هیچ دسترسی مستقیمی به LocalStorage یا React ندارد. همین
 * تفکیک باعث می‌شود همین توابع بدون مرورگر هم قابل آزمون باشند (tests/domain.test.ts).
 */

import type {
  BusinessProfile,
  DatabaseShape,
  DealRating,
  FabricListing,
  FieldInterview,
  ID,
  InventoryTransaction,
  Order,
  OrderHistory,
  Payment,
  PhoneVerification,
  PriceOffer,
  Proforma,
  PurchaseRequest,
  QualityGrade,
  SourcingRequest,
  SupplyOffer,
  User,
  VolumeTier,
  FabricSpecs,
} from './types';
import { humanCode, nextSeq, uid } from './ids';
import * as inv from './inventory';
import {
  canTransition,
  ORDER_TRANSITIONS,
  REQUEST_TRANSITIONS,
  SOURCING_TRANSITIONS,
} from './transitions';
import {
  validateListingDraft,
  validatePriceOffer,
  validatePurchaseRequest,
  validateRejection,
  validateVolumeTiers,
  validateLogin,
  validateMobile,
  validateSignup,
  type FieldErrors,
  type ListingDraftInput,
  type SignupInput,
} from './validation';
import { hashPassword, makeOtp, makeSalt, verifyPassword } from './crypto';
import { priceFor, sortedTiers } from './pricing';
import { commissionFor } from '../content/economics';

export type ServiceResult<T> =
  | { ok: true; db: DatabaseShape; data: T }
  /**
   * برخی قواعد حتی در شکست هم باید اثرشان را پایدار کنند — نمونه روشن، شمارش
   * تلاش‌های ناموفق کد تأیید است: اگر شمارنده ذخیره نشود، سقف تلاش بی‌معنا
   * می‌شود. در چنین مواردی سرویس، وضعیت تازه را در کنار خطا برمی‌گرداند.
   */
  | { ok: false; errors: FieldErrors; db?: DatabaseShape };

const now = () => new Date().toISOString();

const err = (errors: FieldErrors): { ok: false; errors: FieldErrors } => ({ ok: false, errors });

/** جایگزینی یک رکورد در آرایه بر اساس شناسه */
const upsert = <T extends { id: ID }>(items: T[], next: T): T[] =>
  items.map((i) => (i.id === next.id ? next : i));

/* ========================================================================== */
/* SC-01 — ثبت آگهی موجودی مازاد توسط فروشنده                                 */
/* ========================================================================== */

export interface CreateListingInput extends ListingDraftInput {
  specsTyped: FabricSpecs;
  images: { src: string; caption: string; isDefectEvidence: boolean }[];
  /** انتشار مستقیم یا ارسال برای تأیید مدیر سامانه */
  submitForReview: boolean;
}

export const createListing = (
  db: DatabaseShape,
  sellerId: ID,
  input: CreateListingInput,
): ServiceResult<FabricListing> => {
  const category = db.categories.find((c) => c.id === input.categoryId);
  const v = validateListingDraft({ ...input, imageCount: input.images.length }, category);
  if (!v.ok) return err(v.errors);

  const tiers = sortedTiers(input.volumeTiers ?? []);
  const tv = validateVolumeTiers(tiers, {
    minOrderQuantity: input.minOrderQuantity,
    totalQuantity: input.totalQuantity,
  });
  if (!tv.ok) return err(tv.errors);
  if (!category) return err({ categoryId: 'دسته انتخاب‌شده معتبر نیست.' });

  const seller = db.users.find((u) => u.id === sellerId);
  if (!seller || (seller.role !== 'seller' && seller.role !== 'admin'))
    return err({ _form: 'تنها حساب فروشنده مجاز به ثبت آگهی است.' });

  const id = uid('lst');
  const listing: FabricListing = {
    id,
    code: humanCode('TRN', nextSeq(db.listings, 'TRN', 1001)),
    sellerId,
    categoryId: category.id,
    title: input.title.trim(),
    description: input.description.trim(),
    specs: input.specsTyped,
    unit: category.unit,
    totalQuantity: input.totalQuantity,
    availableQuantity: input.totalQuantity,
    reservedQuantity: 0,
    soldQuantity: 0,
    minOrderQuantity: input.minOrderQuantity,
    pricePerUnit: input.pricePerUnit,
    negotiable: input.negotiable,
    volumeTiers: tiers,
    qualityGrade: input.qualityGrade as QualityGrade,
    defects: input.defects.trim(),
    province: input.province.trim(),
    city: input.city.trim(),
    status: input.submitForReview ? 'pending' : 'draft',
    moderationNote: null,
    createdAt: now(),
    updatedAt: now(),
  };

  const images = input.images.map((img, idx) => ({
    id: uid('img'),
    listingId: id,
    src: img.src,
    caption: img.caption,
    isDefectEvidence: img.isDefectEvidence,
    order: idx,
  }));

  const tx = inv.makeTx({
    listingId: id,
    kind: 'initial',
    quantity: listing.totalQuantity,
    ledger: inv.ledgerOf(listing),
    refType: 'listing',
    refId: id,
    actorId: sellerId,
    note: 'ثبت موجودی اولیه آگهی',
  });

  return {
    ok: true,
    data: listing,
    db: {
      ...db,
      listings: [listing, ...db.listings],
      listingImages: [...db.listingImages, ...images],
      inventoryTransactions: [tx, ...db.inventoryTransactions],
    },
  };
};

/* ========================================================================== */
/* SC-02 — داوری آگهی توسط مدیر سامانه                                        */
/* ========================================================================== */

export const moderateListing = (
  db: DatabaseShape,
  adminId: ID,
  listingId: ID,
  decision: 'approve' | 'reject',
  note: string,
): ServiceResult<FabricListing> => {
  const admin = db.users.find((u) => u.id === adminId);
  if (!admin || admin.role !== 'admin') return err({ _form: 'این عملیات تنها برای مدیر سامانه مجاز است.' });

  const listing = db.listings.find((l) => l.id === listingId);
  if (!listing) return err({ _form: 'آگهی یافت نشد.' });
  if (listing.status !== 'pending' && listing.status !== 'active')
    return err({ _form: 'تنها آگهی‌های «در انتظار تأیید» یا «فعال» قابل داوری هستند.' });
  if (decision === 'reject' && note.trim().length < 5)
    return err({ note: 'ذکر دلیل رد آگهی (حداقل ۵ نویسه) الزامی است.' });

  const next: FabricListing = {
    ...listing,
    status: decision === 'approve' ? 'active' : 'rejected',
    moderationNote: note.trim() || null,
    updatedAt: now(),
  };

  return { ok: true, data: next, db: { ...db, listings: upsert(db.listings, next) } };
};

/** توقف/فعال‌سازی آگهی توسط فروشنده (SC-02ب) */
export const toggleListingPause = (
  db: DatabaseShape,
  sellerId: ID,
  listingId: ID,
): ServiceResult<FabricListing> => {
  const listing = db.listings.find((l) => l.id === listingId);
  if (!listing) return err({ _form: 'آگهی یافت نشد.' });
  if (listing.sellerId !== sellerId) return err({ _form: 'این آگهی به حساب شما تعلق ندارد.' });
  if (listing.status !== 'active' && listing.status !== 'paused')
    return err({ _form: 'تنها آگهی فعال یا متوقف‌شده قابل تغییر وضعیت است.' });
  if (listing.status === 'active' && listing.reservedQuantity > 0)
    return err({ _form: 'تا تعیین تکلیف مقدار رزروشده، توقف آگهی امکان‌پذیر نیست.' });

  const next: FabricListing = {
    ...listing,
    status: listing.status === 'active' ? 'paused' : 'active',
    updatedAt: now(),
  };
  return { ok: true, data: next, db: { ...db, listings: upsert(db.listings, next) } };
};

/* ========================================================================== */
/* SC-03 — ثبت درخواست خرید توسط خریدار                                       */
/* ========================================================================== */

export const submitPurchaseRequest = (
  db: DatabaseShape,
  buyerId: ID,
  listingId: ID,
  input: { quantity: number; message: string },
): ServiceResult<PurchaseRequest> => {
  const listing = db.listings.find((l) => l.id === listingId);
  if (!listing) return err({ _form: 'آگهی یافت نشد.' });

  const buyer = db.users.find((u) => u.id === buyerId);
  if (!buyer) return err({ _form: 'برای ثبت درخواست باید وارد سامانه شوید.' });
  if (buyer.role === 'admin') return err({ _form: 'حساب مدیر سامانه مجاز به ثبت درخواست خرید نیست.' });

  const v = validatePurchaseRequest(input, listing, buyerId);
  if (!v.ok) return err(v.errors);

  // قاعده ضد درخواست تکراری: یک درخواست باز برای هر خریدار روی هر آگهی
  const duplicate = db.purchaseRequests.find(
    (r) =>
      r.listingId === listingId &&
      r.buyerId === buyerId &&
      (r.status === 'pending' || r.status === 'awaiting_buyer'),
  );
  if (duplicate)
    return err({
      _form: `شما یک درخواست باز (${duplicate.code}) روی این آگهی دارید؛ ابتدا آن را تعیین تکلیف کنید.`,
    });

  const request: PurchaseRequest = {
    id: uid('req'),
    code: humanCode('REQ', nextSeq(db.purchaseRequests, 'REQ', 10201)),
    listingId,
    buyerId,
    sellerId: listing.sellerId,
    quantity: input.quantity,
    // قیمت لحظه ثبت با احتساب پله تخفیف حجمی (SC-08)
    quotedUnitPrice: priceFor(listing, input.quantity).unitPrice,
    message: input.message.trim(),
    status: 'pending',
    rejectionReason: null,
    priceOfferId: null,
    orderId: null,
    createdAt: now(),
    updatedAt: now(),
  };

  return {
    ok: true,
    data: request,
    db: { ...db, purchaseRequests: [request, ...db.purchaseRequests] },
  };
};

/* ========================================================================== */
/* SC-04 — بررسی درخواست توسط فروشنده: پذیرش با پیشنهاد قیمت یا رد با دلیل     */
/* ========================================================================== */

export const respondToRequest = (
  db: DatabaseShape,
  sellerId: ID,
  requestId: ID,
  decision:
    | { kind: 'accept'; unitPrice: number; quantity: number; note: string }
    | { kind: 'reject'; reason: string },
): ServiceResult<PurchaseRequest> => {
  const request = db.purchaseRequests.find((r) => r.id === requestId);
  if (!request) return err({ _form: 'درخواست یافت نشد.' });
  if (request.sellerId !== sellerId) return err({ _form: 'این درخواست به آگهی‌های شما مربوط نیست.' });

  const listing = db.listings.find((l) => l.id === request.listingId);
  if (!listing) return err({ _form: 'آگهی مرتبط یافت نشد.' });

  if (decision.kind === 'reject') {
    if (!canTransition(REQUEST_TRANSITIONS, request.status, 'rejected'))
      return err({ _form: 'در وضعیت فعلی، رد این درخواست مجاز نیست.' });
    const v = validateRejection(decision.reason);
    if (!v.ok) return err(v.errors);

    const next: PurchaseRequest = {
      ...request,
      status: 'rejected',
      rejectionReason: decision.reason.trim(),
      updatedAt: now(),
    };
    return { ok: true, data: next, db: { ...db, purchaseRequests: upsert(db.purchaseRequests, next) } };
  }

  if (!canTransition(REQUEST_TRANSITIONS, request.status, 'awaiting_buyer'))
    return err({ _form: 'در وضعیت فعلی، پذیرش این درخواست مجاز نیست.' });

  const v = validatePriceOffer(decision.unitPrice, decision.quantity, listing);
  if (!v.ok) return err(v.errors);

  const offer: PriceOffer = {
    id: uid('ofr'),
    requestId: request.id,
    byUserId: sellerId,
    unitPrice: decision.unitPrice,
    quantity: decision.quantity,
    note: decision.note.trim(),
    createdAt: now(),
  };

  const next: PurchaseRequest = {
    ...request,
    status: 'awaiting_buyer',
    priceOfferId: offer.id,
    quantity: decision.quantity,
    rejectionReason: null,
    updatedAt: now(),
  };

  return {
    ok: true,
    data: next,
    db: {
      ...db,
      priceOffers: [offer, ...db.priceOffers],
      purchaseRequests: upsert(db.purchaseRequests, next),
    },
  };
};

/* ========================================================================== */
/* SC-05 — تأیید خریدار، ایجاد سفارش و رزرو موجودی                            */
/* ========================================================================== */

export const confirmOfferAndCreateOrder = (
  db: DatabaseShape,
  buyerId: ID,
  requestId: ID,
): ServiceResult<Order> => {
  const request = db.purchaseRequests.find((r) => r.id === requestId);
  if (!request) return err({ _form: 'درخواست یافت نشد.' });
  if (request.buyerId !== buyerId) return err({ _form: 'این درخواست به حساب شما تعلق ندارد.' });
  if (!canTransition(REQUEST_TRANSITIONS, request.status, 'converted'))
    return err({ _form: 'این درخواست در وضعیت قابل تأیید نیست.' });

  const listing = db.listings.find((l) => l.id === request.listingId);
  if (!listing) return err({ _form: 'آگهی مرتبط یافت نشد.' });

  const offer = db.priceOffers.find((o) => o.id === request.priceOfferId);
  const quantity = offer?.quantity ?? request.quantity;
  /*
   * قیمت نهایی: اگر فروشنده قیمت توافقی داده باشد همان ملاک است، وگرنه قیمت
   * پله تخفیف حجمی برای همین مقدار. درصد تخفیف جداگانه ثبت می‌شود تا در
   * پیش‌فاکتور قابل نمایش و قابل حسابرسی باشد.
   */
  const applied = priceFor(listing, quantity);
  const unitPrice = offer?.unitPrice ?? applied.unitPrice;
  const totalAmount = Math.round(quantity * unitPrice);

  // نگهبان بیش‌فروشی: ممکن است بین پذیرش فروشنده و تأیید خریدار، موجودی کاهش یافته باشد.
  const reserved = inv.reserve(inv.ledgerOf(listing), quantity);
  if (!reserved.ok) return err({ _form: reserved.error.message });

  const order: Order = {
    id: uid('ord'),
    code: humanCode('ORD', nextSeq(db.orders, 'ORD', 5501)),
    requestId: request.id,
    listingId: listing.id,
    buyerId,
    sellerId: listing.sellerId,
    quantity,
    listUnitPrice: listing.pricePerUnit,
    volumeDiscountPercent: offer ? 0 : applied.discountPercent,
    unitPrice,
    totalAmount,
    platformFee: commissionFor(totalAmount),
    status: 'awaiting_payment',
    shippedAt: null,
    deliveredAt: null,
    createdAt: now(),
    updatedAt: now(),
  };

  const nextListing: FabricListing = {
    ...listing,
    availableQuantity: reserved.ledger.available,
    reservedQuantity: reserved.ledger.reserved,
    soldQuantity: reserved.ledger.sold,
    status: inv.deriveListingStatus(listing.status, reserved.ledger),
    updatedAt: now(),
  };

  const tx: InventoryTransaction = inv.makeTx({
    listingId: listing.id,
    kind: 'reserve',
    quantity,
    ledger: reserved.ledger,
    refType: 'order',
    refId: order.id,
    actorId: buyerId,
    note: `رزرو موجودی برای سفارش ${order.code}`,
  });

  const history: OrderHistory = {
    id: uid('oh'),
    orderId: order.id,
    from: null,
    to: 'awaiting_payment',
    actorId: buyerId,
    note: 'ایجاد سفارش و رزرو موجودی پس از تأیید پیشنهاد فروشنده',
    createdAt: now(),
  };

  const nextRequest: PurchaseRequest = {
    ...request,
    status: 'converted',
    quantity,
    orderId: order.id,
    updatedAt: now(),
  };

  return {
    ok: true,
    data: order,
    db: {
      ...db,
      orders: [order, ...db.orders],
      listings: upsert(db.listings, nextListing),
      purchaseRequests: upsert(db.purchaseRequests, nextRequest),
      inventoryTransactions: [tx, ...db.inventoryTransactions],
      orderHistory: [history, ...db.orderHistory],
    },
  };
};

/* ========================================================================== */
/* SC-06 — پرداخت شبیه‌سازی‌شده: موفق ⇒ قطعی‌سازی فروش، ناموفق ⇒ آزادسازی رزرو  */
/* ========================================================================== */

export const settlePayment = (
  db: DatabaseShape,
  actorId: ID,
  orderId: ID,
  outcome: 'success' | 'failure' | 'cancel',
  failureReason = '',
): ServiceResult<{ order: Order; payment: Payment }> => {
  const order = db.orders.find((o) => o.id === orderId);
  if (!order) return err({ _form: 'سفارش یافت نشد.' });
  if (order.buyerId !== actorId) return err({ _form: 'این سفارش به حساب شما تعلق ندارد.' });

  const targetStatus =
    outcome === 'success' ? 'paid' : outcome === 'failure' ? 'payment_failed' : 'cancelled';
  if (!canTransition(ORDER_TRANSITIONS, order.status, targetStatus))
    return err({ _form: `گذار وضعیت سفارش از «${order.status}» به «${targetStatus}» مجاز نیست.` });

  const listing = db.listings.find((l) => l.id === order.listingId);
  if (!listing) return err({ _form: 'آگهی مرتبط یافت نشد.' });

  const ledgerResult =
    outcome === 'success'
      ? inv.commit(inv.ledgerOf(listing), order.quantity)
      : inv.release(inv.ledgerOf(listing), order.quantity);
  if (!ledgerResult.ok) return err({ _form: ledgerResult.error.message });

  const payment: Payment = {
    id: uid('pay'),
    orderId: order.id,
    amount: order.totalAmount,
    gateway: 'mock-gateway',
    status: outcome === 'success' ? 'success' : 'failed',
    reference: `MOCK-${Math.random().toString(36).slice(2, 10).toUpperCase()}`,
    failureReason:
      outcome === 'success'
        ? null
        : failureReason ||
          (outcome === 'cancel' ? 'انصراف خریدار از پرداخت' : 'خطای شبیه‌سازی‌شده درگاه'),
    createdAt: now(),
  };

  const nextOrder: Order = { ...order, status: targetStatus, updatedAt: now() };

  const nextListing: FabricListing = {
    ...listing,
    availableQuantity: ledgerResult.ledger.available,
    reservedQuantity: ledgerResult.ledger.reserved,
    soldQuantity: ledgerResult.ledger.sold,
    status: inv.deriveListingStatus(listing.status, ledgerResult.ledger),
    updatedAt: now(),
  };

  const tx = inv.makeTx({
    listingId: listing.id,
    kind: outcome === 'success' ? 'commit' : 'release',
    quantity: order.quantity,
    ledger: ledgerResult.ledger,
    refType: 'order',
    refId: order.id,
    actorId,
    note:
      outcome === 'success'
        ? `قطعی‌سازی فروش پس از پرداخت موفق سفارش ${order.code}`
        : `آزادسازی رزرو سفارش ${order.code} (${outcome === 'cancel' ? 'انصراف' : 'پرداخت ناموفق'})`,
  });

  const history: OrderHistory = {
    id: uid('oh'),
    orderId: order.id,
    from: order.status,
    to: targetStatus,
    actorId,
    note: payment.failureReason ?? `پرداخت شبیه‌سازی‌شده موفق — مرجع ${payment.reference}`,
    createdAt: now(),
  };

  return {
    ok: true,
    data: { order: nextOrder, payment },
    db: {
      ...db,
      orders: upsert(db.orders, nextOrder),
      listings: upsert(db.listings, nextListing),
      payments: [payment, ...db.payments],
      inventoryTransactions: [tx, ...db.inventoryTransactions],
      orderHistory: [history, ...db.orderHistory],
    },
  };
};

/* ========================================================================== */
/* SC-07 — انصراف خریدار از درخواست باز                                        */
/* ========================================================================== */

export const withdrawRequest = (
  db: DatabaseShape,
  buyerId: ID,
  requestId: ID,
): ServiceResult<PurchaseRequest> => {
  const request = db.purchaseRequests.find((r) => r.id === requestId);
  if (!request) return err({ _form: 'درخواست یافت نشد.' });
  if (request.buyerId !== buyerId) return err({ _form: 'این درخواست به حساب شما تعلق ندارد.' });
  if (!canTransition(REQUEST_TRANSITIONS, request.status, 'withdrawn'))
    return err({ _form: 'این درخواست در وضعیت قابل انصراف نیست.' });

  const next: PurchaseRequest = { ...request, status: 'withdrawn', updatedAt: now() };
  return { ok: true, data: next, db: { ...db, purchaseRequests: upsert(db.purchaseRequests, next) } };
};

/* ========================================================================== */
/* ثبت مصاحبه میدانی (ابزار بخش الف — گزارش اعتبارسنجی)                        */
/* ========================================================================== */

export const addInterview = (
  db: DatabaseShape,
  input: Omit<FieldInterview, 'id' | 'provenance'>,
): ServiceResult<FieldInterview> => {
  const e: FieldErrors = {};
  if (!input.alias.trim()) e.alias = 'کد مستعار مصاحبه‌شونده را وارد کنید.';
  if (!input.businessType.trim()) e.businessType = 'نوع کسب‌وکار را وارد کنید.';
  if (!input.city.trim()) e.city = 'شهر را وارد کنید.';
  if (input.hoursPerDeal !== null && (!Number.isFinite(input.hoursPerDeal) || input.hoursPerDeal < 0))
    e.hoursPerDeal = 'زمان صرف‌شده باید عددی نامنفی باشد.';
  if (Object.keys(e).length) return err(e);

  const record: FieldInterview = { ...input, id: uid('itv'), provenance: 'field-recorded' };
  return { ok: true, data: record, db: { ...db, interviews: [record, ...db.interviews] } };
};

export const removeInterview = (db: DatabaseShape, id: ID): ServiceResult<ID> => ({
  ok: true,
  data: id,
  db: { ...db, interviews: db.interviews.filter((i) => i.id !== id) },
});

/* ========================================================================== */
/* SC-08 — به‌روزرسانی پله‌های تخفیف حجمی یک آگهی                              */
/* ========================================================================== */

export const updateVolumeTiers = (
  db: DatabaseShape,
  sellerId: ID,
  listingId: ID,
  tiers: VolumeTier[],
): ServiceResult<FabricListing> => {
  const listing = db.listings.find((l) => l.id === listingId);
  if (!listing) return err({ _form: 'آگهی یافت نشد.' });
  if (listing.sellerId !== sellerId) return err({ _form: 'این آگهی به حساب شما تعلق ندارد.' });

  const sorted = sortedTiers(tiers);
  const v = validateVolumeTiers(sorted, {
    minOrderQuantity: listing.minOrderQuantity,
    totalQuantity: listing.totalQuantity,
  });
  if (!v.ok) return err(v.errors);

  const next: FabricListing = { ...listing, volumeTiers: sorted, updatedAt: now() };
  return { ok: true, data: next, db: { ...db, listings: upsert(db.listings, next) } };
};

/* ========================================================================== */
/* SC-09 — صدور پیش‌فاکتور برای یک سفارش                                      */
/* ========================================================================== */

/** اعتبار پیش‌فاکتور از لحظه صدور (روز). */
export const PROFORMA_VALID_DAYS = 7;

export const issueProforma = (
  db: DatabaseShape,
  actorId: ID,
  orderId: ID,
): ServiceResult<Proforma> => {
  const order = db.orders.find((o) => o.id === orderId);
  if (!order) return err({ _form: 'سفارش یافت نشد.' });
  if (order.buyerId !== actorId && order.sellerId !== actorId)
    return err({ _form: 'این سفارش به حساب شما مربوط نیست.' });
  if (order.status === 'cancelled' || order.status === 'payment_failed')
    return err({ _form: 'برای سفارش لغوشده یا پرداخت‌ناموفق، پیش‌فاکتور صادر نمی‌شود.' });

  // پیش‌فاکتور برای هر سفارش یک بار صادر می‌شود و سند صادرشده تغییر نمی‌کند.
  const existing = db.proformas.find((p) => p.orderId === orderId);
  if (existing) return { ok: true, data: existing, db };

  const listing = db.listings.find((l) => l.id === order.listingId);
  if (!listing) return err({ _form: 'آگهی مرتبط با این سفارش یافت نشد.' });

  const sellerProfile = db.businessProfiles.find((b) => b.ownerUserId === order.sellerId);
  const buyerProfile = db.businessProfiles.find((b) => b.ownerUserId === order.buyerId);

  const specsSummary = [
    listing.specs.fiber,
    listing.specs.width ? `عرض ${listing.specs.width} سانتی‌متر` : null,
    listing.specs.gsm ? `گراماژ ${listing.specs.gsm}` : null,
    `درجه ${listing.qualityGrade}`,
  ]
    .filter(Boolean)
    .join(' · ');

  const issuedAt = now();
  const validUntil = new Date(
    Date.now() + PROFORMA_VALID_DAYS * 24 * 60 * 60 * 1000,
  ).toISOString();

  const proforma: Proforma = {
    id: uid('prf'),
    code: humanCode('PRF', nextSeq(db.proformas, 'PRF', 3301)),
    orderId: order.id,
    issuedByUserId: actorId,
    issuedAt,
    snapshot: {
      listingCode: listing.code,
      listingTitle: listing.title,
      specsSummary,
      sellerTitle: sellerProfile?.businessName ?? 'فروشنده',
      buyerTitle: buyerProfile?.businessName ?? 'خریدار',
      quantity: order.quantity,
      unit: listing.unit,
      listUnitPrice: order.listUnitPrice,
      volumeDiscountPercent: order.volumeDiscountPercent,
      unitPrice: order.unitPrice,
      subtotal: order.totalAmount,
      platformFee: order.platformFee,
      total: order.totalAmount,
    },
    validUntil,
  };

  return { ok: true, data: proforma, db: { ...db, proformas: [proforma, ...db.proformas] } };
};

/* ========================================================================== */
/* SC-10 — اعلام نیاز خرید و پاسخ تأمین‌کنندگان                                */
/* ========================================================================== */

export interface SourcingInput {
  categoryId: ID;
  title: string;
  quantity: number;
  maxUnitPrice: number;
  minQualityGrade: QualityGrade | '';
  specNotes: string;
  /** مهلت پاسخ‌گویی بر حسب روز از امروز */
  deadlineDays: number;
}

export const createSourcingRequest = (
  db: DatabaseShape,
  buyerId: ID,
  input: SourcingInput,
): ServiceResult<SourcingRequest> => {
  const buyer = db.users.find((u) => u.id === buyerId);
  if (!buyer) return err({ _form: 'برای ثبت اعلام نیاز باید وارد سامانه شوید.' });
  if (buyer.role === 'admin') return err({ _form: 'حساب مدیر سامانه اعلام نیاز ثبت نمی‌کند.' });

  const category = db.categories.find((c) => c.id === input.categoryId);
  const errors: FieldErrors = {};
  if (!category) errors.categoryId = 'دسته پارچه را انتخاب کنید.';
  if (input.title.trim().length < 8) errors.title = 'عنوان نیاز باید دست‌کم ۸ نویسه باشد.';
  if (!Number.isFinite(input.quantity) || input.quantity <= 0)
    errors.quantity = 'مقدار مورد نیاز باید عددی مثبت باشد.';
  if (!Number.isFinite(input.maxUnitPrice) || input.maxUnitPrice <= 0)
    errors.maxUnitPrice = 'سقف قیمت واحد باید عددی مثبت باشد.';
  if (!input.minQualityGrade) errors.minQualityGrade = 'حداقل درجه کیفی قابل پذیرش را مشخص کنید.';
  if (!Number.isFinite(input.deadlineDays) || input.deadlineDays < 1 || input.deadlineDays > 60)
    errors.deadlineDays = 'مهلت پاسخ‌گویی باید میان ۱ تا ۶۰ روز باشد.';

  // قاعده ضد اعلام نیاز تکراری: یک نیاز باز برای هر خریدار در هر دسته
  const duplicate = db.sourcingRequests.find(
    (r) => r.buyerId === buyerId && r.categoryId === input.categoryId && r.status === 'open',
  );
  if (duplicate)
    errors._form = `شما یک اعلام نیاز باز (${duplicate.code}) در همین دسته دارید؛ ابتدا آن را ببندید.`;

  if (Object.keys(errors).length > 0) return err(errors);

  const request: SourcingRequest = {
    id: uid('need'),
    code: humanCode('NEED', nextSeq(db.sourcingRequests, 'NEED', 7701)),
    buyerId,
    categoryId: category!.id,
    title: input.title.trim(),
    quantity: input.quantity,
    unit: category!.unit,
    maxUnitPrice: input.maxUnitPrice,
    minQualityGrade: input.minQualityGrade as QualityGrade,
    specNotes: input.specNotes.trim(),
    deadline: new Date(Date.now() + input.deadlineDays * 24 * 60 * 60 * 1000).toISOString(),
    status: 'open',
    createdAt: now(),
    updatedAt: now(),
  };

  return {
    ok: true,
    data: request,
    db: { ...db, sourcingRequests: [request, ...db.sourcingRequests] },
  };
};

/** رتبه‌بندی درجه کیفی برای مقایسه: A بهتر از B و B بهتر از C. */
const GRADE_RANK: Record<QualityGrade, number> = { A: 3, B: 2, C: 1 };

export const submitSupplyOffer = (
  db: DatabaseShape,
  sellerId: ID,
  sourcingRequestId: ID,
  input: { listingId: ID; quantity: number; unitPrice: number; note: string },
): ServiceResult<SupplyOffer> => {
  const need = db.sourcingRequests.find((r) => r.id === sourcingRequestId);
  if (!need) return err({ _form: 'اعلام نیاز یافت نشد.' });
  if (need.status !== 'open') return err({ _form: 'این اعلام نیاز دیگر باز نیست.' });
  if (new Date(need.deadline).getTime() < Date.now())
    return err({ _form: 'مهلت پاسخ‌گویی به این اعلام نیاز گذشته است.' });
  if (need.buyerId === sellerId) return err({ _form: 'به اعلام نیاز خودتان نمی‌توانید پیشنهاد بدهید.' });

  const listing = db.listings.find((l) => l.id === input.listingId);
  const errors: FieldErrors = {};
  if (!listing) {
    errors.listingId = 'آگهی انتخاب‌شده معتبر نیست.';
    return err(errors);
  }
  if (listing.sellerId !== sellerId) errors.listingId = 'تنها از آگهی‌های خودتان می‌توانید پیشنهاد بدهید.';
  if (listing.status !== 'active') errors.listingId = 'تنها آگهی فعال قابل پیشنهاد دادن است.';
  if (listing.categoryId !== need.categoryId)
    errors.listingId = 'دسته آگهی با دسته اعلام‌شده در نیاز خریدار یکی نیست.';
  if (GRADE_RANK[listing.qualityGrade] < GRADE_RANK[need.minQualityGrade])
    errors.listingId = `درجه کیفی این آگهی از حداقل مورد پذیرش خریدار (درجه ${need.minQualityGrade}) پایین‌تر است.`;

  if (!Number.isFinite(input.quantity) || input.quantity <= 0)
    errors.quantity = 'مقدار پیشنهادی باید عددی مثبت باشد.';
  else if (input.quantity > listing.availableQuantity)
    errors.quantity = `موجودی قابل عرضه این آگهی ${listing.availableQuantity} است.`;
  else if (input.quantity < listing.minOrderQuantity)
    errors.quantity = `مقدار پیشنهادی نباید از حداقل سفارش آگهی (${listing.minOrderQuantity}) کمتر باشد.`;

  if (!Number.isFinite(input.unitPrice) || input.unitPrice <= 0)
    errors.unitPrice = 'قیمت واحد پیشنهادی باید عددی مثبت باشد.';
  else if (input.unitPrice > need.maxUnitPrice)
    errors.unitPrice = 'قیمت پیشنهادی از سقف اعلام‌شده خریدار بالاتر است.';

  const duplicate = db.supplyOffers.find(
    (o) =>
      o.sourcingRequestId === sourcingRequestId &&
      o.listingId === input.listingId &&
      o.status === 'pending',
  );
  if (duplicate) errors._form = `برای همین آگهی یک پیشنهاد باز (${duplicate.code}) ثبت کرده‌اید.`;

  if (Object.keys(errors).length > 0) return err(errors);

  const offer: SupplyOffer = {
    id: uid('sup'),
    code: humanCode('SUP', nextSeq(db.supplyOffers, 'SUP', 4401)),
    sourcingRequestId,
    sellerId,
    listingId: input.listingId,
    quantity: input.quantity,
    unitPrice: input.unitPrice,
    note: input.note.trim(),
    status: 'pending',
    purchaseRequestId: null,
    createdAt: now(),
    updatedAt: now(),
  };

  return { ok: true, data: offer, db: { ...db, supplyOffers: [offer, ...db.supplyOffers] } };
};

/**
 * پذیرش پیشنهاد تأمین: به جای ساخت یک مسیر موازی، همان زنجیره پایه معامله را تغذیه
 * می‌کند — یک درخواست خرید در وضعیت «در انتظار تأیید خریدار» به‌همراه پیشنهاد
 * قیمت فروشنده ساخته می‌شود تا خریدار با همان مسیر همیشگی سفارش را قطعی کند.
 */
export const acceptSupplyOffer = (
  db: DatabaseShape,
  buyerId: ID,
  offerId: ID,
): ServiceResult<PurchaseRequest> => {
  const offer = db.supplyOffers.find((o) => o.id === offerId);
  if (!offer) return err({ _form: 'پیشنهاد یافت نشد.' });
  if (offer.status !== 'pending') return err({ _form: 'این پیشنهاد پیش‌تر تعیین تکلیف شده است.' });

  const need = db.sourcingRequests.find((r) => r.id === offer.sourcingRequestId);
  if (!need) return err({ _form: 'اعلام نیاز مرتبط یافت نشد.' });
  if (need.buyerId !== buyerId) return err({ _form: 'این اعلام نیاز به حساب شما تعلق ندارد.' });
  if (need.status !== 'open') return err({ _form: 'این اعلام نیاز دیگر باز نیست.' });

  const listing = db.listings.find((l) => l.id === offer.listingId);
  if (!listing) return err({ _form: 'آگهی مرتبط یافت نشد.' });
  if (offer.quantity > listing.availableQuantity)
    return err({
      _form: `موجودی قابل عرضه از زمان ثبت پیشنهاد کاهش یافته است (اکنون ${listing.availableQuantity}).`,
    });

  const request: PurchaseRequest = {
    id: uid('req'),
    code: humanCode('REQ', nextSeq(db.purchaseRequests, 'REQ', 10201)),
    listingId: listing.id,
    buyerId,
    sellerId: offer.sellerId,
    quantity: offer.quantity,
    quotedUnitPrice: offer.unitPrice,
    message: `ایجادشده از پذیرش پیشنهاد ${offer.code} در اعلام نیاز ${need.code}`,
    status: 'awaiting_buyer',
    rejectionReason: null,
    priceOfferId: null,
    orderId: null,
    createdAt: now(),
    updatedAt: now(),
  };

  const priceOffer: PriceOffer = {
    id: uid('off'),
    requestId: request.id,
    byUserId: offer.sellerId,
    unitPrice: offer.unitPrice,
    quantity: offer.quantity,
    note: offer.note || 'پیشنهاد تأمین در پاسخ به اعلام نیاز خریدار',
    createdAt: now(),
  };

  const nextOffer: SupplyOffer = {
    ...offer,
    status: 'accepted',
    purchaseRequestId: request.id,
    updatedAt: now(),
  };

  // سایر پیشنهادهای باز همان نیاز، رد می‌شوند و نیاز «تأمین‌شده» علامت می‌خورد.
  const others = db.supplyOffers.map((o) =>
    o.sourcingRequestId === need.id && o.id !== offer.id && o.status === 'pending'
      ? { ...o, status: 'declined' as const, updatedAt: now() }
      : o,
  );

  const nextNeed: SourcingRequest = { ...need, status: 'fulfilled', updatedAt: now() };

  return {
    ok: true,
    data: request,
    db: {
      ...db,
      purchaseRequests: [{ ...request, priceOfferId: priceOffer.id }, ...db.purchaseRequests],
      priceOffers: [priceOffer, ...db.priceOffers],
      supplyOffers: upsert(others, nextOffer),
      sourcingRequests: upsert(db.sourcingRequests, nextNeed),
    },
  };
};

export const closeSourcingRequest = (
  db: DatabaseShape,
  buyerId: ID,
  needId: ID,
): ServiceResult<SourcingRequest> => {
  const need = db.sourcingRequests.find((r) => r.id === needId);
  if (!need) return err({ _form: 'اعلام نیاز یافت نشد.' });
  if (need.buyerId !== buyerId) return err({ _form: 'این اعلام نیاز به حساب شما تعلق ندارد.' });
  if (!canTransition(SOURCING_TRANSITIONS, need.status, 'closed'))
    return err({ _form: 'این اعلام نیاز در وضعیت قابل بستن نیست.' });

  const next: SourcingRequest = { ...need, status: 'closed', updatedAt: now() };
  const offers = db.supplyOffers.map((o) =>
    o.sourcingRequestId === needId && o.status === 'pending'
      ? { ...o, status: 'declined' as const, updatedAt: now() }
      : o,
  );
  return {
    ok: true,
    data: next,
    db: { ...db, sourcingRequests: upsert(db.sourcingRequests, next), supplyOffers: offers },
  };
};

/* ========================================================================== */
/* SC-11 — ثبت ارسال، تأیید تحویل و امتیازدهی دوطرفه                          */
/* ========================================================================== */

export const markOrderShipped = (
  db: DatabaseShape,
  sellerId: ID,
  orderId: ID,
  trackingNote: string,
): ServiceResult<Order> => {
  const order = db.orders.find((o) => o.id === orderId);
  if (!order) return err({ _form: 'سفارش یافت نشد.' });
  if (order.sellerId !== sellerId) return err({ _form: 'این سفارش به آگهی‌های شما مربوط نیست.' });
  if (!canTransition(ORDER_TRANSITIONS, order.status, 'shipped'))
    return err({ _form: 'تنها سفارش پرداخت‌شده را می‌توان ارسال‌شده علامت زد.' });
  if (trackingNote.trim().length < 4)
    return err({ trackingNote: 'شماره بارنامه یا توضیح ارسال را وارد کنید (دست‌کم ۴ نویسه).' });

  const next: Order = { ...order, status: 'shipped', shippedAt: now(), updatedAt: now() };
  const history: OrderHistory = {
    id: uid('oh'),
    orderId: order.id,
    from: order.status,
    to: 'shipped',
    actorId: sellerId,
    note: `ثبت ارسال محموله — ${trackingNote.trim()}`,
    createdAt: now(),
  };
  return {
    ok: true,
    data: next,
    db: { ...db, orders: upsert(db.orders, next), orderHistory: [history, ...db.orderHistory] },
  };
};

export const confirmDelivery = (
  db: DatabaseShape,
  buyerId: ID,
  orderId: ID,
): ServiceResult<Order> => {
  const order = db.orders.find((o) => o.id === orderId);
  if (!order) return err({ _form: 'سفارش یافت نشد.' });
  if (order.buyerId !== buyerId) return err({ _form: 'این سفارش به حساب شما تعلق ندارد.' });
  if (!canTransition(ORDER_TRANSITIONS, order.status, 'delivered'))
    return err({ _form: 'تنها سفارش ارسال‌شده را می‌توان تحویل‌شده تأیید کرد.' });

  const next: Order = { ...order, status: 'delivered', deliveredAt: now(), updatedAt: now() };
  const history: OrderHistory = {
    id: uid('oh'),
    orderId: order.id,
    from: order.status,
    to: 'delivered',
    actorId: buyerId,
    note: 'تأیید دریافت محموله توسط خریدار؛ چرخه معامله بسته شد.',
    createdAt: now(),
  };
  return {
    ok: true,
    data: next,
    db: { ...db, orders: upsert(db.orders, next), orderHistory: [history, ...db.orderHistory] },
  };
};

export const rateDeal = (
  db: DatabaseShape,
  actorId: ID,
  orderId: ID,
  input: { score: number; comment: string },
): ServiceResult<DealRating> => {
  const order = db.orders.find((o) => o.id === orderId);
  if (!order) return err({ _form: 'سفارش یافت نشد.' });
  if (order.status !== 'delivered')
    return err({ _form: 'امتیازدهی تنها پس از تأیید تحویل ممکن است.' });

  const isBuyer = order.buyerId === actorId;
  const isSeller = order.sellerId === actorId;
  if (!isBuyer && !isSeller) return err({ _form: 'این سفارش به حساب شما مربوط نیست.' });

  const duplicate = db.ratings.find((r) => r.orderId === orderId && r.byUserId === actorId);
  if (duplicate) return err({ _form: 'شما برای این سفارش امتیاز ثبت کرده‌اید.' });

  const errors: FieldErrors = {};
  const score = Math.round(input.score);
  if (!Number.isFinite(score) || score < 1 || score > 5)
    errors.score = 'امتیاز باید عددی میان ۱ تا ۵ باشد.';
  // قاعده شفافیت: امتیاز پایین بدون توضیح، برای طرف مقابل قابل اصلاح نیست.
  if (score <= 2 && input.comment.trim().length < 10)
    errors.comment = 'برای امتیاز ۱ یا ۲، ثبت دلیل (دست‌کم ۱۰ نویسه) الزامی است.';
  if (Object.keys(errors).length > 0) return err(errors);

  const rating: DealRating = {
    id: uid('rat'),
    orderId,
    byUserId: actorId,
    toUserId: isBuyer ? order.sellerId : order.buyerId,
    byRole: isBuyer ? 'buyer' : 'seller',
    score: score as DealRating['score'],
    comment: input.comment.trim(),
    createdAt: now(),
  };

  return { ok: true, data: rating, db: { ...db, ratings: [rating, ...db.ratings] } };
};

/** میانگین امتیاز یک کاربر — مبنای نشان اعتماد پروفایل. */
export const ratingSummary = (
  db: DatabaseShape,
  userId: ID,
): { average: number; count: number } => {
  const items = db.ratings.filter((r) => r.toUserId === userId);
  if (items.length === 0) return { average: 0, count: 0 };
  const sum = items.reduce((a, r) => a + r.score, 0);
  return { average: sum / items.length, count: items.length };
};

/* ========================================================================== */
/* SC-12 — ثبت‌نام مرحله‌ای با تأیید شماره موبایل                              */
/* ========================================================================== */

/** مهلت اعتبار کد یک‌بارمصرف (دقیقه) */
export const OTP_TTL_MINUTES = 2;
/** فاصله مجاز میان دو درخواست کد (ثانیه) */
export const OTP_RESEND_SECONDS = 60;
/** سقف تلاش برای وارد کردن کد */
export const OTP_MAX_ATTEMPTS = 5;

/**
 * درخواست کد تأیید برای یک شماره موبایل.
 *
 * مرز صریح: سرویس پیامکی وجود ندارد. کد در خود سامانه ساخته می‌شود و در رابط
 * کاربری با برچسب «حالت نمایشی» دیده می‌شود. ساختار داده همان ساختاری است که
 * نسخه عملیاتی لازم دارد؛ تنها فرستنده پیامک جای خالی است.
 */
export const requestPhoneCode = (
  db: DatabaseShape,
  phone: string,
): ServiceResult<PhoneVerification> => {
  const v = validateMobile(phone);
  if (!v.ok) return err(v.errors);

  const value = phone.trim();
  if (db.users.some((u) => u.phone === value))
    return err({ phone: 'برای این شماره قبلاً حساب ساخته شده است؛ وارد شوید.' });

  const previous = db.phoneVerifications
    .filter((p) => p.phone === value && !p.consumedAt)
    .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt))[0];

  if (previous && new Date(previous.resendAfter).getTime() > Date.now()) {
    const wait = Math.ceil((new Date(previous.resendAfter).getTime() - Date.now()) / 1000);
    return err({ _form: `برای درخواست کد تازه ${wait} ثانیه دیگر صبر کنید.` });
  }

  const code = makeOtp();
  const salt = makeSalt();
  const record: PhoneVerification = {
    id: uid('otp'),
    phone: value,
    codeHash: hashPassword(code, salt),
    codeSalt: salt,
    demoCode: code,
    createdAt: now(),
    expiresAt: new Date(Date.now() + OTP_TTL_MINUTES * 60_000).toISOString(),
    resendAfter: new Date(Date.now() + OTP_RESEND_SECONDS * 1000).toISOString(),
    attempts: 0,
    verified: false,
    consumedAt: null,
  };

  // رکوردهای باز پیشین همان شماره باطل می‌شوند تا تنها یک کد فعال بماند.
  const others = db.phoneVerifications.map((p) =>
    p.phone === value && !p.consumedAt ? { ...p, consumedAt: now() } : p,
  );

  return {
    ok: true,
    data: record,
    db: { ...db, phoneVerifications: [record, ...others] },
  };
};

export const verifyPhoneCode = (
  db: DatabaseShape,
  verificationId: ID,
  code: string,
): ServiceResult<PhoneVerification> => {
  const record = db.phoneVerifications.find((p) => p.id === verificationId);
  if (!record) return err({ _form: 'درخواست تأیید یافت نشد؛ دوباره شماره را ثبت کنید.' });
  if (record.consumedAt) return err({ _form: 'این درخواست تأیید منقضی شده است.' });
  if (record.verified) return { ok: true, data: record, db };
  if (new Date(record.expiresAt).getTime() < Date.now())
    return err({ code: 'مهلت کد تمام شده است؛ کد تازه بخواهید.' });
  if (record.attempts >= OTP_MAX_ATTEMPTS)
    return err({ code: 'تعداد تلاش‌های مجاز تمام شد؛ کد تازه بخواهید.' });

  const clean = code.trim();
  if (!/^\d{6}$/.test(clean)) return err({ code: 'کد تأیید باید ۶ رقم باشد.' });

  const matched = verifyPassword(clean, record.codeSalt, record.codeHash);
  const next: PhoneVerification = {
    ...record,
    attempts: record.attempts + 1,
    verified: matched,
  };
  const dbNext = { ...db, phoneVerifications: upsert(db.phoneVerifications, next) };

  if (!matched) {
    const left = OTP_MAX_ATTEMPTS - next.attempts;
    // شمارنده تلاش حتی در شکست پایدار می‌شود تا سقف تلاش واقعاً اعمال گردد.
    return {
      ok: false,
      db: dbNext,
      errors: {
        code:
          left > 0
            ? `کد وارد‌شده درست نیست. ${left} تلاش باقی مانده است.`
            : 'کد نادرست است؛ کد تازه بخواهید.',
      },
    };
  }

  return { ok: true, data: next, db: dbNext };
};

export interface RegisterInput extends SignupInput {
  verificationId: ID;
}

/**
 * ساخت حساب کاربری پس از تأیید شماره موبایل.
 *
 * رمز عبور هرگز ذخیره نمی‌شود؛ تنها نمک و خلاصه درهم‌سازی‌شده آن نگه داشته
 * می‌شود. نقش حساب فقط «خریدار» یا «فروشنده» است: نقش مدیر سامانه از مسیر
 * ثبت‌نام عمومی قابل گرفتن نیست.
 */
export const registerAccount = (
  db: DatabaseShape,
  input: RegisterInput,
): ServiceResult<User> => {
  const record = db.phoneVerifications.find((p) => p.id === input.verificationId);
  if (!record || !record.verified || record.consumedAt)
    return err({ _form: 'شماره موبایل تأیید نشده است؛ مراحل ثبت‌نام را از ابتدا انجام دهید.' });

  const v = validateSignup(
    input,
    db.users.map((u) => u.username.toLowerCase()),
  );
  if (!v.ok) return err(v.errors);

  if (db.users.some((u) => u.phone === record.phone))
    return err({ _form: 'برای این شماره قبلاً حساب ساخته شده است.' });

  const salt = makeSalt();
  const profileId = uid('bp');
  const user: User = {
    id: uid('usr'),
    role: input.role === 'seller' ? 'seller' : 'buyer',
    username: input.username.trim().toLowerCase(),
    fullName: input.fullName.trim(),
    email: '',
    passwordSalt: salt,
    passwordHash: hashPassword(input.password, salt),
    phone: record.phone,
    businessProfileId: profileId,
    createdAt: now(),
  };

  const profile: BusinessProfile = {
    id: profileId,
    ownerUserId: user.id,
    businessName: input.businessName.trim(),
    businessType: input.role === 'seller' ? 'عرضه‌کننده موجودی مازاد' : 'خریدار صنفی',
    province: '',
    city: '',
    registrationNo: '',
    // نشان «تأییدشده» تنها با بررسی مدیر سامانه داده می‌شود، نه هنگام ثبت‌نام.
    verified: false,
    createdAt: now(),
  };

  return {
    ok: true,
    data: user,
    db: {
      ...db,
      users: [...db.users, user],
      businessProfiles: [...db.businessProfiles, profile],
      phoneVerifications: upsert(db.phoneVerifications, { ...record, consumedAt: now() }),
    },
  };
};

/* ========================================================================== */
/* SC-13 — ویرایش پروفایل کسب‌وکار و تغییر رمز عبور                            */
/* ========================================================================== */

export const updateBusinessProfile = (
  db: DatabaseShape,
  userId: ID,
  input: { businessName: string; businessType: string; province: string; city: string },
): ServiceResult<BusinessProfile> => {
  const user = db.users.find((u) => u.id === userId);
  if (!user) return err({ _form: 'حساب کاربری یافت نشد.' });

  const errors: FieldErrors = {};
  if (input.businessName.trim().length < 3) errors.businessName = 'نام کسب‌وکار را وارد کنید.';
  if (input.businessType.trim().length < 3) errors.businessType = 'نوع فعالیت را وارد کنید.';
  if (Object.keys(errors).length > 0) return err(errors);

  const existing = db.businessProfiles.find((b) => b.ownerUserId === userId);
  const profile: BusinessProfile = existing
    ? {
        ...existing,
        businessName: input.businessName.trim(),
        businessType: input.businessType.trim(),
        province: input.province.trim(),
        city: input.city.trim(),
      }
    : {
        id: uid('bp'),
        ownerUserId: userId,
        businessName: input.businessName.trim(),
        businessType: input.businessType.trim(),
        province: input.province.trim(),
        city: input.city.trim(),
        registrationNo: '',
        verified: false,
        createdAt: now(),
      };

  return {
    ok: true,
    data: profile,
    db: {
      ...db,
      businessProfiles: existing
        ? upsert(db.businessProfiles, profile)
        : [...db.businessProfiles, profile],
      users: existing ? db.users : upsert(db.users, { ...user, businessProfileId: profile.id }),
    },
  };
};

export const changePassword = (
  db: DatabaseShape,
  userId: ID,
  input: { current: string; next: string; repeat: string },
): ServiceResult<ID> => {
  const user = db.users.find((u) => u.id === userId);
  if (!user) return err({ _form: 'حساب کاربری یافت نشد.' });

  if (!verifyPassword(input.current, user.passwordSalt, user.passwordHash))
    return err({ current: 'رمز عبور فعلی درست نیست.' });

  const errors: FieldErrors = {};
  if (input.next.length < 8) errors.next = 'رمز تازه باید دست‌کم ۸ نویسه باشد.';
  else if (!/[a-zA-Z]/.test(input.next) || !/\d/.test(input.next))
    errors.next = 'رمز تازه باید هم حرف و هم رقم داشته باشد.';
  if (input.next !== input.repeat) errors.repeat = 'تکرار رمز تازه یکسان نیست.';
  if (input.next === input.current) errors.next = 'رمز تازه با رمز فعلی یکسان است.';
  if (Object.keys(errors).length > 0) return err(errors);

  const salt = makeSalt();
  const updated: User = {
    ...user,
    passwordSalt: salt,
    passwordHash: hashPassword(input.next, salt),
  };
  return { ok: true, data: user.id, db: { ...db, users: upsert(db.users, updated) } };
};

/** احراز هویت: نام کاربری + رمز عبور. مقایسه روی خلاصه درهم‌سازی‌شده انجام می‌شود. */
export const authenticate = (
  db: DatabaseShape,
  username: string,
  password: string,
): ServiceResult<User> => {
  const v = validateLogin(username, password);
  if (!v.ok) return err(v.errors);

  const user = db.users.find((u) => u.username.toLowerCase() === username.trim().toLowerCase());
  // پیام خطا عمداً یکسان است تا وجود یا نبود نام کاربری فاش نشود.
  const invalid = { _form: 'نام کاربری یا رمز عبور نادرست است.' };
  if (!user) return err(invalid);
  if (!verifyPassword(password, user.passwordSalt, user.passwordHash)) return err(invalid);

  return { ok: true, data: user, db: { ...db, session: { userId: user.id } } };
};

/* ========================================================================== */
/* اعلان‌ها — ثبت «خوانده شد»                                                 */
/* ========================================================================== */

export const markNotificationsRead = (
  db: DatabaseShape,
  userId: ID,
  keys: string[],
): ServiceResult<number> => {
  const existing = new Set(
    db.notificationReads.filter((r) => r.userId === userId).map((r) => r.key),
  );
  const fresh = keys
    .filter((key) => !existing.has(key))
    .map((key) => ({ userId, key, readAt: now() }));
  if (fresh.length === 0) return { ok: true, data: 0, db };
  return {
    ok: true,
    data: fresh.length,
    db: { ...db, notificationReads: [...db.notificationReads, ...fresh] },
  };
};
