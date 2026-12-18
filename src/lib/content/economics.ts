/**
 * معماری جریان درآمدی و اقتصاد واحد معامله.
 *
 * قاعده مشترک پرونده: پارامترها «ورودی قابل تغییر» هستند و هیچ عددی به عنوان
 * آمار بازار ادعا نمی‌شود. فرمول‌ها در همین فایل و صریح‌اند تا ارزیاب بتواند
 * مفروضات را جدا از پیاده‌سازی نقد کند.
 */

/* ---------------------- ۱. معماری جریان‌های درآمدی ---------------------- */

export interface RevenueStream {
  id: string;
  title: string;
  /** الگوی درآمدی بر پایه فصل ۵ کتاب مرجع */
  pattern: 'کارمزد تراکنش' | 'اشتراک' | 'کارمزد خدمت' | 'آگهی ممتاز';
  payer: 'فروشنده' | 'خریدار' | 'هر دو';
  pricing: string;
  /** چرا این الگو با رفتار بازار هدف سازگار است */
  marketFit: string;
  risk: string;
  role: 'primary' | 'secondary' | 'rejected';
  status: 'modelled' | 'planned' | 'rejected';
}

export const REVENUE_STREAMS: RevenueStream[] = [
  {
    id: 'rs_commission',
    title: 'کارمزد معامله موفق',
    pattern: 'کارمزد تراکنش',
    payer: 'فروشنده',
    pricing:
      'کارمزد پلکانی روی ارزش سفارش تسویه‌شده: ۵٪ تا سقف ۵۰ میلیون تومان، ۴٪ برای بازه ۵۰ تا ۲۰۰ میلیون و ۳٪ بالاتر از آن. هیچ هزینه‌ای بابت ثبت آگهی یا ماندن در سامانه دریافت نمی‌شود.',
    marketFit:
      'فروشنده موجودی راکد، حاضر به پرداخت هزینه ثابت پیشاپیش نیست چون اصل فروش برایش نامطمئن است. کارمزد مشروط به تحقق فروش، ریسک ورود را صفر می‌کند و دقیقاً همان رفتاری است که بازار سنتی با آن آشناست: دلال هم پس از معامله حق‌العمل می‌گیرد — با این تفاوت که درصد تارنو اعلام‌شده و ثابت است.',
    risk: 'انگیزه دور زدن پلتفرم پس از نخستین آشنایی طرفین؛ پاسخ آن در لوح واسطه‌گری آمده است.',
    role: 'primary',
    status: 'modelled',
  },
  {
    id: 'rs_subscription',
    title: 'اشتراک فروشنده حرفه‌ای',
    pattern: 'اشتراک',
    payer: 'فروشنده',
    pricing:
      'حق اشتراک ماهانه در ازای سهمیه آگهی بالاتر، گزارش تحلیلی قیمت بازار و نشان فروشنده تأییدشده؛ همراه با کاهش یک واحد درصدی در کارمزد معامله.',
    marketFit:
      'تنها برای فروشندگانی توجیه دارد که جریان مستمر موجودی مازاد دارند (کارخانه‌های بزرگ و واردکنندگان). برای فروشنده فصلی، هزینه ثابت مانع ورود است؛ به همین دلیل اشتماک اختیاری و مکمل است، نه جایگزین کارمزد.',
    risk: 'پیچیده شدن قیمت‌گذاری و کاهش شفافیت؛ باید پس از تثبیت جریان اصلی عرضه شود.',
    role: 'secondary',
    status: 'planned',
  },
  {
    id: 'rs_services',
    title: 'خدمات مکمل معامله',
    pattern: 'کارمزد خدمت',
    payer: 'هر دو',
    pricing: 'کارمزد ثابت برای هر خدمت اختیاری: بازدید کیفی، تضمین تطابق و هماهنگی حمل.',
    marketFit:
      'مستقیماً به بزرگ‌ترین مانع معامله (ریسک عدم تطابق کالا) پاسخ می‌دهد؛ در معاملات با ارزش بالا، خریدار آماده پرداخت بابت کاهش این ریسک است.',
    risk: 'نیازمند عملیات فیزیکی، نیروی میدانی و مسئولیت حقوقی؛ سنگین‌ترین گزینه از نظر اجرا.',
    role: 'secondary',
    status: 'planned',
  },
  {
    id: 'rs_featured',
    title: 'نمایش ویژه آگهی',
    pattern: 'آگهی ممتاز',
    payer: 'فروشنده',
    pricing: 'پرداخت برای جایگاه ممتاز در نتایج جست‌وجو.',
    marketFit:
      'ساده‌ترین گزینه از نظر فنی و رایج در بازارگاه‌های عمومی، اما با ارزش بنیادی تارنو در تضاد است: اگر رتبه نتایج به پرداخت وابسته شود، «مقایسه منصفانه بر پایه داده فنی» — یعنی همان دلیل آمدن خریدار — از بین می‌رود.',
    risk: 'فرسایش اعتماد خریدار؛ کنار گذاشته شد.',
    role: 'rejected',
    status: 'rejected',
  },
];

