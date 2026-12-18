/**
 * قیف بازاریابی AIDA و شبیه‌ساز نرخ تبدیل (فصل ۴ کتاب مرجع).
 *
 * شبیه‌ساز یک مدل پارامتری است: نرخ‌های پیش‌فرض «فرض آغازین» هستند و با داده
 * واقعی سامانه جایگزین می‌شوند. هیچ یک از این اعداد، آمار بازار نیست.
 */

export type AidaStage = 'attention' | 'interest' | 'desire' | 'action';

export interface FunnelStage {
  stage: AidaStage;
  title: string;
  /** پرسش کاربر در این مرحله */
  userQuestion: string;
  /** کاری که تارنو در این مرحله انجام می‌دهد */
  platformMove: string;
  channels: string[];
  /** سنجه مرحله */
  metric: string;
  /** نرخ عبور پیش‌فرض به مرحله بعد */
  defaultRate: number;
  rateBasis: string;
}

export const FUNNEL: FunnelStage[] = [
  {
    stage: 'attention',
    title: 'آگاهی — مسئله را می‌شناسد، راه‌حل را نه',
    userQuestion: 'این انبار پر از پارچه راکد را چه کنم؟ / این پارچه را از کجا ارزان‌تر بگیرم؟',
    platformMove:
      'حضور در همان‌جایی که مسئله بیان می‌شود: گروه‌های صنفی پیام‌رسان و جست‌وجوی عبارت‌های فنی. پیام در این مرحله درباره تارنو نیست، درباره خود مسئله است.',
    channels: ['گروه‌های صنفی پیام‌رسان', 'جست‌وجوی ارگانیک', 'معرفی هم‌صنف'],
    metric: 'بازدیدکننده یکتا و نرخ ورود از هر کانال',
    defaultRate: 0.28,
    rateBasis: 'فرض آغازین برای بازدیدکننده‌ای که از صفحه فرود به مرور آگهی‌ها می‌رود.',
  },
  {
    stage: 'interest',
    title: 'علاقه — می‌فهمد این سامانه به کارش می‌آید',
    userQuestion: 'اینجا واقعاً چیزی هست که به درد من بخورد؟',
    platformMove:
      'بازارگاه بدون نیاز به ثبت‌نام قابل مرور است و فیلترهای فنی از همان ابتدا در دسترس‌اند. ارزش پیش از ثبت‌نام ثابت می‌شود، نه بعد از آن.',
    channels: ['صفحه فرود', 'بازارگاه', 'محتوای راهنما'],
    metric: 'نرخ مرور آگهی و میانگین تعداد فیلتر به‌کاررفته',
    defaultRate: 0.42,
    rateBasis: 'فرض آغازین برای کاربری که پس از مرور، شناسنامه یک آگهی را باز می‌کند.',
  },
  {
    stage: 'desire',
    title: 'اشتیاق — یک مورد مشخص را می‌خواهد',
    userQuestion: 'این مورد دقیقاً همانی است که می‌خواهم؟ ریسکش چقدر است؟',
    platformMove:
      'شناسنامه فنی کامل، توصیف صریح ایراد برای درجه‌های B و C، موجودی قابل عرضه لحظه‌ای و دفتر تراکنش موجودی — هر سه برای کاهش تردید پیش از اقدام.',
    channels: ['صفحه آگهی', 'مقایسه', 'پروفایل فروشنده'],
    metric: 'نرخ تبدیل بازدید آگهی به درخواست خرید',
    defaultRate: 0.17,
    rateBasis: 'فرض آغازین؛ در بازارگاه‌های B2B این نرخ معمولاً از خرده‌فروشی پایین‌تر است.',
  },
  {
    stage: 'action',
    title: 'اقدام — درخواست می‌دهد و معامله را می‌بندد',
    userQuestion: 'چطور ثبتش کنم و چه زمانی تحویل می‌گیرم؟',
    platformMove:
      'ثبت درخواست با حجم دلخواه (بالاتر از حداقل سفارش)، مذاکره قیمت درون سامانه، رزرو موجودی و تسویه — همه با وضعیت قابل پیگیری.',
    channels: ['چرخه درخواست و سفارش', 'اعلان‌ها'],
    metric: 'نرخ تبدیل درخواست به سفارش تسویه‌شده',
    defaultRate: 0.55,
    rateBasis: 'فرض آغازین برای سهم درخواست‌هایی که به تسویه می‌رسند.',
  },
];

export const AIDA_LABEL: Record<AidaStage, string> = {
  attention: 'آگاهی (Attention)',
  interest: 'علاقه (Interest)',
  desire: 'اشتیاق (Desire)',
  action: 'اقدام (Action)',
};

