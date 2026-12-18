/** لوح اعتماد — اعتمادسازی، شفافیت تراکنش، امنیت، حریم خصوصی و سیاست‌ها. */

import {
  POLICIES,
  POLICY_NOTE,
  TRUST_GROUP_LABEL,
  TRUST_MECHANISMS,
  TRUST_STATUS_LABEL,
  type TrustMechanism,
} from '../../lib/content/trust';
import { SectionShell } from '../layout/SectionShell';
import { Badge, Note, cx } from '../ui/primitives';
import { Reveal, RevealGroup, RevealItem } from '../ui/motion';
import { faNum } from '../../lib/format';

const GROUPS: TrustMechanism['group'][] = ['trust', 'transparency', 'security', 'privacy'];

const STATUS_TONE = {
  implemented: 'ok',
  partial: 'warn',
  planned: 'outline',
} as const;

export const TrustSection = ({ index }: { index: number }) => {
  const implemented = TRUST_MECHANISMS.filter((m) => m.status === 'implemented').length;

  return (
    <SectionShell
      id="trust"
      index={index}
      tone="raised"
      eyebrow="بازار، اعتماد و کانال‌ها"
      title="اعتماد، شفافیت، امنیت و حریم خصوصی"
      lead="در معامله‌ای که طرفین یکدیگر را نمی‌شناسند و کالا پیش از پرداخت دیده نمی‌شود، اعتماد یک شعار نیست؛ مجموعه‌ای از سازوکارهای مشخص است. هر سازوکار اینجا با ریسکی که پاسخ آن است و با وضعیت واقعی‌اش در همین نسخه آمده است."
    >
      <Reveal>
        <div className="mb-6 flex flex-wrap items-center gap-3 rounded-card border border-line bg-surface p-4">
          <span className="text-[13px] text-body">
            از <strong className="num text-ink">{faNum(TRUST_MECHANISMS.length)}</strong> سازوکار
            تعریف‌شده، <strong className="num text-ok">{faNum(implemented)}</strong> مورد در همین
            نسخه فعال است.
          </span>
          <span className="text-[11.5px] text-muted">
            بقیه با برچسب صریح «در نقشه راه» یا «نسخه کمینه» مشخص شده‌اند.
          </span>
        </div>
      </Reveal>

      <div className="flex flex-col gap-8">
        {GROUPS.map((g) => (
          <div key={g}>
            <Reveal>
              <h3 className="mb-3 flex items-center gap-2 font-display text-[21px] font-bold text-ink">
                {TRUST_GROUP_LABEL[g]}
              </h3>
            </Reveal>
            <RevealGroup className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              {TRUST_MECHANISMS.filter((m) => m.group === g).map((m) => (
                <RevealItem key={m.id} className="h-full">
                  <article
                    className={cx(
                      'flex h-full flex-col gap-2.5 rounded-card border p-4',
                      m.status === 'implemented'
                        ? 'border-line bg-surface'
                        : 'border-dashed border-line-strong bg-surface',
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="text-[13.5px] font-semibold leading-7 text-ink">{m.title}</h4>
                      <Badge tone={STATUS_TONE[m.status]}>{TRUST_STATUS_LABEL[m.status]}</Badge>
                    </div>
                    <p className="text-[11.5px] leading-6 text-muted">
                      <span className="font-medium">ریسک: </span>
                      {m.risk}
                    </p>
                    <p className="text-[12.5px] leading-7 text-body">{m.mechanism}</p>
                    {m.source && (
                      <p
                        className="mt-auto border-t border-line pt-2 font-mono text-[11px] text-muted"
                        dir="ltr"
                      >
                        {m.source}
                      </p>
                    )}
                  </article>
                </RevealItem>
              ))}
            </RevealGroup>
          </div>
        ))}
      </div>

      {/* سیاست کیفیت، انصراف و عودت */}
      <Reveal>
        <h3 className="mb-2 mt-12 font-display text-[23px] font-bold text-ink">
          سیاست تضمین کیفیت، انصراف و عودت وجه
        </h3>
        <p className="mb-5 max-w-reading text-[13px] leading-8 text-body">
          بیشترین تنش در معامله پارچه مازاد، پس از تحویل رخ می‌دهد: «این آن چیزی نیست که دیدم».
          بندهای زیر مشخص می‌کنند در آن لحظه چه اتفاقی می‌افتد و مرجع داوری چیست.
        </p>
        <ol className="flex flex-col gap-3">
          {POLICIES.map((p, i) => (
            <li
              key={p.id}
              className="flex gap-4 rounded-card border border-line bg-surface p-4"
            >
              <span
                aria-hidden
                className="num mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-line-strong text-[12.5px] font-bold text-pine-700"
              >
                {faNum(i + 1)}
              </span>
              <div className="flex flex-col gap-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="text-[14px] font-semibold text-ink">{p.title}</h4>
                  {p.window && <Badge tone="pine">{p.window}</Badge>}
                  <Badge tone={STATUS_TONE[p.status]}>{TRUST_STATUS_LABEL[p.status]}</Badge>
                </div>
                <p className="text-[12.5px] leading-7 text-body">{p.body}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className="mt-4">
          <Note kind="honest" title="مرز این سند">
            {POLICY_NOTE}
          </Note>
        </div>
      </Reveal>
    </SectionShell>
  );
};
