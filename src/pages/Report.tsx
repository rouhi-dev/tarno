/**
 * گزارش محصول — شناسنامه سناریوها، مدل داده، نتیجه آزمون‌ها و چک‌لیست انطباق
 * با الزامات چهار فاز پروژه.
 */

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { STUDENT } from '../lib/content/brand';
import { OUT_OF_SCOPE, SCENARIOS } from '../lib/content/scenarios';
import { TEST_CASES, TEST_SUMMARY, type TestCase } from '../lib/content/tests';
import { Badge, Button, Note, Stat, cx } from '../components/ui/primitives';
import { Reveal } from '../components/ui/motion';
import { faNum } from '../lib/format';

/* ------------------------------- مدل داده ------------------------------- */

const ENTITIES = [
  {
    name: 'User',
    purpose: 'حساب کاربری و نقش (فروشنده، خریدار، مدیر سامانه)',
    keyFields: ['id', 'role', 'email', 'businessProfileId'],
    relations: '۱ به ۱ با BusinessProfile؛ ۱ به چند با FabricListing و PurchaseRequest',
  },
  {
    name: 'BusinessProfile',
    purpose: 'هویت کسب‌وکار: نام، نوع فعالیت، استان و شهر',
    keyFields: ['id', 'ownerUserId', 'businessName', 'businessType', 'verified'],
    relations: 'متعلق به یک User',
  },
  {
    name: 'FabricCategory',
    purpose: 'دسته پارچه + تعیین فیلدهای فنی الزامی و اختیاری همان دسته',
    keyFields: ['id', 'slug', 'unit', 'requiredSpecs[]', 'optionalSpecs[]'],
    relations: '۱ به چند با FabricListing',
  },
  {
    name: 'FabricListing',
    purpose: 'شناسنامه فنی موجودی مازاد + دفتر موجودی سه‌بخشی',
    keyFields: [
      'code',
      'specs',
      'totalQuantity',
      'availableQuantity',
      'reservedQuantity',
      'soldQuantity',
      'minOrderQuantity',
      'volumeTiers[]',
      'qualityGrade',
      'status',
    ],
    relations: 'متعلق به User (فروشنده) و FabricCategory؛ ۱ به چند با ListingImage و InventoryTransaction',
  },
  {
    name: 'ListingImage',
    purpose: 'تصاویر آگهی، با نشان اختصاصی «مستند ایراد»',
    keyFields: ['listingId', 'src', 'isDefectEvidence', 'order'],
    relations: 'متعلق به یک FabricListing',
  },
  {
    name: 'PurchaseRequest',
    purpose: 'درخواست خرید با مقدار، قیمت لحظه ثبت و وضعیت چرخه مذاکره',
    keyFields: ['code', 'listingId', 'buyerId', 'quantity', 'status', 'rejectionReason'],
    relations: 'به FabricListing، User و (در صورت پذیرش) PriceOffer و Order وصل می‌شود',
  },
  {
    name: 'PriceOffer',
    purpose: 'پیشنهاد قیمت و مقدار نهایی فروشنده',
    keyFields: ['requestId', 'unitPrice', 'quantity', 'note'],
    relations: 'متعلق به یک PurchaseRequest',
  },
  {
    name: 'Order',
    purpose: 'سفارش ایجادشده پس از تأیید خریدار؛ نقطه رزرو موجودی',
    keyFields: [
      'code',
      'requestId',
      'quantity',
      'listUnitPrice',
      'volumeDiscountPercent',
      'unitPrice',
      'totalAmount',
      'platformFee',
      'status',
      'shippedAt',
      'deliveredAt',
    ],
    relations: '۱ به ۱ با PurchaseRequest؛ ۱ به چند با Payment، OrderHistory و DealRating',
  },
  {
    name: 'Payment',
    purpose: 'تراکنش پرداخت شبیه‌سازی‌شده (درگاه ساختگی)',
    keyFields: ['orderId', 'amount', 'gateway', 'status', 'reference', 'failureReason'],
    relations: 'متعلق به یک Order',
  },
  {
    name: 'InventoryTransaction',
    purpose: 'دفتر حسابرسی موجودی: initial / reserve / release / commit / adjust',
    keyFields: ['listingId', 'kind', 'quantity', 'snapshot', 'refType', 'refId'],
    relations: 'متعلق به یک FabricListing و ارجاع به Order یا Request',
  },
  {
    name: 'OrderHistory',
    purpose: 'تاریخچه گذار وضعیت سفارش با ثبت عامل و یادداشت',
    keyFields: ['orderId', 'from', 'to', 'actorId', 'note'],
    relations: 'متعلق به یک Order',
  },
  {
    name: 'Proforma',
    purpose: 'پیش‌فاکتور صادرشده با مقادیر منجمد لحظه صدور',
    keyFields: ['code', 'orderId', 'issuedAt', 'validUntil', 'snapshot'],
    relations: '۱ به ۱ با Order؛ پس از صدور تغییر نمی‌کند',
  },
  {
    name: 'SourcingRequest',
    purpose: 'اعلام نیاز خرید از سوی خریدار (جریان معکوس بازارگاه)',
    keyFields: ['code', 'buyerId', 'categoryId', 'quantity', 'maxUnitPrice', 'minQualityGrade', 'deadline', 'status'],
    relations: 'متعلق به User (خریدار) و FabricCategory؛ ۱ به چند با SupplyOffer',
  },
  {
    name: 'SupplyOffer',
    purpose: 'پیشنهاد تأمین فروشنده به یک اعلام نیاز، با ارجاع به آگهی واقعی',
    keyFields: ['code', 'sourcingRequestId', 'listingId', 'quantity', 'unitPrice', 'status', 'purchaseRequestId'],
    relations: 'متعلق به SourcingRequest و FabricListing؛ در صورت پذیرش به PurchaseRequest وصل می‌شود',
  },
  {
    name: 'DealRating',
    purpose: 'امتیاز دوطرفه پس از تأیید تحویل',
    keyFields: ['orderId', 'byUserId', 'toUserId', 'byRole', 'score', 'comment'],
    relations: 'متعلق به یک Order؛ حداکثر یک رکورد برای هر طرف معامله',
  },
  {
    name: 'FieldInterview',
    purpose: 'رکورد مصاحبه اعتبارسنجی با برچسب منبع (میدانی یا نمونه قالب)',
    keyFields: ['alias', 'side', 'provenance', 'verdicts', 'hoursPerDeal'],
    relations: 'مستقل؛ با شناسه فرضیه‌ها (H1…H9) پیوند دارد',
  },
];

