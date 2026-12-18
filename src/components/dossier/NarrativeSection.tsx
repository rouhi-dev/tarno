/** لوح روایت مسیر توسعه — با زبان تردید و تفکیک شواهد از فرض. */

import {
  ASSUMPTION_CHECKS,
  ASSUMPTION_REVISIONS,
  EVIDENCE_LABEL,
  NARRATIVE,
  VERDICT_LABEL,
  type EvidenceKind,
} from '../../lib/content/retrospective';
import { SectionShell } from '../layout/SectionShell';
import { Badge, Note, cx } from '../ui/primitives';
import { Reveal, RevealGroup, RevealItem } from '../ui/motion';
import { faNum } from '../../lib/format';

const EVIDENCE_TONE: Record<EvidenceKind, 'ok' | 'pine' | 'outline' | 'warn'> = {
  observed: 'ok',
  'system-evidence': 'pine',
  inference: 'outline',
  assumption: 'warn',
};

const VERDICT_TONE = {
  held: 'ok',
  revised: 'pine',
  untested: 'warn',
} as const;

export const NarrativeSection = ({ index }: { index: number }) => (
  <SectionShell
    id="narrative"
    index={index}
    eyebrow="ارزیابی و تحویل"
    title="مسیری که طی شد و فرض‌هایی که در راه شکستند"
    lead="این لوح، روایت صادقانه تکوین محصول است و نه گزارش موفقیت. هر گزاره برچسب سطح اطمینان خودش را دارد و جایی که چیزی هنوز آزمون نشده، همان نوشته شده است — چون پنهان کردن تردید، تحلیل را بی‌اعتبار می‌کند."
  >
    <ol className="flex flex-col gap-4">
      {NARRATIVE.map((c, i) => (
        <Reveal key={c.id} as="li">
          <article className="flex gap-4 rounded-card border border-line bg-surface p-5">
            <div className="flex flex-col items-center gap-2">
              <span
                aria-hidden
                className="num flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-line-strong bg-raised text-[13px] font-bold text-pine-700"
              >
                {faNum(i + 1)}
              </span>
              {i < NARRATIVE.length - 1 && (
                <span aria-hidden className="w-px flex-1 bg-line" />
              )}
            </div>
            <div className="flex flex-col gap-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="label-eyebrow">{c.stage}</span>
                <Badge tone={EVIDENCE_TONE[c.evidence]}>{EVIDENCE_LABEL[c.evidence]}</Badge>
              </div>
              <h3 className="text-[16px] font-bold leading-8 text-ink">{c.title}</h3>
              <p className="max-w-[88ch] text-[13px] leading-8 text-body">{c.body}</p>
              <p className="rounded-lg border border-pine-700/25 bg-pine-100 px-4 py-2.5 text-[12.5px] leading-7 text-body">
                <span className="font-medium text-ink">آنچه آموختیم: </span>
                {c.learning}
              </p>
              {c.openDoubt && (
                <p className="rounded-lg border border-warn/35 bg-[color-mix(in_srgb,var(--warn)_8%,transparent)] px-4 py-2.5 text-[12.5px] leading-7 text-body">
                  <span className="font-medium text-ink">تردید باقی‌مانده: </span>
                  {c.openDoubt}
                </p>
              )}
            </div>
          </article>
        </Reveal>
      ))}
    </ol>

    {/* فرض‌هایی که اصلاح شدند */}
    <Reveal>
      <h3 className="mb-2 mt-12 font-display text-[23px] font-bold text-ink">
        فرض‌هایی که در مسیر اصلاح شدند
      </h3>
      <p className="mb-5 max-w-reading text-[13px] leading-8 text-body">
        هر ردیف، یک فرض اولیه و سرنوشت آن است. ستون آخر نشان می‌دهد این بازنگری چه چیزی را در
        محصول تغییر داد؛ بازنگری‌ای که به تغییر منجر نشود، بازنگری نیست.
      </p>
      <div className="overflow-x-auto thin-scroll">
        <table className="w-full min-w-[760px] border-collapse">
          <thead>
            <tr className="border-b border-line-strong">
              <th className="px-3 py-2.5 text-start text-[12px] font-semibold text-muted">فرض اولیه</th>
              <th className="px-3 py-2.5 text-start text-[12px] font-semibold text-muted">چه شد</th>
              <th className="px-3 py-2.5 text-start text-[12px] font-semibold text-muted">فرض اصلاح‌شده</th>
              <th className="px-3 py-2.5 text-start text-[12px] font-semibold text-muted">اثر بر محصول</th>
            </tr>
          </thead>
          <tbody>
            {ASSUMPTION_REVISIONS.map((a) => (
              <tr key={a.id} className="border-b border-line align-top">
                <td className="px-3 py-3 text-[12.5px] leading-7 text-muted line-through">
                  {a.initial}
                </td>
                <td className="px-3 py-3 text-[12.5px] leading-7 text-body">
                  {a.whatHappened}
                  <span className="mt-1.5 block">
                    <Badge tone={EVIDENCE_TONE[a.evidence]}>{EVIDENCE_LABEL[a.evidence]}</Badge>
                  </span>
                </td>
                <td className="bg-pine-100/60 px-3 py-3 text-[12.5px] leading-7 text-ink">
                  {a.revised}
                </td>
                <td className="px-3 py-3 text-[11.5px] leading-6 text-muted">{a.impact}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Reveal>

    {/* فرضیه آغاز در برابر واقعیت پایان */}
    <Reveal>
      <h3 className="mb-2 mt-12 font-display text-[23px] font-bold text-ink">
        فرضیه‌های آغاز در برابر واقعیت پایان
      </h3>
      <p className="mb-5 max-w-reading text-[13px] leading-8 text-body">
        از شش فرض بنیادی آغاز کار، دو مورد تأیید شد، دو مورد اصلاح شد و دو مورد هنوز آزمون نشده
        باقی مانده است. گزارش صادقانه ایجاب می‌کند که دسته سوم هم شمرده شود.
      </p>
    </Reveal>

    <RevealGroup className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
      {ASSUMPTION_CHECKS.map((a) => (
        <RevealItem key={a.id} className="h-full">
          <article
            className={cx(
              'flex h-full flex-col gap-2.5 rounded-card border p-4',
              a.verdict === 'untested' ? 'border-dashed border-warn/45 bg-surface' : 'border-line bg-surface',
            )}
          >
            <Badge tone={VERDICT_TONE[a.verdict]}>{VERDICT_LABEL[a.verdict]}</Badge>
            <p className="text-[13px] font-semibold leading-7 text-ink">{a.assumption}</p>
            <p className="mt-auto text-[12px] leading-7 text-body">{a.reality}</p>
          </article>
        </RevealItem>
      ))}
    </RevealGroup>

    <Reveal>
      <div className="mt-6">
        <Note kind="honest" title="درباره زبان این لوح">
          هیچ‌کدام از گزاره‌های این پرونده با عبارت‌هایی مانند «ثابت شد» یا «بازار نشان داد» نوشته
          نشده‌اند، مگر آنکه شواهدی پشت آن باشد. آنچه از مشاهده آمده، آنچه از شواهد درون سامانه
          استخراج شده، آنچه استنتاج منطقی است و آنچه هنوز فرض است، با برچسب‌های متفاوت از هم جدا
          شده‌اند.
        </Note>
      </div>
    </Reveal>
  </SectionShell>
);
