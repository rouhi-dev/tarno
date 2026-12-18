/** لوح گردش — دیاگرام تعاملی کالا، پول و داده میان بازیگران سامانه. */

import { useState } from 'react';
import {
  FLOWS,
  FLOW_ACTORS,
  FLOW_COLOR,
  FLOW_LABEL,
  FLOW_STATUS_LABEL,
  type Flow,
  type FlowKind,
} from '../../lib/content/flows';
import { SectionShell } from '../layout/SectionShell';
import { Badge, Note, cx } from '../ui/primitives';
import { Reveal } from '../ui/motion';

const KINDS: FlowKind[] = ['data', 'goods', 'money'];

const actorOf = (id: string) => FLOW_ACTORS.find((a) => a.id === id)!;

/** کمان ملایم میان دو بازیگر تا جریان‌های رفت و برگشت روی هم نیفتند. */
const arcPath = (from: string, to: string) => {
  const a = actorOf(from);
  const b = actorOf(to);
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  // انحراف عمود بر خط، به اندازه‌ای که کمان از مرکز بازیگرها فاصله بگیرد
  const cx = mx + (-dy / len) * 7;
  const cy = my + (dx / len) * 7;
  return `M ${a.x} ${a.y} Q ${cx} ${cy} ${b.x} ${b.y}`;
};