export const REVENUE_ARCHITECTURE_NOTE =
  'معماری درآمدی تارنو تک‌پایه است: جریان اصلی روی کارمزد معامله موفق سمت فروشنده بنا شده و دو جریان مکمل تنها پس از تثبیت آن فعال می‌شوند. خرید برای خریدار بدون هزینه ورود باقی می‌ماند، چون در بازارگاه دوطرفه، سمتی که کمیاب‌تر است باید رایگان‌ترین تجربه را داشته باشد؛ در بازار پارچه مازاد، تقاضای ساختاریافته کمیاب‌تر از عرضه است.';

export const REVENUE_IMPLEMENTATION_NOTE =
  'در این نسخه، کارمزد محاسبه و در سفارش ثبت می‌شود اما هیچ وجهی جابه‌جا نمی‌شود: درگاه پرداخت شبیه‌سازی‌شده است و بر اساس ضوابط پروژه، اتصال به درگاه واقعی انجام نشده است.';

/* ------------------------- ۲. پله‌های کارمزد ------------------------- */

export interface CommissionTier {
  upTo: number | null;
  rate: number;
  label: string;
}

/** پله‌های کارمزد به ترتیب صعودی ارزش سفارش (مبلغ‌ها به تومان). */
export const COMMISSION_TIERS: CommissionTier[] = [
  { upTo: 50_000_000, rate: 0.05, label: 'تا ۵۰ میلیون تومان' },
  { upTo: 200_000_000, rate: 0.04, label: 'بیش از ۵۰ تا ۲۰۰ میلیون تومان' },
  { upTo: null, rate: 0.03, label: 'بیش از ۲۰۰ میلیون تومان' },
];

/**
 * کارمزد پلکانی: هر پله فقط روی سهم خودش از مبلغ اعمال می‌شود (مانند پلکان
 * مالیاتی)، نه روی کل مبلغ. این انتخاب از «پرش کارمزد» در مرز پله‌ها جلوگیری
 * می‌کند؛ در حالت غیرپلکانی، سفارش ۵۰٬۰۰۰٬۰۰۱ تومانی می‌توانست کارمزد کمتری
 * از سفارش ۵۰٬۰۰۰٬۰۰۰ تومانی داشته باشد.
 */
export const commissionFor = (orderValue: number): number => {
  if (!Number.isFinite(orderValue) || orderValue <= 0) return 0;
  let remaining = orderValue;
  let previousCap = 0;
  let total = 0;
  for (const tier of COMMISSION_TIERS) {
    const cap = tier.upTo ?? Infinity;
    const slice = Math.max(0, Math.min(remaining, cap - previousCap));
    total += slice * tier.rate;
    remaining -= slice;
    previousCap = cap;
    if (remaining <= 0) break;
  }
  return Math.round(total);
};

/** نرخ مؤثر کارمزد برای یک مبلغ مشخص */
export const effectiveRate = (orderValue: number): number =>
  orderValue > 0 ? commissionFor(orderValue) / orderValue : 0;

/* ------------- ۳. ماشین‌حساب صرفه اقتصادی فروش موجودی مازاد ------------- */

export interface SellerCaseInputs {
  /** حجم موجودی مازاد */
  quantity: number;
  /** قیمت واحد در فروش عادی بازار (تومان) */
  unitPrice: number;
  /** درصد تخفیفی که خریدار یک‌جا (دلال) برای برداشتن کل موجودی مطالبه می‌کند */
  bulkDiscount: number;
  /** سهمی از موجودی که انتظار می‌رود در تارنو ظرف افق تحلیل فروخته شود */
  sellThroughRate: number;
  /** ماه‌های نگه‌داری موجودی تا تکمیل فروش مرحله‌ای */
  monthsToSell: number;
  /** هزینه انبارداری ماهانه به ازای هر واحد (تومان) */
  holdingCostPerUnitMonth: number;
  /** نرخ سالانه هزینه فرصت سرمایه */
  capitalCostRate: number;
}

export interface SellerCaseResult {
  /** ارزش اسمی کل موجودی به قیمت بازار */
  grossValue: number;
  bulk: { revenue: number; net: number };
  tarno: {
    soldQuantity: number;
    revenue: number;
    commission: number;
    holdingCost: number;
    capitalCost: number;
    unsoldValue: number;
    net: number;
  };
  /** تفاوت عایدی خالص دو مسیر */
  advantage: number;
  /** بالاترین نرخ کارمزدی که در آن، دو مسیر مساوی می‌شوند */
  breakEvenRate: number;
}

export const SELLER_CASE_DEFAULTS: SellerCaseInputs = {
  quantity: 4000,
  unitPrice: 310_000,
  bulkDiscount: 0.35,
  sellThroughRate: 0.75,
  monthsToSell: 4,
  holdingCostPerUnitMonth: 900,
  capitalCostRate: 0.3,
};

