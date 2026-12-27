/**
 * ورود به سامانه — نام کاربری و رمز عبور.
 *
 * هیچ نام کاربری یا رمزی در این صفحه نمایش داده نمی‌شود؛ مشخصات حساب‌های
 * آزمایشی تنها در README مخزن مستند شده است.
 */

import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, LogIn } from 'lucide-react';
import { useStore } from '../../lib/store/StoreProvider';
import { Button, Field, FormError, Input } from '../../components/ui/primitives';
import { Logo } from '../../components/brand/Logo';
import { AuthShell } from './AuthShell';

const HOME_FOR_ROLE: Record<string, string> = {
  seller: '/mvp/seller',
  buyer: '/mvp',
  admin: '/mvp/admin',
};

export const Login = () => {
  const { login, notify, db } = useStore();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    const result = login(username, password);
    setBusy(false);
    if (!result.ok) {
      setErrors(result.errors);
      notify({ tone: 'error', title: 'ورود انجام نشد', detail: result.errors._form });
      return;
    }
    setErrors({});
    // نقش حساب تعیین می‌کند کاربر به کدام صفحه کاری می‌رود.
    const user = db.users.find((u) => u.username.toLowerCase() === username.trim().toLowerCase());
    notify({ tone: 'success', title: 'خوش آمدید' });
    navigate(HOME_FOR_ROLE[user?.role ?? 'buyer'] ?? '/mvp');
  };

  return (
    <AuthShell
      title="ورود به تارنو"
      lead="برای ثبت آگهی، ارسال درخواست خرید و پیگیری سفارش‌ها وارد حساب خود شوید."
    >
      <form className="flex flex-col gap-4" onSubmit={submit} noValidate>
        <FormError message={errors._form} />

        <Field label="نام کاربری" htmlFor="login-username" required error={errors.username}>
          <Input
            id="login-username"
            dir="ltr"
            autoComplete="username"
            value={username}
            invalid={!!errors.username}
            onChange={(e) => setUsername(e.target.value)}
          />
        </Field>

        <Field label="رمز عبور" htmlFor="login-pass" required error={errors.password}>
          <div className="relative">
            <Input
              id="login-pass"
              dir="ltr"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              invalid={!!errors.password}
              onChange={(e) => setPassword(e.target.value)}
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

        <Button type="submit" size="lg" disabled={busy}>
          {busy ? (
            'در حال بررسی…'
          ) : (
            <>
              <LogIn size={17} aria-hidden />
              ورود
            </>
          )}
        </Button>

        <p className="text-center text-[12.5px] text-muted">
          حساب ندارید؟{' '}
          <Link to="/mvp/signup" className="font-medium text-pine-700 hover:underline">
            ثبت‌نام در تارنو
          </Link>
        </p>
      </form>

      <div className="mt-6 flex items-center gap-3 border-t border-line pt-4">
        <Logo variant="mark" height={34} />
        <p className="text-[11.5px] leading-6 text-muted">
          تارنو داده بانکی یا هویتی واقعی دریافت نمی‌کند. مشخصات حساب‌های آزمایشی برای ارزیابی، در
          فایل README مخزن پروژه آمده است.
        </p>
      </div>
    </AuthShell>
  );
};
