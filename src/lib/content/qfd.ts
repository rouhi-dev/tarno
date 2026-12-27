/**
 * ماتریس QFD — ترجمه «نیاز مشتری» به «ویژگی فنی محصول».
 *
 * هدف این ابزار پاسخ به یک پرسش مهندسی است: کدام کار فنی بیشترین اثر را بر
 * نیازهای واقعی مشتری دارد؟ وزن اهمیت هر نیاز از تحلیل اصطکاک‌ها و نقشه سفر
 * مشتری آمده است و شدت رابطه (۹ قوی، ۳ متوسط، ۱ ضعیف) بر پایه همان مدل
 * استاندارد QFD انتخاب شده است.
 *
 * برچسب صداقت: وزن‌ها و شدت رابطه‌ها «قضاوت کارشناسی» هستند و از نظرسنجی
 * میدانی نیامده‌اند؛ ارزش ماتریس در ترتیب اولویت‌هاست، نه در عدد مطلق آن.
 */

export interface CustomerNeed {
  id: string;
  title: string;
  side: 'seller' | 'buyer' | 'both';
  /** وزن اهمیت ۱ تا ۵ */
  weight: 1 | 2 | 3 | 4 | 5;
  /** منبع این نیاز در پرونده کسب‌وکار */
  source: string;
}

export interface TechnicalFeature {
  id: string;
  title: string;
  /** محل پیاده‌سازی در سورس‌کد */
  implementation: string;
  status: 'implemented' | 'partial' | 'planned';
}

/** شدت رابطه در مدل استاندارد QFD */
export type Relation = 9 | 3 | 1 | 0;

export const CUSTOMER_NEEDS: CustomerNeed[] = [
  {
    id: 'n_find',
    title: 'پیدا کردن سریع پارچه با مشخصات فنی معین',
    side: 'buyer',
    weight: 5,
    source: 'اصطکاک‌های صورت‌بندی مسئله؛ مرحله جست‌وجو در نقشه سفر',
  },
  {
    id: 'n_trust_spec',
    title: 'اطمینان از تطابق کالا با توصیف، پیش از پرداخت',
    side: 'buyer',
    weight: 5,
    source: 'اصطکاک ریسک عدم تطابق؛ بیشترین شدت درد در نقشه سفر',
  },
  {
    id: 'n_partial',
    title: 'خرید حجم مورد نیاز، نه کل موجودی',
    side: 'buyer',
    weight: 4,
    source: 'اصطکاک فروش یک‌جا؛ پرسونای کارگاه تولید پوشاک',
  },
  {
    id: 'n_price_clarity',
    title: 'روشن بودن قیمت نهایی و تخفیف حجمی بدون مذاکره تکراری',
    side: 'both',
    weight: 4,
    source: 'مرحله مذاکره در نقشه سفر؛ درخواست‌های داده پایه',
  },
  {
    id: 'n_cash',
    title: 'نقد شدن موجودی راکد بدون تخفیف سنگین فروش یک‌جا',
    side: 'seller',
    weight: 5,
    source: 'ارزش کاربردی سمت عرضه؛ ماشین‌حساب صرفه فروشنده',
  },
  {
    id: 'n_less_calls',
    title: 'کاهش پاسخ‌گویی تکراری به استعلام‌های مشابه',
    side: 'seller',
    weight: 4,
    source: 'ارزش مبادله‌ای سمت عرضه (مشاهده میدانی)',
  },
  {
    id: 'n_inventory',
    title: 'دانستن اینکه هر متر از موجودی در چه وضعیتی است',
    side: 'seller',
    weight: 4,
    source: 'اصطکاک نبود تصویر موجودی؛ داشبورد فروشنده',
  },
  {
    id: 'n_doc',
    title: 'سند رسمی قابل ارائه به واحد مالی',
    side: 'both',
    weight: 3,
    source: 'پرسونای مسئول تأمین؛ سیاست شفافیت تراکنش',
  },
  {
    id: 'n_trust_party',
    title: 'شناخت اعتبار طرف مقابل پیش از معامله',
    side: 'both',
    weight: 4,
    source: 'لوح اعتماد و شفافیت؛ ریسک اختلاف پس از تحویل',
  },
  {
    id: 'n_demand',
    title: 'رسیدن تقاضا به فروشنده وقتی عرضه منطبق موجود نیست',
    side: 'both',
    weight: 3,
    source: 'بازنگری فرض «فیلتر برای همه کافی است»',
  },
];

