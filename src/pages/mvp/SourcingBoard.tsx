/**
 * SC-10 — تابلوی اعلام نیاز خرید.
 *
 * جریان معکوس بازارگاه: خریدار نیازش را اعلام می‌کند و فروشندگان از میان
 * آگهی‌های فعال خودشان پیشنهاد می‌دهند. پذیرش یک پیشنهاد، همان زنجیره
 * درخواست ← پیشنهاد قیمت ← سفارش را تغذیه می‌کند و مسیر موازی نمی‌سازد.
 */

import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useStore } from '../../lib/store/StoreProvider';
import {
  listingsOfSeller,
  offersForSourcing,
  openSourcingRequests,
  sourcingOfBuyer,
} from '../../lib/domain/queries';
import {
  acceptSupplyOffer,
  closeSourcingRequest,
  createSourcingRequest,
  submitSupplyOffer,
} from '../../lib/domain/services';
import { SOURCING_STATUS_LABEL, SUPPLY_OFFER_STATUS_LABEL } from '../../lib/domain/transitions';
import type { QualityGrade, SourcingRequest } from '../../lib/domain/types';
import {
  Badge,
  Button,
  EmptyState,
  Field,
  FormError,
  Input,
  Note,
  Select,
  Textarea,
  cx,
} from '../../components/ui/primitives';
import { faDate, faNum, parseNum, qty, toman } from '../../lib/format';

const GRADES: QualityGrade[] = ['A', 'B', 'C'];

const STATUS_TONE = {
  open: 'pine',
  fulfilled: 'ok',
  closed: 'neutral',
  expired: 'warn',
} as const;

/* ---------------------------- فرم ثبت اعلام نیاز ---------------------------- */

