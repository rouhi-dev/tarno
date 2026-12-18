/**
 * گردش کالا، پول و داده میان بازیگران سامانه.
 *
 * این مدل، همان چرخه‌ای را توصیف می‌کند که در لایه دامنه پیاده شده است؛
 * بنابراین هر جریان، ارجاع به سرویس متناظر خود در سورس‌کد دارد.
 */

export type FlowKind = 'goods' | 'money' | 'data';

export const FLOW_LABEL: Record<FlowKind, string> = {
  goods: 'کالا',
  money: 'پول',
  data: 'داده',
};

export const FLOW_COLOR: Record<FlowKind, string> = {
  goods: 'var(--clay-600)',
  money: 'var(--ok)',
  data: 'var(--pine-500)',
};

export interface FlowActor {
  id: string;
  title: string;
  role: string;
  /** مختصات مرکز در دستگاه ۱۰۰×۱۰۰ (راست‌چین: x بزرگ‌تر یعنی سمت راست) */
  x: number;
  y: number;
  /** بازیگری که در این نسخه از محصول شبیه‌سازی‌شده یا بیرون از دامنه است */
  simulated?: boolean;
}

export const FLOW_ACTORS: FlowActor[] = [
  { id: 'seller', title: 'فروشنده', role: 'دارنده موجودی مازاد', x: 84, y: 26 },
  { id: 'tarno', title: 'تارنو', role: 'لایه اطلاعاتی و معاملاتی', x: 50, y: 50 },
  { id: 'buyer', title: 'خریدار', role: 'متقاضی پارچه', x: 16, y: 26 },
  { id: 'gateway', title: 'درگاه پرداخت', role: 'تسویه وجه', x: 50, y: 88, simulated: true },
  { id: 'carrier', title: 'حمل‌ونقل', role: 'جابه‌جایی فیزیکی محموله', x: 50, y: 14, simulated: true },
];

export interface Flow {
  id: string;
  kind: FlowKind;
  from: string;
  to: string;
  label: string;
  detail: string;
  /** سرویس متناظر در لایه دامنه */
  source?: string;
  status: 'implemented' | 'simulated' | 'offline';
}

export const FLOWS: Flow[] = [
  {
    id: 'fl_listing',
    kind: 'data',
    from: 'seller',
    to: 'tarno',
    label: 'شناسنامه فنی موجودی',
    detail:
      'فروشنده مشخصات فنی، موجودی کل، حداقل سفارش، قیمت واحد و درجه کیفی را ثبت می‌کند؛ سامانه اعتبارسنجی چندلایه انجام می‌دهد و تراکنش موجودی اولیه صادر می‌شود.',
    source: 'services.ts → createListing',
    status: 'implemented',
  },
  {
    id: 'fl_search',
    kind: 'data',
    from: 'tarno',
    to: 'buyer',
    label: 'نتیجه جست‌وجوی چندمعیاره',
    detail:
      'خریدار به جای تماس با چند فروشنده، روی داده ساختاریافته فیلتر می‌گذارد و گزینه‌های منطبق را مقایسه می‌کند.',
    source: 'queries.ts → filterListings',
    status: 'implemented',
  },
  {
    id: 'fl_request',
    kind: 'data',
    from: 'buyer',
    to: 'tarno',
    label: 'درخواست خرید و مذاکره قیمت',
    detail:
      'درخواست با حجم مشخص ثبت می‌شود؛ فروشنده می‌پذیرد، رد می‌کند یا قیمت پیشنهادی می‌دهد و خریدار تأیید می‌کند.',
    source: 'services.ts → createPurchaseRequest / respondToRequest',
    status: 'implemented',
  },
  {
    id: 'fl_reserve',
    kind: 'goods',
    from: 'tarno',
    to: 'seller',
    label: 'رزرو موجودی',
    detail:
      'با پذیرش درخواست، حجم مورد توافق از موجودی قابل عرضه کسر و رزرو می‌شود؛ تا تسویه یا انقضا به کس دیگری فروخته نمی‌شود.',
    source: 'inventory.ts → ناوردای موجودی، services.ts → reserve',
    status: 'implemented',
  },
  {
    id: 'fl_payment',
    kind: 'money',
    from: 'buyer',
    to: 'gateway',
    label: 'پرداخت مبلغ سفارش',
    detail:
      'در نسخه عملیاتی، وجه نزد درگاه امانت می‌ماند تا تحویل تأیید شود. در این نسخه، پرداخت شبیه‌سازی‌شده است و هیچ وجهی جابه‌جا نمی‌شود.',
    source: 'services.ts → settleOrder / releaseReservation',
    status: 'simulated',
  },
  {
    id: 'fl_settle',
    kind: 'money',
    from: 'gateway',
    to: 'seller',
    label: 'تسویه با فروشنده پس از کسر کارمزد',
    detail:
      'پس از تأیید پرداخت، رزرو به فروش قطعی تبدیل می‌شود و کارمزد پلکانی سامانه از مبلغ کسر می‌گردد.',
    source: 'economics.ts → commissionFor',
    status: 'simulated',
  },
  {
    id: 'fl_commission',
    kind: 'money',
    from: 'gateway',
    to: 'tarno',
    label: 'کارمزد معامله موفق',
    detail: 'تنها جریان درآمدی فعال سامانه؛ فقط در صورت تسویه موفق محقق می‌شود.',
    source: 'economics.ts → COMMISSION_TIERS',
    status: 'simulated',
  },
  {
    id: 'fl_ship',
    kind: 'goods',
    from: 'seller',
    to: 'carrier',
    label: 'تحویل محموله به حمل‌کننده',
    detail:
      'جابه‌جایی فیزیکی بیرون از سامانه و بر عهده شریک حمل است؛ تارنو تنها وضعیت آن را ثبت می‌کند.',
    status: 'offline',
  },
  {
    id: 'fl_receive',
    kind: 'goods',
    from: 'carrier',
    to: 'buyer',
    label: 'تحویل کالا به خریدار',
    detail:
      'تأیید دریافت، چرخه سفارش را می‌بندد و به سابقه معامله فروشنده افزوده می‌شود.',
    status: 'offline',
  },
  {
    id: 'fl_history',
    kind: 'data',
    from: 'tarno',
    to: 'seller',
    label: 'دفتر موجودی و سابقه فروش',
    detail:
      'هر تغییر موجودی با منشأ ثبت می‌شود؛ همین دفتر، ارزش ماندن فروشنده در سامانه را می‌سازد.',
    source: 'inventory.ts → ledgerOf',
    status: 'implemented',
  },
];

export const FLOW_STATUS_LABEL: Record<Flow['status'], string> = {
  implemented: 'پیاده‌سازی‌شده',
  simulated: 'شبیه‌سازی‌شده',
  offline: 'فرایند فیزیکی — بیرون از سامانه',
};