/* ---------------------------- چک‌لیست انطباق ---------------------------- */

const CHECKLIST = [
  {
    group: 'فاز ۱ — کشف مسئله و استقرار اولیه',
    items: [
      { req: 'صفحه فرود: عنوان کسب‌وکار، بیانیه ارزش، مخاطب هدف و فراخوان اقدام', where: 'صفحه نخست', status: 'done' },
      { req: 'تبیین اصطکاک و صورت‌بندی مسئله', where: 'پرونده ← صورت‌بندی مسئله', status: 'done' },
      { req: 'پاسخ مستند به هشت پرسش ایده بالغ', where: 'پرونده ← هشت پرسش ایده بالغ', status: 'done' },
      { req: 'طبقه‌بندی ایده و مرزبندی فرایند برخط از فیزیکی', where: 'پرونده ← طبقه‌بندی و مرزبندی', status: 'done' },
      { req: 'استقرار برخط عمومی و ناوبری دوگانه پرونده/محصول', where: 'نوار بالای همه صفحه‌ها + راهنمای استقرار', status: 'done' },
      { req: 'سناریوی پایه با داده اولیه ساختگی', where: 'SC-01 + داده پایه ۱۰ آگهی', status: 'done' },
      { req: 'مزیت‌بخش: مدل اتلاف، نقشه سفر مشتری، اعتبارسنجی میدانی', where: 'پرونده ← لوح‌های ۳ تا ۵', status: 'partial' },
    ],
  },
  {
    group: 'فاز ۲ — ارزش، واسطه‌گری و مدل کسب‌وکار',
    items: [
      { req: 'فرمولاسیون گزاره ارزش با الگوی استاندارد', where: 'پرونده ← ارزش پیشنهادی', status: 'done' },
      { req: 'تحلیل ارزش کاربردی در برابر ارزش مبادله‌ای', where: 'پرونده ← ارزش پیشنهادی', status: 'done' },
      { req: 'چهار کارکرد واسطه + تمایز از دلال + بازدارنده دور زدن پلتفرم', where: 'پرونده ← کارکردهای واسطه‌گری', status: 'done' },
      { req: 'بوم مدل کسب‌وکار ۹ بخشی و سازگاری اجزای آن', where: 'پرونده ← بوم مدل کسب‌وکار (تعاملی)', status: 'done' },
      { req: 'معماری جریان درآمدی با توجیه اقتصادی', where: 'پرونده ← معماری جریان درآمدی', status: 'done' },
      { req: 'ماتریس تحلیل حداقل سه رقیب یا جایگزین', where: 'پرونده ← رقبا و جایگزین‌ها', status: 'done' },
      { req: 'مسیر کامل تراکنشی، خطاهای ورودی و حالت‌های خالی', where: 'SC-04 تا SC-07 + حالت خالی بازارگاه', status: 'done' },
      { req: 'مزیت‌بخش: بوم تعاملی، ماشین‌حساب صرفه و دیاگرام گردش', where: 'پرونده ← لوح‌های فصل دوم', status: 'done' },
    ],
  },
  {
    group: 'فاز ۳ — حضور چندکاناله، بازاریابی و اعتماد',
    items: [
      { req: 'نقشه حضور دیجیتال با توجیه نقش هر کانال', where: 'پرونده ← نقشه حضور دیجیتال', status: 'done' },
      { req: 'حداقل دو پرسونای مستند', where: 'پرونده ← پرسونای مشتری (سه پرسونا)', status: 'done' },
      { req: 'قیف AIDA و یک نمونه محتوای درون‌گرا', where: 'پرونده ← قیف بازاریابی و فروش', status: 'done' },
      { req: 'سازوکارهای اعتماد، شفافیت تراکنش و حریم خصوصی', where: 'پرونده ← اعتماد، امنیت و حریم خصوصی', status: 'done' },
      { req: 'شناسنامه رسمی سناریوها با معیار پذیرش Given-When-Then', where: 'همین صفحه ← شناسنامه سناریوها', status: 'done' },
      { req: 'ذخیره‌سازی پایدار وضعیت‌ها با اسکیمای مشخص', where: 'LocalStorage با نسخه اسکیما + بازسازی امن', status: 'done' },
      { req: 'اعتبارسنجی فرم‌ها و آزمون‌پذیری بدون خطای زمان اجرا', where: 'لایه اعتبارسنجی دامنه + ۱۰۸ آزمون خودکار', status: 'done' },
      { req: 'مزیت‌بخش: شبیه‌ساز قیف، سند سئو و سیاست عودت وجه', where: 'پرونده ← قیف و حضور دیجیتال و اعتماد', status: 'done' },
    ],
  },
  {
    group: 'فاز ۴ — یکپارچه‌سازی، ارزیابی و تحویل',
    items: [
      { req: 'روایت مسیر توسعه با زبان تردید و تفکیک شواهد از فرض', where: 'پرونده ← روایت مسیر و بازنگری فرض‌ها', status: 'done' },
      { req: 'گزارش سیر تحول و بازنگری سناریوها', where: 'پرونده ← سیر تحول و ماتریس سناریوها', status: 'done' },
      { req: 'ماتریس نهایی حداقل ۱۰ سناریوی فعال با برچسب وضعیت', where: 'پرونده ← ماتریس سناریوها (۱۱ سناریو)', status: 'done' },
      { req: 'نقشه راه سه و شش ماهه، گلوگاه‌ها و ریسک‌ها', where: 'پرونده ← نقشه راه، ریسک و سنجه‌ها', status: 'done' },
      { req: 'یکپارچه‌سازی حداقل ۱۰ سناریوی تجاری بدون خطا', where: 'SC-01 تا SC-11', status: 'done' },
      { req: 'داده پایه غنی و تفکیک نقش‌های کاربری', where: 'داده پایه + سه نقش فروشنده، خریدار و مدیر', status: 'done' },
      { req: 'مشخصات حساب‌های آزمایشی در README', where: 'ریشه مخزن ← README.md', status: 'done' },
      { req: 'مزیت‌بخش: داشبورد سنجه‌ها و گزارش تطبیقی فرضیه‌ها', where: 'پرونده ← نقشه راه، ریسک و سنجه‌ها', status: 'done' },
    ],
  },
  {
    group: 'الزامات مهندسی و مستندسازی',
    items: [
      { req: 'README.md با پشته فناوری، راه‌اندازی محلی، حساب‌های آزمایشی و راهنمای آزمون', where: 'ریشه مخزن', status: 'done' },
      { req: 'AI_DISCLOSURE.md منطبق بر الگو', where: 'ریشه مخزن', status: 'done' },
      { req: 'پوشه docs/ با SRS، ADR، مدل داده و نتیجه آزمون', where: 'docs/', status: 'done' },
      { req: 'تاریخچه کامیت منظم، تگ فازها و خط لوله استقرار خودکار', where: 'گیت‌هاب + GitHub Actions', status: 'done' },
    ],
  },
];

