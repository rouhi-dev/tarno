/**
 * سنجه‌های عملکرد کسب‌وکار الکترونیکی (CAC, LTV, Churn, Stickiness, Conversion).
 *
 * این داشبورد دو لایه دارد:
 *  ۱. سنجه‌های «واقعی سامانه» که از همان پایگاه داده زنده محاسبه می‌شوند
 *     (مانند نرخ تبدیل درخواست به سفارش). این‌ها داده واقعی محصول‌اند، هرچند
 *     روی داده پایه و فعالیت ارزیاب.
 *  ۲. سنجه‌های «مدل‌شده» که به داده‌ای نیاز دارند که هنوز وجود ندارد (هزینه
 *     بازاریابی، ریزش ماهانه). این‌ها با پارامتر قابل تنظیم محاسبه می‌شوند و
 *     صریحاً مدل نامیده شده‌اند، نه اندازه‌گیری.
 */

import type { DatabaseShape } from '../domain/types';
import { commissionFor } from './economics';

export interface LiveMetrics {
  listings: number;
  activeListings: number;
  requests: number;
  orders: number;
  paidOrders: number;
  deliveredOrders: number;
  /** نرخ تبدیل درخواست خرید به سفارش */
  requestToOrder: number;
  /** نرخ تبدیل سفارش به پرداخت موفق */
  orderToPaid: number;
  /** نرخ تکمیل چرخه: سفارش پرداخت‌شده تا تحویل تأییدشده */
  paidToDelivered: number;
  gmv: number;
  commission: number;
  avgOrderValue: number;
  /** سهم موجودی فروش‌رفته از کل موجودی ثبت‌شده */
  sellThrough: number;
  avgRating: number;
  ratingCount: number;
}

const ratio = (a: number, b: number): number => (b > 0 ? a / b : 0);

/** سنجه‌های محاسبه‌شده از وضعیت واقعی پایگاه داده سامانه. */
export const liveMetrics = (db: DatabaseShape): LiveMetrics => {
  const paid = db.orders.filter(
    (o) => o.status === 'paid' || o.status === 'shipped' || o.status === 'delivered',
  );
  const delivered = db.orders.filter((o) => o.status === 'delivered');
  const gmv = paid.reduce((a, o) => a + o.totalAmount, 0);
  const totalQty = db.listings.reduce((a, l) => a + l.totalQuantity, 0);
  const soldQty = db.listings.reduce((a, l) => a + l.soldQuantity, 0);
  const ratings = db.ratings;

  return {
    listings: db.listings.length,
    activeListings: db.listings.filter((l) => l.status === 'active').length,
    requests: db.purchaseRequests.length,
    orders: db.orders.length,
    paidOrders: paid.length,
    deliveredOrders: delivered.length,
    requestToOrder: ratio(db.orders.length, db.purchaseRequests.length),
    orderToPaid: ratio(paid.length, db.orders.length),
    paidToDelivered: ratio(delivered.length, paid.length),
    gmv,
    commission: paid.reduce((a, o) => a + (o.platformFee || commissionFor(o.totalAmount)), 0),
    avgOrderValue: ratio(gmv, paid.length),
    sellThrough: ratio(soldQty, totalQty),
    avgRating: ratio(
      ratings.reduce((a, r) => a + r.score, 0),
      ratings.length,
    ),
    ratingCount: ratings.length,
  };
};

/* --------------------------- سنجه‌های مدل‌شده --------------------------- */

export interface UnitEconomicsInputs {
  /** هزینه جذب هر فروشنده فعال (تومان) */
  acquisitionSpendPerSeller: number;
  /** میانگین تعداد معامله هر فروشنده در ماه */
  dealsPerSellerMonth: number;
  /** میانگین ارزش هر معامله (تومان) */
  avgDealValue: number;
  /** نرخ ریزش ماهانه فروشندگان */
  monthlyChurn: number;
  /** سهم کاربرانی که در یک ماه بیش از یک بار فعال‌اند (DAU/MAU ساده‌شده) */
  stickiness: number;
  /** هزینه متغیر عملیاتی هر معامله (داوری، پشتیبانی) */
  variableCostPerDeal: number;
}

export const UNIT_DEFAULTS: UnitEconomicsInputs = {
  acquisitionSpendPerSeller: 2_400_000,
  dealsPerSellerMonth: 1.2,
  avgDealValue: 78_000_000,
  monthlyChurn: 0.08,
  stickiness: 0.22,
  variableCostPerDeal: 450_000,
};