export const FlowsSection = ({ index }: { index: number }) => {
  const [visible, setVisible] = useState<Record<FlowKind, boolean>>({
    data: true,
    goods: true,
    money: true,
  });
  const [focus, setFocus] = useState<Flow | null>(null);

  const shown = FLOWS.filter((f) => visible[f.kind]);

  return (
    <SectionShell
      id="flows"
      index={index}
      eyebrow="ارزش و مدل کسب‌وکار"
      title="گردش کالا، پول و داده میان بازیگران"
      lead="سه جریان در این بازارگاه هم‌زمان حرکت می‌کنند و مسیرشان یکی نیست: داده تقریباً تمام مسیر را درون سامانه طی می‌کند، پول از بیرون عبور می‌کند و کالا اصلاً وارد سامانه نمی‌شود. تفکیک این سه، مرز دقیق مسئولیت تارنو را روشن می‌کند. روی هر جریان کلیک کنید."
    >
      <Reveal>
        <div className="mb-4 flex flex-wrap items-center gap-2">
          {KINDS.map((k) => (
            <button
              key={k}
              type="button"
              aria-pressed={visible[k]}
              onClick={() => setVisible((v) => ({ ...v, [k]: !v[k] }))}
              className={cx(
                'flex items-center gap-2 rounded-lg border px-3 py-1.5 text-[12.5px] transition-colors',
                visible[k] ? 'border-line-strong bg-surface text-ink' : 'border-line bg-raised text-muted',
              )}
            >
              <span
                aria-hidden
                className="h-2.5 w-2.5 rounded-full"
                style={{ background: visible[k] ? FLOW_COLOR[k] : 'var(--line-strong)' }}
              />
              جریان {FLOW_LABEL[k]}
            </button>
          ))}
          <span className="text-[11.5px] text-muted">
            {shown.length} جریان نمایش داده می‌شود
          </span>
        </div>
      </Reveal>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <Reveal>
          <figure className="rounded-card border border-line bg-surface p-4">
            <svg
              viewBox="0 0 100 100"
              className="w-full"
              role="img"
              aria-label="دیاگرام گردش: فروشنده و خریدار از طریق تارنو داده مبادله می‌کنند، پول از درگاه پرداخت عبور می‌کند و کالا مستقیماً با حمل‌ونقل میان فروشنده و خریدار جابه‌جا می‌شود."
            >
              <defs>
                {KINDS.map((k) => (
                  <marker
                    key={k}
                    id={`arrow-${k}`}
                    viewBox="0 0 10 10"
                    refX="9"
                    refY="5"
                    markerWidth="4"
                    markerHeight="4"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 0 L 10 5 L 0 10 z" fill={FLOW_COLOR[k]} />
                  </marker>
                ))}
              </defs>

              {shown.map((f) => {
                const dim = focus !== null && focus.id !== f.id;
                return (
                  <path
                    key={f.id}
                    d={arcPath(f.from, f.to)}
                    fill="none"
                    stroke={FLOW_COLOR[f.kind]}
                    strokeWidth={focus?.id === f.id ? 1.5 : 0.8}
                    strokeDasharray={f.status === 'offline' ? '2 1.5' : undefined}
                    opacity={dim ? 0.18 : 0.9}
                    markerEnd={`url(#arrow-${f.kind})`}
                    className="cursor-pointer"
                    onMouseEnter={() => setFocus(f)}
                    onFocus={() => setFocus(f)}
                    onClick={() => setFocus(f)}
                    tabIndex={0}
                    role="button"
                    aria-label={`${FLOW_LABEL[f.kind]}: ${f.label}`}
                  />
                );
              })}

              {FLOW_ACTORS.map((a) => {
                const isTarno = a.id === 'tarno';
                return (
                  <g key={a.id}>
                    <circle
                      cx={a.x}
                      cy={a.y}
                      r={isTarno ? 9 : 7.5}
                      fill={isTarno ? 'var(--pine-700)' : 'var(--surface)'}
                      stroke={a.simulated ? 'var(--line-strong)' : 'var(--pine-700)'}
                      strokeWidth="0.7"
                      strokeDasharray={a.simulated ? '1.5 1.2' : undefined}
                    />
                    <text
                      x={a.x}
                      y={a.y + 1}
                      textAnchor="middle"
                      fontSize="3.4"
                      fontWeight="700"
                      fill={isTarno ? '#fff' : 'var(--ink)'}
                    >
                      {a.title}
                    </text>
                    <text
                      x={a.x}
                      y={a.y + 5.2}
                      textAnchor="middle"
                      fontSize="2.3"
                      fill={isTarno ? 'rgba(255,255,255,.8)' : 'var(--text-muted)'}
                    >
                      {a.role}
                    </text>
                  </g>
                );
              })}
            </svg>
            <figcaption className="mt-2 flex flex-wrap gap-x-4 gap-y-1 border-t border-line pt-2 text-[11px] text-muted">
              <span>خط‌چین: فرایند بیرون از سامانه</span>
              <span>دایره خط‌چین: بازیگر شبیه‌سازی‌شده در این نسخه</span>
            </figcaption>
          </figure>
        </Reveal>

        <Reveal delay={0.1}>
          <div className="flex h-full flex-col gap-3">
            {focus ? (
              <article className="rounded-card border border-pine-700/30 bg-surface p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="pine">جریان {FLOW_LABEL[focus.kind]}</Badge>
                  <Badge
                    tone={
                      focus.status === 'implemented' ? 'ok' : focus.status === 'simulated' ? 'warn' : 'outline'
                    }
                  >
                    {FLOW_STATUS_LABEL[focus.status]}
                  </Badge>
                </div>
                <h3 className="mt-2 text-[16px] font-bold text-ink">{focus.label}</h3>
                <p className="mt-1 text-[12px] text-muted">
                  {actorOf(focus.from).title} ← {actorOf(focus.to).title}
                </p>
                <p className="mt-3 text-[13px] leading-8 text-body">{focus.detail}</p>
                {focus.source && (
                  <p className="mt-3 border-t border-line pt-2 font-mono text-[11px] text-muted" dir="ltr">
                    {focus.source}
                  </p>
                )}
              </article>
            ) : (
              <div className="rounded-card border border-dashed border-line-strong bg-raised p-5 text-[13px] leading-8 text-muted">
                روی یکی از کمان‌های دیاگرام کلیک کنید یا نشانگر را روی آن ببرید تا شرح همان جریان،
                وضعیت پیاده‌سازی و محل آن در سورس‌کد نمایش داده شود.
              </div>
            )}

            <ul className="flex flex-col gap-1.5">
              {shown.map((f) => (
                <li key={f.id}>
                  <button
                    type="button"
                    onMouseEnter={() => setFocus(f)}
                    onClick={() => setFocus(f)}
                    className={cx(
                      'flex w-full items-center gap-2 rounded-lg border px-3 py-1.5 text-start text-[12px] transition-colors',
                      focus?.id === f.id ? 'border-pine-700/40 bg-pine-100' : 'border-line bg-surface hover:bg-raised',
                    )}
                  >
                    <span
                      aria-hidden
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ background: FLOW_COLOR[f.kind] }}
                    />
                    <span className="flex-1 text-body">{f.label}</span>
                    <span className="text-[11px] text-muted">
                      {actorOf(f.from).title} ← {actorOf(f.to).title}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
      </div>

      <Reveal>
        <div className="mt-5">
          <Note kind="honest" title="مرز مسئولیت تارنو">
            کالا هرگز به تارنو تحویل داده نمی‌شود و وجه هم نزد تارنو نمی‌ماند؛ سامانه مالک داده و
            وضعیت معامله است، نه مالک کالا یا پول. این مرز، هم ریسک عملیاتی را پایین نگه می‌دارد و
            هم با ضوابط پروژه در منع اتصال به درگاه پرداخت واقعی سازگار است.
          </Note>
        </div>
      </Reveal>
    </SectionShell>
  );
};
