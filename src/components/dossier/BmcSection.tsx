/**
 * لوح بوم مدل کسب‌وکار — کامپوننت تعاملی ۹ بخشی.
 *
 * چیدمان روی دسکتاپ همان چیدمان استاندارد بوم است (شرکا و فعالیت‌ها و منابع در
 * سمت راست، ارزش در میانه، ارتباط و کانال و بخش مشتری در سمت چپ، و دو بلوک
 * مالی در ردیف پایین) و روی موبایل به یک ستون تا می‌خورد.
 */

import { useState } from 'react';
import {
  BMC,
  BMC_LEAD,
  BMC_ORDER,
  BMC_SIDE,
  BMC_SIDE_LABEL,
  type BmcKey,
} from '../../lib/content/bmc';
import { SectionShell } from '../layout/SectionShell';
import { Badge, Note, cx } from '../ui/primitives';
import { Reveal } from '../ui/motion';

/** جای هر بلوک در شبکه بوم روی دسکتاپ */
const GRID_AREA: Record<BmcKey, string> = {
  partners: 'lg:col-start-1 lg:row-start-1 lg:row-span-2',
  activities: 'lg:col-start-2 lg:row-start-1',
  resources: 'lg:col-start-2 lg:row-start-2',
  value: 'lg:col-start-3 lg:row-start-1 lg:row-span-2',
  relations: 'lg:col-start-4 lg:row-start-1',
  channels: 'lg:col-start-4 lg:row-start-2',
  segments: 'lg:col-start-5 lg:row-start-1 lg:row-span-2',
  costs: 'lg:col-start-1 lg:col-span-2 lg:row-start-3',
  revenue: 'lg:col-start-3 lg:col-span-3 lg:row-start-3',
};

const SIDE_TONE: Record<string, string> = {
  infrastructure: 'text-muted',
  offer: 'text-pine-700',
  customer: 'text-muted',
  finance: 'text-clay-600',
};

export const BmcSection = ({ index }: { index: number }) => {
  const [active, setActive] = useState<BmcKey>('value');
  const block = BMC[active];
  const linked = new Set<BmcKey>(block.coherence);

  return (
    <SectionShell
      id="bmc"
      index={index}
      eyebrow="ارزش و مدل کسب‌وکار"
      title="بوم مدل کسب‌وکار تارنو"
      lead={BMC_LEAD}
    >
      <Reveal>
        <div className="grid gap-2 lg:grid-cols-5 lg:grid-rows-3">
          {BMC_ORDER.map((key) => {
            const b = BMC[key];
            const isActive = key === active;
            const isLinked = linked.has(key);
            return (
              <button
                key={key}
                type="button"
                onClick={() => setActive(key)}
                aria-pressed={isActive}
                className={cx(
                  'flex flex-col gap-2 rounded-card border p-3.5 text-start transition-colors',
                  GRID_AREA[key],
                  isActive
                    ? 'border-pine-700 bg-pine-100 ring-1 ring-pine-700/30'
                    : isLinked
                      ? 'border-pine-700/40 bg-surface'
                      : 'border-line bg-surface hover:border-line-strong',
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-[13px] font-bold text-ink">{b.title}</span>
                  {isLinked && !isActive && (
                    <span className="shrink-0 text-[10.5px] text-pine-700">وابسته</span>
                  )}
                </div>
                <span className={cx('text-[10.5px] leading-5', SIDE_TONE[BMC_SIDE[key]])}>
                  {BMC_SIDE_LABEL[BMC_SIDE[key]]}
                </span>
                <ul className="flex flex-col gap-1">
                  {b.items.slice(0, 3).map((it) => (
                    <li
                      key={it.text}
                      className={cx(
                        'flex gap-1.5 text-[11.5px] leading-6',
                        it.emphasis ? 'text-body' : 'text-muted',
                      )}
                    >
                      <span
                        aria-hidden
                        className={cx(
                          'mt-2 h-1 w-1 shrink-0 rounded-full',
                          it.emphasis ? 'bg-pine-700' : 'bg-line-strong',
                        )}
                      />
                      <span className="line-clamp-2">{it.text}</span>
                    </li>
                  ))}
                  {b.items.length > 3 && (
                    <li className="ps-3 text-[11px] text-muted">
                      و {b.items.length - 3} مورد دیگر…
                    </li>
                  )}
                </ul>
              </button>
            );
          })}
        </div>
      </Reveal>

      {/* جزئیات بخش انتخاب‌شده */}
      <Reveal>
        <div className="mt-5 rounded-card border border-pine-700/25 bg-surface p-5 shadow-plate">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-display text-[22px] font-bold text-ink">{block.title}</h3>
            <Badge tone="pine">{BMC_SIDE_LABEL[BMC_SIDE[active]]}</Badge>
          </div>
          <p className="mt-1 text-[12.5px] text-muted">{block.question}</p>

          <ul className="mt-4 grid gap-2 sm:grid-cols-2">
            {block.items.map((it) => (
              <li
                key={it.text}
                className={cx(
                  'flex gap-2 rounded-lg border p-3 text-[12.5px] leading-7',
                  it.emphasis ? 'border-pine-700/25 bg-pine-100 text-body' : 'border-line bg-raised text-body',
                )}
              >
                <span
                  aria-hidden
                  className={cx(
                    'mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full',
                    it.emphasis ? 'bg-pine-700' : 'bg-line-strong',
                  )}
                />
                {it.text}
              </li>
            ))}
          </ul>

          <div className="mt-4 rounded-lg border border-line bg-raised p-4">
            <p className="label-eyebrow mb-1.5">سازگاری با سایر بخش‌ها</p>
            <p className="text-[12.5px] leading-7 text-body">{block.coherenceNote}</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {block.coherence.map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setActive(k)}
                  className="rounded-md border border-pine-700/35 bg-surface px-2 py-0.5 text-[11.5px] text-pine-700 hover:bg-pine-100"
                >
                  {BMC[k].title} ←
                </button>
              ))}
            </div>
          </div>

          {block.tension && (
            <div className="mt-3">
              <Note kind="warn" title="تنش باقی‌مانده در بوم">
                {block.tension}
              </Note>
            </div>
          )}
        </div>
      </Reveal>

      <Reveal>
        <div className="mt-6">
          <Note kind="honest" title="درباره سازگاری بوم">
            بوم زمانی معتبر است که اجزای آن یکدیگر را نقض نکنند. دو تنش شناسایی‌شده (مسئله مرغ و
            تخم‌مرغ در بخش مشتری، و تضاد سلف‌سرویس با داوری انسانی) پنهان نشده‌اند؛ برای هر کدام
            تصمیم فعلی و دلیل آن ثبت شده است تا در فاز ارزیابی قابل بازبینی باشد.
          </Note>
        </div>
      </Reveal>
    </SectionShell>
  );
};
