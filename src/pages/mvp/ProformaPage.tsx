/**
 * SC-09 — پیش‌فاکتور قابل چاپ.
 *
 * سند در لحظه صدور «منجمد» می‌شود: مقادیر از نسخه ذخیره‌شده پیش‌فاکتور خوانده
 * می‌شوند و نه از سفارش جاری، تا تغییر بعدی قیمت یا کارمزد، سند صادرشده را
 * بی‌اعتبار نکند.
 */

import { Link, useNavigate, useParams } from 'react-router-dom';
import { useStore } from '../../lib/store/StoreProvider';
import { proformaOfOrder } from '../../lib/domain/queries';
import { issueProforma } from '../../lib/domain/services';
import { ORDER_STATUS_LABEL } from '../../lib/domain/transitions';
import { Badge, Button, Note } from '../../components/ui/primitives';
import { Logo } from '../../components/brand/Logo';
import { faDate, faDateTime, faNum, qty, toman } from '../../lib/format';
import { BRAND } from '../../lib/content/brand';

export const ProformaPage = () => {
  const { id = '' } = useParams();
  const { db, currentUser, run, notify } = useStore();
  const navigate = useNavigate();

  const order = db.orders.find((o) => o.id === id);
  if (!order)
    return (
      <Note kind="warn" title="سفارش یافت نشد">
        این سفارش در سامانه موجود نیست.{' '}
        <Link to="/mvp/buyer/orders" className="text-pine-700 underline">
          بازگشت به سفارش‌ها
        </Link>
      </Note>
    );

  if (!currentUser || (order.buyerId !== currentUser.id && order.sellerId !== currentUser.id))
    return (
      <Note kind="warn" title="دسترسی محدود">
        پیش‌فاکتور تنها برای دو طرف همان معامله قابل مشاهده است.
      </Note>
    );

  const proforma = proformaOfOrder(db, order.id);
  const listing = db.listings.find((l) => l.id === order.listingId);

  const issue = () => {
    const res = run((current) => issueProforma(current, currentUser.id, order.id));
    if (!res.ok) {
      notify({ tone: 'error', title: 'صدور پیش‌فاکتور انجام نشد', detail: res.errors._form });
      return;
    }
    notify({
      tone: 'success',
      title: `پیش‌فاکتور ${res.data.code} صادر شد`,
      detail: 'سند صادرشده تغییر نمی‌کند و تا پایان اعتبار قابل استناد است.',
    });
  };

  if (!proforma)
    return (
      <div className="flex flex-col gap-4">
        <div>
          <h2 className="text-[17px] font-bold text-ink">صدور پیش‌فاکتور</h2>
          <p className="mt-1 max-w-reading text-[12.5px] leading-7 text-muted">
            برای سفارش <span className="num font-medium text-ink">{order.code}</span> هنوز
            پیش‌فاکتوری صادر نشده است. با صدور سند، مقادیر فعلی (مقدار، قیمت واحد، تخفیف حجمی و
            کارمزد سامانه) در سند ثبت و قفل می‌شوند.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={issue}>صدور پیش‌فاکتور</Button>
          <Button variant="secondary" onClick={() => navigate(-1)}>
            بازگشت
          </Button>
        </div>
      </div>
    );

  const s = proforma.snapshot;

  return (
    <div className="flex flex-col gap-4">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-[17px] font-bold text-ink">
            پیش‌فاکتور <span className="num">{proforma.code}</span>
          </h2>
          <p className="num mt-1 text-[12.5px] text-muted">
            صادرشده در {faDateTime(proforma.issuedAt)} — معتبر تا {faDate(proforma.validUntil)}
          </p>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => window.print()}>چاپ یا ذخیره PDF</Button>
          <Button variant="secondary" onClick={() => navigate(-1)}>
            بازگشت
          </Button>
        </div>
      </div>

      <article className="rounded-card border border-line bg-surface p-6 print:border-0 print:p-0">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-4">
          <div className="flex items-center gap-3">
            <Logo variant="mark" height={48} />
            <div>
              <p className="font-display text-[22px] font-bold text-ink">{BRAND.name}</p>
              <p className="text-[11.5px] text-muted">{BRAND.businessTitle}</p>
            </div>
          </div>
          <div className="text-end">
            <p className="text-[15px] font-bold text-ink">پیش‌فاکتور فروش</p>
            <p className="num mt-1 text-[12.5px] text-body">شماره: {proforma.code}</p>
            <p className="num text-[12px] text-muted">تاریخ: {faDate(proforma.issuedAt)}</p>
            <p className="num text-[12px] text-muted">سفارش: {order.code}</p>
          </div>
        </header>

        <section className="grid gap-4 border-b border-line py-4 sm:grid-cols-2">
          <div>
            <p className="label-eyebrow mb-1">فروشنده</p>
            <p className="text-[13.5px] font-semibold text-ink">{s.sellerTitle}</p>
            {listing && (
              <p className="text-[12px] text-muted">
                {listing.province}، {listing.city}
              </p>
            )}
          </div>
          <div>
            <p className="label-eyebrow mb-1">خریدار</p>
            <p className="text-[13.5px] font-semibold text-ink">{s.buyerTitle}</p>
            <p className="text-[12px] text-muted">
              وضعیت سفارش: {ORDER_STATUS_LABEL[order.status]}
            </p>
          </div>
        </section>

        <table className="mt-4 w-full border-collapse">
          <thead>
            <tr className="border-b border-line-strong">
              <th className="px-2 py-2 text-start text-[12px] font-semibold text-muted">شرح کالا</th>
              <th className="px-2 py-2 text-start text-[12px] font-semibold text-muted">مقدار</th>
              <th className="px-2 py-2 text-start text-[12px] font-semibold text-muted">
                قیمت واحد
              </th>
              <th className="px-2 py-2 text-start text-[12px] font-semibold text-muted">تخفیف</th>
              <th className="px-2 py-2 text-start text-[12px] font-semibold text-muted">مبلغ کل</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-line align-top">
              <td className="px-2 py-3">
                <p className="text-[13px] font-medium text-ink">{s.listingTitle}</p>
                <p className="num text-[11.5px] text-muted">کد آگهی: {s.listingCode}</p>
                <p className="text-[11.5px] text-muted">{s.specsSummary}</p>
              </td>
              <td className="num px-2 py-3 text-[12.5px] text-body">{qty(s.quantity, s.unit)}</td>
              <td className="num px-2 py-3 text-[12.5px] text-body">
                {s.volumeDiscountPercent > 0 ? (
                  <>
                    <span className="block text-muted line-through">{toman(s.listUnitPrice)}</span>
                    <span className="text-ink">{toman(s.unitPrice)}</span>
                  </>
                ) : (
                  toman(s.unitPrice)
                )}
              </td>
              <td className="num px-2 py-3 text-[12.5px] text-body">
                {s.volumeDiscountPercent > 0 ? `${faNum(s.volumeDiscountPercent)}٪ حجمی` : '—'}
              </td>
              <td className="num px-2 py-3 text-[13px] font-semibold text-ink">
                {toman(s.subtotal)}
              </td>
            </tr>
          </tbody>
        </table>

        <section className="mt-4 flex justify-end">
          <dl className="w-full max-w-[380px] text-[12.5px]">
            <div className="flex justify-between border-b border-line py-2">
              <dt className="text-muted">جمع کالا</dt>
              <dd className="num text-ink">{toman(s.subtotal)}</dd>
            </div>
            <div className="flex justify-between border-b border-line py-2">
              <dt className="text-muted">کارمزد سامانه (بر عهده فروشنده)</dt>
              <dd className="num text-ink">{toman(s.platformFee)}</dd>
            </div>
            <div className="flex justify-between py-2">
              <dt className="text-[13.5px] font-semibold text-ink">مبلغ قابل پرداخت خریدار</dt>
              <dd className="num text-[15px] font-bold text-ink">{toman(s.total)}</dd>
            </div>
          </dl>
        </section>

        <footer className="mt-4 border-t border-line pt-3 text-[11.5px] leading-6 text-muted">
          <p>
            این پیش‌فاکتور تا <span className="num">{faDate(proforma.validUntil)}</span> معتبر است.
            کارمزد سامانه از مبلغ تسویه‌شده با فروشنده کسر می‌شود و بر مبلغ پرداختی خریدار افزوده
            نمی‌گردد.
          </p>
          <p className="mt-1">
            سند آزمایشی: این نسخه از سامانه هیچ تراکنش مالی واقعی انجام نمی‌دهد و پرداخت در آن
            شبیه‌سازی‌شده است.
          </p>
        </footer>
      </article>

      <div className="no-print">
        <Badge tone="outline">سند صادرشده تغییر نمی‌کند؛ صدور مجدد همین سند را برمی‌گرداند.</Badge>
      </div>
    </div>
  );
};
