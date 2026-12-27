/**
 * پوسته محیط کاری — نوار کناری نقش‌محور + محتوای صفحه.
 *
 * نوار بالایی معرفی پروژه در این محیط دیده نمی‌شود؛ کاربری که وارد بازارگاه
 * شده، یک ابزار کار در دست دارد و نه یک صفحه معرفی.
 */

import { Link, Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from '../../components/layout/Sidebar';
import { useStore } from '../../lib/store/StoreProvider';
import { Note } from '../../components/ui/primitives';

export const MvpLayout = () => {
  const { currentUser } = useStore();
  const location = useLocation();
  const onMarketplace = location.pathname === '/mvp';

  return (
    <div className="flex min-h-screen flex-col bg-ground lg:flex-row-reverse">
      <Sidebar />
      <main className="min-w-0 flex-1">
        <div className="mx-auto max-w-[1180px] px-4 py-6 lg:py-8">
          {!currentUser && onMarketplace && (
            <div className="mb-5">
              <Note kind="info" title="مرور بازارگاه بدون ورود ممکن است">
                برای ثبت آگهی، ارسال درخواست خرید یا پیگیری سفارش، وارد حساب خود شوید.{' '}
                <Link to="/mvp/login" className="font-medium text-pine-700 underline">
                  ورود
                </Link>{' '}
                یا{' '}
                <Link to="/mvp/signup" className="font-medium text-pine-700 underline">
                  ثبت‌نام
                </Link>
              </Note>
            </div>
          )}
          <Outlet />
        </div>
      </main>
    </div>
  );
};
