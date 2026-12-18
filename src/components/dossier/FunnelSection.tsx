/** لوح قیف بازاریابی — AIDA، شبیه‌ساز نرخ تبدیل و نمونه محتوای درون‌گرا. */

import { useMemo, useState } from 'react';
import {
  AIDA_LABEL,
  FUNNEL,
  FUNNEL_DEFAULTS,
  INBOUND_SAMPLE,
  simulateFunnel,
  type AidaStage,
  type FunnelSimInputs,
} from '../../lib/content/funnel';
import { commissionFor } from '../../lib/content/economics';
import { SectionShell } from '../layout/SectionShell';
import { Badge, Note, cx } from '../ui/primitives';
import { Reveal, RevealGroup, RevealItem } from '../ui/motion';
import { faNum, tomanShort } from '../../lib/format';

const STAGES: AidaStage[] = ['attention', 'interest', 'desire', 'action'];

const FunnelSimulator = () => {
  const [inputs, setInputs] = useState<FunnelSimInputs>(FUNNEL_DEFAULTS);
  const result = useMemo(() => simulateFunnel(inputs, commissionFor), [inputs]);
  const top = result.counts[0].count || 1;

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
      <div className="rounded-card border border-line bg-surface p-5">
        <p className="label-eyebrow mb-3">پارامترهای شبیه‌سازی</p>

        <label className="mb-4 flex flex-col gap-1.5">
          <span className="flex items-baseline justify-between text-[12.5px] text-body">
            <span>بازدیدکننده ماهانه</span>
            <strong className="num text-ink">{faNum(inputs.visitors)}</strong>
          </span>
          <input
            type="range"
            min={200}
            max={30_000}
            step={100}
            value={inputs.visitors}
            onChange={(e) => setInputs((p) => ({ ...p, visitors: Number(e.target.value) }))}
            className="accent-[var(--pine-700)]"
            aria-label="بازدیدکننده ماهانه"
          />
        </label>

        {STAGES.map((s) => (
          <label key={s} className="mb-4 flex flex-col gap-1.5">
            <span className="flex items-baseline justify-between gap-2 text-[12.5px] text-body">
              <span>نرخ عبور {AIDA_LABEL[s].split(' ')[0]}</span>
              <strong className="num text-ink">{faNum(Math.round(inputs.rates[s] * 100))}٪</strong>
            </span>
            <input
              type="range"
              min={1}
              max={100}
              step={1}
              value={Math.round(inputs.rates[s] * 100)}
              onChange={(e) =>
                setInputs((p) => ({ ...p, rates: { ...p.rates, [s]: Number(e.target.value) / 100 } }))
              }
              className="accent-[var(--pine-700)]"
              aria-label={`نرخ عبور مرحله ${AIDA_LABEL[s]}`}
            />
          </label>
        ))}

        <label className="flex flex-col gap-1.5">
          <span className="flex items-baseline justify-between gap-2 text-[12.5px] text-body">
            <span>میانگین ارزش سفارش</span>
            <strong className="num text-ink">{tomanShort(inputs.avgOrderValue)}</strong>
          </span>
          <input
            type="range"
            min={5_000_000}
            max={400_000_000}
            step={5_000_000}
            value={inputs.avgOrderValue}
            onChange={(e) => setInputs((p) => ({ ...p, avgOrderValue: Number(e.target.value) }))}
            className="accent-[var(--pine-700)]"
            aria-label="میانگین ارزش سفارش"
          />
        </label>

        <button
          type="button"
          onClick={() => setInputs(FUNNEL_DEFAULTS)}
          className="mt-4 w-full rounded-lg border border-line-strong bg-raised px-3 py-1.5 text-[12.5px] text-body hover:bg-surface"
        >
          بازگرداندن مقادیر پیش‌فرض
        </button>
      </div>

      <div className="flex flex-col gap-4">
        <div className="rounded-card border border-line bg-surface p-5">
          <p className="label-eyebrow mb-4">عبور کاربران از چهار مرحله</p>
          <div className="flex flex-col gap-2.5">
            {result.counts.map((c, i) => {
              const width = Math.max(6, (c.count / top) * 100);
              return (
                <div key={c.stage}>
                  <div className="mb-1 flex items-baseline justify-between gap-2 text-[12px]">
                    <span className="text-body">{c.label}</span>
                    <span className="num text-ink">
                      {faNum(c.count)} نفر · نرخ عبور {faNum(Math.round(c.rate * 100))}٪
                    </span>
                  </div>
                  <div
                    className={cx(
                      'h-7 rounded-md transition-all',
                      i === 0 ? 'bg-pine-700' : i === 1 ? 'bg-pine-500' : i === 2 ? 'bg-clay-600' : 'bg-ok',
                    )}
                    style={{ width: `${width}%` }}
                  />
                </div>
              );
            })}
            <div>
              <div className="mb-1 flex items-baseline justify-between gap-2 text-[12px]">
                <span className="font-medium text-ink">سفارش تسویه‌شده</span>
                <span className="num text-ink">{faNum(result.orders)}</span>
              </div>
              <div
                className="h-7 rounded-md border border-ok bg-[color-mix(in_srgb,var(--ok)_18%,transparent)]"
                style={{ width: `${Math.max(4, (result.orders / top) * 100)}%` }}
              />
            </div>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          {[
            { label: 'نرخ تبدیل کل', value: `${faNum(result.overallConversion * 100, 2)}٪` },
            { label: 'ارزش معاملات (GMV)', value: tomanShort(result.gmv) },
            { label: 'درآمد کارمزد', value: tomanShort(result.commission) },
          ].map((k) => (
            <div key={k.label} className="rounded-card border border-line bg-raised p-4">
              <p className="text-[11.5px] text-muted">{k.label}</p>
              <p className="num mt-1 text-[20px] font-bold leading-8 text-ink">{k.value}</p>
            </div>
          ))}
        </div>

        <Note kind="honest" title="مرز این شبیه‌سازی">
          نرخ‌های پیش‌فرض، فرض آغازین‌اند و از هیچ منبع آماری نقل نشده‌اند. ارزش این ابزار در
          حساسیت‌سنجی است: نشان می‌دهد کدام مرحله بیشترین اثر را بر خروجی دارد. با همین پیش‌فرض‌ها،
          یک واحد درصد بهبود در مرحله اشتیاق، بیش از ده واحد درصد بهبود در مرحله آگاهی اثر دارد؛ به
          همین دلیل تمرکز محصول روی کیفیت شناسنامه فنی است و نه روی تبلیغات بالای قیف.
        </Note>
      </div>
    </div>
  );
};