const NeedForm = ({ onDone }: { onDone: () => void }) => {
  const { db, currentUser, run, notify } = useStore();
  const [form, setForm] = useState({
    categoryId: '',
    title: '',
    quantity: '',
    maxUnitPrice: '',
    minQualityGrade: '' as QualityGrade | '',
    specNotes: '',
    deadlineDays: '۷',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const set = (k: keyof typeof form, v: string) => setForm((p) => ({ ...p, [k]: v }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    const res = run((current) =>
      createSourcingRequest(current, currentUser.id, {
        categoryId: form.categoryId,
        title: form.title,
        quantity: parseNum(form.quantity),
        maxUnitPrice: parseNum(form.maxUnitPrice),
        minQualityGrade: form.minQualityGrade,
        specNotes: form.specNotes,
        deadlineDays: parseNum(form.deadlineDays),
      }),
    );
    if (!res.ok) {
      setErrors(res.errors);
      return;
    }
    setErrors({});
    notify({
      tone: 'success',
      title: `اعلام نیاز ${res.data.code} ثبت شد`,
      detail: 'فروشندگان می‌توانند از آگهی‌های فعال خود به این نیاز پیشنهاد بدهند.',
    });
    onDone();
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4 rounded-card border border-line bg-surface p-5">
      <h3 className="text-[15px] font-bold text-ink">ثبت اعلام نیاز خرید</h3>
      <FormError message={errors._form} />

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="دسته پارچه" htmlFor="need-cat" required error={errors.categoryId}>
          <Select
            id="need-cat"
            value={form.categoryId}
            invalid={!!errors.categoryId}
            onChange={(e) => set('categoryId', e.target.value)}
          >
            <option value="">انتخاب کنید…</option>
            {db.categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </Select>
        </Field>

        <Field
          label="حداقل درجه کیفی قابل پذیرش"
          htmlFor="need-grade"
          required
          error={errors.minQualityGrade}
          hint="پیشنهادهایی با درجه پایین‌تر از این، پذیرفته نمی‌شوند."
        >
          <Select
            id="need-grade"
            value={form.minQualityGrade}
            invalid={!!errors.minQualityGrade}
            onChange={(e) => set('minQualityGrade', e.target.value)}
          >
            <option value="">انتخاب کنید…</option>
            {GRADES.map((g) => (
              <option key={g} value={g}>
                درجه {g}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      <Field label="عنوان نیاز" htmlFor="need-title" required error={errors.title}>
        <Input
          id="need-title"
          value={form.title}
          invalid={!!errors.title}
          onChange={(e) => set('title', e.target.value)}
          placeholder="مثلاً: نیاز به پارچه مبلمان تیره برای سفارش ۸۰ دست مبل"
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="مقدار مورد نیاز" htmlFor="need-qty" required error={errors.quantity}>
          <Input
            id="need-qty"
            value={form.quantity}
            invalid={!!errors.quantity}
            onChange={(e) => set('quantity', e.target.value)}
            inputMode="numeric"
          />
        </Field>
        <Field label="سقف قیمت واحد (تومان)" htmlFor="need-price" required error={errors.maxUnitPrice}>
          <Input
            id="need-price"
            value={form.maxUnitPrice}
            invalid={!!errors.maxUnitPrice}
            onChange={(e) => set('maxUnitPrice', e.target.value)}
            inputMode="numeric"
          />
        </Field>
        <Field label="مهلت پاسخ (روز)" htmlFor="need-days" required error={errors.deadlineDays}>
          <Input
            id="need-days"
            value={form.deadlineDays}
            invalid={!!errors.deadlineDays}
            onChange={(e) => set('deadlineDays', e.target.value)}
            inputMode="numeric"
          />
        </Field>
      </div>

      <Field label="مشخصات فنی مورد انتظار" htmlFor="need-notes" error={errors.specNotes}>
        <Textarea
          id="need-notes"
          value={form.specNotes}
          onChange={(e) => set('specNotes', e.target.value)}
          placeholder="عرض، گراماژ، رنگ، کاربرد و هر شرط فنی دیگر"
        />
      </Field>

      <div className="flex gap-2">
        <Button type="submit">ثبت اعلام نیاز</Button>
        <Button type="button" variant="secondary" onClick={onDone}>
          انصراف
        </Button>
      </div>
    </form>
  );
};

/* ------------------------- فرم پیشنهاد تأمین فروشنده ------------------------- */

const OfferForm = ({ need }: { need: SourcingRequest }) => {
  const { db, currentUser, run, notify } = useStore();
  const [form, setForm] = useState({ listingId: '', quantity: '', unitPrice: '', note: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});

  if (!currentUser) return null;
  const myActive = listingsOfSeller(db, currentUser.id).filter(
    (l) => l.status === 'active' && l.categoryId === need.categoryId,
  );

  if (myActive.length === 0)
    return (
      <Note kind="warn" title="آگهی منطبقی ندارید">
        برای پیشنهاد دادن به این نیاز، باید آگهی فعالی در دسته «
        {db.categories.find((c) => c.id === need.categoryId)?.title}» داشته باشید.{' '}
        <Link to="/mvp/seller/new" className="text-pine-700 underline">
          ثبت آگهی جدید
        </Link>
      </Note>
    );

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = run((current) =>
      submitSupplyOffer(current, currentUser.id, need.id, {
        listingId: form.listingId,
        quantity: parseNum(form.quantity),
        unitPrice: parseNum(form.unitPrice),
        note: form.note,
      }),
    );
    if (!res.ok) {
      setErrors(res.errors);
      return;
    }
    setErrors({});
    setForm({ listingId: '', quantity: '', unitPrice: '', note: '' });
    notify({
      tone: 'success',
      title: `پیشنهاد ${res.data.code} ثبت شد`,
      detail: 'نتیجه پس از بررسی خریدار اعلام می‌شود.',
    });
  };

  return (
    <form onSubmit={submit} className="mt-3 flex flex-col gap-3 rounded-lg border border-line bg-raised p-4">
      <p className="label-eyebrow">پیشنهاد تأمین از آگهی‌های شما</p>
      <FormError message={errors._form} />

      <Field label="آگهی" htmlFor={`off-l-${need.id}`} required error={errors.listingId}>
        <Select
          id={`off-l-${need.id}`}
          value={form.listingId}
          invalid={!!errors.listingId}
          onChange={(e) => setForm((p) => ({ ...p, listingId: e.target.value }))}
        >
          <option value="">انتخاب آگهی…</option>
          {myActive.map((l) => (
            <option key={l.id} value={l.id}>
              {l.code} — {l.title} (موجودی {l.availableQuantity})
            </option>
          ))}
        </Select>
      </Field>

      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="مقدار پیشنهادی" htmlFor={`off-q-${need.id}`} required error={errors.quantity}>
          <Input
            id={`off-q-${need.id}`}
            value={form.quantity}
            invalid={!!errors.quantity}
            onChange={(e) => setForm((p) => ({ ...p, quantity: e.target.value }))}
            inputMode="numeric"
          />
        </Field>
        <Field
          label="قیمت واحد پیشنهادی (تومان)"
          htmlFor={`off-p-${need.id}`}
          required
          error={errors.unitPrice}
          hint={`سقف خریدار: ${toman(need.maxUnitPrice)}`}
        >
          <Input
            id={`off-p-${need.id}`}
            value={form.unitPrice}
            invalid={!!errors.unitPrice}
            onChange={(e) => setForm((p) => ({ ...p, unitPrice: e.target.value }))}
            inputMode="numeric"
          />
        </Field>
      </div>

      <Field label="توضیح" htmlFor={`off-n-${need.id}`}>
        <Input
          id={`off-n-${need.id}`}
          value={form.note}
          onChange={(e) => setForm((p) => ({ ...p, note: e.target.value }))}
          placeholder="مثلاً: امکان ارسال نمونه پیش از سفارش"
        />
      </Field>

      <div>
        <Button type="submit" size="sm">
          ثبت پیشنهاد تأمین
        </Button>
      </div>
    </form>
  );
};

/* --------------------------------- صفحه --------------------------------- */

export const SourcingBoard = () => {
  const { db, currentUser, run, notify } = useStore();
  const navigate = useNavigate();
  const [showForm, setShowForm] = useState(false);

  if (!currentUser)
    return (
      <Note kind="warn" title="برای استفاده از تابلوی نیاز، وارد شوید">
        خریدار می‌تواند نیاز خرید ثبت کند و فروشنده از آگهی‌های فعال خود پیشنهاد بدهد.{' '}
        <Link to="/mvp/login" className="text-pine-700 underline">
          ورود با حساب دمو
        </Link>
      </Note>
    );

  const isBuyer = currentUser.role === 'buyer';
  const needs = isBuyer ? sourcingOfBuyer(db, currentUser.id) : openSourcingRequests(db);

  const accept = (offerId: string, code: string) => {
    const res = run((current) => acceptSupplyOffer(current, currentUser.id, offerId));
    if (!res.ok) {
      notify({ tone: 'error', title: `پذیرش ${code} انجام نشد`, detail: res.errors._form });
      return;
    }
    notify({
      tone: 'success',
      title: `درخواست خرید ${res.data.code} ساخته شد`,
      detail: 'برای رزرو موجودی، پیشنهاد را در صفحه «درخواست‌های من» تأیید کنید.',
    });
    navigate('/mvp/buyer/requests');
  };

  const close = (needId: string, code: string) => {
    const res = run((current) => closeSourcingRequest(current, currentUser.id, needId));
    if (!res.ok) {
      notify({ tone: 'error', title: 'بستن اعلام نیاز انجام نشد', detail: res.errors._form });
      return;
    }
    notify({ tone: 'info', title: `اعلام نیاز ${code} بسته شد` });
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-[17px] font-bold text-ink">
            {isBuyer ? 'اعلام نیازهای خرید من' : 'نیازهای باز خریداران'}
          </h2>
          <p className="mt-1 max-w-reading text-[12.5px] leading-7 text-muted">
            {isBuyer
              ? 'به جای جست‌وجو میان آگهی‌ها، نیازتان را اعلام کنید تا فروشندگان از موجودی خود پیشنهاد بدهند. با پذیرش یک پیشنهاد، همان چرخه همیشگی درخواست و سفارش آغاز می‌شود.'
              : 'خریدارانی که نیازشان را اعلام کرده‌اند. اگر آگهی فعالی در همان دسته دارید، می‌توانید پیشنهاد تأمین ثبت کنید.'}
          </p>
        </div>
        {isBuyer && !showForm && <Button onClick={() => setShowForm(true)}>ثبت اعلام نیاز</Button>}
      </div>

      {isBuyer && showForm && <NeedForm onDone={() => setShowForm(false)} />}

      {needs.length === 0 ? (
        <EmptyState
          title={isBuyer ? 'هنوز نیازی اعلام نکرده‌اید' : 'در حال حاضر نیاز بازی ثبت نشده است'}
          body={
            isBuyer
              ? 'با ثبت اعلام نیاز، به جای گشتن میان آگهی‌ها، عرضه به سمت شما می‌آید.'
              : 'هر زمان خریداری نیاز تازه‌ای ثبت کند، در همین صفحه نمایش داده می‌شود.'
          }
          action={
            isBuyer ? (
              <Button size="sm" onClick={() => setShowForm(true)}>
                ثبت اعلام نیاز
              </Button>
            ) : (
              <Link to="/mvp">
                <Button size="sm" variant="secondary">
                  رفتن به بازارگاه
                </Button>
              </Link>
            )
          }
        />
      ) : (
        <ul className="flex flex-col gap-4">
          {needs.map((need) => {
            const offers = offersForSourcing(db, need.id);
            const category = db.categories.find((c) => c.id === need.categoryId);
            const expired = new Date(need.deadline).getTime() < Date.now();

            return (
              <li
                key={need.id}
                className="rounded-card border border-line bg-surface p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-[260px] flex-1">
                    <div className="mb-1.5 flex flex-wrap items-center gap-2">
                      <span className="num text-[12.5px] font-bold text-ink">{need.code}</span>
                      <Badge tone={STATUS_TONE[need.status]}>
                        {SOURCING_STATUS_LABEL[need.status]}
                      </Badge>
                      {expired && need.status === 'open' && <Badge tone="warn">مهلت گذشته</Badge>}
                      <Badge tone="neutral">{category?.title ?? '—'}</Badge>
                    </div>
                    <h3 className="text-[14.5px] font-semibold leading-7 text-ink">{need.title}</h3>
                    <p className="num mt-1.5 text-[12.5px] text-body">
                      {qty(need.quantity, need.unit)} · سقف قیمت {toman(need.maxUnitPrice)} · حداقل
                      درجه {need.minQualityGrade}
                    </p>
                    {need.specNotes && (
                      <p className="mt-1.5 text-[12px] leading-7 text-muted">{need.specNotes}</p>
                    )}
                    <p className="num mt-1.5 text-[11.5px] text-muted">
                      مهلت پاسخ: {faDate(need.deadline)}
                    </p>
                  </div>

                  <div className="flex flex-col items-end gap-2">
                    <span className="num text-[12px] text-muted">
                      {faNum(offers.length)} پیشنهاد دریافتی
                    </span>
                    {isBuyer && need.status === 'open' && (
                      <Button variant="quiet" size="sm" onClick={() => close(need.id, need.code)}>
                        بستن اعلام نیاز
                      </Button>
                    )}
                  </div>
                </div>

                {/* پیشنهادهای دریافتی — خریدار همه را می‌بیند، فروشنده فقط پیشنهاد خودش را */}
                {offers.length > 0 && (
                  <ul className="mt-4 flex flex-col gap-2 border-t border-line pt-3">
                    {offers
                      .filter((o) => isBuyer || o.sellerId === currentUser.id)
                      .map((o) => {
                        const listing = db.listings.find((l) => l.id === o.listingId);
                        const seller = db.businessProfiles.find((p) => p.ownerUserId === o.sellerId);
                        return (
                          <li
                            key={o.id}
                            className={cx(
                              'flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3',
                              o.status === 'accepted'
                                ? 'border-ok/40 bg-[color-mix(in_srgb,var(--ok)_7%,transparent)]'
                                : 'border-line bg-raised',
                            )}
                          >
                            <div className="min-w-[220px] flex-1">
                              <div className="mb-1 flex flex-wrap items-center gap-2">
                                <span className="num text-[12px] font-bold text-ink">{o.code}</span>
                                <Badge
                                  tone={
                                    o.status === 'accepted'
                                      ? 'ok'
                                      : o.status === 'pending'
                                        ? 'warn'
                                        : 'neutral'
                                  }
                                >
                                  {SUPPLY_OFFER_STATUS_LABEL[o.status]}
                                </Badge>
                              </div>
                              <p className="text-[12.5px] text-body">
                                {seller?.businessName ?? 'فروشنده'} —{' '}
                                <Link
                                  to={`/mvp/listing/${o.listingId}`}
                                  className="text-pine-700 hover:underline"
                                >
                                  {listing?.title ?? '—'}
                                </Link>
                              </p>
                              <p className="num mt-1 text-[12.5px] text-body">
                                {qty(o.quantity, need.unit)} × {toman(o.unitPrice)} ={' '}
                                <strong className="text-ink">
                                  {toman(o.quantity * o.unitPrice)}
                                </strong>
                              </p>
                              {o.note && (
                                <p className="mt-1 text-[11.5px] leading-6 text-muted">{o.note}</p>
                              )}
                            </div>
                            {isBuyer && o.status === 'pending' && need.status === 'open' && (
                              <Button size="sm" onClick={() => accept(o.id, o.code)}>
                                پذیرش این پیشنهاد
                              </Button>
                            )}
                          </li>
                        );
                      })}
                  </ul>
                )}

                {!isBuyer && need.status === 'open' && !expired && <OfferForm need={need} />}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};
