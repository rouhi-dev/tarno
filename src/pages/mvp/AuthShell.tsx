/** قالب مشترک صفحه‌های ورود و ثبت‌نام. */

import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Logo } from '../../components/brand/Logo';
import { ThemeToggle } from '../../components/ui/ThemeToggle';
import { BRAND } from '../../lib/content/brand';

export const AuthShell = ({
  title,
  lead,
  steps,
  children,
}: {
  title: string;
  lead: string;
  /** نوار مرحله‌ها برای فرایند چندمرحله‌ای ثبت‌نام */
  steps?: ReactNode;
  children: ReactNode;
}) => (
  <main className="min-h-screen bg-ground">
    <div className="mx-auto flex max-w-[1180px] items-center justify-between px-4 py-5">
      <Link to="/" className="flex items-center gap-2.5" aria-label="صفحه نخست تارنو">
        <Logo variant="mark" height={30} />
        <span className="flex flex-col leading-none">
          <span className="font-display text-[20px] font-bold text-ink">{BRAND.name}</span>
          <span className="text-[9.5px] tracking-[.2em] text-muted">{BRAND.latin}</span>
        </span>
      </Link>
      <div className="flex items-center gap-2">
        <ThemeToggle />
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-2 text-[12.5px] text-body transition-colors hover:bg-raised"
        >
          <ArrowLeft size={15} aria-hidden />
          بازگشت به صفحه معرفی
        </Link>
      </div>
    </div>

    <div className="mx-auto grid max-w-[1180px] gap-8 px-4 pb-16 lg:grid-cols-[minmax(0,440px)_minmax(0,1fr)] lg:items-start">
      <section className="rounded-card border border-line bg-surface p-6 shadow-plate">
        <h1 className="font-display text-[26px] font-bold leading-tight text-ink">{title}</h1>
        <p className="mb-5 mt-2 text-[13px] leading-7 text-muted">{lead}</p>
        {steps}
        {children}
      </section>

      <aside className="hidden flex-col gap-4 lg:flex">
        <div className="rounded-card border border-pine-700/25 bg-pine-100 p-6">
          <p className="font-display text-[20px] font-bold leading-9 text-pine-900">
            {BRAND.tagline}
          </p>
          <p className="mt-2 text-[13px] leading-8 text-body">{BRAND.valueStatement}</p>
        </div>
        <ul className="flex flex-col gap-2.5">
          {[
            'ثبت شناسنامه فنی استاندارد برای هر دسته پارچه',
            'فروش مرحله‌ای موجودی با دفتر رزرو شفاف',
            'چرخه کامل درخواست، توافق قیمت، تسویه و تحویل',
            'اعلام نیاز خرید و دریافت پیشنهاد از تأمین‌کنندگان',
          ].map((item) => (
            <li
              key={item}
              className="flex items-start gap-2.5 rounded-card border border-line bg-surface p-3.5 text-[12.5px] leading-7 text-body"
            >
              <span aria-hidden className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-pine-700" />
              {item}
            </li>
          ))}
        </ul>
      </aside>
    </div>
  </main>
);

/** نوار مرحله‌ها — شماره، عنوان و وضعیت هر گام. */
export const StepBar = ({
  steps,
  current,
}: {
  steps: string[];
  current: number;
}) => (
  <ol className="mb-5 flex items-center gap-2" aria-label="مراحل ثبت‌نام">
    {steps.map((label, index) => {
      const state = index < current ? 'done' : index === current ? 'active' : 'todo';
      return (
        <li key={label} className="flex flex-1 flex-col gap-1.5">
          <span
            aria-hidden
            className={
              state === 'done'
                ? 'h-1.5 rounded-full bg-ok'
                : state === 'active'
                  ? 'h-1.5 rounded-full bg-pine-700'
                  : 'h-1.5 rounded-full bg-line'
            }
          />
          <span
            className={
              state === 'todo'
                ? 'text-[11px] text-muted'
                : 'text-[11px] font-medium text-ink'
            }
            aria-current={state === 'active' ? 'step' : undefined}
          >
            {label}
          </span>
        </li>
      );
    })}
  </ol>
);
