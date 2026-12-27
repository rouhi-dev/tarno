/**
 * اعلان‌های کاربر.
 *
 * اعلان‌ها رکورد جداگانه‌ای در پایگاه داده نیستند؛ از وضعیت واقعی داده مشتق
 * می‌شوند. دلیل این انتخاب: اعلانی که از رویداد ساخته شود، با تغییر وضعیت
 * خودبه‌خود کهنه نمی‌ماند — برای نمونه وقتی فروشنده درخواستی را پاسخ داد،
 * اعلان «درخواست در انتظار پاسخ» دیگر ساخته نمی‌شود. تنها چیزی که ذخیره
 * می‌شود، «کلید اعلان‌های خوانده‌شده» است.
 */

import type { DatabaseShape, ID } from './types';

export type NotificationKind = 'action' | 'update' | 'alert';

export interface AppNotification {
  /** کلید پایدار اعلان؛ مبنای ثبت «خوانده شد». */
  key: string;
  kind: NotificationKind;
  title: string;
  detail: string;
  /** مسیر درون سامانه برای رسیدگی به اعلان */
  to: string;
  createdAt: string;
  read: boolean;
}

const readKeys = (db: DatabaseShape, userId: ID): Set<string> =>
  new Set(db.notificationReads.filter((r) => r.userId === userId).map((r) => r.key));

export const notificationsFor = (db: DatabaseShape, userId: ID): AppNotification[] => {
  const user = db.users.find((u) => u.id === userId);
  if (!user) return [];
  const seen = readKeys(db, userId);
  const items: Omit<AppNotification, 'read'>[] = [];

  if (user.role === 'seller') {
    for (const request of db.purchaseRequests.filter(
      (r) => r.sellerId === userId && r.status === 'pending',
    )) {
      const listing = db.listings.find((l) => l.id === request.listingId);
      items.push({
        key: `req-pending:${request.id}`,
        kind: 'action',
        title: `درخواست خرید تازه — ${request.code}`,
        detail: `${listing?.title ?? 'آگهی'} · در انتظار پاسخ شما`,
        to: '/mvp/seller/requests',
        createdAt: request.createdAt,
      });
    }
    for (const order of db.orders.filter((o) => o.sellerId === userId && o.status === 'paid')) {
      items.push({
        key: `order-paid:${order.id}`,
        kind: 'action',
        title: `سفارش ${order.code} پرداخت شد`,
        detail: 'برای ادامه، ارسال محموله را ثبت کنید.',
        to: '/mvp/seller/orders',
        createdAt: order.updatedAt,
      });
    }
    for (const offer of db.supplyOffers.filter(
      (o) => o.sellerId === userId && o.status === 'accepted',
    )) {
      items.push({
        key: `supply-accepted:${offer.id}`,
        kind: 'update',
        title: `پیشنهاد تأمین ${offer.code} پذیرفته شد`,
        detail: 'خریدار پیشنهاد شما را انتخاب کرد.',
        to: '/mvp/sourcing',
        createdAt: offer.updatedAt,
      });
    }
    for (const listing of db.listings.filter(
      (l) => l.sellerId === userId && l.status === 'rejected',
    )) {
      items.push({
        key: `listing-rejected:${listing.id}:${listing.updatedAt}`,
        kind: 'alert',
        title: `آگهی ${listing.code} رد شد`,
        detail: listing.moderationNote ?? 'برای اصلاح، آگهی را بازبینی کنید.',
        to: '/mvp/seller',
        createdAt: listing.updatedAt,
      });
    }
  }

  if (user.role === 'buyer') {
    for (const request of db.purchaseRequests.filter(
      (r) => r.buyerId === userId && r.status === 'awaiting_buyer',
    )) {
      items.push({
        key: `offer-ready:${request.id}`,
        kind: 'action',
        title: `پیشنهاد قیمت برای ${request.code}`,
        detail: 'فروشنده پاسخ داد؛ برای رزرو موجودی تأیید کنید.',
        to: '/mvp/buyer/requests',
        createdAt: request.updatedAt,
      });
    }
    for (const request of db.purchaseRequests.filter(
      (r) => r.buyerId === userId && r.status === 'rejected',
    )) {
      items.push({
        key: `request-rejected:${request.id}`,
        kind: 'alert',
        title: `درخواست ${request.code} رد شد`,
        detail: request.rejectionReason ?? 'دلیل رد در صفحه درخواست‌ها آمده است.',
        to: '/mvp/buyer/requests',
        createdAt: request.updatedAt,
      });
    }
    for (const order of db.orders.filter(
      (o) => o.buyerId === userId && o.status === 'awaiting_payment',
    )) {
      items.push({
        key: `order-awaiting:${order.id}`,
        kind: 'action',
        title: `سفارش ${order.code} در انتظار پرداخت`,
        detail: 'موجودی رزرو شده است؛ پرداخت را تکمیل کنید.',
        to: '/mvp/buyer/orders',
        createdAt: order.createdAt,
      });
    }
    for (const order of db.orders.filter((o) => o.buyerId === userId && o.status === 'shipped')) {
      items.push({
        key: `order-shipped:${order.id}`,
        kind: 'action',
        title: `سفارش ${order.code} ارسال شد`,
        detail: 'پس از دریافت، تحویل را تأیید کنید.',
        to: '/mvp/buyer/orders',
        createdAt: order.shippedAt ?? order.updatedAt,
      });
    }
    for (const need of db.sourcingRequests.filter(
      (n) => n.buyerId === userId && n.status === 'open',
    )) {
      const offers = db.supplyOffers.filter(
        (o) => o.sourcingRequestId === need.id && o.status === 'pending',
      );
      if (offers.length > 0) {
        items.push({
          key: `sourcing-offers:${need.id}:${offers.length}`,
          kind: 'action',
          title: `${offers.length} پیشنهاد تأمین برای ${need.code}`,
          detail: need.title,
          to: '/mvp/sourcing',
          createdAt: offers[0].createdAt,
        });
      }
    }
  }

  if (user.role === 'admin') {
    for (const listing of db.listings.filter((l) => l.status === 'pending')) {
      items.push({
        key: `moderation:${listing.id}`,
        kind: 'action',
        title: `آگهی ${listing.code} در انتظار داوری`,
        detail: listing.title,
        to: '/mvp/admin',
        createdAt: listing.createdAt,
      });
    }
  }

  // هشدار سلامت داده برای مدیر سامانه — ناوردای موجودی نباید نقض شود.
  if (user.role === 'admin') {
    const broken = db.listings.filter(
      (l) => Math.abs(l.availableQuantity + l.reservedQuantity + l.soldQuantity - l.totalQuantity) > 1e-6,
    );
    if (broken.length > 0) {
      items.push({
        key: `invariant:${broken.map((l) => l.code).join(',')}`,
        kind: 'alert',
        title: 'نقض ناوردای موجودی',
        detail: `در ${broken.length} آگهی: ${broken.map((l) => l.code).join('، ')}`,
        to: '/mvp/admin',
        createdAt: new Date().toISOString(),
      });
    }
  }

  return items
    .map((item) => ({ ...item, read: seen.has(item.key) }))
    .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
};

export const unreadCount = (db: DatabaseShape, userId: ID): number =>
  notificationsFor(db, userId).filter((n) => !n.read).length;
