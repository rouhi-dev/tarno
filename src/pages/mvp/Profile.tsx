/** پروفایل کاربر — مشخصات حساب، پرونده کسب‌وکار، تغییر رمز و کارنامه معامله. */

import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { KeyRound, Save, ShieldCheck, Star } from 'lucide-react';
import { useStore } from '../../lib/store/StoreProvider';
import { changePassword, ratingSummary, updateBusinessProfile } from '../../lib/domain/services';
import {
  listingsOfSeller,
  ordersOfBuyer,
  ordersOfSeller,
  profileOfUser,
} from '../../lib/domain/queries';
import {
  Badge,
  Button,
  Field,
  FormError,
  Input,
  Note,
  Stat,
} from '../../components/ui/primitives';
import { Stars } from '../../components/mvp/Rating';
import { faDate, faNum, toman } from '../../lib/format';

const ROLE_LABEL: Record<string, string> = {
  seller: 'فروشنده',
  buyer: 'خریدار',
  admin: 'مدیر سامانه',
};

export const Profile = () => {
  const { db, currentUser, run, notify } = useStore();

  const profile = currentUser ? profileOfUser(db, currentUser.id) : null;
  const [bizForm, setBizForm] = useState({
    businessName: profile?.businessName ?? '',
    businessType: profile?.businessType ?? '',
    province: profile?.province ?? '',
    city: profile?.city ?? '',
  });
  const [bizErrors, setBizErrors] = useState<Record<string, string>>({});
  const [passForm, setPassForm] = useState({ current: '', next: '', repeat: '' });
  const [passErrors, setPassErrors] = useState<Record<string, string>>({});

  if (!currentUser)
    return (
      <Note kind="warn" title="برای دیدن پروفایل وارد شوید">
        <Link to="/mvp/login" className="text-pine-700 underline">
          ورود به سامانه
        </Link>
      </Note>
    );

  const rating = ratingSummary(db, currentUser.id);
  const sellerListings = currentUser.role === 'seller' ? listingsOfSeller(db, currentUser.id) : [];
  const orders =
    currentUser.role === 'seller'
      ? ordersOfSeller(db, currentUser.id)
      : ordersOfBuyer(db, currentUser.id);
  const settled = orders.filter((o) => o.status !== 'cancelled' && o.status !== 'payment_failed');

  const saveProfile = (event: FormEvent) => {
    event.preventDefault();
    const result = run((current) => updateBusinessProfile(current, currentUser.id, bizForm));
    if (!result.ok) {
      setBizErrors(result.errors);
      return;
    }
    setBizErrors({});
    notify({ tone: 'success', title: 'پرونده کسب‌وکار به‌روز شد' });
  };

  const savePassword = (event: FormEvent) => {
    event.preventDefault();
    const result = run((current) => changePassword(current, currentUser.id, passForm));
    if (!result.ok) {
      setPassErrors(result.errors);
      return;
    }
    setPassErrors({});
    setPassForm({ current: '', next: '', repeat: '' });
    notify({ tone: 'success', title: 'رمز عبور تغییر کرد' });
  };

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h2 className="text-[17px] font-bold text-ink">پروفایل کاربری</h2>
        <p className="mt-1 text-[12.5px] text-muted">
          مشخصات حساب، پرونده کسب‌وکار و کارنامه معامله‌های شما در تارنو.
        </p>
      </div>

      {/* خلاصه حساب */}
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <div className="rounded-card border border-line bg-surface p-5">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-[15.5px] font-bold text-ink">{currentUser.fullName}</h3>
            <Badge tone="pine">{ROLE_LABEL[currentUser.role]}</Badge>
            {profile?.verified && (
              <Badge tone="ok">
                <ShieldCheck size={12} aria-hidden className="inline" /> کسب‌وکار تأییدشده
              </Badge>
            )}
          </div>
          <dl className="mt-4 flex flex-col gap-2 text-[12.5px]">
            {[
              ['نام کاربری', currentUser.username],
              ['شماره موبایل', currentUser.phone || '—'],
              ['عضویت از', faDate(currentUser.createdAt)],
            ].map(([k, v]) => (
              <div key={k} className="flex items-baseline justify-between gap-3 border-b border-line pb-1.5">
                <dt className="text-muted">{k}</dt>
                <dd className="num text-ink" dir={k === 'نام کاربری' ? 'ltr' : undefined}>
                  {v}
                </dd>
              </div>
            ))}
          </dl>

          <div className="mt-4 flex items-center gap-3 rounded-lg border border-line bg-raised p-3">
            <Star size={18} aria-hidden className="text-warn" />
            <div>
              <p className="text-[12.5px] text-body">
                {rating.count > 0 ? (
                  <>
                    میانگین امتیاز <span className="num font-bold text-ink">{faNum(rating.average, 1)}</span> از{' '}
                    <span className="num">{faNum(rating.count)}</span> معامله
                  </>
                ) : (
                  'هنوز امتیازی ثبت نشده است.'
                )}
              </p>
              {rating.count > 0 && <Stars score={Math.round(rating.average)} />}
            </div>
          </div>
        </div>

        <div className="rounded-card border border-line bg-surface p-5">
          <p className="label-eyebrow mb-3">کارنامه در تارنو</p>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            {currentUser.role === 'seller' && (
              <>
                <Stat label="آگهی ثبت‌شده" value={faNum(sellerListings.length)} />
                <Stat
                  label="آگهی فعال"
                  value={faNum(sellerListings.filter((l) => l.status === 'active').length)}
                  tone="pine"
                />
              </>
            )}
            <Stat label="سفارش" value={faNum(settled.length)} />
            <Stat
              label="سفارش تحویل‌شده"
              value={faNum(orders.filter((o) => o.status === 'delivered').length)}
              tone="ok"
            />
            <Stat
              label="ارزش معامله"
              value={toman(settled.reduce((a, o) => a + o.totalAmount, 0))}
            />
          </div>
        </div>
      </div>

      {/* پرونده کسب‌وکار */}
      {currentUser.role !== 'admin' && (
        <form onSubmit={saveProfile} className="rounded-card border border-line bg-surface p-5">
          <h3 className="mb-4 text-[15px] font-bold text-ink">پرونده کسب‌وکار</h3>
          <FormError message={bizErrors._form} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="نام کسب‌وکار" htmlFor="pf-biz" required error={bizErrors.businessName}>
              <Input
                id="pf-biz"
                value={bizForm.businessName}
                invalid={!!bizErrors.businessName}
                onChange={(e) => setBizForm((p) => ({ ...p, businessName: e.target.value }))}
              />
            </Field>
            <Field label="نوع فعالیت" htmlFor="pf-type" required error={bizErrors.businessType}>
              <Input
                id="pf-type"
                value={bizForm.businessType}
                invalid={!!bizErrors.businessType}
                onChange={(e) => setBizForm((p) => ({ ...p, businessType: e.target.value }))}
                placeholder="مثلاً: کارخانه بافندگی"
              />
            </Field>
            <Field label="استان" htmlFor="pf-prov">
              <Input
                id="pf-prov"
                value={bizForm.province}
                onChange={(e) => setBizForm((p) => ({ ...p, province: e.target.value }))}
              />
            </Field>
            <Field label="شهر" htmlFor="pf-city">
              <Input
                id="pf-city"
                value={bizForm.city}
                onChange={(e) => setBizForm((p) => ({ ...p, city: e.target.value }))}
              />
            </Field>
          </div>
          <div className="mt-4">
            <Button type="submit">
              <Save size={16} aria-hidden />
              ذخیره تغییرات
            </Button>
          </div>
        </form>
      )}

      {/* تغییر رمز */}
      <form onSubmit={savePassword} className="rounded-card border border-line bg-surface p-5">
        <h3 className="mb-4 text-[15px] font-bold text-ink">تغییر رمز عبور</h3>
        <FormError message={passErrors._form} />
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="رمز فعلی" htmlFor="pf-cur" required error={passErrors.current}>
            <Input
              id="pf-cur"
              type="password"
              dir="ltr"
              autoComplete="current-password"
              value={passForm.current}
              invalid={!!passErrors.current}
              onChange={(e) => setPassForm((p) => ({ ...p, current: e.target.value }))}
            />
          </Field>
          <Field
            label="رمز تازه"
            htmlFor="pf-new"
            required
            error={passErrors.next}
            hint="دست‌کم ۸ نویسه، شامل حرف و رقم."
          >
            <Input
              id="pf-new"
              type="password"
              dir="ltr"
              autoComplete="new-password"
              value={passForm.next}
              invalid={!!passErrors.next}
              onChange={(e) => setPassForm((p) => ({ ...p, next: e.target.value }))}
            />
          </Field>
          <Field label="تکرار رمز تازه" htmlFor="pf-rep" required error={passErrors.repeat}>
            <Input
              id="pf-rep"
              type="password"
              dir="ltr"
              autoComplete="new-password"
              value={passForm.repeat}
              invalid={!!passErrors.repeat}
              onChange={(e) => setPassForm((p) => ({ ...p, repeat: e.target.value }))}
            />
          </Field>
        </div>
        <div className="mt-4">
          <Button type="submit" variant="secondary">
            <KeyRound size={16} aria-hidden />
            تغییر رمز عبور
          </Button>
        </div>
      </form>

      <Note kind="honest" title="مرز امنیتی این نسخه">
        رمز عبور به صورت متن ساده ذخیره نمی‌شود و فقط نمک و خلاصه درهم‌سازی‌شده آن نگه داشته
        می‌شود. اما چون این نسخه سروری ندارد و همه داده در مرورگر کاربر است، جداسازی واقعی
        دسترسی‌ها (که نیازمند اعتبارسنجی سمت سرور است) در آن ممکن نیست؛ این محدودیت در مستندات
        فنی پروژه صریح ثبت شده است.
      </Note>
    </div>
  );
};
