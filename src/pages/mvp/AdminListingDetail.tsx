/**
 * جزئیات آگهی در پنل مدیر — نمای کامل یک آگهی به‌همراه اقدام‌های داوری.
 *
 * این صفحه از ردیف‌های جدول «همه آگهی‌های سامانه» باز می‌شود و همه چیزی را که
 * مدیر برای تصمیم‌گیری لازم دارد یک‌جا نشان می‌دهد: مشخصات فنی، تفکیک موجودی،
 * تصاویر، سابقه تغییر موجودی و وضعیت داوری.
 */

import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowRight, Check, Pause, Play, X } from 'lucide-react';
import { useStore } from '../../lib/store/StoreProvider';
import { imagesOfListing, txOfListing } from '../../lib/domain/queries';
import { moderateListing, toggleListingPause } from '../../lib/domain/services';
import { LISTING_STATUS_LABEL } from '../../lib/domain/transitions';
import { SpecTable } from '../../components/mvp/SpecTable';
import { GradeBadge, StatusBadge } from '../../components/mvp/ListingCard';
import { LedgerBar } from '../../components/charts/LedgerBar';
import {
  Badge,
  Button,
  Field,
  FormError,
  Note,
  Textarea,
} from '../../components/ui/primitives';
import { faDateTime, faNum, qty, toman } from '../../lib/format';

const TX_LABEL: Record<string, string> = {
  initial: 'ثبت موجودی اولیه',
  reserve: 'رزرو موجودی',
  release: 'آزادسازی رزرو',
  commit: 'قطعی‌سازی فروش',
  adjust: 'اصلاح دستی',
};