export interface SellerCaseParam {
  id: keyof SellerCaseInputs;
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  /** ضریب نمایش: مقادیر درصدی به صورت ۰ تا ۱ نگه‌داری می‌شوند */
  percent?: boolean;
  basis: string;
}

export const SELLER_CASE_PARAMS: SellerCaseParam[] = [
  {
    id: 'quantity',
    label: 'حجم موجودی مازاد',
    unit: 'متر',
    min: 200,
    max: 20_000,
    step: 100,
    basis: 'ورودی کاربر — به انبار خود فروشنده بستگی دارد.',
  },
  {
    id: 'unitPrice',
    label: 'قیمت واحد در فروش عادی',
    unit: 'تومان',
    min: 50_000,
    max: 900_000,
    step: 10_000,
    basis: 'ورودی کاربر؛ مقدار پیش‌فرض از میانگین آگهی‌های داده پایه همین سامانه گرفته شده است.',
  },
  {
    id: 'bulkDiscount',
    label: 'تخفیف مطالبه‌شده برای فروش یک‌جا',
    unit: '٪',
    min: 0.1,
    max: 0.7,
    step: 0.01,
    percent: true,
    basis: 'فرض مدل‌سازی بر پایه روایت فروشندگان در نقشه سفر؛ نیازمند اعتبارسنجی میدانی.',
  },
  {
    id: 'sellThroughRate',
    label: 'سهم فروش‌رفته در افق تحلیل',
    unit: '٪',
    min: 0.2,
    max: 1,
    step: 0.05,
    percent: true,
    basis: 'فرض؛ در عمل به کیفیت شناسنامه فنی و تقاضای همان دسته بستگی دارد.',
  },
  {
    id: 'monthsToSell',
    label: 'افق زمانی فروش مرحله‌ای',
    unit: 'ماه',
    min: 1,
    max: 12,
    step: 1,
    basis: 'ورودی کاربر — افق تحلیل.',
  },
  {
    id: 'holdingCostPerUnitMonth',
    label: 'هزینه انبارداری ماهانه هر متر',
    unit: 'تومان',
    min: 0,
    max: 5_000,
    step: 100,
    basis: 'فرض مدل‌سازی؛ شامل فضا، جابه‌جایی و استهلاک کیفی.',
  },
  {
    id: 'capitalCostRate',
    label: 'نرخ سالانه هزینه فرصت سرمایه',
    unit: '٪',
    min: 0.05,
    max: 0.6,
    step: 0.01,
    percent: true,
    basis: 'ورودی کاربر — بسته به گزینه‌های جایگزین سرمایه‌گذاری همان کسب‌وکار.',
  },
];

/**
 * مقایسه دو مسیر نقد کردن موجودی مازاد:
 *   الف) فروش یک‌جا با تخفیف سنگین و تسویه فوری؛
 *   ب) فروش مرحله‌ای در تارنو با کارمزد پلکانی، در افق چند ماهه.
 *
 * مسیر ب هزینه زمان دارد (انبارداری + هزینه فرصت سرمایه خوابیده) و بخشی از
 * موجودی هم ممکن است نفروخته بماند؛ هر دو در محاسبه لحاظ شده‌اند. ارزش
 * موجودی نفروخته به عنوان دارایی باقی‌مانده شمرده می‌شود، نه درآمد.
 */
export const computeSellerCase = (i: SellerCaseInputs): SellerCaseResult => {
  const grossValue = i.quantity * i.unitPrice;

  const bulkRevenue = grossValue * (1 - i.bulkDiscount);

  const soldQuantity = Math.round(i.quantity * i.sellThroughRate);
  const revenue = soldQuantity * i.unitPrice;
  const commission = commissionFor(revenue);
  const holdingCost = i.quantity * i.holdingCostPerUnitMonth * i.monthsToSell;
  // هزینه فرصت روی سرمایه‌ای که تا لحظه فروش خوابیده است (میانگین نیمه دوره)
  const capitalCost = (grossValue * i.capitalCostRate * (i.monthsToSell / 12)) / 2;
  const unsoldValue = (i.quantity - soldQuantity) * i.unitPrice;
  const net = revenue - commission - holdingCost - capitalCost;

  // نرخ کارمزدی که در آن عایدی دو مسیر برابر می‌شود
  const slack = revenue - holdingCost - capitalCost - bulkRevenue;
  const breakEvenRate = revenue > 0 ? Math.max(0, slack / revenue) : 0;

  return {
    grossValue,
    bulk: { revenue: bulkRevenue, net: bulkRevenue },
    tarno: { soldQuantity, revenue, commission, holdingCost, capitalCost, unsoldValue, net },
    advantage: net - bulkRevenue,
    breakEvenRate,
  };
};
