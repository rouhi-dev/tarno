/**
 * ثبت‌نام سه‌مرحله‌ای: شماره موبایل ← تأیید کد ← ساخت حساب.
 *
 * مرز صریح: در این نسخه سرویس پیامکی وجود ندارد. کد یک‌بارمصرف در خود سامانه
 * ساخته می‌شود و با برچسب «حالت نمایشی» روی صفحه دیده می‌شود. قواعد امنیتی
 * (مهلت اعتبار، سقف تلاش و فاصله میان دو درخواست) واقعی‌اند و در لایه دامنه
 * اعمال می‌شوند، نه در رابط کاربری.
 */

import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Check, Eye, EyeOff, RotateCw, ShieldCheck, Smartphone } from 'lucide-react';
import { useStore } from '../../lib/store/StoreProvider';
import {
  OTP_MAX_ATTEMPTS,
  OTP_TTL_MINUTES,
  registerAccount,
  requestPhoneCode,
  verifyPhoneCode,
} from '../../lib/domain/services';
import { passwordStrength } from '../../lib/domain/validation';
import {
  Badge,
  Button,
  Field,
  FormError,
  Input,
  Note,
  cx,
} from '../../components/ui/primitives';
import { AuthShell, StepBar } from './AuthShell';
import { faNum, normalizeDigits } from '../../lib/format';

const STEPS = ['شماره موبایل', 'تأیید شماره', 'ساخت حساب'];

