/** صفحه ۴۰۴ — به جای هدایت خاموش به صفحه نخست، مسیر نادرست اعلام می‌شود. */

import { Link, useLocation } from 'react-router-dom';
import { Compass, Home, Store } from 'lucide-react';
import { Button } from '../components/ui/primitives';

export const NotFound = ({ embedded = false }: { embedded?: boolean }) => {
  const { pathname } = useLocation();
  return (
    <div
      className={
        embedded
          ? 'flex flex-col items-center gap-4 rounded-card border border-dashed border-line-strong bg-surface px-6 py-14 text-center'
          : 'mx-auto flex max-w-[640px] flex-col items-center gap-4 px-4 py-24 text-center'
      }
    >
      <span
        aria-hidden
        className="flex h-12 w-12 items-center justify-center rounded-xl border border-line bg-raised text-pine-700"
      >
        <Compass size={22} />
      </span>
      <h1 className="font-display text-[26px] font-bold text-ink">این صفحه پیدا نشد</h1>
      <p className="max-w-[52ch] text-[13px] leading-8 text-muted">
        نشانی <span className="num text-body">{pathname}</span> در تارنو وجود ندارد. شاید پیوند
        قدیمی باشد یا نشانی دستی تغییر کرده باشد.
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        <Link to="/mvp">
          <Button>
            <Store size={16} aria-hidden />
            رفتن به بازار پارچه
          </Button>
        </Link>
        <Link to="/">
          <Button variant="secondary">
            <Home size={16} aria-hidden />
            صفحه نخست
          </Button>
        </Link>
      </div>
    </div>
  );
};
