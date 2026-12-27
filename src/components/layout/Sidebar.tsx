/**
 * نوار کناری محیط کاری — جایگزین منوی تب‌محور پیشین.
 *
 * روی دسکتاپ چسبان و قابل جمع شدن است و روی موبایل به شکل کشو (Drawer) باز
 * می‌شود. فهرست منو از نقش کاربر ساخته می‌شود و هیچ مسیری که برای آن نقش
 * معنا ندارد نمایش داده نمی‌شود.
 */

import { useEffect, useMemo, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  Bell,
  Boxes,
  ClipboardList,
  FileBarChart,
  Gauge,
  Handshake,
  LayoutGrid,
  LogOut,
  Menu,
  PanelRightClose,
  PanelRightOpen,
  PlusCircle,
  Receipt,
  ShieldCheck,
  ShoppingCart,
  Store,
  UserRound,
  X,
} from 'lucide-react';
import { useStore } from '../../lib/store/StoreProvider';
import { unreadCount } from '../../lib/domain/notifications';
import { profileOfUser } from '../../lib/domain/queries';
import { Logo } from '../brand/Logo';
import { ThemeToggle } from '../ui/ThemeToggle';
import { Badge, cx } from '../ui/primitives';
import { faNum } from '../../lib/format';
import { BRAND } from '../../lib/content/brand';

interface MenuItem {
  to: string;
  label: string;
  icon: typeof Store;
  end?: boolean;
}

const STORAGE_KEY = 'tarno.sidebar.collapsed';

const menuForRole = (role: string | null): MenuItem[] => {
  const market: MenuItem = { to: '/mvp', label: 'بازار پارچه', icon: Store, end: true };
  const sourcing: MenuItem = { to: '/mvp/sourcing', label: 'اعلام نیاز خرید', icon: Handshake };

  if (role === 'seller')
    return [
      { to: '/mvp/seller', label: 'داشبورد', icon: Gauge, end: true },
      market,
      { to: '/mvp/seller/new', label: 'ثبت آگهی جدید', icon: PlusCircle },
      { to: '/mvp/seller/requests', label: 'درخواست‌های خرید', icon: ClipboardList },
      { to: '/mvp/seller/orders', label: 'سفارش‌های دریافتی', icon: Receipt },
      { ...sourcing, label: 'نیازهای خریداران' },
    ];

  if (role === 'buyer')
    return [
      market,
      { to: '/mvp/buyer/requests', label: 'درخواست‌های من', icon: ClipboardList },
      { to: '/mvp/buyer/orders', label: 'سفارش‌ها و پرداخت', icon: ShoppingCart },
      sourcing,
    ];

  if (role === 'admin')
    return [
      { to: '/mvp/admin', label: 'داوری آگهی‌ها', icon: ShieldCheck, end: true },
      market,
      { to: '/mvp/admin/data', label: 'ابزار داده و سلامت', icon: Boxes },
    ];

  return [market, sourcing];
};

const ROLE_LABEL: Record<string, string> = {
  seller: 'فروشنده',
  buyer: 'خریدار',
  admin: 'مدیر سامانه',
};