export const TECHNICAL_FEATURES: TechnicalFeature[] = [
  {
    id: 'f_schema',
    title: 'اسکیمای فنی وابسته به دسته پارچه',
    implementation: 'src/lib/domain/types.ts، validation.ts',
    status: 'implemented',
  },
  {
    id: 'f_filter',
    title: 'جست‌وجو و فیلتر چندمعیاره',
    implementation: 'src/lib/domain/queries.ts → filterListings',
    status: 'implemented',
  },
  {
    id: 'f_grade',
    title: 'درجه‌بندی کیفی با الزام توصیف ایراد',
    implementation: 'src/lib/domain/validation.ts',
    status: 'implemented',
  },
  {
    id: 'f_ledger',
    title: 'دفتر موجودی سه‌بخشی با ناوردای صریح',
    implementation: 'src/lib/domain/inventory.ts',
    status: 'implemented',
  },
  {
    id: 'f_moq',
    title: 'حداقل سفارش و فروش مرحله‌ای',
    implementation: 'src/lib/domain/validation.ts، services.ts',
    status: 'implemented',
  },
  {
    id: 'f_tiers',
    title: 'تخفیف پلکانی حجمی',
    implementation: 'src/lib/domain/pricing.ts',
    status: 'implemented',
  },
  {
    id: 'f_offer',
    title: 'چرخه درخواست، پیشنهاد قیمت و رزرو',
    implementation: 'src/lib/domain/services.ts، transitions.ts',
    status: 'implemented',
  },
  {
    id: 'f_proforma',
    title: 'پیش‌فاکتور با مقادیر منجمد',
    implementation: 'src/lib/domain/services.ts → issueProforma',
    status: 'implemented',
  },
  {
    id: 'f_sourcing',
    title: 'اعلام نیاز خرید و پیشنهاد تأمین',
    implementation: 'src/lib/domain/services.ts → createSourcingRequest',
    status: 'implemented',
  },
  {
    id: 'f_rating',
    title: 'تحویل و امتیازدهی دوطرفه',
    implementation: 'src/lib/domain/services.ts → confirmDelivery / rateDeal',
    status: 'implemented',
  },
  {
    id: 'f_moderation',
    title: 'داوری آگهی پیش از انتشار',
    implementation: 'src/lib/domain/services.ts → moderateListing',
    status: 'implemented',
  },
  {
    id: 'f_inspection',
    title: 'بازدید کیفی و تضمین تطابق',
    implementation: 'نقشه راه شش‌ماهه — هنوز پیاده نشده',
    status: 'planned',
  },
];

/**
 * ماتریس رابطه: کلید بیرونی شناسه نیاز، کلید درونی شناسه ویژگی فنی.
 * رابطه‌هایی که نیامده‌اند، مقدار صفر دارند.
 */
export const QFD_MATRIX: Record<string, Partial<Record<string, Relation>>> = {
  n_find: { f_schema: 9, f_filter: 9, f_sourcing: 3, f_moderation: 3 },
  n_trust_spec: { f_schema: 9, f_grade: 9, f_moderation: 9, f_inspection: 9, f_rating: 3 },
  n_partial: { f_moq: 9, f_ledger: 9, f_offer: 3 },
  n_price_clarity: { f_tiers: 9, f_proforma: 9, f_offer: 3 },
  n_cash: { f_moq: 9, f_filter: 3, f_tiers: 3, f_sourcing: 9, f_offer: 3 },
  n_less_calls: { f_schema: 9, f_tiers: 9, f_filter: 3 },
  n_inventory: { f_ledger: 9, f_offer: 3, f_rating: 1 },
  n_doc: { f_proforma: 9, f_offer: 1 },
  n_trust_party: { f_rating: 9, f_moderation: 3, f_inspection: 3 },
  n_demand: { f_sourcing: 9, f_filter: 1 },
};

/** وزن فنی هر ویژگی = مجموع (وزن نیاز × شدت رابطه) */
export const featureWeights = (): { id: string; title: string; weight: number; share: number }[] => {
  const totals = TECHNICAL_FEATURES.map((feature) => {
    const weight = CUSTOMER_NEEDS.reduce((sum, need) => {
      const relation = QFD_MATRIX[need.id]?.[feature.id] ?? 0;
      return sum + need.weight * relation;
    }, 0);
    return { id: feature.id, title: feature.title, weight };
  });
  const sum = totals.reduce((a, t) => a + t.weight, 0) || 1;
  return totals.map((t) => ({ ...t, share: t.weight / sum })).sort((a, b) => b.weight - a.weight);
};

export const QFD_CONCLUSION =
  'خوانش ماتریس: «اسکیمای فنی وابسته به دسته»، «دفتر موجودی سه‌بخشی» و «درجه‌بندی کیفی با الزام توصیف ایراد» بیشترین وزن فنی را می‌گیرند و دقیقاً همان‌هایی هستند که زودتر از همه ساخته شدند؛ این هم‌خوانی تصادفی نیست، چون ترتیب ساخت محصول از همین تحلیل بیرون آمد. تنها ویژگی پرارزشی که ساخته نشده، «بازدید کیفی و تضمین تطابق» است که به عملیات میدانی نیاز دارد و در نقشه راه شش‌ماهه قرار گرفته است.';
