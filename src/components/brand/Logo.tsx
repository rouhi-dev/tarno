/**
 * نشان برند تارنو.
 *
 * فایل نشان دو نسخه دارد: نسخه تیره برای زمینه روشن و نسخه روشن برای زمینه
 * تیره. انتخاب نسخه با قاعده CSS در `index.css` انجام می‌شود (همان شرطی که
 * توکن‌های رنگ با آن عوض می‌شوند) تا در حالت تاریک سیستم و حالت دستی یکسان
 * رفتار کند و پرش رنگ در بارگذاری اول رخ ندهد.
 */

import { BRAND } from '../../lib/content/brand';
import { cx } from '../ui/primitives';

// نشان‌ها از مسیر منابع ساخت وارد می‌شوند تا آدرس آن‌ها با base نسبی پروژه
// (استقرار روی زیرمسیر GitHub Pages) هم درست بماند.
import lockupLight from '../../assets/brand/tarno-lockup.webp';
import lockupDark from '../../assets/brand/tarno-lockup-light.webp';
import fullLight from '../../assets/brand/tarno-logo.webp';
import fullDark from '../../assets/brand/tarno-logo-light.webp';
import markLight from '../../assets/brand/tarno-mark.webp';
import markDark from '../../assets/brand/tarno-mark-light.webp';

type Variant = 'lockup' | 'full' | 'mark';

const SRC: Record<Variant, { light: string; dark: string; ratio: number }> = {
  // نسبت‌ها از ابعاد واقعی فایل‌های نشان گرفته شده‌اند.
  lockup: { light: lockupLight, dark: lockupDark, ratio: 391 / 455 },
  full: { light: fullLight, dark: fullDark, ratio: 391 / 497 },
  mark: { light: markLight, dark: markDark, ratio: 391 / 297 },
};

export const Logo = ({
  variant = 'mark',
  height = 34,
  className,
  alt = `${BRAND.name} — ${BRAND.businessTitle}`,
}: {
  variant?: Variant;
  height?: number;
  className?: string;
  alt?: string;
}) => {
  const { light, dark, ratio } = SRC[variant];
  const width = Math.round(height * ratio);
  return (
    <span className={cx('inline-flex shrink-0 items-center', className)} style={{ height }}>
      <img
        src={light}
        alt={alt}
        width={width}
        height={height}
        className="brand-art brand-art--light"
        style={{ height, width: 'auto' }}
      />
      <img
        src={dark}
        alt=""
        aria-hidden
        width={width}
        height={height}
        className="brand-art brand-art--dark"
        style={{ height, width: 'auto' }}
      />
    </span>
  );
};

/** قفل افقی نشان + نام برند — برای سربرگ و پابرگ. */
export const Wordmark = ({ height = 30, subtitle }: { height?: number; subtitle?: string }) => (
  <span className="flex items-center gap-2.5">
    <Logo variant="mark" height={height} />
    <span className="flex flex-col leading-none">
      <span className="font-display text-[22px] font-bold text-ink">{BRAND.name}</span>
      <span className="text-[9.5px] tracking-[.2em] text-muted">{subtitle ?? BRAND.latin}</span>
    </span>
  </span>
);
