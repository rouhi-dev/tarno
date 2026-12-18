/**
 * قیمت‌گذاری سفارش — تخفیف پلکانی حجمی (SC-08).
 *
 * قاعده کسب‌وکار: فروشنده می‌تواند برای حجم‌های بالاتر، پله تخفیف تعریف کند.
 * پله‌ها «آستانه‌ای» هستند و نه تجمعی: بالاترین پله‌ای که مقدار سفارش به آن
 * می‌رسد، روی کل مقدار اعمال می‌شود. این انتخاب عمدی است، چون در بازار پارچه
 * قیمت عمده روی کل محموله توافق می‌شود و نه پله‌به‌پله.
 */

import type { FabricListing, VolumeTier } from './types';

export const MAX_VOLUME_TIERS = 3;
export const MAX_DISCOUNT_PERCENT = 40;

export interface AppliedPrice {
  listUnitPrice: number;
  /** پله‌ای که اعمال شد؛ null یعنی هیچ پله‌ای فعال نشده است. */
  tier: VolumeTier | null;
  discountPercent: number;
  unitPrice: number;
  total: number;
  /** صرفه‌جویی خریدار نسبت به قیمت پایه */
  savings: number;
  /** نزدیک‌ترین پله بعدی و مقدار لازم برای رسیدن به آن */
  nextTier: { tier: VolumeTier; quantityGap: number } | null;
}

/** پله‌ها را مرتب و بهداشتی می‌کند تا محاسبه به ترتیب ورودی وابسته نباشد. */
export const sortedTiers = (tiers: VolumeTier[]): VolumeTier[] =>
  [...tiers].sort((a, b) => a.minQuantity - b.minQuantity);

export const priceFor = (
  listing: Pick<FabricListing, 'pricePerUnit' | 'volumeTiers'>,
  quantity: number,
): AppliedPrice => {
  const listUnitPrice = listing.pricePerUnit;
  const tiers = sortedTiers(listing.volumeTiers ?? []);
  const q = Number.isFinite(quantity) && quantity > 0 ? quantity : 0;

  const applicable = tiers.filter((t) => q >= t.minQuantity);
  const tier = applicable.length ? applicable[applicable.length - 1] : null;
  const discountPercent = tier ? tier.discountPercent : 0;
  const unitPrice = Math.round(listUnitPrice * (1 - discountPercent / 100));
  const total = Math.round(unitPrice * q);

  const upcoming = tiers.find((t) => q < t.minQuantity);
  return {
    listUnitPrice,
    tier,
    discountPercent,
    unitPrice,
    total,
    savings: Math.round((listUnitPrice - unitPrice) * q),
    nextTier: upcoming ? { tier: upcoming, quantityGap: upcoming.minQuantity - q } : null,
  };
};
