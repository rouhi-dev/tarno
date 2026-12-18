/** لوح معماری درآمدی — جریان‌ها، کارمزد پلکانی و ماشین‌حساب صرفه فروشنده. */

import { useMemo, useState } from 'react';
import {
  COMMISSION_TIERS,
  REVENUE_ARCHITECTURE_NOTE,
  REVENUE_IMPLEMENTATION_NOTE,
  REVENUE_STREAMS,
  SELLER_CASE_DEFAULTS,
  SELLER_CASE_PARAMS,
  commissionFor,
  computeSellerCase,
  effectiveRate,
  type SellerCaseInputs,
} from '../../lib/content/economics';
import { SectionShell } from '../layout/SectionShell';
import { Badge, Note, cx } from '../ui/primitives';
import { Reveal, RevealGroup, RevealItem } from '../ui/motion';
import { faNum, toman, tomanShort } from '../../lib/format';

const ROLE_LABEL = {
  primary: 'جریان اصلی',
  secondary: 'جریان مکمل',
  rejected: 'بررسی و کنار گذاشته شد',
} as const;

/** نمودار نرخ مؤثر کارمزد روی دامنه ارزش سفارش */
const CommissionCurve = () => {
  const points = useMemo(() => {
    const xs: number[] = [];
    for (let v = 5_000_000; v <= 400_000_000; v += 5_000_000) xs.push(v);
    return xs.map((v) => ({ v, rate: effectiveRate(v) }));
  }, []);

  const W = 520;
  const H = 150;
  const maxV = 400_000_000;
  const x = (v: number) => (v / maxV) * W;
  const y = (r: number) => H - ((r - 0.025) / (0.055 - 0.025)) * H;
  const path = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${x(p.v).toFixed(1)} ${y(p.rate).toFixed(1)}`).join(' ');

  return (
    <figure className="rounded-card border border-line bg-surface p-5">
      <figcaption className="label-eyebrow mb-3">نرخ مؤثر کارمزد بر حسب ارزش سفارش</figcaption>
      <svg viewBox={`0 0 ${W} ${H + 26}`} className="w-full" role="img" aria-label="نمودار نرخ مؤثر کارمزد: با بزرگ‌تر شدن ارزش سفارش، نرخ مؤثر به تدریج از پنج درصد به سمت سه درصد کاهش می‌یابد.">
        {[0.03, 0.04, 0.05].map((r) => (
          <g key={r}>
            <line x1="0" y1={y(r)} x2={W} y2={y(r)} stroke="var(--grid)" strokeWidth="1" />
            <text x={W - 2} y={y(r) - 4} textAnchor="end" fontSize="10" fill="var(--text-muted)">
              {faNum(r * 100)}٪
            </text>
          </g>
        ))}
        {COMMISSION_TIERS.slice(0, -1).map((t) => (
          <line
            key={t.label}
            x1={x(t.upTo ?? 0)}
            y1="0"
            x2={x(t.upTo ?? 0)}
            y2={H}
            stroke="var(--line-strong)"
            strokeDasharray="3 3"
            strokeWidth="1"
          />
        ))}
        <path d={path} fill="none" stroke="var(--pine-700)" strokeWidth="2.2" strokeLinejoin="round" />
        {[50_000_000, 200_000_000].map((v) => (
          <text key={v} x={x(v)} y={H + 16} textAnchor="middle" fontSize="10" fill="var(--text-muted)">
            {tomanShort(v)}
          </text>
        ))}
      </svg>
      <p className="mt-2 text-[11.5px] leading-6 text-muted">
        کارمزد پله‌ای است و هر پله فقط روی سهم خودش از مبلغ اعمال می‌شود؛ به همین دلیل نرخ مؤثر
        پیوسته کاهش می‌یابد و در مرز پله‌ها پرش ندارد.
      </p>
    </figure>
  );
};

/** ماشین‌حساب: فروش یک‌جا با تخفیف در برابر فروش مرحله‌ای در تارنو */
const SellerCaseCalculator = () => {
  const [inputs, setInputs] = useState<SellerCaseInputs>(SELLER_CASE_DEFAULTS);
  const r = useMemo(() => computeSellerCase(inputs), [inputs]);
  const better = r.advantage > 0;
  const maxNet = Math.max(r.bulk.net, r.tarno.net, 1);

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
      <div className="rounded-card border border-line bg-surface p-5">
        <p className="label-eyebrow mb-3">پارامترهای موجودی شما</p>
        <div className="flex flex-col gap-4">
          {SELLER_CASE_PARAMS.map((p) => {
            const raw = inputs[p.id];
            const shown = p.percent ? Math.round(raw * 100) : raw;
            return (
              <label key={p.id} className="flex flex-col gap-1.5">
                <span className="flex items-baseline justify-between gap-2 text-[12.5px] text-body">
                  <span>{p.label}</span>
                  <strong className="num text-[13px] text-ink">
                    {faNum(shown)} {p.unit}
                  </strong>
                </span>
                <input
                  type="range"
                  min={p.min}
                  max={p.max}
                  step={p.step}
                  value={raw}
                  onChange={(e) =>
                    setInputs((prev) => ({ ...prev, [p.id]: Number(e.target.value) }))
                  }
                  className="accent-[var(--pine-700)]"
                  aria-label={p.label}
                />
                <span className="text-[11px] leading-5 text-muted">{p.basis}</span>
              </label>
            );
          })}
        </div>
        <button
          type="button"
          onClick={() => setInputs(SELLER_CASE_DEFAULTS)}
          className="mt-4 w-full rounded-lg border border-line-strong bg-raised px-3 py-1.5 text-[12.5px] text-body hover:bg-surface"
        >
          بازگرداندن مقادیر پیش‌فرض
        </button>
      </div>

      <div className="flex flex-col gap-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-card border border-clay-600/30 bg-clay-100 p-4">
            <p className="text-[12px] text-muted">مسیر الف — فروش یک‌جا با تخفیف</p>
            <p className="num mt-1 text-[22px] font-bold leading-8 text-clay-600">
              {tomanShort(r.bulk.net)}
            </p>
            <p className="text-[11.5px] leading-6 text-muted">
              تسویه فوری، بدون هزینه انبارداری و بدون باقی‌مانده.
            </p>
          </div>
          <div
            className={cx(
              'rounded-card border p-4',
              better ? 'border-ok/35 bg-[color-mix(in_srgb,var(--ok)_8%,transparent)]' : 'border-line bg-raised',
            )}
          >
            <p className="text-[12px] text-muted">مسیر ب — فروش مرحله‌ای در تارنو</p>
            <p className={cx('num mt-1 text-[22px] font-bold leading-8', better ? 'text-ok' : 'text-ink')}>
              {tomanShort(r.tarno.net)}
            </p>
            <p className="text-[11.5px] leading-6 text-muted">
              پس از کسر کارمزد، انبارداری و هزینه فرصت سرمایه.
            </p>
          </div>
        </div>

        {/* میله مقایسه */}
        <div className="rounded-card border border-line bg-surface p-5">
          <p className="label-eyebrow mb-3">عایدی خالص دو مسیر</p>
          {[
            { label: 'فروش یک‌جا', value: r.bulk.net, tone: 'bg-clay-600' },
            { label: 'فروش در تارنو', value: r.tarno.net, tone: better ? 'bg-ok' : 'bg-pine-700' },
          ].map((row) => (
            <div key={row.label} className="mb-3 last:mb-0">
              <div className="mb-1 flex items-baseline justify-between text-[12px]">
                <span className="text-body">{row.label}</span>
                <span className="num text-ink">{toman(row.value)}</span>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-raised">
                <div
                  className={cx('h-full rounded-full', row.tone)}
                  style={{ width: `${Math.max(2, (row.value / maxNet) * 100)}%` }}
                />
              </div>
            </div>
          ))}

          <dl className="mt-4 grid gap-x-6 gap-y-2 border-t border-line pt-3 text-[12px] sm:grid-cols-2">
            {[
              ['ارزش اسمی کل موجودی', toman(r.grossValue)],
              ['فروش‌رفته در تارنو', `${faNum(r.tarno.soldQuantity)} متر`],
              ['درآمد ناخالص تارنو', toman(r.tarno.revenue)],
              ['کارمزد تارنو', toman(r.tarno.commission)],
              ['هزینه انبارداری دوره', toman(r.tarno.holdingCost)],
              ['هزینه فرصت سرمایه', toman(r.tarno.capitalCost)],
              ['موجودی باقی‌مانده (دارایی)', toman(r.tarno.unsoldValue)],
              ['نرخ مؤثر کارمزد', `${faNum(effectiveRate(r.tarno.revenue) * 100, 2)}٪`],
            ].map(([k, v]) => (
              <div key={k} className="flex items-baseline justify-between gap-3 border-b border-line pb-1.5">
                <dt className="text-muted">{k}</dt>
                <dd className="num text-ink">{v}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div
          className={cx(
            'rounded-card border p-4 text-[13px] leading-8',
            better ? 'border-ok/35 bg-[color-mix(in_srgb,var(--ok)_6%,transparent)]' : 'border-warn/35 bg-[color-mix(in_srgb,var(--warn)_8%,transparent)]',
          )}
        >
          {better ? (
            <p className="text-body">
              با این پارامترها، فروش مرحله‌ای{' '}
              <strong className="num text-ink">{tomanShort(r.advantage)} تومان</strong> بیشتر عاید
              فروشنده می‌کند و موجودی نفروخته هم همچنان دارایی او می‌ماند. تا نرخ کارمزد{' '}
              <strong className="num text-ink">{faNum(r.breakEvenRate * 100, 1)}٪</strong> این برتری
              باقی است؛ کارمزد مؤثر تارنو در این سفارش{' '}
              <strong className="num text-ink">{faNum(effectiveRate(r.tarno.revenue) * 100, 2)}٪</strong>{' '}
              است.
            </p>
          ) : (
            <p className="text-body">
              با این پارامترها فروش یک‌جا به‌صرفه‌تر است (اختلاف{' '}
              <strong className="num text-ink">{tomanShort(Math.abs(r.advantage))} تومان</strong>).
              معمولاً یکی از سه عامل مسئول است: سهم فروش‌رفته پایین، افق زمانی طولانی یا هزینه فرصت
              سرمایه بالا. این حالت عامدانه در ماشین‌حساب قابل بازتولید است؛ تارنو برای همه
              موقعیت‌ها پاسخ بهینه نیست.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export const RevenueSection = ({ index }: { index: number }) => (
  <SectionShell
    id="revenue"
    index={index}
    tone="raised"
    eyebrow="ارزش و مدل کسب‌وکار"
    title="معماری جریان درآمدی"
    lead="تارنو تنها زمانی درآمد دارد که موجودی راکد فروشنده نقد شده باشد. این لوح جریان اصلی و دو جریان مکمل را با قیمت‌گذاری مشخص تعریف می‌کند، دلیل کنار گذاشتن یک الگوی رایج را می‌آورد، و با یک ماشین‌حساب نشان می‌دهد این کارمزد از دید فروشنده چه زمانی صرفه دارد و چه زمانی ندارد."
  >
    <RevealGroup className="grid gap-4 lg:grid-cols-2">
      {REVENUE_STREAMS.map((s) => (
        <RevealItem key={s.id} className="h-full">
          <article
            className={cx(
              'flex h-full flex-col gap-3 rounded-card border p-5',
              s.role === 'primary'
                ? 'border-pine-700/40 bg-surface shadow-plate'
                : s.role === 'rejected'
                  ? 'border-dashed border-line-strong bg-surface'
                  : 'border-line bg-surface',
            )}
          >
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-[15.5px] font-bold text-ink">{s.title}</h3>
              <Badge tone={s.role === 'primary' ? 'pine' : s.role === 'rejected' ? 'danger' : 'outline'}>
                {ROLE_LABEL[s.role]}
              </Badge>
              <Badge tone="neutral">{s.pattern}</Badge>
              <Badge tone="neutral">پرداخت‌کننده: {s.payer}</Badge>
            </div>
            <p className="text-[12.5px] leading-7 text-body">
              <span className="font-medium text-ink">قیمت‌گذاری: </span>
              {s.pricing}
            </p>
            <div className="rounded-lg border border-line bg-raised p-3">
              <p className="label-eyebrow mb-1">تناسب با رفتار بازار هدف</p>
              <p className="text-[12px] leading-7 text-body">{s.marketFit}</p>
            </div>
            <p className="mt-auto border-t border-line pt-2.5 text-[11.5px] leading-6 text-muted">
              ریسک: {s.risk}
            </p>
          </article>
        </RevealItem>
      ))}
    </RevealGroup>

    <Reveal>
      <div className="mt-5 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <div className="rounded-card border border-pine-700/25 bg-pine-100 p-5">
          <p className="label-eyebrow mb-2">منطق معماری</p>
          <p className="text-[13px] leading-8 text-body">{REVENUE_ARCHITECTURE_NOTE}</p>
          <div className="mt-4 border-t border-pine-700/20 pt-3">
            <p className="label-eyebrow mb-2">پله‌های کارمزد</p>
            <ul className="flex flex-col gap-1.5">
              {COMMISSION_TIERS.map((t) => (
                <li key={t.label} className="flex items-baseline justify-between gap-3 text-[12.5px]">
                  <span className="text-body">{t.label}</span>
                  <strong className="num text-ink">{faNum(t.rate * 100)}٪</strong>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-[11.5px] leading-6 text-muted">
              نمونه: سفارش {tomanShort(120_000_000)} تومانی ⇒ کارمزد{' '}
              <span className="num">{toman(commissionFor(120_000_000))}</span> (نرخ مؤثر{' '}
              <span className="num">{faNum(effectiveRate(120_000_000) * 100, 2)}٪</span>).
            </p>
          </div>
        </div>
        <CommissionCurve />
      </div>
    </Reveal>

    <Reveal>
      <h3 className="mb-2 mt-12 font-display text-[23px] font-bold text-ink">
        ماشین‌حساب صرفه اقتصادی فروشنده
      </h3>
      <p className="mb-5 max-w-reading text-[13px] leading-8 text-body">
        پرسش واقعی فروشنده این نیست که «کارمزد چند درصد است»، بلکه این است که «در برابر فروش یک‌جا
        با تخفیف، چه چیزی عایدم می‌شود». پارامترها را تغییر دهید؛ محاسبه زنده است و فرمول آن در
        <span className="font-mono" dir="ltr"> src/lib/content/economics.ts </span>
        قابل بازرسی است.
      </p>
    </Reveal>

    <Reveal>
      <SellerCaseCalculator />
    </Reveal>

    <Reveal>
      <div className="mt-6">
        <Note kind="honest" title="وضعیت پیاده‌سازی">
          {REVENUE_IMPLEMENTATION_NOTE}
        </Note>
      </div>
    </Reveal>
  </SectionShell>
);
