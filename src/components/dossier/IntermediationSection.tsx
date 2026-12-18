/** لوح واسطه‌گری — کارکردهای چهارگانه، تمایز از دلال، و سازوکارهای ضد دور زدن. */

import { useState } from 'react';
import {
  BROKER_CONTRASTS,
  BYPASS_CONCLUSION,
  BYPASS_GUARDS,
  INTERMEDIARY_FUNCTIONS,
} from '../../lib/content/value';
import { SectionShell } from '../layout/SectionShell';
import { Badge, Note, cx } from '../ui/primitives';
import { Reveal, RevealGroup, RevealItem } from '../ui/motion';
import { faNum } from '../../lib/format';

/**
 * نمایش ریاضی کارکرد «کاهش تعداد تعاملات»: n×m در برابر n+m.
 * تعداد طرفین با اسلایدر تغییر می‌کند تا اثر مقیاس دیده شود.
 */
const ContactMath = () => {
  const [n, setN] = useState(12);
  const [m, setM] = useState(18);
  const without = n * m;
  const withHub = n + m;
  const saved = Math.round(((without - withHub) / without) * 100);

  const dots = (count: number, tone: string) =>
    Array.from({ length: Math.min(count, 24) }).map((_, i) => (
      <span key={i} aria-hidden className={cx('h-1.5 w-1.5 rounded-full', tone)} />
    ));

  return (
    <div className="rounded-card border border-line bg-surface p-5">
      <p className="label-eyebrow mb-3">محاسبه زنده کارکرد یکم</p>
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="flex flex-col gap-2 text-[12.5px] text-body">
          <span>
            تعداد فروشندگان: <strong className="num text-ink">{faNum(n)}</strong>
          </span>
          <input
            type="range"
            min={2}
            max={40}
            value={n}
            onChange={(e) => setN(Number(e.target.value))}
            className="accent-[var(--pine-700)]"
            aria-label="تعداد فروشندگان"
          />
        </label>
        <label className="flex flex-col gap-2 text-[12.5px] text-body">
          <span>
            تعداد خریداران: <strong className="num text-ink">{faNum(m)}</strong>
          </span>
          <input
            type="range"
            min={2}
            max={40}
            value={m}
            onChange={(e) => setM(Number(e.target.value))}
            className="accent-[var(--pine-700)]"
            aria-label="تعداد خریداران"
          />
        </label>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div className="rounded-lg border border-clay-600/30 bg-clay-100 p-4">
          <p className="text-[12px] text-muted">بدون واسطه — تماس دوبه‌دو</p>
          <p className="num mt-1 text-[26px] font-bold leading-9 text-clay-600">
            {faNum(without)}
          </p>
          <p className="text-[11.5px] text-muted">
            n × m = {faNum(n)} × {faNum(m)}
          </p>
          <div className="mt-2 flex flex-wrap gap-1">{dots(without, 'bg-clay-600/60')}</div>
        </div>
        <div className="rounded-lg border border-pine-700/30 bg-pine-100 p-4">
          <p className="text-[12px] text-muted">با بازارگاه — اتصال به مرکز</p>
          <p className="num mt-1 text-[26px] font-bold leading-9 text-pine-700">{faNum(withHub)}</p>
          <p className="text-[11.5px] text-muted">
            n + m = {faNum(n)} + {faNum(m)}
          </p>
          <div className="mt-2 flex flex-wrap gap-1">{dots(withHub, 'bg-pine-700/60')}</div>
        </div>
      </div>

      <p className="mt-4 border-t border-line pt-3 text-[12.5px] leading-7 text-body">
        کاهش <strong className="num text-ink">{faNum(saved)}٪</strong> در تعداد تعامل لازم برای
        پوشش کامل بازار. این عدد ریاضی است، نه ادعای میدانی: صرفاً نشان می‌دهد چرا نقش واسطه با
        بزرگ‌تر شدن بازار ارزشمندتر می‌شود.
      </p>
    </div>
  );
};

