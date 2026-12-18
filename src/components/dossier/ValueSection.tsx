/** لوح ارزش پیشنهادی — فرمول استاندارد + ارزش کاربردی در برابر ارزش مبادله‌ای. */

import { useState } from 'react';
import {
  VALUE_CLAUSES,
  VALUE_EXCHANGE_NOTE,
  VALUE_FACETS,
  VALUE_ONE_LINER,
  type ValueFacet,
} from '../../lib/content/value';
import { SectionShell } from '../layout/SectionShell';
import { Badge, Note, cx } from '../ui/primitives';
import { Reveal, RevealGroup, RevealItem } from '../ui/motion';

const SIDE_LABEL: Record<ValueFacet['side'], string> = {
  seller: 'سمت عرضه — فروشنده',
  buyer: 'سمت تقاضا — خریدار',
};

/** گزاره ارزش: هر بند با قالب علمی خودش، و متن کامل در پایین. */
const ValueFormula = () => {
  const [open, setOpen] = useState<string | null>(VALUE_CLAUSES[0].key);
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <ul className="flex flex-col gap-2">
        {VALUE_CLAUSES.map((c) => {
          const active = open === c.key;
          return (
            <li key={c.key}>
              <button
                type="button"
                onClick={() => setOpen(active ? null : c.key)}
                aria-expanded={active}
                className={cx(
                  'w-full rounded-card border px-4 py-3 text-start transition-colors',
                  active
                    ? 'border-pine-700/35 bg-pine-100'
                    : 'border-line bg-surface hover:border-line-strong',
                )}
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[13px] font-semibold text-ink">{c.label}</span>
                  <span className="font-mono text-[11px] text-muted">{c.template}</span>
                </div>
                {active && (
                  <>
                    <p className="mt-2 text-[12.5px] leading-7 text-body">{c.content}</p>
                    {c.note && (
                      <p className="mt-1.5 border-t border-pine-700/20 pt-1.5 text-[11.5px] leading-6 text-muted">
                        {c.note}
                      </p>
                    )}
                  </>
                )}
              </button>
            </li>
          );
        })}
      </ul>

      <Reveal className="lg:sticky lg:top-24 lg:self-start">
        <div className="rounded-card border border-line bg-surface p-5 shadow-plate">
          <p className="label-eyebrow mb-3">گزاره ارزش، یک‌پارچه</p>
          <p className="text-[13.5px] leading-9 text-body">
            {VALUE_CLAUSES.map((c) => (
              <span
                key={c.key}
                className={cx(
                  'transition-colors',
                  open === c.key ? 'bg-pine-100 text-ink' : 'text-body',
                )}
              >
                {c.content}{' '}
              </span>
            ))}
          </p>
          <p className="mt-4 border-t border-line pt-3 font-display text-[19px] font-bold leading-9 text-pine-700">
            {VALUE_ONE_LINER}
          </p>
        </div>
      </Reveal>
    </div>
  );
};

export const ValueSection = ({ index }: { index: number }) => (
  <SectionShell
    id="value"
    index={index}
    eyebrow="ارزش و مدل کسب‌وکار"
    title="ارزش پیشنهادی: چه چیزی، برای که، و چرا این یکی"
    lead="گزاره ارزش تارنو در قالب استاندارد شش‌بندی تدوین شده است. سپس همان ارزش به دو لایه تفکیک می‌شود: ارزش کاربردی (مطلوبیتی که کاربر دریافت می‌کند) و ارزش مبادله‌ای (آنچه کاربر حاضر است در ازای آن بدهد) — تفکیکی که مستقیماً تعیین می‌کند کدام طرف بازار باید پول بدهد."
  >
    <ValueFormula />

    <Reveal>
      <h3 className="mb-2 mt-12 font-display text-[23px] font-bold text-ink">
        ارزش کاربردی در برابر ارزش مبادله‌ای
      </h3>
      <p className="mb-6 max-w-reading text-[13px] leading-8 text-body">
        ارزش کاربردی، منفعت عملیاتی کاربر است؛ ارزش مبادله‌ای، چیزی که کاربر در ازای آن می‌پردازد —
        پول، زمان یا پذیرش قاعده. این دو همیشه در یک طرف بازار جمع نمی‌شوند.
      </p>
    </Reveal>

    <RevealGroup className="grid gap-4 lg:grid-cols-2">
      {VALUE_FACETS.map((f) => (
        <RevealItem key={f.id} className="h-full">
          <article className="flex h-full flex-col gap-3 rounded-card border border-line bg-surface p-5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={f.side === 'seller' ? 'clay' : 'pine'}>{SIDE_LABEL[f.side]}</Badge>
              <Badge tone={f.evidence === 'observed' ? 'ok' : 'outline'}>
                {f.evidence === 'observed' ? 'مبتنی بر مشاهده میدانی' : 'فرضیه — در حال آزمون'}
              </Badge>
            </div>

            <div>
              <p className="label-eyebrow mb-1">ارزش کاربردی</p>
              <p className="text-[13px] leading-7 text-body">{f.useValue}</p>
              <p className="mt-1.5 text-[11.5px] leading-6 text-muted">
                سنجه تحقق: {f.useMeasure}
              </p>
            </div>

            <div className="mt-auto rounded-lg border border-line bg-raised p-3">
              <p className="label-eyebrow mb-1">ارزش مبادله‌ای</p>
              <p className="text-[12.5px] leading-7 text-body">{f.exchangeValue}</p>
              <p className="mt-2 border-t border-line pt-2 text-[12px] leading-7 text-body">
                <span className="font-medium text-ink">چرا می‌پردازد: </span>
                {f.willingness}
              </p>
            </div>
          </article>
        </RevealItem>
      ))}
    </RevealGroup>

    <Reveal>
      <div className="mt-6">
        <Note kind="honest" title="نتیجه تحلیل برای تصمیم قیمت‌گذاری">
          {VALUE_EXCHANGE_NOTE}
        </Note>
      </div>
    </Reveal>
  </SectionShell>
);