/** شمارنده معکوس تا لحظه‌ای که درخواست کد تازه مجاز می‌شود. */
const useCountdown = (target: string | null) => {
  const [left, setLeft] = useState(0);
  useEffect(() => {
    if (!target) {
      setLeft(0);
      return;
    }
    const tick = () => {
      const seconds = Math.max(0, Math.ceil((new Date(target).getTime() - Date.now()) / 1000));
      setLeft(seconds);
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [target]);
  return left;
};

export const Signup = () => {
  const { run, notify, db, loginAs } = useStore();
  const navigate = useNavigate();

  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [phone, setPhone] = useState('');
  const [verificationId, setVerificationId] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [form, setForm] = useState({
    username: '',
    password: '',
    passwordRepeat: '',
    role: '' as 'seller' | 'buyer' | '',
    fullName: '',
    businessName: '',
  });

  const verification = useMemo(
    () => db.phoneVerifications.find((v) => v.id === verificationId) ?? null,
    [db.phoneVerifications, verificationId],
  );
  const resendIn = useCountdown(verification?.resendAfter ?? null);
  const expiresIn = useCountdown(verification?.expiresAt ?? null);
  const strength = passwordStrength(form.password);

  /* ------------------------- گام ۱ — شماره موبایل ------------------------- */

  const sendCode = (event: FormEvent) => {
    event.preventDefault();
    const normalized = normalizeDigits(phone).trim();
    const result = run((current) => requestPhoneCode(current, normalized));
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    setErrors({});
    setPhone(normalized);
    setVerificationId(result.data.id);
    setCode('');
    setStep(1);
    notify({
      tone: 'info',
      title: 'کد تأیید ساخته شد',
      detail: 'در این نسخه کد روی صفحه نمایش داده می‌شود و پیامکی ارسال نمی‌گردد.',
    });
  };

  const resend = () => {
    const result = run((current) => requestPhoneCode(current, phone));
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    setErrors({});
    setVerificationId(result.data.id);
    setCode('');
    notify({ tone: 'info', title: 'کد تازه ساخته شد' });
  };

  /* -------------------------- گام ۲ — تأیید کد -------------------------- */

  const confirmCode = (event: FormEvent) => {
    event.preventDefault();
    if (!verificationId) return;
    const result = run((current) =>
      verifyPhoneCode(current, verificationId, normalizeDigits(code)),
    );
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    setErrors({});
    setStep(2);
    notify({ tone: 'success', title: 'شماره موبایل تأیید شد' });
  };

  /* ------------------------- گام ۳ — ساخت حساب ------------------------- */

  const createAccount = (event: FormEvent) => {
    event.preventDefault();
    if (!verificationId) return;
    const result = run((current) => registerAccount(current, { ...form, phone, verificationId }));
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    setErrors({});
    loginAs(result.data.id);
    notify({
      tone: 'success',
      title: `حساب شما ساخته شد، ${result.data.fullName}`,
      detail: 'اکنون می‌توانید از امکانات سامانه استفاده کنید.',
    });
    navigate(result.data.role === 'seller' ? '/mvp/seller' : '/mvp');
  };

  return (
    <AuthShell
      title="ثبت‌نام در تارنو"
      lead="حساب کاربری در سه گام ساخته می‌شود: ثبت شماره موبایل، تأیید آن و انتخاب نام کاربری و رمز عبور."
      steps={<StepBar steps={STEPS} current={step} />}
    >
      {step === 0 && (
        <form className="flex flex-col gap-4" onSubmit={sendCode} noValidate>
          <FormError message={errors._form} />
          <Field
            label="شماره موبایل"
            htmlFor="su-phone"
            required
            error={errors.phone}
            hint="شماره با ۰۹ شروع می‌شود و ۱۱ رقم است."
          >
            <Input
              id="su-phone"
              dir="ltr"
              inputMode="numeric"
              autoComplete="tel"
              value={phone}
              invalid={!!errors.phone}
              placeholder="09123456789"
              onChange={(e) => setPhone(e.target.value)}
            />
          </Field>
          <Button type="submit" size="lg">
            <Smartphone size={17} aria-hidden />
            دریافت کد تأیید
          </Button>
          <p className="text-center text-[12.5px] text-muted">
            حساب دارید؟{' '}
            <Link to="/mvp/login" className="font-medium text-pine-700 hover:underline">
              ورود به سامانه
            </Link>
          </p>
        </form>
      )}

      {step === 1 && verification && (
        <form className="flex flex-col gap-4" onSubmit={confirmCode} noValidate>
          <FormError message={errors._form} />

          <div className="rounded-card border border-warn/40 bg-[color-mix(in_srgb,var(--warn)_10%,transparent)] p-4">
            <div className="mb-1.5 flex items-center gap-2">
              <Badge tone="warn">حالت نمایشی</Badge>
              <span className="text-[12px] text-body">بدون ارسال پیامک</span>
            </div>
            <p className="text-[12.5px] leading-7 text-body">
              این نسخه به سرویس پیامکی متصل نیست؛ بنابراین کد تأیید به جای ارسال، همین‌جا نمایش
              داده می‌شود. مهلت اعتبار، سقف تلاش و فاصله میان دو درخواست، واقعی و اعمال‌شده‌اند.
            </p>
            <p className="num mt-2 text-center text-[26px] font-bold tracking-[0.35em] text-ink">
              {faNum(Number(verification.demoCode))}
            </p>
          </div>

          <Field
            label="کد تأیید شش‌رقمی"
            htmlFor="su-code"
            required
            error={errors.code}
            hint={`ارسال‌شده به ${phone} — مهلت اعتبار ${faNum(OTP_TTL_MINUTES)} دقیقه`}
          >
            <Input
              id="su-code"
              dir="ltr"
              inputMode="numeric"
              maxLength={6}
              value={code}
              invalid={!!errors.code}
              onChange={(e) => setCode(e.target.value)}
              className="text-center text-[18px] tracking-[0.4em]"
            />
          </Field>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-muted">
            <span className="num">
              {expiresIn > 0
                ? `اعتبار کد: ${faNum(Math.floor(expiresIn / 60))}:${String(expiresIn % 60).padStart(2, '0')}`
                : 'مهلت کد تمام شده است'}
            </span>
            <span className="num">
              تلاش باقی‌مانده: {faNum(Math.max(0, OTP_MAX_ATTEMPTS - verification.attempts))}
            </span>
          </div>

          <Button type="submit" size="lg" disabled={expiresIn <= 0}>
            <ShieldCheck size={17} aria-hidden />
            تأیید شماره موبایل
          </Button>

          <div className="flex items-center justify-between gap-2">
            <Button
              type="button"
              variant="quiet"
              size="sm"
              onClick={resend}
              disabled={resendIn > 0}
            >
              <RotateCw size={15} aria-hidden />
              {resendIn > 0 ? `ارسال دوباره تا ${faNum(resendIn)} ثانیه دیگر` : 'ارسال دوباره کد'}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setStep(0);
                setErrors({});
              }}
            >
              تغییر شماره
            </Button>
          </div>
        </form>
      )}

      {step === 2 && (
        <form className="flex flex-col gap-4" onSubmit={createAccount} noValidate>
          <FormError message={errors._form} />

          <div className="flex items-center gap-2 rounded-lg border border-ok/35 bg-[color-mix(in_srgb,var(--ok)_8%,transparent)] px-3 py-2 text-[12.5px] text-body">
            <Check size={15} aria-hidden className="text-ok" />
            <span className="num" dir="ltr">
              {phone}
            </span>
            <span>تأیید شد</span>
          </div>

          <Field label="نقش شما در بازارگاه" htmlFor="su-role" required error={errors.role}>
            <div className="grid grid-cols-2 gap-2" id="su-role">
              {[
                { key: 'seller' as const, title: 'فروشنده', desc: 'موجودی مازاد دارم' },
                { key: 'buyer' as const, title: 'خریدار', desc: 'پارچه می‌خرم' },
              ].map((option) => (
                <button
                  key={option.key}
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, role: option.key }))}
                  aria-pressed={form.role === option.key}
                  className={cx(
                    'rounded-card border p-3 text-start transition-colors',
                    form.role === option.key
                      ? 'border-pine-700 bg-pine-100'
                      : 'border-line bg-surface hover:border-line-strong',
                  )}
                >
                  <span className="block text-[13.5px] font-semibold text-ink">{option.title}</span>
                  <span className="block text-[11.5px] text-muted">{option.desc}</span>
                </button>
              ))}
            </div>
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="نام و نام خانوادگی" htmlFor="su-name" required error={errors.fullName}>
              <Input
                id="su-name"
                value={form.fullName}
                invalid={!!errors.fullName}
                onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))}
              />
            </Field>
            <Field label="نام کسب‌وکار" htmlFor="su-biz" required error={errors.businessName}>
              <Input
                id="su-biz"
                value={form.businessName}
                invalid={!!errors.businessName}
                onChange={(e) => setForm((p) => ({ ...p, businessName: e.target.value }))}
              />
            </Field>
          </div>

          <Field
            label="نام کاربری"
            htmlFor="su-username"
            required
            error={errors.username}
            hint="حروف لاتین کوچک، رقم، نقطه، خط تیره یا زیرخط — ۳ تا ۲۴ نویسه."
          >
            <Input
              id="su-username"
              dir="ltr"
              autoComplete="username"
              value={form.username}
              invalid={!!errors.username}
              onChange={(e) => setForm((p) => ({ ...p, username: e.target.value }))}
            />
          </Field>

          <Field
            label="رمز عبور"
            htmlFor="su-pass"
            required
            error={errors.password}
            hint="دست‌کم ۸ نویسه، شامل حرف و رقم."
          >
            <div className="relative">
              <Input
                id="su-pass"
                dir="ltr"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={form.password}
                invalid={!!errors.password}
                onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
                className="pe-11"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'پنهان کردن رمز عبور' : 'نمایش رمز عبور'}
                aria-pressed={showPassword}
                className="absolute inset-y-0 end-0 flex w-11 items-center justify-center text-muted transition-colors hover:text-ink"
              >
                {showPassword ? <EyeOff size={17} aria-hidden /> : <Eye size={17} aria-hidden />}
              </button>
            </div>
          </Field>

          {form.password && (
            <div className="flex items-center gap-2">
              <div className="flex h-1.5 flex-1 gap-1" aria-hidden>
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    className={cx(
                      'flex-1 rounded-full',
                      strength.score > i
                        ? strength.score === 3
                          ? 'bg-ok'
                          : strength.score === 2
                            ? 'bg-warn'
                            : 'bg-danger'
                        : 'bg-line',
                    )}
                  />
                ))}
              </div>
              <span className="text-[11.5px] text-muted">قدرت رمز: {strength.label}</span>
            </div>
          )}

          <Field label="تکرار رمز عبور" htmlFor="su-pass2" required error={errors.passwordRepeat}>
            <Input
              id="su-pass2"
              dir="ltr"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={form.passwordRepeat}
              invalid={!!errors.passwordRepeat}
              onChange={(e) => setForm((p) => ({ ...p, passwordRepeat: e.target.value }))}
            />
          </Field>

          <Button type="submit" size="lg">
            ساخت حساب کاربری
          </Button>

          <Note kind="info" title="درباره نگه‌داری رمز">
            رمز عبور به صورت متن ساده ذخیره نمی‌شود؛ تنها نمک و خلاصه درهم‌سازی‌شده آن نگه داشته
            می‌شود. چون این نسخه سرور ندارد، داده در حافظه مرورگر خودتان می‌ماند.
          </Note>
        </form>
      )}
    </AuthShell>
  );
};