export const IntermediationSection = ({ index }: { index: number }) => (
  <SectionShell
    id="intermediation"
    index={index}
    tone="raised"
    eyebrow="ارزش و مدل کسب‌وکار"
    title="تارنو چه کاری می‌کند که طرفین خودشان نمی‌توانند"
    lead="واسطه ارزش‌آفرین با چهار کارکرد شناخته می‌شود: کاهش تعداد تعاملات، مقیاس‌پذیری، تخصص و کاهش ریسک. در این لوح هر کارکرد به یک تصمیم مشخص در سامانه نگاشت شده است، سپس مرز تارنو با «دلال غیرمولد» و سازوکارهای ماندن طرفین در پلتفرم بررسی می‌شود."
  >
    <RevealGroup className="grid gap-4 lg:grid-cols-2">
      {INTERMEDIARY_FUNCTIONS.map((f, i) => (
        <RevealItem key={f.id} className="h-full">
          <article className="flex h-full flex-col gap-3 rounded-card border border-line bg-surface p-5">
            <div className="flex items-center gap-2.5">
              <span
                aria-hidden
                className="num flex h-7 w-7 items-center justify-center rounded-md border border-line-strong text-[12.5px] font-bold text-pine-700"
              >
                {faNum(i + 1)}
              </span>
              <h3 className="text-[15.5px] font-bold text-ink">{f.title}</h3>
            </div>
            <p className="text-[12.5px] leading-7 text-muted">{f.theory}</p>
            <p className="text-[13px] leading-7 text-body">
              <span className="font-medium text-ink">در تارنو: </span>
              {f.inTarno}
            </p>
            <div className="mt-auto flex flex-col gap-1.5 border-t border-line pt-3">
              <p className="font-mono text-[11px] leading-6 text-muted" dir="ltr">
                {f.implementation}
              </p>
              <p className="text-[11.5px] leading-6 text-muted">سنجه: {f.measure}</p>
            </div>
          </article>
        </RevealItem>
      ))}
    </RevealGroup>

    <Reveal>
      <div className="mt-5">
        <ContactMath />
      </div>
    </Reveal>

    {/* تمایز از دلال غیرمولد */}
    <Reveal>
      <h3 className="mb-2 mt-12 font-display text-[23px] font-bold text-ink">
        مرز با دلالی: تفاوت در منبع درآمد است، نه در ادب گفتار
      </h3>
      <p className="mb-5 max-w-reading text-[13px] leading-8 text-body">
        هر دو میان دو طرف می‌ایستند. تفاوت در این است که دلال از «ندانستن» طرفین درآمد می‌سازد و
        واسطه ارزش‌آفرین از «دانستن» آن‌ها.
      </p>
      <div className="overflow-x-auto thin-scroll">
        <table className="w-full min-w-[640px] border-collapse text-start">
          <thead>
            <tr className="border-b border-line-strong">
              <th className="px-3 py-2.5 text-start text-[12px] font-semibold text-muted">وجه مقایسه</th>
              <th className="px-3 py-2.5 text-start text-[12px] font-semibold text-clay-600">
                دلال غیرمولد
              </th>
              <th className="px-3 py-2.5 text-start text-[12px] font-semibold text-pine-700">
                تارنو — واسطه ارزش‌آفرین
              </th>
            </tr>
          </thead>
          <tbody>
            {BROKER_CONTRASTS.map((c) => (
              <tr key={c.dimension} className="border-b border-line align-top">
                <td className="px-3 py-3 text-[12.5px] font-medium text-ink">{c.dimension}</td>
                <td className="px-3 py-3 text-[12.5px] leading-7 text-body">{c.broker}</td>
                <td className="bg-pine-100/60 px-3 py-3 text-[12.5px] leading-7 text-body">
                  {c.tarno}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Reveal>

    {/* بازدارنده دور زدن پلتفرم */}
    <Reveal>
      <h3 className="mb-2 mt-12 font-display text-[23px] font-bold text-ink">
        چرا طرفین پس از نخستین معامله، سامانه را دور نمی‌زنند
      </h3>
      <p className="mb-5 max-w-reading text-[13px] leading-8 text-body">
        این پرسش، تهدید اصلی هر بازارگاه است. پاسخ تارنو عمدتاً از جنس ارزش افزوده است و نه
        محدودیت؛ دلیل این انتخاب در پایان همین لوح آمده است.
      </p>
    </Reveal>

    <RevealGroup className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
      {BYPASS_GUARDS.map((g) => (
        <RevealItem key={g.id} className="h-full">
          <article
            className={cx(
              'flex h-full flex-col gap-2.5 rounded-card border p-4',
              g.kind === 'value' ? 'border-pine-700/25 bg-surface' : 'border-dashed border-line-strong bg-surface',
            )}
          >
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge tone={g.kind === 'value' ? 'pine' : 'outline'}>
                {g.kind === 'value' ? 'ارزش افزوده' : 'محدودیت'}
              </Badge>
              <Badge tone={g.status === 'implemented' ? 'ok' : 'warn'}>
                {g.status === 'implemented' ? 'پیاده‌سازی‌شده' : 'در نقشه راه'}
              </Badge>
            </div>
            <h4 className="text-[13.5px] font-semibold text-ink">{g.title}</h4>
            <p className="text-[12px] leading-7 text-body">{g.mechanism}</p>
            {g.honestNote && (
              <p className="mt-auto border-t border-line pt-2 text-[11.5px] leading-6 text-muted">
                {g.honestNote}
              </p>
            )}
          </article>
        </RevealItem>
      ))}
    </RevealGroup>

    <Reveal>
      <div className="mt-6">
        <Note kind="honest" title="قاعده طراحی">
          {BYPASS_CONCLUSION}
        </Note>
      </div>
    </Reveal>
  </SectionShell>
);
