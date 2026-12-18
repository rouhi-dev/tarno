/** لوح نقشه راه، گلوگاه‌ها، ریسک‌ها و داشبورد سنجه‌های عملکرد. */

import { useMemo, useState } from 'react';
import {
  BOTTLENECKS,
  HORIZON_LABEL,
  LEVEL_LABEL,
  RISKS,
  ROADMAP_GOALS,
  type Horizon,
} from '../../lib/content/retrospective';
import {
  METRICS_NOTE,
  UNIT_DEFAULTS,
  UNIT_PARAMS,
  computeUnitEconomics,
  liveMetrics,
  type UnitEconomicsInputs,
} from '../../lib/content/metrics';
import { useStore } from '../../lib/store/StoreProvider';
import { SectionShell } from '../layout/SectionShell';
import { Badge, Note, cx } from '../ui/primitives';
import { Reveal, RevealGroup, RevealItem } from '../ui/motion';
import { faNum, toman, tomanShort } from '../../lib/format';

const HORIZONS: Horizon[] = ['now', 'm3', 'm6'];

const LEVEL_TONE = { high: 'danger', medium: 'warn', low: 'outline' } as const;

/** داشبورد: سنجه‌های زنده سامانه + اقتصاد واحد مدل‌شده */
const MetricsDashboard = () => {
  const { db } = useStore();
  const live = useMemo(() => liveMetrics(db), [db]);
  const [inputs, setInputs] = useState<UnitEconomicsInputs>(UNIT_DEFAULTS);
  const unit = useMemo(() => computeUnitEconomics(inputs), [inputs]);

  const pct = (v: number) => `${faNum(v * 100, 1)}٪`;

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
      {/* لایه ۱ — سنجه‌های زنده */}
      <div className="flex flex-col gap-3">
        <div className="rounded-card border border-pine-700/30 bg-surface p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <p className="label-eyebrow">سنجه‌های زنده سامانه</p>
            <Badge tone="ok">از پایگاه داده واقعی</Badge>
          </div>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            {[
              { label: 'آگهی فعال', value: faNum(live.activeListings) },
              { label: 'درخواست خرید', value: faNum(live.requests) },
              { label: 'سفارش', value: faNum(live.orders) },
              { label: 'سفارش پرداخت‌شده', value: faNum(live.paidOrders) },
              { label: 'سفارش تحویل‌شده', value: faNum(live.deliveredOrders) },
              { label: 'امتیاز ثبت‌شده', value: faNum(live.ratingCount) },
            ].map((k) => (
              <div key={k.label} className="flex flex-col gap-1 border-s-2 border-line ps-3">
                <span className="num text-[20px] font-bold leading-7 text-ink">{k.value}</span>
                <span className="text-[11px] leading-5 text-muted">{k.label}</span>
              </div>
            ))}
          </div>

          <div className="mt-4 flex flex-col gap-2 border-t border-line pt-3">
            {[
              { label: 'نرخ تبدیل درخواست به سفارش', value: live.requestToOrder },
              { label: 'نرخ تبدیل سفارش به پرداخت', value: live.orderToPaid },
              { label: 'نرخ تکمیل چرخه تا تحویل', value: live.paidToDelivered },
              { label: 'سهم فروش‌رفته از کل موجودی', value: live.sellThrough },
            ].map((row) => (
              <div key={row.label}>
                <div className="mb-1 flex items-baseline justify-between gap-2 text-[12px]">
                  <span className="text-body">{row.label}</span>
                  <span className="num text-ink">{pct(row.value)}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-raised">
                  <div
                    className="h-full rounded-full bg-pine-700"
                    style={{ width: `${Math.min(100, row.value * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <dl className="mt-4 grid gap-2 border-t border-line pt-3 text-[12px] sm:grid-cols-2">
            {[
              ['ارزش معاملات (GMV)', tomanShort(live.gmv)],
              ['کارمزد محاسبه‌شده', tomanShort(live.commission)],
              ['میانگین ارزش سفارش', tomanShort(live.avgOrderValue)],
              ['میانگین امتیاز معامله', live.ratingCount ? faNum(live.avgRating, 1) : '—'],
            ].map(([k, v]) => (
              <div key={k} className="flex items-baseline justify-between gap-2">
                <dt className="text-muted">{k}</dt>
                <dd className="num text-ink">{v}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 border-t border-line pt-2 text-[11px] leading-6 text-muted">
            این اعداد با اجرای سناریوها در محیط محصول تغییر می‌کنند؛ داده بازار نیستند.
          </p>
        </div>
      </div>

      {/* لایه ۲ — اقتصاد واحد مدل‌شده */}
      <div className="flex flex-col gap-3">
        <div className="rounded-card border border-line bg-surface p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <p className="label-eyebrow">اقتصاد واحد — مدل پارامتری</p>
            <Badge tone="warn">مدل، نه اندازه‌گیری</Badge>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {UNIT_PARAMS.map((p) => {
              const raw = inputs[p.id];
              const shown = p.percent ? Math.round(raw * 100) : raw;
              return (
                <label key={p.id} className="flex flex-col gap-1">
                  <span className="flex items-baseline justify-between gap-2 text-[11.5px] text-body">
                    <span>{p.label}</span>
                    <strong className="num text-[12px] text-ink">
                      {faNum(shown, p.decimals ?? 0)} {p.unit}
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
                </label>
              );
            })}
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3 border-t border-line pt-4 sm:grid-cols-3">
            {[
              { label: 'CAC — هزینه جذب', value: tomanShort(unit.cac) },
              { label: 'LTV — ارزش طول عمر', value: tomanShort(unit.ltv) },
              {
                label: 'نسبت LTV به CAC',
                value: faNum(unit.ltvToCac, 1),
                tone: unit.ltvToCac >= 3 ? 'ok' : 'danger',
              },
              {
                label: 'Churn — ریزش ماهانه',
                value: `${faNum(inputs.monthlyChurn * 100)}٪`,
              },
              {
                label: 'Stickiness — چسبندگی',
                value: `${faNum(inputs.stickiness * 100)}٪`,
              },
              {
                label: 'بازگشت هزینه جذب',
                value: Number.isFinite(unit.paybackMonths)
                  ? `${faNum(unit.paybackMonths, 1)} ماه`
                  : '—',
                tone: unit.paybackMonths <= 12 ? 'ok' : 'danger',
              },
            ].map((k) => (
              <div key={k.label} className="flex flex-col gap-1 border-s-2 border-line ps-3">
                <span
                  className={cx(
                    'num text-[17px] font-bold leading-7',
                    k.tone === 'ok' ? 'text-ok' : k.tone === 'danger' ? 'text-danger' : 'text-ink',
                  )}
                >
                  {k.value}
                </span>
                <span className="text-[11px] leading-5 text-muted">{k.label}</span>
              </div>
            ))}
          </div>

          <div
            className={cx(
              'mt-4 rounded-lg border p-3 text-[12.5px] leading-7',
              unit.healthy
                ? 'border-ok/35 bg-[color-mix(in_srgb,var(--ok)_7%,transparent)]'
                : 'border-danger/35 bg-clay-100',
            )}
          >
            {unit.healthy ? (
              <p className="text-body">
                با این پارامترها، اقتصاد واحد سالم است: هر معامله{' '}
                <span className="num text-ink">{toman(unit.contributionPerDeal)}</span> حاشیه دارد و
                هزینه جذب در{' '}
                <span className="num text-ink">{faNum(unit.paybackMonths, 1)}</span> ماه برمی‌گردد.
              </p>
            ) : (
              <p className="text-body">
                با این پارامترها اقتصاد واحد سالم نیست (نسبت LTV به CAC زیر ۳ یا بازگشت هزینه بالای
                ۱۲ ماه). معمولاً یکی از دو عامل مسئول است: ریزش بالا یا هزینه جذب سنگین.
              </p>
            )}
          </div>
        </div>

        <Note kind="honest" title="مرز این داشبورد">
          {METRICS_NOTE}
        </Note>
      </div>
    </div>
  );
};

export const OutlookSection = ({ index }: { index: number }) => (
  <SectionShell
    id="outlook"
    index={index}
    eyebrow="ارزیابی و تحویل"
    title="نقشه راه، گلوگاه‌ها، ریسک‌ها و سنجه‌های عملکرد"
    lead="آنچه ساخته شده، نقطه شروع است. این لوح سه چیز را روشن می‌کند: در سه و شش ماه آینده چه باید ساخته شود، این معماری در چه نقطه‌ای کم می‌آورد، و کدام ریسک‌های کسب‌وکار باید پاییده شوند."
  >
    {/* نقشه راه */}
    <div className="grid gap-4 lg:grid-cols-3">
      {HORIZONS.map((h, hi) => (
        <Reveal key={h} delay={hi * 0.08}>
          <div className="flex h-full flex-col gap-3">
            <div className="flex items-center gap-2">
              <span
                aria-hidden
                className={cx(
                  'h-2.5 w-2.5 rounded-full',
                  hi === 0 ? 'bg-ok' : hi === 1 ? 'bg-pine-700' : 'bg-line-strong',
                )}
              />
              <p className="text-[13px] font-semibold text-ink">{HORIZON_LABEL[h]}</p>
            </div>
            <div className="flex flex-1 flex-col gap-2.5 border-s-2 border-line ps-3">
              {ROADMAP_GOALS.filter((g) => g.horizon === h).map((g) => (
                <article key={g.id} className="rounded-card border border-line bg-surface p-4">
                  <p className="text-[13px] font-semibold leading-7 text-ink">{g.title}</p>
                  <p className="mt-1 text-[12px] leading-7 text-body">{g.detail}</p>
                  <p className="mt-2 border-t border-line pt-2 text-[11.5px] leading-6 text-muted">
                    سنجه تحقق: {g.successMetric}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </Reveal>
      ))}
    </div>

    {/* گلوگاه‌ها */}
    <Reveal>
      <h3 className="mb-2 mt-12 font-display text-[23px] font-bold text-ink">
        گلوگاه‌های فنی و عملیاتی در مقیاس بالاتر
      </h3>
      <p className="mb-5 max-w-reading text-[13px] leading-8 text-body">
        معماری فعلی برای دامنه این نسخه انتخاب شده و نه برای مقیاس بالا. برای هر گلوگاه، آستانه
        فعال شدن و راه عبور از آن ثبت شده است.
      </p>
    </Reveal>

    <RevealGroup className="grid gap-3 md:grid-cols-2">
      {BOTTLENECKS.map((b) => (
        <RevealItem key={b.id} className="h-full">
          <article className="flex h-full flex-col gap-2 rounded-card border border-line bg-surface p-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="outline">{b.area}</Badge>
              <h4 className="text-[13.5px] font-semibold text-ink">{b.title}</h4>
            </div>
            <p className="text-[12.5px] leading-7 text-body">{b.description}</p>
            <p className="text-[12px] leading-7 text-warn">آستانه فعال شدن: {b.threshold}</p>
            <p className="mt-auto border-t border-line pt-2 text-[11.5px] leading-6 text-muted">
              راه عبور: {b.mitigation}
            </p>
          </article>
        </RevealItem>
      ))}
    </RevealGroup>

    {/* ریسک‌ها */}
    <Reveal>
      <h3 className="mb-2 mt-12 font-display text-[23px] font-bold text-ink">
        ریسک‌های عملیاتی کسب‌وکار
      </h3>
      <p className="mb-5 max-w-reading text-[13px] leading-8 text-body">
        برای هر ریسک، احتمال، شدت اثر، پاسخ پیش‌بینی‌شده و مهم‌تر از همه «نشانه زودهنگام» ثبت شده
        است: چیزی که اگر پاییده شود، پیش از دیر شدن هشدار می‌دهد.
      </p>
      <div className="overflow-x-auto thin-scroll">
        <table className="w-full min-w-[800px] border-collapse">
          <thead>
            <tr className="border-b border-line-strong">
              <th className="px-3 py-2.5 text-start text-[12px] font-semibold text-muted">ریسک</th>
              <th className="px-3 py-2.5 text-start text-[12px] font-semibold text-muted">احتمال</th>
              <th className="px-3 py-2.5 text-start text-[12px] font-semibold text-muted">شدت اثر</th>
              <th className="px-3 py-2.5 text-start text-[12px] font-semibold text-muted">پاسخ</th>
              <th className="px-3 py-2.5 text-start text-[12px] font-semibold text-muted">
                نشانه زودهنگام
              </th>
            </tr>
          </thead>
          <tbody>
            {RISKS.map((r) => (
              <tr key={r.id} className="border-b border-line align-top">
                <td className="px-3 py-3">
                  <p className="text-[12.5px] font-medium leading-7 text-ink">{r.title}</p>
                  <p className="mt-0.5 text-[11.5px] leading-6 text-muted">{r.description}</p>
                </td>
                <td className="px-3 py-3">
                  <Badge tone={LEVEL_TONE[r.likelihood]}>{LEVEL_LABEL[r.likelihood]}</Badge>
                </td>
                <td className="px-3 py-3">
                  <Badge tone={LEVEL_TONE[r.impact]}>{LEVEL_LABEL[r.impact]}</Badge>
                </td>
                <td className="px-3 py-3 text-[12px] leading-7 text-body">{r.response}</td>
                <td className="px-3 py-3 text-[11.5px] leading-6 text-muted">{r.earlySignal}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Reveal>

    {/* داشبورد سنجه‌ها */}
    <Reveal>
      <h3 className="mb-2 mt-12 font-display text-[23px] font-bold text-ink">
        داشبورد سنجه‌های عملکرد
      </h3>
      <p className="mb-5 max-w-reading text-[13px] leading-8 text-body">
        سمت راست، سنجه‌هایی که همین حالا از پایگاه داده سامانه قابل محاسبه‌اند؛ سمت چپ، اقتصاد واحد
        که به داده چندماهه نیاز دارد و بنابراین مدل است.
      </p>
    </Reveal>

    <Reveal>
      <MetricsDashboard />
    </Reveal>
  </SectionShell>
);