export const FunnelSection = ({ index }: { index: number }) => (
  <SectionShell
    id="funnel"
    index={index}
    eyebrow="بازار، اعتماد و کانال‌ها"
    title="قیف بازاریابی و فروش (AIDA)"
    lead="چهار مرحله آگاهی، علاقه، اشتیاق و اقدام، هر کدام با پرسش واقعی کاربر در آن لحظه و با کار مشخصی که سامانه برای پاسخ به آن انجام می‌دهد. سپس یک شبیه‌ساز نشان می‌دهد تغییر هر نرخ، چه اثری بر تعداد معامله و درآمد دارد."
  >
    <RevealGroup className="grid gap-4 md:grid-cols-2">
      {FUNNEL.map((f, i) => (
        <RevealItem key={f.stage} className="h-full">
          <article className="flex h-full flex-col gap-3 rounded-card border border-line bg-surface p-5">
            <div className="flex items-center gap-2.5">
              <span
                aria-hidden
                className="num flex h-7 w-7 items-center justify-center rounded-md border border-line-strong text-[12.5px] font-bold text-pine-700"
              >
                {faNum(i + 1)}
              </span>
              <h3 className="text-[15px] font-bold text-ink">{AIDA_LABEL[f.stage]}</h3>
            </div>
            <p className="text-[13px] font-medium leading-7 text-ink">{f.title}</p>
            <blockquote className="border-s-2 border-line ps-3 text-[12.5px] leading-7 text-muted">
              پرسش کاربر: «{f.userQuestion}»
            </blockquote>
            <p className="text-[12.5px] leading-7 text-body">{f.platformMove}</p>
            <div className="mt-auto flex flex-wrap gap-1.5 border-t border-line pt-2.5">
              {f.channels.map((c) => (
                <Badge key={c} tone="outline">
                  {c}
                </Badge>
              ))}
            </div>
            <p className="text-[11.5px] leading-6 text-muted">سنجه: {f.metric}</p>
          </article>
        </RevealItem>
      ))}
    </RevealGroup>

    <Reveal>
      <h3 className="mb-2 mt-12 font-display text-[23px] font-bold text-ink">
        شبیه‌ساز قیف: اثر هر نرخ بر خروجی
      </h3>
      <p className="mb-5 max-w-reading text-[13px] leading-8 text-body">
        نرخ‌ها را تغییر دهید؛ تعداد سفارش، ارزش معاملات و درآمد کارمزد بی‌درنگ بازمحاسبه می‌شود.
        کارمزد از همان تابع پلکانی لوح درآمد خوانده می‌شود، نه از یک درصد ثابت جداگانه.
      </p>
    </Reveal>

    <Reveal>
      <FunnelSimulator />
    </Reveal>

    {/* نمونه محتوای درون‌گرا */}
    <Reveal>
      <h3 className="mb-2 mt-12 font-display text-[23px] font-bold text-ink">
        نمونه محتوای درون‌گرا
      </h3>
      <p className="mb-5 max-w-reading text-[13px] leading-8 text-body">
        بازاریابی درون‌گرا یعنی مخاطب را با پاسخ به پرسش واقعی‌اش جذب کنیم، نه با وقفه در کار او.
        نمونه زیر برای بالای قیف و برای پرسونای خریدار نوشته شده است.
      </p>
      <article className="rounded-card border border-pine-700/25 bg-surface p-6">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="pine">مرحله {AIDA_LABEL[INBOUND_SAMPLE.stage]}</Badge>
          <Badge tone="outline">{INBOUND_SAMPLE.format}</Badge>
          <Badge tone="neutral">مخاطب: {INBOUND_SAMPLE.targetPersona}</Badge>
        </div>
        <h4 className="mt-3 font-display text-[24px] font-bold leading-10 text-ink">
          {INBOUND_SAMPLE.title}
        </h4>
        <p className="mt-1 text-[12px] text-muted">عبارت هدف: {INBOUND_SAMPLE.keyword}</p>

        <ol className="mt-4 flex flex-col gap-3">
          {INBOUND_SAMPLE.outline.map((o, i) => (
            <li key={o.heading} className="rounded-lg border border-line bg-raised p-4">
              <p className="text-[13.5px] font-semibold text-ink">
                <span className="num text-pine-700">{faNum(i + 1)}. </span>
                {o.heading}
              </p>
              <p className="mt-1 text-[12.5px] leading-7 text-body">{o.body}</p>
            </li>
          ))}
        </ol>

        <div className="mt-4 rounded-lg border border-pine-700/30 bg-pine-100 p-4">
          <p className="label-eyebrow mb-1">فراخوان اقدام پایان مقاله</p>
          <p className="text-[13px] leading-8 text-body">{INBOUND_SAMPLE.cta}</p>
        </div>

        <p className="mt-3 border-t border-line pt-3 text-[12px] leading-7 text-muted">
          {INBOUND_SAMPLE.whyInbound}
        </p>
      </article>
    </Reveal>
  </SectionShell>
);
