/** لوح سیر تحول سناریوها و ماتریس نهایی وضعیت آن‌ها. */

import { CHANGE_LABEL, SCENARIO_EVOLUTION, type ScenarioChange } from '../../lib/content/retrospective';
import { OUT_OF_SCOPE, SCENARIOS } from '../../lib/content/scenarios';
import { SectionShell } from '../layout/SectionShell';
import { Badge, Note, cx } from '../ui/primitives';
import { Reveal, RevealGroup, RevealItem } from '../ui/motion';
import { faNum } from '../../lib/format';

const CHANGE_TONE: Record<ScenarioChange, 'ok' | 'pine' | 'danger' | 'warn'> = {
  added: 'ok',
  revised: 'pine',
  dropped: 'danger',
  deferred: 'warn',
};

const CHANGES: ScenarioChange[] = ['added', 'revised', 'dropped', 'deferred'];

export const EvolutionSection = ({ index }: { index: number }) => {
  const counts = CHANGES.map((c) => ({
    change: c,
    count: SCENARIO_EVOLUTION.filter((e) => e.change === c).length,
  }));

  return (
    <SectionShell
      id="evolution"
      index={index}
      tone="raised"
      eyebrow="ارزیابی و تحویل"
      title="سیر تحول سناریوها و ماتریس نهایی وضعیت"
      lead="فهرست سناریوهای سامانه در طول کار ثابت نماند: برخی بازطراحی شدند، چند مورد اضافه شد، یکی حذف شد و دو مورد عامدانه به آینده موکول شدند. این لوح هم تغییرها را با دلیلشان ثبت می‌کند و هم وضعیت نهایی هر سناریوی فعال را."
    >
      <Reveal>
        <div className="mb-6 flex flex-wrap gap-3">
          {counts.map((c) => (
            <div
              key={c.change}
              className="flex items-center gap-2 rounded-card border border-line bg-surface px-4 py-2.5"
            >
              <span className="num text-[20px] font-bold text-ink">{faNum(c.count)}</span>
              <span className="text-[12.5px] text-muted">{CHANGE_LABEL[c.change]}</span>
            </div>
          ))}
          <div className="flex items-center gap-2 rounded-card border border-pine-700/35 bg-pine-100 px-4 py-2.5">
            <span className="num text-[20px] font-bold text-pine-900">{faNum(SCENARIOS.length)}</span>
            <span className="text-[12.5px] text-body">سناریوی فعال در نسخه نهایی</span>
          </div>
        </div>
      </Reveal>

      <RevealGroup className="grid gap-3 lg:grid-cols-2">
        {SCENARIO_EVOLUTION.map((e) => (
          <RevealItem key={e.id} className="h-full">
            <article
              className={cx(
                'flex h-full flex-col gap-2 rounded-card border p-4',
                e.change === 'dropped' || e.change === 'deferred'
                  ? 'border-dashed border-line-strong bg-surface'
                  : 'border-line bg-surface',
              )}
            >
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={CHANGE_TONE[e.change]}>{CHANGE_LABEL[e.change]}</Badge>
                <span className="text-[11.5px] text-muted">{e.stage}</span>
              </div>
              <h3 className="text-[13.5px] font-semibold leading-7 text-ink">{e.scenario}</h3>
              <p className="text-[12.5px] leading-7 text-body">{e.reason}</p>
              <p className="mt-auto border-t border-line pt-2 text-[11.5px] leading-6 text-muted">
                محرک تغییر: {e.trigger}
              </p>
            </article>
          </RevealItem>
        ))}
      </RevealGroup>

      {/* ماتریس نهایی */}
      <Reveal>
        <h3 className="mb-2 mt-12 font-display text-[23px] font-bold text-ink">
          ماتریس نهایی وضعیت سناریوها
        </h3>
        <p className="mb-5 max-w-reading text-[13px] leading-8 text-body">
          هر ردیف یک سناریوی دارای ارزش تجاری است: ورودی می‌گیرد، اعتبارسنجی می‌شود، قاعده کسب‌وکار
          را اعمال می‌کند و وضعیت داده را تغییر می‌دهد. شناسنامه کامل هر سناریو، شامل مسیر اصلی،
          خطاهای مرزی و معیار پذیرش، در گزارش محصول آمده است.
        </p>
        <div className="overflow-x-auto thin-scroll">
          <table className="w-full min-w-[820px] border-collapse">
            <thead>
              <tr className="border-b border-line-strong">
                <th className="px-3 py-2.5 text-start text-[12px] font-semibold text-muted">شناسه</th>
                <th className="px-3 py-2.5 text-start text-[12px] font-semibold text-muted">سناریو</th>
                <th className="px-3 py-2.5 text-start text-[12px] font-semibold text-muted">نقش</th>
                <th className="px-3 py-2.5 text-start text-[12px] font-semibold text-muted">وضعیت</th>
                <th className="px-3 py-2.5 text-start text-[12px] font-semibold text-muted">
                  محل قاعده در سورس‌کد
                </th>
              </tr>
            </thead>
            <tbody>
              {SCENARIOS.map((s) => {
                // تنها سناریویی که داده‌اش شبیه‌سازی‌شده است، پرداخت است.
                const simulated = s.id === 'SC-07' || s.id === 'SC-09';
                return (
                  <tr key={s.id} className="border-b border-line align-top">
                    <td className="num px-3 py-3 text-[12.5px] font-bold text-pine-700">{s.id}</td>
                    <td className="px-3 py-3">
                      <p className="text-[12.5px] font-medium leading-7 text-ink">{s.title}</p>
                      {s.isBaseline && (
                        <span className="mt-1 inline-block">
                          <Badge tone="pine">سناریوی پایه</Badge>
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-3 text-[12px] text-body">{s.role}</td>
                    <td className="px-3 py-3">
                      <Badge tone={simulated ? 'warn' : 'ok'}>
                        {simulated ? 'پیاده‌سازی کامل با داده شبیه‌سازی‌شده' : 'پیاده‌سازی کامل'}
                      </Badge>
                    </td>
                    <td className="px-3 py-3 font-mono text-[10.5px] leading-6 text-muted" dir="ltr">
                      {s.sourceRef}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Reveal>

      {/* خارج از دامنه */}
      <Reveal>
        <h3 className="mb-3 mt-12 font-display text-[23px] font-bold text-ink">
          آنچه عامدانه ساخته نشده است
        </h3>
        <p className="mb-5 max-w-reading text-[13px] leading-8 text-body">
          شفافیت در مرز دامنه، بخشی از ارزیابی است. موارد زیر نه فراموش شده‌اند و نه نیمه‌کاره
          مانده‌اند؛ برای هر کدام دلیلی ثبت شده است.
        </p>
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {OUT_OF_SCOPE.map((o) => (
            <div
              key={o.title}
              className="flex gap-3 rounded-card border border-dashed border-line-strong bg-surface p-4"
            >
              <span aria-hidden className="mt-1.5 h-2 w-2 shrink-0 rounded-sm bg-line-strong" />
              <div>
                <p className="text-[13px] font-semibold text-ink">{o.title}</p>
                <p className="mt-0.5 text-[11.5px] leading-6 text-muted">{o.reason}</p>
              </div>
            </div>
          ))}
        </div>
      </Reveal>

      <Reveal>
        <div className="mt-6">
          <Note kind="honest" title="درباره برچسب وضعیت">
            «پیاده‌سازی کامل با داده شبیه‌سازی‌شده» یعنی منطق کسب‌وکار واقعی و آزمون‌شده است، اما
            بخشی از جریان به سامانه بیرونی وابسته است که در این نسخه شبیه‌سازی شده: درگاه پرداخت.
            هیچ سناریویی با برچسب «کامل» ارائه نشده مگر آنکه مسیر اصلی و خطاهای مرزی آن در آزمون
            خودکار پوشش داشته باشد.
          </Note>
        </div>
      </Reveal>
    </SectionShell>
  );
};
