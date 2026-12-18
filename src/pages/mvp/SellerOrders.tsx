/**
 * SC-11 (سمت فروشنده) — سفارش‌های دریافتی: ثبت ارسال و امتیازدهی به خریدار.
 */

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../../lib/store/StoreProvider';
import { ordersOfSeller, ratingsOfOrder } from '../../lib/domain/queries';
import { markOrderShipped, rateDeal } from '../../lib/domain/services';
import { ORDER_STATUS_LABEL } from '../../lib/domain/transitions';
import {
  Badge,
  Button,
  EmptyState,
  Field,
  FormError,
  Input,
  Note,
  cx,
} from '../../components/ui/primitives';
import { RatingForm, RatingList } from '../../components/mvp/Rating';
import { faDateTime, faNum, qty, toman } from '../../lib/format';

const STATUS_TONE = {
  awaiting_payment: 'warn',
  paid: 'pine',
  shipped: 'pine',
  delivered: 'ok',
  cancelled: 'neutral',
  payment_failed: 'danger',
} as const;

export const SellerOrders = () => {
  const { db, currentUser, run, notify } = useStore();
  const [tracking, setTracking] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});

  if (!currentUser || currentUser.role !== 'seller')
    return (
      <Note kind="warn" title="دسترسی محدود">
        این صفحه تنها برای نقش فروشنده در دسترس است.{' '}
        <Link to="/mvp/login" className="text-pine-700 underline">
          ورود با حساب فروشنده
        </Link>
      </Note>
    );

  const orders = ordersOfSeller(db, currentUser.id).sort(
    (a, b) => +new Date(b.createdAt) - +new Date(a.createdAt),
  );

  const ship = (orderId: string, code: string) => {
    const note = tracking[orderId] ?? '';
    const res = run((current) => markOrderShipped(current, currentUser.id, orderId, note));
    if (!res.ok) {
      setErrors((p) => ({ ...p, [orderId]: res.errors.trackingNote ?? res.errors._form ?? '' }));
      return;
    }
    setErrors((p) => ({ ...p, [orderId]: '' }));
    notify({
      tone: 'success',
      title: `سفارش ${code} ارسال‌شده ثبت شد`,
      detail: 'خریدار پس از دریافت، تحویل را تأیید می‌کند.',
    });
  };

  const rate = (orderId: string, score: number, comment: string) => {
    const res = run((current) => rateDeal(current, currentUser.id, orderId, { score, comment }));
    if (!res.ok) {
      notify({
        tone: 'error',
        title: 'ثبت امتیاز انجام نشد',
        detail: res.errors._form ?? res.errors.comment ?? res.errors.score,
      });
      return false;
    }
    notify({ tone: 'success', title: 'امتیاز شما ثبت شد' });
    return true;
  };

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h2 className="text-[17px] font-bold text-ink">سفارش‌های دریافتی</h2>
        <p className="mt-1 text-[12.5px] text-muted">
          {faNum(orders.length)} سفارش — پس از پرداخت خریدار، ارسال محموله را اینجا ثبت کنید.
        </p>
      </div>

      {orders.length === 0 ? (
        <EmptyState
          title="هنوز سفارشی دریافت نکرده‌اید"
          body="سفارش زمانی ساخته می‌شود که خریدار پیشنهاد قیمت شما را تأیید کند."
          action={
            <Link to="/mvp/seller/requests">
              <Button size="sm">بررسی درخواست‌های خرید</Button>
            </Link>
          }
        />
      ) : (
        <ul className="flex flex-col gap-3">
          {orders.map((o) => {
            const listing = db.listings.find((l) => l.id === o.listingId);
            const buyer = db.businessProfiles.find((p) => p.ownerUserId === o.buyerId);
            const ratings = ratingsOfOrder(db, o.id);
            const mine = ratings.find((r) => r.byUserId === currentUser.id);

            return (
              <li
                key={o.id}
                className={cx(
                  'rounded-card border bg-surface p-5',
                  o.status === 'delivered' ? 'border-ok/35' : 'border-line',
                )}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-[240px] flex-1">
                    <div className="mb-1.5 flex flex-wrap items-center gap-2">
                      <span className="num text-[12.5px] font-bold text-ink">{o.code}</span>
                      <Badge tone={STATUS_TONE[o.status]}>{ORDER_STATUS_LABEL[o.status]}</Badge>
                      <span className="num text-[11px] text-muted">{faDateTime(o.createdAt)}</span>
                    </div>
                    <Link
                      to={`/mvp/listing/${o.listingId}`}
                      className="text-[14px] font-semibold text-ink hover:text-pine-700"
                    >
                      {listing?.title ?? '—'}
                    </Link>
                    <p className="num mt-1.5 text-[12.5px] text-body">
                      {qty(o.quantity, listing?.unit ?? 'meter')} × {toman(o.unitPrice)} ={' '}
                      <strong className="text-ink">{toman(o.totalAmount)}</strong>
                      {o.volumeDiscountPercent > 0 && (
                        <span className="text-ok"> · تخفیف حجمی {faNum(o.volumeDiscountPercent)}٪</span>
                      )}
                    </p>
                    <p className="num text-[11.5px] text-muted">
                      خریدار: {buyer?.businessName ?? '—'} · کارمزد سامانه {toman(o.platformFee)}
                    </p>
                  </div>

                  <div className="flex flex-col items-stretch gap-2">
                    <Link to={`/mvp/order/${o.id}/proforma`}>
                      <Button variant="secondary" size="sm" className="w-full">
                        پیش‌فاکتور
                      </Button>
                    </Link>
                  </div>
                </div>

                {o.status === 'paid' && (
                  <div className="mt-4 flex flex-wrap items-end gap-3 border-t border-line pt-3">
                    <Field
                      label="شماره بارنامه یا توضیح ارسال"
                      htmlFor={`trk-${o.id}`}
                      required
                      error={errors[o.id] || undefined}
                      className="min-w-[260px] flex-1"
                    >
                      <Input
                        id={`trk-${o.id}`}
                        value={tracking[o.id] ?? ''}
                        invalid={!!errors[o.id]}
                        onChange={(e) => setTracking((p) => ({ ...p, [o.id]: e.target.value }))}
                        placeholder="مثلاً: بارنامه ۴۸۲۳۱ — باربری امین، ارسال امروز"
                      />
                    </Field>
                    <Button size="sm" onClick={() => ship(o.id, o.code)}>
                      ثبت ارسال محموله
                    </Button>
                  </div>
                )}

                {o.status === 'shipped' && (
                  <p className="mt-3 border-t border-line pt-3 text-[12.5px] text-muted">
                    محموله ارسال شده است؛ در انتظار تأیید دریافت از سوی خریدار.
                  </p>
                )}

                {o.status === 'delivered' && (
                  <div className="mt-4 border-t border-line pt-3">
                    <FormError message={undefined} />
                    {mine ? (
                      <RatingList ratings={ratings} db={db} />
                    ) : (
                      <RatingForm
                        orderId={o.id}
                        title="امتیاز شما به خریدار"
                        onSubmit={(score, comment) => rate(o.id, score, comment)}
                      />
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};