export const Sidebar = () => {
  const { db, currentUser, logout } = useStore();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return window.localStorage.getItem(STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  });

  // با تغییر مسیر، کشوی موبایل بسته می‌شود.
  useEffect(() => setOpen(false), [location.pathname]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, collapsed ? '1' : '0');
    } catch {
      /* حافظه مسدود است؛ انتخاب فقط تا پایان نشست می‌ماند */
    }
  }, [collapsed]);

  const items = useMemo(() => menuForRole(currentUser?.role ?? null), [currentUser?.role]);
  const unread = currentUser ? unreadCount(db, currentUser.id) : 0;
  const profile = currentUser ? profileOfUser(db, currentUser.id) : null;

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    cx(
      'group flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-medium transition-colors',
      isActive
        ? 'bg-pine-100 text-pine-900'
        : 'text-body hover:bg-raised hover:text-ink',
      collapsed && 'justify-center px-2',
    );

  const panel = (
    <div className="flex h-full flex-col gap-4 bg-surface">
      {/* سربرگ: نشان و نام */}
      <div className={cx('flex items-center gap-2.5 px-4 pt-4', collapsed && 'justify-center px-2')}>
        <Link to="/mvp" aria-label="بازار پارچه تارنو">
          <Logo variant="mark" height={collapsed ? 30 : 34} />
        </Link>
        {!collapsed && (
          <Link to="/mvp" className="flex flex-col leading-tight">
            <span className="font-display text-[19px] font-bold text-ink">{BRAND.name}</span>
            <span className="text-[10.5px] text-muted">بازارگاه تخصصی پارچه</span>
          </Link>
        )}
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="بستن منو"
          className="ms-auto rounded-lg border border-line p-1.5 text-muted lg:hidden"
        >
          <X size={16} aria-hidden />
        </button>
      </div>

      {/* پروفایل و اعلان‌ها */}
      {currentUser && (
        <div className={cx('flex gap-2 px-4', collapsed && 'flex-col px-2')}>
          <NavLink
            to="/mvp/profile"
            className={({ isActive }) =>
              cx(
                'flex flex-1 items-center gap-2 rounded-lg border px-2.5 py-2 text-[12px] transition-colors',
                isActive
                  ? 'border-pine-700/40 bg-pine-100 text-pine-900'
                  : 'border-line bg-raised text-body hover:text-ink',
                collapsed && 'justify-center px-2',
              )
            }
            title="پروفایل کاربری"
          >
            <UserRound size={16} aria-hidden />
            {!collapsed && <span className="truncate">{profile?.businessName ?? currentUser.fullName}</span>}
          </NavLink>
          <NavLink
            to="/mvp/notifications"
            className={({ isActive }) =>
              cx(
                'relative flex items-center justify-center rounded-lg border px-2.5 py-2 transition-colors',
                isActive
                  ? 'border-pine-700/40 bg-pine-100 text-pine-900'
                  : 'border-line bg-raised text-body hover:text-ink',
              )
            }
            title={unread > 0 ? `${unread} اعلان خوانده‌نشده` : 'اعلان‌ها'}
            aria-label={unread > 0 ? `اعلان‌ها، ${unread} مورد خوانده‌نشده` : 'اعلان‌ها'}
          >
            <Bell size={16} aria-hidden />
            {unread > 0 && (
              <span className="num absolute -top-1.5 -start-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-clay-600 px-1 text-[10px] font-bold text-on-brand">
                {faNum(unread)}
              </span>
            )}
          </NavLink>
        </div>
      )}

      {/* منوی اصلی */}
      <nav aria-label="منوی سامانه" className="thin-scroll flex-1 overflow-y-auto px-3">
        <ul className="flex flex-col gap-1">
          {items.map((item) => (
            <li key={item.to}>
              <NavLink to={item.to} end={item.end} className={navLinkClass} title={item.label}>
                <item.icon size={17} aria-hidden strokeWidth={1.8} className="shrink-0" />
                {!collapsed && <span>{item.label}</span>}
              </NavLink>
            </li>
          ))}
        </ul>

        {!collapsed && (
          <div className="mt-4 border-t border-line pt-3">
            <NavLink to="/mvp/report" className={navLinkClass}>
              <FileBarChart size={17} aria-hidden strokeWidth={1.8} className="shrink-0" />
              <span>گزارش محصول</span>
            </NavLink>
          </div>
        )}
      </nav>

      {/* پابرگ: تم، نقش و خروج */}
      <div className={cx('flex flex-col gap-2 border-t border-line p-3', collapsed && 'items-center')}>
        {!collapsed && currentUser && (
          <div className="flex items-center justify-between gap-2 px-1">
            <span className="text-[11.5px] text-muted">نقش فعال</span>
            <Badge tone="pine">{ROLE_LABEL[currentUser.role]}</Badge>
          </div>
        )}
        <div className={cx('flex items-center gap-2', collapsed && 'flex-col')}>
          <ThemeToggle />
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            aria-label={collapsed ? 'باز کردن نوار کناری' : 'جمع کردن نوار کناری'}
            className="hidden h-9 w-9 items-center justify-center rounded-lg border border-line bg-surface text-body transition-colors hover:bg-raised lg:inline-flex"
          >
            {collapsed ? <PanelRightOpen size={17} aria-hidden /> : <PanelRightClose size={17} aria-hidden />}
          </button>
        </div>

        {currentUser ? (
          <button
            type="button"
            onClick={logout}
            className={cx(
              'flex items-center gap-2 rounded-lg px-3 py-2 text-[12.5px] font-medium text-danger transition-colors hover:bg-clay-100',
              collapsed && 'justify-center px-2',
            )}
            title="خروج از حساب کاربری"
          >
            <LogOut size={16} aria-hidden />
            {!collapsed && <span>خروج از حساب</span>}
          </button>
        ) : (
          <Link
            to="/mvp/login"
            className={cx(
              'flex items-center gap-2 rounded-lg bg-pine-700 px-3 py-2 text-[12.5px] font-medium text-on-brand transition-colors hover:bg-pine-900',
              collapsed && 'justify-center px-2',
            )}
            title="ورود به سامانه"
          >
            <LayoutGrid size={16} aria-hidden />
            {!collapsed && <span>ورود / ثبت‌نام</span>}
          </Link>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* نوار بالای موبایل */}
      <div className="no-print sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-line bg-surface px-4 py-2.5 lg:hidden">
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="باز کردن منو"
          className="rounded-lg border border-line p-2 text-body"
        >
          <Menu size={18} aria-hidden />
        </button>
        <Link to="/mvp" className="flex items-center gap-2">
          <Logo variant="mark" height={26} />
          <span className="font-display text-[17px] font-bold text-ink">{BRAND.name}</span>
        </Link>
        <div className="flex items-center gap-1.5">
          {currentUser && (
            <Link
              to="/mvp/notifications"
              className="relative rounded-lg border border-line p-2 text-body"
              aria-label={unread > 0 ? `اعلان‌ها، ${unread} مورد خوانده‌نشده` : 'اعلان‌ها'}
            >
              <Bell size={16} aria-hidden />
              {unread > 0 && (
                <span className="absolute -top-1 -start-1 h-2.5 w-2.5 rounded-full bg-clay-600" />
              )}
            </Link>
          )}
          <ThemeToggle />
        </div>
      </div>

      {/* کشوی موبایل */}
      {open && (
        <div className="no-print fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            aria-label="بستن منو"
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-[var(--overlay)]"
          />
          <div className="absolute inset-y-0 end-0 w-[272px] border-s border-line shadow-pop">
            {panel}
          </div>
        </div>
      )}

      {/* نوار کناری دسکتاپ */}
      <aside
        className={cx(
          'no-print sticky top-0 hidden h-screen shrink-0 border-e border-line lg:block',
          collapsed ? 'w-[76px]' : 'w-[248px]',
        )}
      >
        {panel}
      </aside>
    </>
  );
};
