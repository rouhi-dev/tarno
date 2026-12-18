/** لوح حضور دیجیتال — نقشه کانال‌ها و راهبرد سئو. */

import { useState } from 'react';
import {
  CHANNELS,
  CHANNEL_ROLE_LABEL,
  PRESENCE_NOTE,
  SEO_NOTE,
  SEO_TARGETS,
  type ChannelRole,
} from '../../lib/content/presence';
import { SectionShell } from '../layout/SectionShell';
import { Badge, Note, cx } from '../ui/primitives';
import { Reveal, RevealGroup, RevealItem } from '../ui/motion';

const ROLES: ChannelRole[] = ['acquisition', 'delivery', 'retention', 'support'];

const AUDIENCE_LABEL = {
  seller: 'سمت عرضه',
  buyer: 'سمت تقاضا',
  both: 'هر دو سمت',
} as const;

export const PresenceSection = ({ index }: { index: number }) => {
  const [role, setRole] = useState<ChannelRole | 'all'>('all');
  const list = role === 'all' ? CHANNELS : CHANNELS.filter((c) => c.roles.includes(role));

  return (
    <SectionShell
      id="presence"
      index={index}
      eyebrow="بازار، اعتماد و کانال‌ها"
      title="نقشه حضور دیجیتال"
      lead="کانال‌ها بر اساس کاری که در آن‌ها انجام می‌شود تفکیک شده‌اند، نه بر اساس فهرست ابزارهای موجود. برای هر کانال سه چیز مشخص شده است: چه رفتاری از مخاطب آن را توجیه می‌کند، چه کاری در آن انجام می‌شود، و مرز آن با سایر کانال‌ها کجاست."
    >
      <Reveal>
        <div className="mb-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setRole('all')}
            aria-pressed={role === 'all'}
            className={cx(
              'rounded-lg border px-3 py-1.5 text-[12.5px] transition-colors',
              role === 'all' ? 'border-pine-700 bg-pine-100 text-pine-900' : 'border-line bg-surface text-body hover:bg-raised',
            )}
          >
            همه کانال‌ها
          </button>
          {ROLES.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRole(r)}
              aria-pressed={role === r}
              className={cx(
                'rounded-lg border px-3 py-1.5 text-[12.5px] transition-colors',
                role === r ? 'border-pine-700 bg-pine-100 text-pine-900' : 'border-line bg-surface text-body hover:bg-raised',
              )}
            >
              نقش {CHANNEL_ROLE_LABEL[r]}
            </button>
          ))}
        </div>
      </Reveal>

      <RevealGroup className="grid gap-4 md:grid-cols-2">
        {list.map((c) => (
          <RevealItem key={c.id} className="h-full">
            <article
              className={cx(
                'flex h-full flex-col gap-3 rounded-card border p-5',
                c.priority === 1 ? 'border-pine-700/35 bg-surface' : 'border-line bg-surface',
              )}
            >
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-[15.5px] font-bold text-ink">{c.title}</h3>
                <Badge tone={c.status === 'active' ? 'ok' : 'outline'}>
                  {c.status === 'active' ? 'فعال در این نسخه' : 'در نقشه راه'}
                </Badge>
                <Badge tone="neutral">{AUDIENCE_LABEL[c.audience]}</Badge>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {c.roles.map((r) => (
                  <span
                    key={r}
                    className="rounded-md border border-line bg-raised px-2 py-0.5 text-[11px] text-muted"
                  >
                    {CHANNEL_ROLE_LABEL[r]}
                  </span>
                ))}
              </div>

              <p className="text-[12.5px] leading-7 text-body">
                <span className="font-medium text-ink">چرا این کانال: </span>
                {c.behaviourFit}
              </p>
              <p className="text-[12.5px] leading-7 text-body">
                <span className="font-medium text-ink">کار این کانال: </span>
                {c.job}
              </p>
              <p className="mt-auto border-t border-line pt-2.5 text-[11.5px] leading-6 text-muted">
                مرز: {c.boundary}
              </p>
            </article>
          </RevealItem>
        ))}
      </RevealGroup>

      <Reveal>
        <div className="mt-5">
          <Note kind="honest" title="اصل حاکم بر نقشه کانال‌ها">
            {PRESENCE_NOTE}
          </Note>
        </div>
      </Reveal>

      <Reveal>
        <h3 className="mb-2 mt-12 font-display text-[23px] font-bold text-ink">
          راهبرد سئو و ساختار صفحات فرود
        </h3>
        <p className="mb-5 max-w-reading text-[13px] leading-8 text-body">
          هر عبارت هدف به یک صفحه فرود با نیت مشخص نگاشت شده است؛ عبارت‌های آموزشی به محتوا و
          عبارت‌های تجاری به فهرست فیلترشده بازارگاه می‌رسند.
        </p>
        <div className="overflow-x-auto thin-scroll">
          <table className="w-full min-w-[640px] border-collapse">
            <thead>
              <tr className="border-b border-line-strong">
                <th className="px-3 py-2.5 text-start text-[12px] font-semibold text-muted">عبارت هدف</th>
                <th className="px-3 py-2.5 text-start text-[12px] font-semibold text-muted">نیت کاربر</th>
                <th className="px-3 py-2.5 text-start text-[12px] font-semibold text-muted">صفحه فرود</th>
                <th className="px-3 py-2.5 text-start text-[12px] font-semibold text-muted">ملاحظه</th>
              </tr>
            </thead>
            <tbody>
              {SEO_TARGETS.map((t) => (
                <tr key={t.keyword} className="border-b border-line align-top">
                  <td className="px-3 py-3 text-[12.5px] font-medium text-ink">{t.keyword}</td>
                  <td className="px-3 py-3">
                    <Badge tone={t.intent === 'transactional' ? 'pine' : 'outline'}>
                      {t.intent === 'transactional' ? 'تجاری' : 'آموزشی'}
                    </Badge>
                  </td>
                  <td className="px-3 py-3 text-[12.5px] leading-7 text-body">{t.landing}</td>
                  <td className="px-3 py-3 text-[11.5px] leading-6 text-muted">{t.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-4">
          <Note kind="warn" title="محدودیت فنی فعلی">
            {SEO_NOTE}
          </Note>
        </div>
      </Reveal>
    </SectionShell>
  );
};
