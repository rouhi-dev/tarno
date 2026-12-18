/** لوح پرسونا — الگوهای رفتاری مخاطب با نگاشت به کانال و سناریو. */

import { useState } from 'react';
import { PERSONAS, PERSONA_NOTE } from '../../lib/content/personas';
import { CHANNELS } from '../../lib/content/presence';
import { SCENARIOS } from '../../lib/content/scenarios';
import { SectionShell } from '../layout/SectionShell';
import { Badge, Note, cx } from '../ui/primitives';
import { Reveal } from '../ui/motion';

const channelTitle = (id: string) => CHANNELS.find((c) => c.id === id)?.title ?? id;
const scenarioTitle = (id: string) => SCENARIOS.find((s) => s.id === id)?.title;

export const PersonasSection = ({ index }: { index: number }) => {
  const [activeId, setActiveId] = useState(PERSONAS[0].id);
  const p = PERSONAS.find((x) => x.id === activeId)!;

  return (
    <SectionShell
      id="personas"
      index={index}
      tone="raised"
      eyebrow="بازار، اعتماد و کانال‌ها"
      title="پرسونای مشتری"
      lead="سه الگوی رفتاری متمایز که طراحی محصول به آن‌ها پاسخ می‌دهد. برای هر پرسونا، اعتراض‌هایش هم ثبت شده است؛ چون رابط کاربری باید به اعتراض واقعی پاسخ دهد و نه به کاربر آرمانی."
    >
      <Reveal>
        <div className="mb-5 flex flex-wrap gap-2">
          {PERSONAS.map((x) => (
            <button
              key={x.id}
              type="button"
              onClick={() => setActiveId(x.id)}
              aria-pressed={x.id === activeId}
              className={cx(
                'flex flex-col items-start gap-0.5 rounded-card border px-4 py-2.5 text-start transition-colors',
                x.id === activeId
                  ? 'border-pine-700 bg-pine-100'
                  : 'border-line bg-surface hover:border-line-strong',
              )}
            >
              <span className="text-[13.5px] font-semibold text-ink">{x.name}</span>
              <span className="text-[11.5px] text-muted">{x.role}</span>
            </button>
          ))}
        </div>
      </Reveal>

      <Reveal>
        <article className="grid gap-5 rounded-card border border-line bg-surface p-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-display text-[24px] font-bold text-ink">{p.name}</h3>
              <Badge tone={p.side === 'seller' ? 'clay' : 'pine'}>
                {p.side === 'seller' ? 'سمت عرضه' : 'سمت تقاضا'}
              </Badge>
              <Badge tone={p.evidence === 'observed' ? 'ok' : 'warn'}>
                {p.evidence === 'observed' ? 'مبتنی بر مشاهده' : 'فرضیه — آزمون‌نشده'}
              </Badge>
            </div>
            <p className="text-[12.5px] text-muted">
              {p.role} · {p.org} · {p.ageRange}
            </p>

            <blockquote className="border-s-2 border-clay-600 ps-4 font-display text-[19px] leading-9 text-ink">
              «{p.quote}»
            </blockquote>

            <div>
              <p className="label-eyebrow mb-1.5">کاری که می‌خواهد انجام دهد</p>
              <p className="text-[13px] leading-8 text-body">{p.jobToBeDone}</p>
            </div>
            <div>
              <p className="label-eyebrow mb-1.5">محرک مراجعه</p>
              <p className="text-[13px] leading-8 text-body">{p.trigger}</p>
            </div>

            <div>
              <p className="label-eyebrow mb-1.5">رفتار دیجیتال</p>
              <ul className="flex flex-col gap-1">
                {p.digitalHabits.map((h) => (
                  <li key={h} className="flex gap-2 text-[12.5px] leading-7 text-body">
                    <span aria-hidden className="mt-2.5 h-1 w-1 shrink-0 rounded-full bg-pine-700" />
                    {h}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="flex flex-col gap-4">
            <div className="rounded-card border border-clay-600/25 bg-clay-100 p-4">
              <p className="label-eyebrow mb-1.5">اصطکاک‌های امروز او</p>
              <ul className="flex flex-col gap-1.5">
                {p.frustrations.map((f) => (
                  <li key={f} className="flex gap-2 text-[12.5px] leading-7 text-body">
                    <span aria-hidden className="mt-2.5 h-1 w-1 shrink-0 rounded-full bg-clay-600" />
                    {f}
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-card border border-line bg-raised p-4">
              <p className="label-eyebrow mb-1.5">اعتراض‌هایی که باید پاسخ بگیرند</p>
              <ul className="flex flex-col gap-1.5">
                {p.objections.map((o) => (
                  <li key={o} className="text-[12.5px] leading-7 text-body">
                    {o}
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-card border border-line bg-raised p-4">
              <p className="label-eyebrow mb-1.5">مصرف محتوا</p>
              <ul className="flex flex-col gap-1">
                {p.contentDiet.map((c) => (
                  <li key={c} className="text-[12.5px] leading-7 text-body">
                    — {c}
                  </li>
                ))}
              </ul>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <p className="label-eyebrow mb-1.5">کانال‌های او</p>
                <div className="flex flex-wrap gap-1.5">
                  {p.channels.map((c) => (
                    <Badge key={c} tone="outline">
                      {channelTitle(c)}
                    </Badge>
                  ))}
                </div>
              </div>
              <div>
                <p className="label-eyebrow mb-1.5">سناریوهای ساخته‌شده برای او</p>
                <div className="flex flex-col gap-1">
                  {p.scenarios.map((s) => (
                    <span key={s} className="text-[11.5px] leading-6 text-body">
                      <span className="num font-medium text-pine-700">{s}</span>
                      {scenarioTitle(s) ? ` — ${scenarioTitle(s)}` : ''}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </article>
      </Reveal>

      <Reveal>
        <div className="mt-5">
          <Note kind="honest" title="سطح اطمینان پرسوناها">
            {PERSONA_NOTE}
          </Note>
        </div>
      </Reveal>
    </SectionShell>
  );
};
