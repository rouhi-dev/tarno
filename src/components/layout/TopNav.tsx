/**
 * ناوبری دوگانه میان پرونده کسب‌وکار و محیط عملیاتی بازارگاه.
 * دسترسی مجزا و همیشه‌در‌دسترس به «پرونده تحلیلی» و «محیط MVP».
 */

import { Link, NavLink, useLocation } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { useStore } from '../../lib/store/StoreProvider';
import { Badge, Button, cx } from '../ui/primitives';
import { Wordmark } from '../brand/Logo';

const navItemClass = ({ isActive }: { isActive: boolean }) =>
  cx(
    'rounded-lg px-3 py-1.5 text-[13.5px] font-medium transition-colors',
    isActive ? 'bg-pine-100 text-pine-900' : 'text-body hover:bg-raised',
  );

export const TopNav = () => {
  const { currentUser, logout } = useStore();
  const location = useLocation();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  const inMvp = location.pathname.startsWith('/mvp');

  return (
    <header
      className="no-print sticky z-40 border-b border-line bg-surface/92 backdrop-blur"
      style={{ top: 'env(safe-area-inset-top, 0px)' }}
    >
      <div className="mx-auto flex max-w-[1180px] items-center gap-4 px-4 py-2.5">
        <Link to="/" className="shrink-0" aria-label="صفحه نخست تارنو">
          <Wordmark />
        </Link>

        {/* سوئیچ دوگانه بخش الف / بخش ب */}
        <nav aria-label="ناوبری اصلی" className="hidden items-center gap-1 rounded-xl border border-line bg-raised p-1 md:flex">
          <NavLink to="/dossier" className={navItemClass}>
            پرونده کسب‌وکار
          </NavLink>
          <NavLink to="/mvp" className={({ isActive }) => navItemClass({ isActive: isActive || inMvp })}>
            بازارگاه
          </NavLink>
        </nav>

        <div className="ms-auto hidden items-center gap-2 lg:flex">
          <NavLink to="/report" className={navItemClass}>
            گزارش محصول
          </NavLink>
          {currentUser ? (
            <div className="flex items-center gap-2">
              <Badge tone="pine">
                {currentUser.fullName} ·{' '}
                {currentUser.role === 'seller' ? 'فروشنده' : currentUser.role === 'buyer' ? 'خریدار' : 'مدیر سامانه'}
              </Badge>
              <Button variant="quiet" size="sm" onClick={logout}>
                خروج
              </Button>
            </div>
          ) : (
            <Link to="/mvp/login">
              <Button size="sm">ورود به سامانه</Button>
            </Link>
          )}
        </div>

        <button
          type="button"
          className="ms-auto rounded-lg border border-line-strong p-2 lg:hidden"
          aria-expanded={open}
          aria-label="فهرست ناوبری"
          onClick={() => setOpen((v) => !v)}
        >
          <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden>
            <g stroke="var(--ink)" strokeWidth="1.8" strokeLinecap="round">
              <path d="M3 6h14M3 10h14M3 14h14" />
            </g>
          </svg>
        </button>
      </div>

      {open && (
        <div className="border-t border-line bg-surface px-4 py-3 lg:hidden">
          <nav aria-label="ناوبری همراه" className="flex flex-col gap-1">
            <NavLink to="/dossier" className={navItemClass}>
              پرونده کسب‌وکار
            </NavLink>
            <NavLink to="/mvp" className={navItemClass}>
              بازارگاه تارنو
            </NavLink>
            <NavLink to="/report" className={navItemClass}>
              گزارش محصول و سناریوها
            </NavLink>
            {currentUser ? (
              <button type="button" onClick={logout} className="mt-1 text-start text-[13.5px] text-danger">
                خروج از حساب {currentUser.fullName}
              </button>
            ) : (
              <NavLink to="/mvp/login" className={navItemClass}>
                ورود به سامانه
              </NavLink>
            )}
          </nav>
        </div>
      )}
    </header>
  );
};