const STATUS_BADGE = {
  done: { tone: 'ok' as const, label: 'انجام‌شده' },
  partial: { tone: 'warn' as const, label: 'انجام‌شده با قید' },
  pending: { tone: 'neutral' as const, label: 'در اختیار دانشجو' },
};

const RESULT_BADGE: Record<TestCase['result'], { tone: 'ok' | 'danger' | 'neutral'; label: string }> = {
  pass: { tone: 'ok', label: 'موفق' },
  fail: { tone: 'danger', label: 'ناموفق' },
  'not-run': { tone: 'neutral', label: 'اجرا نشده' },
};

export const Report = ({ embedded = false }: { embedded?: boolean } = {}) => {
  const [openScenario, setOpenScenario] = useState<string>('SC-01');
  const [tab, setTab] = useState<'scenarios' | 'data' | 'tests' | 'checklist'>('scenarios');

  const TABS = [
    { key: 'scenarios', label: `شناسنامه سناریوها (${faNum(SCENARIOS.length)})` },
    { key: 'data', label: `مدل داده (${faNum(ENTITIES.length)} موجودیت)` },
    { key: 'tests', label: `موارد آزمون (${faNum(TEST_CASES.length)})` },
    { key: 'checklist', label: 'چک‌لیست انطباق چهار فاز' },
  ] as const;

  const Shell = embedded ? 'div' : 'main';

  return (
    <Shell className={embedded ? 'flex flex-col' : 'mx-auto max-w-[1180px] px-4 py-10'}>
      <Reveal>
        <span className="label-eyebrow">گزارش محصول</span>
        <h1 className="mt-2 font-display text-[34px] font-bold leading-tight text-ink">
          سناریوها، مدل داده و نتیجه آزمون‌ها
        </h1>
        <p className="mt-3 max-w-reading text-[14px] leading-8 text-body">
          این صفحه، پیوند میان تحلیل کسب‌وکار و کد را مستند می‌کند: هر سناریو با معیار پذیرش
          Given-When-Then، مرجع خود در سورس‌کد و مسیر آزمون در سامانه آمده است.
        </p>
        <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-muted">
          <span>
            دانشجو: <span className="font-medium text-ink">{STUDENT.name}</span>
          </span>
          <span aria-hidden>·</span>
          <span className="num">شماره دانشجویی: {STUDENT.id}</span>
          <span aria-hidden>·</span>
          <span>{STUDENT.phase}</span>
        </p>
      </Reveal>

      {/* خلاصه آزمون */}
      <Reveal>
        <div className="mt-7 grid gap-5 rounded-card border border-line bg-surface p-5 sm:grid-cols-2 lg:grid-cols-4">
          <Stat label="سناریوی پیاده‌شده" value={faNum(SCENARIOS.length)} tone="pine" />
          <Stat label="مورد آزمون" value={faNum(TEST_CASES.length)} />
          <Stat
            label="آزمون خودکار موفق"
            value={faNum(TEST_CASES.filter((t) => t.method === 'automated' && t.result === 'pass').length)}
            tone="ok"
            sub={TEST_SUMMARY.command}
          />
          <Stat label="موجودیت مدل داده" value={faNum(ENTITIES.length)} />
        </div>
      </Reveal>

      {/* زبانه‌ها */}
      <div className="mt-6 flex flex-wrap gap-2 border-b border-line pb-3">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={cx(
              'rounded-lg px-3.5 py-1.5 text-[12.5px] font-medium transition-colors',
              tab === t.key ? 'bg-pine-900 text-on-brand' : 'border border-line bg-surface text-body hover:bg-raised',
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* سناریوها */}
      {tab === 'scenarios' && (
        <div className="mt-6 flex flex-col gap-3">
          {SCENARIOS.map((s) => {
            const open = openScenario === s.id;
            return (
              <article
                key={s.id}
                className={cx('rounded-card border bg-surface', open ? 'border-pine-700/45' : 'border-line')}
              >
                <button
                  type="button"
                  onClick={() => setOpenScenario(open ? '' : s.id)}
                  aria-expanded={open}
                  className="flex w-full flex-wrap items-center gap-3 px-4 py-3.5 text-start"
                >
                  <span className="num rounded bg-pine-900 px-2 py-0.5 text-[11.5px] font-bold text-on-brand">
                    {s.id}
                  </span>
                  <span className="text-[14.5px] font-semibold text-ink">{s.title}</span>
                  <Badge tone="outline">{s.role}</Badge>
                  {s.isBaseline && <Badge tone="clay">سناریوی پایه</Badge>}
                  <span aria-hidden className="ms-auto text-[16px] text-muted">
                    {open ? '−' : '+'}
                  </span>
                </button>

                {open && (
                  <div className="border-t border-line px-4 py-4">
                    <div className="grid gap-5 lg:grid-cols-2">
                      <div className="flex flex-col gap-4">
                        <div>
                          <p className="label-eyebrow mb-1.5">هدف و ارزش تجاری</p>
                          <p className="text-[13px] leading-8 text-body">{s.businessValue}</p>
                        </div>
                        <div>
                          <p className="label-eyebrow mb-1.5">پیش‌شرط‌ها</p>
                          <ul className="flex flex-col gap-1">
                            {s.preconditions.map((p, i) => (
                              <li key={i} className="text-[12.5px] leading-7 text-body">
                                — {p}
                              </li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <p className="label-eyebrow mb-1.5">مسیر اصلی اقدام</p>
                          <ol className="flex flex-col gap-1.5">
                            {s.mainFlow.map((f, i) => (
                              <li key={i} className="flex gap-2 text-[12.5px] leading-7 text-body">
                                <span className="num shrink-0 font-semibold text-pine-700">
                                  {faNum(i + 1)}.
                                </span>
                                {f}
                              </li>
                            ))}
                          </ol>
                        </div>
                      </div>

                      <div className="flex flex-col gap-4">
                        <div className="rounded-lg border border-warn/35 bg-[color-mix(in_srgb,var(--warn)_7%,transparent)] p-3.5">
                          <p className="label-eyebrow mb-1.5">مدیریت خطاهای مرزی</p>
                          <ul className="flex flex-col gap-1.5">
                            {s.edgeCases.map((e, i) => (
                              <li key={i} className="text-[12px] leading-7 text-body">
                                — {e}
                              </li>
                            ))}
                          </ul>
                        </div>
                        <div className="rounded-lg border border-ok/35 bg-[color-mix(in_srgb,var(--ok)_6%,transparent)] p-3.5">
                          <p className="label-eyebrow mb-2">معیار پذیرش آزمون</p>
                          <dl className="flex flex-col gap-2 text-[12.5px] leading-7">
                            <div>
                              <dt className="font-semibold text-ink">Given (فرض اولیه)</dt>
                              <dd className="text-body">{s.acceptance.given}</dd>
                            </div>
                            <div>
                              <dt className="font-semibold text-ink">When (اقدام)</dt>
                              <dd className="text-body">{s.acceptance.when}</dd>
                            </div>
                            <div>
                              <dt className="font-semibold text-ink">Then (نتیجه)</dt>
                              <dd className="text-body">{s.acceptance.then}</dd>
                            </div>
                          </dl>
                        </div>
                        <div className="rounded-lg border border-line bg-raised p-3.5">
                          <p className="label-eyebrow mb-1.5">مرجع در سورس‌کد</p>
                          <p dir="ltr" className="text-[11.5px] leading-6 text-body">
                            {s.sourceRef}
                          </p>
                          <p className="label-eyebrow mb-1.5 mt-3">مسیر آزمون در سامانه</p>
                          <p className="text-[12px] leading-6 text-pine-700">{s.testPath}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </article>
            );
          })}

          <div className="mt-2">
            <Note kind="honest" title="مرز دامنه سناریوها">
              سناریوی پایه سامانه SC-01 است و SC-02 تا SC-07 زنجیره معامله را از ثبت شناسنامه فنی
              تا تسویه می‌بندند. SC-08 تا SC-11 روی همان زنجیره سوار شده‌اند و مسیر موازی نساخته‌اند؛
              برای نمونه، پذیرش پیشنهاد تأمین در SC-10 دوباره به همان چرخه درخواست و سفارش می‌رسد.
              آنچه عامدانه ساخته نشده، در پایان همین صفحه فهرست شده است.
            </Note>
          </div>
        </div>
      )}

      {/* مدل داده */}
      {tab === 'data' && (
        <div className="mt-6 flex flex-col gap-5">
          <div className="thin-scroll overflow-x-auto rounded-card border border-line bg-surface">
            <table className="w-full min-w-[840px] text-[12.5px]">
              <caption className="sr-only">موجودیت‌های مدل داده تارنو</caption>
              <thead>
                <tr className="border-b border-line bg-raised text-muted">
                  <th scope="col" className="p-3 text-start font-medium">موجودیت</th>
                  <th scope="col" className="p-3 text-start font-medium">نقش</th>
                  <th scope="col" className="p-3 text-start font-medium">فیلدهای کلیدی</th>
                  <th scope="col" className="p-3 text-start font-medium">روابط</th>
                </tr>
              </thead>
              <tbody>
                {ENTITIES.map((e) => (
                  <tr key={e.name} className="border-b border-line last:border-0">
                    <td className="p-3 font-semibold text-ink" dir="ltr">
                      {e.name}
                    </td>
                    <td className="p-3 text-body">{e.purpose}</td>
                    <td className="p-3" dir="ltr">
                      <span className="text-[11px] text-muted">{e.keyFields.join(', ')}</span>
                    </td>
                    <td className="p-3 text-[11.5px] leading-6 text-muted">{e.relations}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <div className="rounded-card border border-line bg-surface p-5">
              <h3 className="mb-3 text-[15px] font-bold text-ink">ناوردای یکپارچگی موجودی</h3>
              <p className="num rounded-lg border border-pine-700/30 bg-pine-100 p-3 text-center text-[13px] font-bold text-pine-900">
                totalQuantity = availableQuantity + reservedQuantity + soldQuantity
              </p>
              <ul className="mt-3 flex flex-col gap-2 text-[12.5px] leading-7 text-body">
                <li>
                  — همه تغییرات موجودی تنها از سه تابع <span dir="ltr">reserve</span>،{' '}
                  <span dir="ltr">release</span> و <span dir="ltr">commit</span> عبور می‌کنند.
                </li>
                <li>— هر تابع پیش از اعمال تغییر، کفایت موجودی را بررسی و در صورت کمبود، خطای تجاری برمی‌گرداند.</li>
                <li>— پس از هر تغییر، ناوردا دوباره سنجیده می‌شود و در صورت نقض، تراکنش اعمال نمی‌شود.</li>
                <li>— هر تغییر یک رکورد حسابرسی با عکس لحظه‌ای دفتر موجودی ثبت می‌کند.</li>
              </ul>
            </div>

            <div className="rounded-card border border-line bg-surface p-5">
              <h3 className="mb-3 text-[15px] font-bold text-ink">لایه‌بندی معماری</h3>
              <ol className="flex flex-col gap-2.5 text-[12.5px] leading-7">
                {[
                  { layer: 'lib/domain', desc: 'تایپ‌ها، اعتبارسنجی، ماشین وضعیت، موتور موجودی و سرویس‌ها — بدون هیچ وابستگی به React' },
                  { layer: 'lib/store', desc: 'درایور LocalStorage، داده پایه و مخزن وضعیت React' },
                  { layer: 'lib/content', desc: 'محتوای پرونده تحلیلی به صورت داده ساختاریافته' },
                  { layer: 'components + pages', desc: 'فقط نمایش و تعامل؛ هیچ قاعده کسب‌وکاری در این لایه نیست' },
                ].map((l) => (
                  <li key={l.layer} className="flex gap-3">
                    <span dir="ltr" className="shrink-0 rounded bg-raised px-2 py-0.5 text-[11px] font-medium text-pine-700">
                      {l.layer}
                    </span>
                    <span className="text-body">{l.desc}</span>
                  </li>
                ))}
              </ol>
              <p className="mt-3 border-t border-line pt-3 text-[11.5px] leading-6 text-muted">
                نتیجه این تفکیک: لایه دامنه بدون مرورگر و بدون React قابل آزمون است (همان کاری که
                فرمان <span dir="ltr" className="num">npm run test:domain</span> انجام می‌دهد).
              </p>
            </div>
          </div>
        </div>
      )}

      {/* آزمون‌ها */}
      {tab === 'tests' && (
        <div className="mt-6 flex flex-col gap-4">
          <Note kind="honest" title="قاعده ثبت نتیجه آزمون">
            {TEST_SUMMARY.note} هیچ موردی بدون اجرا «موفق» علامت نخورده است.
          </Note>

          <div className="thin-scroll overflow-x-auto rounded-card border border-line bg-surface">
            <table className="w-full min-w-[920px] text-[12.5px]">
              <caption className="sr-only">موارد آزمون و نتیجه اجرای آن‌ها</caption>
              <thead>
                <tr className="border-b border-line bg-raised text-muted">
                  <th scope="col" className="p-3 text-start font-medium">کد</th>
                  <th scope="col" className="p-3 text-start font-medium">سناریو</th>
                  <th scope="col" className="p-3 text-start font-medium">عنوان</th>
                  <th scope="col" className="p-3 text-start font-medium">نتیجه مورد انتظار</th>
                  <th scope="col" className="p-3 text-start font-medium">روش</th>
                  <th scope="col" className="p-3 text-start font-medium">نتیجه</th>
                </tr>
              </thead>
              <tbody>
                {TEST_CASES.map((t) => (
                  <tr key={t.id} className="border-b border-line last:border-0">
                    <td className="num p-3 font-medium text-ink">{t.id}</td>
                    <td className="num p-3 text-muted">{t.scenario}</td>
                    <td className="p-3 text-ink">
                      {t.title}
                      <span className="mt-0.5 block text-[11px] leading-6 text-muted">{t.steps}</span>
                    </td>
                    <td className="p-3 text-[11.5px] leading-6 text-body">{t.expected}</td>
                    <td className="p-3">
                      <Badge tone={t.method === 'automated' ? 'pine' : 'outline'}>
                        {t.method === 'automated' ? 'خودکار' : 'دستی'}
                      </Badge>
                    </td>
                    <td className="p-3">
                      <Badge tone={RESULT_BADGE[t.result].tone}>{RESULT_BADGE[t.result].label}</Badge>
                      {t.note && <span className="mt-1 block text-[10.5px] text-muted">{t.note}</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* چک‌لیست */}
      {tab === 'checklist' && (
        <div className="mt-6 flex flex-col gap-5">
          {CHECKLIST.map((g) => (
            <div key={g.group} className="rounded-card border border-line bg-surface p-5">
              <h3 className="mb-4 text-[15px] font-bold text-ink">{g.group}</h3>
              <ul className="flex flex-col divide-y divide-line">
                {g.items.map((it) => (
                  <li key={it.req} className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0">
                    <span className="min-w-[240px] flex-1 text-[13px] leading-7 text-body">{it.req}</span>
                    <span className="text-[12px] text-pine-700">{it.where}</span>
                    <Badge tone={STATUS_BADGE[it.status as keyof typeof STATUS_BADGE].tone}>
                      {STATUS_BADGE[it.status as keyof typeof STATUS_BADGE].label}
                    </Badge>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          <div className="rounded-card border border-line bg-surface p-5">
            <h3 className="mb-3 text-[15px] font-bold text-ink">قیدهای اعلام‌شده</h3>
            <ul className="flex flex-col gap-2.5 text-[12.5px] leading-7 text-body">
              <li>
                — <strong className="text-ink">گزارش اعتبارسنجی:</strong> چارچوب، پروتکل، پرسش‌نامه و
                ابزار زنده ثبت پاسخ‌ها آماده است، اما مصاحبه میدانی هنوز اجرا نشده؛ بنابراین
                «انجام‌شده با قید» علامت خورده است.
              </li>
              <li>
                — <strong className="text-ink">آزمون دستی:</strong> ۲ مورد از ۳۹ مورد آزمون (چیدمان
                در عرض موبایل و ترتیب فوکوس صفحه‌کلید) به موتور چیدمان مرورگر واقعی نیاز دارند و با
                jsdom قابل سنجش نیستند؛ بنابراین با برچسب «اجرا نشده» ثبت شده‌اند و موفق علامت
                نخورده‌اند.
              </li>
            </ul>
          </div>

          <div className="rounded-card border border-dashed border-line-strong bg-surface p-5">
            <h3 className="mb-3 text-[15px] font-bold text-ink">خارج از دامنه این نسخه</h3>
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {OUT_OF_SCOPE.map((o) => (
                <div key={o.title} className="rounded-lg border border-line bg-raised p-3">
                  <p className="text-[12.5px] font-semibold text-ink">{o.title}</p>
                  <p className="mt-0.5 text-[11px] leading-6 text-muted">{o.reason}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="mt-8 flex flex-wrap gap-3">
        <Link to="/dossier">
          <Button variant="secondary">بازگشت به پرونده کسب‌وکار</Button>
        </Link>
        <Link to="/mvp">
          <Button>اجرای سناریوها در محصول</Button>
        </Link>
      </div>
    </Shell>
  );
};