export interface FunnelSimInputs {
  visitors: number;
  rates: Record<AidaStage, number>;
  avgOrderValue: number;
}

export interface FunnelSimResult {
  counts: { stage: AidaStage; label: string; count: number; rate: number }[];
  orders: number;
  gmv: number;
  commission: number;
  overallConversion: number;
}

export const FUNNEL_DEFAULTS: FunnelSimInputs = {
  visitors: 4000,
  rates: {
    attention: FUNNEL[0].defaultRate,
    interest: FUNNEL[1].defaultRate,
    desire: FUNNEL[2].defaultRate,
    action: FUNNEL[3].defaultRate,
  },
  avgOrderValue: 78_000_000,
};

/**
 * عبور کاربران از چهار مرحله. هر مرحله، نرخ عبور «به مرحله بعد» را دارد؛
 * بنابراین تعداد مرحله اول برابر کل بازدیدکننده است و تعداد هر مرحله بعدی
 * حاصل‌ضرب تجمعی نرخ‌هاست.
 */
export const simulateFunnel = (
  i: FunnelSimInputs,
  commissionFn: (orderValue: number) => number,
): FunnelSimResult => {
  const stages: AidaStage[] = ['attention', 'interest', 'desire', 'action'];
  let current = Math.max(0, Math.round(i.visitors));
  const counts = stages.map((stage, idx) => {
    const label = AIDA_LABEL[stage];
    const entry = { stage, label, count: current, rate: i.rates[stage] };
    current = Math.round(current * i.rates[stage]);
    void idx;
    return entry;
  });
  const orders = current;
  const gmv = orders * i.avgOrderValue;
  const commission = orders * commissionFn(i.avgOrderValue);
  return {
    counts,
    orders,
    gmv,
    commission,
    overallConversion: i.visitors > 0 ? orders / i.visitors : 0,
  };
};

/* ---------------------- نمونه محتوای درون‌گرا (Inbound) ---------------------- */

export interface InboundContent {
  title: string;
  format: string;
  stage: AidaStage;
  targetPersona: string;
  keyword: string;
  outline: { heading: string; body: string }[];
  cta: string;
  whyInbound: string;
}

export const INBOUND_SAMPLE: InboundContent = {
  title: 'درجه کیفی پارچه یعنی چه؟ راهنمای خرید موجودی مازاد بدون ضرر',
  format: 'مقاله راهنما + جدول مرجع، حدود ۱۲۰۰ کلمه',
  stage: 'attention',
  targetPersona: 'خانم کاویانی — مسئول تأمین مواد اولیه',
  keyword: 'درجه‌بندی کیفی پارچه / تفاوت درجه A و B',
  outline: [
    {
      heading: 'چرا «پارچه مازاد» لزوماً «پارچه معیوب» نیست',
      body: 'تفکیک سه منشأ موجودی مازاد: باقی‌مانده سفارش تولید، طرح خارج از کالکشن، و کالای دارای ایراد بافت. فقط منشأ سوم به کیفیت مربوط است.',
    },
    {
      heading: 'سه درجه کیفی و معنای عملی هر کدام',
      body: 'درجه A بدون ایراد قابل مشاهده؛ درجه B با ایراد موضعی که باید صریح توصیف شود؛ درجه C نیازمند برش انتخابی. برای هر درجه، نوع کاربری مناسب آورده می‌شود.',
    },
    {
      heading: 'چهار پرسشی که پیش از خرید باید بپرسید',
      body: 'گراماژ و عرض دقیق، منشأ موجودی، توصیف ایراد، و امکان خرید حجم کمتر از کل موجودی — با توضیح اینکه پاسخ هر کدام چه ریسکی را کم می‌کند.',
    },
    {
      heading: 'محاسبه قیمت تمام‌شده واقعی',
      body: 'پارچه ارزان با پرت برش بالا می‌تواند گران‌تر تمام شود؛ فرمول ساده قیمت تمام‌شده هر متر مفید.',
    },
  ],
  cta: 'در تارنو، درجه کیفی و توصیف ایراد فیلد الزامی هر آگهی است — همین فیلترها را روی موجودی فعال امتحان کنید.',
  whyInbound:
    'این محتوا چیزی را آموزش می‌دهد که خریدار صرف‌نظر از خرید از تارنو به آن نیاز دارد؛ به همین دلیل درون‌گراست: مخاطب را با پاسخ به پرسش واقعی‌اش جذب می‌کند، نه با وقفه در کار او. هم‌زمان، همان استانداردی را در ذهن مخاطب می‌نشاند که سامانه بر پایه آن ساخته شده است.',
};