export interface UnitEconomicsResult {
  cac: number;
  /** درآمد کارمزد هر معامله */
  revenuePerDeal: number;
  /** حاشیه هر معامله پس از هزینه متغیر */
  contributionPerDeal: number;
  /** طول عمر مورد انتظار فروشنده (ماه) */
  lifetimeMonths: number;
  ltv: number;
  ltvToCac: number;
  /** ماه‌های لازم تا بازگشت هزینه جذب */
  paybackMonths: number;
  healthy: boolean;
}

export const computeUnitEconomics = (i: UnitEconomicsInputs): UnitEconomicsResult => {
  const revenuePerDeal = commissionFor(i.avgDealValue);
  const contributionPerDeal = revenuePerDeal - i.variableCostPerDeal;
  const lifetimeMonths = i.monthlyChurn > 0 ? 1 / i.monthlyChurn : 0;
  const ltv = contributionPerDeal * i.dealsPerSellerMonth * lifetimeMonths;
  const monthlyContribution = contributionPerDeal * i.dealsPerSellerMonth;
  const paybackMonths = monthlyContribution > 0 ? i.acquisitionSpendPerSeller / monthlyContribution : Infinity;
  const ltvToCac = i.acquisitionSpendPerSeller > 0 ? ltv / i.acquisitionSpendPerSeller : 0;
  return {
    cac: i.acquisitionSpendPerSeller,
    revenuePerDeal,
    contributionPerDeal,
    lifetimeMonths,
    ltv,
    ltvToCac,
    paybackMonths,
    // قاعده متعارف: نسبت LTV به CAC دست‌کم ۳ و بازگشت هزینه زیر ۱۲ ماه
    healthy: ltvToCac >= 3 && paybackMonths <= 12,
  };
};

export interface UnitParam {
  id: keyof UnitEconomicsInputs;
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  percent?: boolean;
  decimals?: number;
  basis: string;
}

export const UNIT_PARAMS: UnitParam[] = [
  {
    id: 'acquisitionSpendPerSeller',
    label: 'هزینه جذب هر فروشنده فعال',
    unit: 'تومان',
    min: 200_000,
    max: 10_000_000,
    step: 100_000,
    basis: 'فرض مدل‌سازی بر پایه هزینه حضور میدانی؛ داده واقعی هنوز وجود ندارد.',
  },
  {
    id: 'dealsPerSellerMonth',
    label: 'معامله هر فروشنده در ماه',
    unit: 'معامله',
    min: 0.2,
    max: 6,
    step: 0.1,
    decimals: 1,
    basis: 'فرض؛ به فصل و نوع فروشنده بستگی دارد.',
  },
  {
    id: 'avgDealValue',
    label: 'میانگین ارزش هر معامله',
    unit: 'تومان',
    min: 5_000_000,
    max: 400_000_000,
    step: 5_000_000,
    basis: 'قابل مقایسه با میانگین ارزش سفارش واقعی سامانه در همین داشبورد.',
  },
  {
    id: 'monthlyChurn',
    label: 'نرخ ریزش ماهانه فروشنده',
    unit: '٪',
    min: 0.01,
    max: 0.5,
    step: 0.01,
    percent: true,
    basis: 'فرض؛ تا نداشتن چند ماه داده واقعی، قابل اندازه‌گیری نیست.',
  },
  {
    id: 'stickiness',
    label: 'چسبندگی (نسبت فعالیت روزانه به ماهانه)',
    unit: '٪',
    min: 0.02,
    max: 0.8,
    step: 0.01,
    percent: true,
    basis: 'فرض؛ در بازارگاه B2B با چرخه خرید بلند، انتظار عدد پایینی می‌رود.',
  },
  {
    id: 'variableCostPerDeal',
    label: 'هزینه متغیر هر معامله',
    unit: 'تومان',
    min: 0,
    max: 5_000_000,
    step: 50_000,
    basis: 'فرض؛ شامل داوری آگهی، پشتیبانی و رسیدگی به اختلاف.',
  },
];

export const METRICS_NOTE =
  'تفکیک این دو لایه عمدی است. سنجه‌های سمت راست از پایگاه داده زنده سامانه خوانده می‌شوند و با انجام سناریوها تغییر می‌کنند؛ سنجه‌های اقتصاد واحد به داده‌ای نیاز دارند که تنها پس از ماه‌ها فعالیت واقعی به دست می‌آید و بنابراین مدل‌اند، نه اندازه‌گیری. ارزش مدل در حساسیت‌سنجی است: نشان می‌دهد کدام پارامتر، سلامت اقتصادی کسب‌وکار را تعیین می‌کند.';
