/** اعلان‌های کاربر — مشتق از وضعیت واقعی داده، با ثبت «خوانده شد». */

import { Link } from 'react-router-dom';
import { AlertTriangle, BellOff, CheckCheck, CircleAlert, Info } from 'lucide-react';
import { useStore } from '../../lib/store/StoreProvider';
import { notificationsFor, type NotificationKind } from '../../lib/domain/notifications';
import { markNotificationsRead } from '../../lib/domain/services';
import { Badge, Button, EmptyState, Note, cx } from '../../components/ui/primitives';
import { faAgo, faNum } from '../../lib/format';

const KIND_META: Record<NotificationKind, { label: string; tone: 'warn' | 'pine' | 'danger'; Icon: typeof Info }> = {
  action: { label: 'نیازمند اقدام', tone: 'warn', Icon: CircleAlert },
  update: { label: 'به‌روزرسانی', tone: 'pine', Icon: Info },
  alert: { label: 'هشدار', tone: 'danger', Icon: AlertTriangle },
};

export const Notifications = () => {
  const { db, currentUser, run, notify } = useStore();

  if (!currentUser)
    return (
      <Note kind="warn" title="برای دیدن اعلان‌ها وارد شوید">
        اعلان‌ها بر اساس وضعیت آگهی‌ها، درخواست‌ها و سفارش‌های همان حساب ساخته می‌شوند.{' '}
        <Link to="/mvp/login" className="text-pine-700 underline">
          ورود
        </Link>
      </Note>
    );

  const items = notificationsFor(db, currentUser.id);
  const unread = items.filter((n) => !n.read);

  const markAll = () => {
    const result = run((current) =>
      markNotificationsRead(current, currentUser.id, unread.map((n) => n.key)),
    );
    if (result.ok && result.data > 0)
      notify({ tone: 'info', title: `${faNum(result.data)} اعلان خوانده‌شده علامت خورد` });
  };

  const markOne = (key: string) => {
    run((current) => markNotificationsRead(current, currentUser.id, [key]));
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-[17px] font-bold text-ink">اعلان‌ها</h2>
          <p className="mt-1 text-[12.5px] text-muted">
            {items.length === 0
              ? 'اعلانی برای این حساب وجود ندارد.'
              : `${faNum(items.length)} اعلان — ${faNum(unread.length)} خوانده‌نشده`}
          </p>
        </div>
        {unread.length > 0 && (
          <Button variant="secondary" size="sm" onClick={markAll}>
            <CheckCheck size={15} aria-hidden />
            علامت زدن همه به‌عنوان خوانده‌شده
          </Button>
        )}
      </div>

      {items.length === 0 ? (
        <EmptyState
          title="اعلانی ندارید"
          body="هر زمان درخواست خرید تازه‌ای برسد، پیشنهاد قیمتی ثبت شود یا وضعیت سفارشی تغییر کند، همین‌جا نمایش داده می‌شود."
          action={
            <Link to="/mvp">
              <Button size="sm">رفتن به بازار پارچه</Button>
            </Link>
          }
        />
      ) : (
        <ul className="flex flex-col gap-2.5">
          {items.map((n) => {
            const meta = KIND_META[n.kind];
            return (
              <li
                key={n.key}
                className={cx(
                  'flex flex-wrap items-start gap-3 rounded-card border p-4 transition-colors',
                  n.read ? 'border-line bg-surface' : 'border-pine-700/30 bg-pine-100/50',
                )}
              >
                <span
                  aria-hidden
                  className={cx(
                    'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg',
                    n.kind === 'alert' ? 'bg-clay-100 text-danger' : 'bg-raised text-pine-700',
                  )}
                >
                  <meta.Icon size={16} />
                </span>

                <div className="min-w-[220px] flex-1">
                  <div className="mb-1 flex flex-wrap items-center gap-2">
                    <h3 className="text-[13.5px] font-semibold text-ink">{n.title}</h3>
                    <Badge tone={meta.tone}>{meta.label}</Badge>
                    {!n.read && <Badge tone="outline">خوانده‌نشده</Badge>}
                  </div>
                  <p className="text-[12.5px] leading-7 text-body">{n.detail}</p>
                  <p className="mt-1 text-[11px] text-muted">{faAgo(n.createdAt)}</p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <Link to={n.to} onClick={() => markOne(n.key)}>
                    <Button size="sm" variant="secondary">
                      رسیدگی
                    </Button>
                  </Link>
                  {!n.read && (
                    <Button
                      size="sm"
                      variant="quiet"
                      onClick={() => markOne(n.key)}
                      aria-label="علامت زدن به‌عنوان خوانده‌شده"
                      title="علامت زدن به‌عنوان خوانده‌شده"
                    >
                      <BellOff size={14} aria-hidden />
                    </Button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <Note kind="info" title="اعلان‌ها چگونه ساخته می‌شوند">
        اعلان‌ها رکورد جداگانه‌ای نیستند؛ از وضعیت واقعی داده ساخته می‌شوند. به همین دلیل وقتی
        درخواستی پاسخ داده شود یا سفارشی تحویل گردد، اعلان مربوط به آن خودبه‌خود از فهرست خارج
        می‌شود و اعلان کهنه باقی نمی‌ماند.
      </Note>
    </div>
  );
};