export const AdminListingDetail = () => {
  const { id = '' } = useParams();
  const { db, currentUser, run, notify } = useStore();
  const navigate = useNavigate();
  const [note, setNote] = useState('');
  const [rejecting, setRejecting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  if (!currentUser || currentUser.role !== 'admin')
    return (
      <Note kind="warn" title="دسترسی محدود">
        این صفحه تنها برای مدیر سامانه در دسترس است.{' '}
        <Link to="/mvp/login" className="text-pine-700 underline">
          ورود با حساب مدیر
        </Link>
      </Note>
    );

  const listing = db.listings.find((l) => l.id === id);
  if (!listing)
    return (
      <Note kind="warn" title="آگهی یافت نشد">
        <Link to="/mvp/admin" className="text-pine-700 underline">
          بازگشت به پنل داوری
        </Link>
      </Note>
    );

  const category = db.categories.find((c) => c.id === listing.categoryId) ?? null;
  const seller = db.users.find((u) => u.id === listing.sellerId);
  const profile = db.businessProfiles.find((p) => p.ownerUserId === listing.sellerId);
  const images = imagesOfListing(db, listing.id);
  const transactions = txOfListing(db, listing.id).sort(
    (a, b) => +new Date(b.createdAt) - +new Date(a.createdAt),
  );
  const requests = db.purchaseRequests.filter((r) => r.listingId === listing.id);
  const orders = db.orders.filter((o) => o.listingId === listing.id);

  const decide = (decision: 'approve' | 'reject') => {
    const result = run((current) =>
      moderateListing(
        current,
        currentUser.id,
        listing.id,
        decision,
        decision === 'approve' ? 'تأییدشده در داوری' : note,
      ),
    );
    if (!result.ok) {
      setErrors(result.errors);
      notify({
        tone: 'error',
        title: 'داوری انجام نشد',
        detail: result.errors.note ?? result.errors._form,
      });
      return;
    }
    setErrors({});
    setRejecting(false);
    setNote('');
    notify({
      tone: decision === 'approve' ? 'success' : 'info',
      title: `آگهی ${listing.code} ${decision === 'approve' ? 'تأیید و منتشر شد' : 'رد شد'}`,
    });
  };

  const togglePause = () => {
    const result = run((current) => toggleListingPause(current, listing.sellerId, listing.id));
    if (!result.ok) {
      notify({ tone: 'error', title: 'تغییر وضعیت انجام نشد', detail: result.errors._form });
      return;
    }
    notify({ tone: 'info', title: `وضعیت آگهی ${listing.code} تغییر کرد` });
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="mb-1 flex flex-wrap items-center gap-2">
            <span className="num text-[13px] font-bold text-ink">{listing.code}</span>
            <StatusBadge status={listing.status} />
            <GradeBadge grade={listing.qualityGrade} />
          </div>
          <h2 className="text-[17px] font-bold text-ink">{listing.title}</h2>
        </div>
        <div className="flex gap-2">
          <Link to={`/mvp/listing/${listing.id}`}>
            <Button variant="secondary" size="sm">
              نمای عمومی آگهی
            </Button>
          </Link>
          <Button variant="quiet" size="sm" onClick={() => navigate('/mvp/admin')}>
            <ArrowRight size={15} aria-hidden />
            بازگشت به پنل
          </Button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-4">
          {/* مشخصات فنی */}
          <section className="rounded-card border border-line bg-surface p-5">
            <h3 className="mb-3 text-[15px] font-bold text-ink">شناسنامه فنی</h3>
            <SpecTable listing={listing} category={category} />
            <p className="mt-3 max-w-reading text-[12.5px] leading-7 text-body">
              {listing.description}
            </p>
            {listing.defects && (
              <p className="mt-3 rounded-lg border border-clay-600/30 bg-clay-100 px-3 py-2 text-[12px] leading-7 text-body">
                ایراد اعلام‌شده: {listing.defects}
              </p>
            )}
            {listing.volumeTiers.length > 0 && (
              <div className="mt-3 rounded-lg border border-line bg-raised p-3">
                <p className="label-eyebrow mb-1.5">پله‌های تخفیف حجمی</p>
                <ul className="flex flex-col gap-1">
                  {listing.volumeTiers.map((t) => (
                    <li key={t.minQuantity} className="num text-[12px] text-body">
                      از {qty(t.minQuantity, listing.unit)} به بالا — {faNum(t.discountPercent)}٪
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          {/* دفتر موجودی */}
          <section className="rounded-card border border-line bg-surface p-5">
            <h3 className="mb-3 text-[15px] font-bold text-ink">دفتر موجودی</h3>
            <LedgerBar
              total={listing.totalQuantity}
              available={listing.availableQuantity}
              reserved={listing.reservedQuantity}
              sold={listing.soldQuantity}
              unit={listing.unit}
            />
            <div className="thin-scroll mt-4 overflow-x-auto">
              <table className="w-full min-w-[520px] text-[12px]">
                <thead>
                  <tr className="border-b border-line text-muted">
                    <th className="p-2 text-start font-medium">رویداد</th>
                    <th className="p-2 text-start font-medium">مقدار</th>
                    <th className="p-2 text-start font-medium">قابل عرضه پس از رویداد</th>
                    <th className="p-2 text-start font-medium">زمان</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((t) => (
                    <tr key={t.id} className="border-b border-line last:border-0">
                      <td className="p-2 text-body">{TX_LABEL[t.kind] ?? t.kind}</td>
                      <td className="num p-2">{faNum(t.quantity)}</td>
                      <td className="num p-2">{faNum(t.snapshot.available)}</td>
                      <td className="num p-2 text-muted">{faDateTime(t.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        <div className="flex flex-col gap-4">
          {/* فروشنده */}
          <section className="rounded-card border border-line bg-surface p-5">
            <h3 className="mb-3 text-[15px] font-bold text-ink">فروشنده</h3>
            <dl className="flex flex-col gap-2 text-[12.5px]">
              {[
                ['کسب‌وکار', profile?.businessName ?? '—'],
                ['نوع فعالیت', profile?.businessType ?? '—'],
                ['مسئول', seller?.fullName ?? '—'],
                ['موقعیت', `${listing.province}، ${listing.city}`],
                ['تاریخ ثبت آگهی', faDateTime(listing.createdAt)],
                ['آخرین تغییر', faDateTime(listing.updatedAt)],
              ].map(([k, v]) => (
                <div key={k} className="flex items-baseline justify-between gap-3 border-b border-line pb-1.5">
                  <dt className="text-muted">{k}</dt>
                  <dd className="num text-ink">{v}</dd>
                </div>
              ))}
            </dl>
            {profile?.verified && (
              <div className="mt-3">
                <Badge tone="ok">کسب‌وکار تأییدشده</Badge>
              </div>
            )}
          </section>

          {/* قیمت و فعالیت */}
          <section className="rounded-card border border-line bg-surface p-5">
            <h3 className="mb-3 text-[15px] font-bold text-ink">قیمت و فعالیت</h3>
            <dl className="flex flex-col gap-2 text-[12.5px]">
              {[
                ['قیمت واحد', toman(listing.pricePerUnit)],
                ['حداقل سفارش', qty(listing.minOrderQuantity, listing.unit)],
                ['درخواست خرید', `${faNum(requests.length)} مورد`],
                ['سفارش', `${faNum(orders.length)} مورد`],
                ['وضعیت داوری', LISTING_STATUS_LABEL[listing.status]],
              ].map(([k, v]) => (
                <div key={k} className="flex items-baseline justify-between gap-3 border-b border-line pb-1.5">
                  <dt className="text-muted">{k}</dt>
                  <dd className="num text-ink">{v}</dd>
                </div>
              ))}
            </dl>
            {listing.moderationNote && (
              <p className="mt-3 rounded-lg border border-line bg-raised px-3 py-2 text-[12px] leading-7 text-body">
                یادداشت داوری: {listing.moderationNote}
              </p>
            )}
          </section>

          {/* تصاویر */}
          {images.length > 0 && (
            <section className="rounded-card border border-line bg-surface p-5">
              <h3 className="mb-3 text-[15px] font-bold text-ink">تصاویر</h3>
              <div className="grid grid-cols-2 gap-2">
                {images.map((img) => (
                  <figure key={img.id} className="flex flex-col gap-1">
                    <img
                      src={img.src}
                      alt={img.caption}
                      className="h-24 w-full rounded-lg border border-line object-cover"
                    />
                    <figcaption className="text-[10.5px] text-muted">
                      {img.caption}
                      {img.isDefectEvidence && ' · مستند ایراد'}
                    </figcaption>
                  </figure>
                ))}
              </div>
            </section>
          )}

          {/* اقدام‌های مدیریتی */}
          <section className="rounded-card border border-pine-700/25 bg-surface p-5">
            <h3 className="mb-3 text-[15px] font-bold text-ink">اقدام مدیریتی</h3>
            <FormError message={errors._form} />

            {listing.status === 'pending' && (
              <div className="flex flex-col gap-2">
                <Button onClick={() => decide('approve')}>
                  <Check size={16} aria-hidden />
                  تأیید و انتشار آگهی
                </Button>
                <Button variant="danger" onClick={() => setRejecting((v) => !v)}>
                  <X size={16} aria-hidden />
                  رد آگهی
                </Button>
              </div>
            )}

            {(listing.status === 'active' || listing.status === 'paused') && (
              <Button variant="secondary" onClick={togglePause}>
                {listing.status === 'active' ? (
                  <>
                    <Pause size={16} aria-hidden />
                    توقف موقت نمایش آگهی
                  </>
                ) : (
                  <>
                    <Play size={16} aria-hidden />
                    بازگرداندن آگهی به بازار
                  </>
                )}
              </Button>
            )}

            {listing.status === 'rejected' && (
              <p className="text-[12.5px] leading-7 text-muted">
                این آگهی رد شده است. فروشنده پس از اصلاح می‌تواند دوباره آن را برای داوری بفرستد.
              </p>
            )}

            {rejecting && (
              <div className="mt-3 border-t border-line pt-3">
                <Field
                  label="دلیل رد آگهی"
                  htmlFor="adm-detail-note"
                  required
                  error={errors.note}
                  hint="حداقل ۵ نویسه — این دلیل برای فروشنده نمایش داده می‌شود."
                >
                  <Textarea
                    id="adm-detail-note"
                    value={note}
                    invalid={!!errors.note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="مثلاً: مشخصات فنی با تصویر پیوست همخوانی ندارد."
                  />
                </Field>
                <div className="mt-3 flex gap-2">
                  <Button variant="danger" size="sm" onClick={() => decide('reject')}>
                    ثبت رد آگهی
                  </Button>
                  <Button variant="quiet" size="sm" onClick={() => setRejecting(false)}>
                    انصراف
                  </Button>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
