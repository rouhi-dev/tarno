/** کلید تغییر تم — سه حالت روشن، تاریک و هماهنگ با سیستم. */

import { Monitor, Moon, Sun } from 'lucide-react';
import { THEME_LABEL, useTheme, type ThemePreference } from '../../lib/ui/theme';
import { cx } from './primitives';

const ICON: Record<ThemePreference, typeof Sun> = {
  light: Sun,
  dark: Moon,
  system: Monitor,
};

const ORDER: ThemePreference[] = ['light', 'dark', 'system'];

/** نسخه فشرده: یک دکمه که میان سه حالت می‌چرخد. */
export const ThemeToggle = ({ className }: { className?: string }) => {
  const { preference, cycle } = useTheme();
  const Icon = ICON[preference];
  return (
    <button
      type="button"
      onClick={cycle}
      title={`تم: ${THEME_LABEL[preference]} — برای تغییر کلیک کنید`}
      aria-label={`تغییر تم. تم فعلی: ${THEME_LABEL[preference]}`}
      className={cx(
        'inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line bg-surface text-body transition-colors hover:bg-raised hover:text-ink',
        className,
      )}
    >
      <Icon size={17} aria-hidden strokeWidth={1.8} />
    </button>
  );
};

/** نسخه گروهی: هر سه حالت کنار هم — برای صفحه تنظیمات و پابرگ نوار کناری. */
export const ThemeSwitcher = ({ className }: { className?: string }) => {
  const { preference, setPreference } = useTheme();
  return (
    <div
      role="group"
      aria-label="انتخاب تم"
      className={cx('flex items-center gap-1 rounded-lg border border-line bg-raised p-1', className)}
    >
      {ORDER.map((p) => {
        const Icon = ICON[p];
        const active = preference === p;
        return (
          <button
            key={p}
            type="button"
            onClick={() => setPreference(p)}
            aria-pressed={active}
            title={THEME_LABEL[p]}
            className={cx(
              'flex flex-1 items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-[11.5px] transition-colors',
              active ? 'bg-surface text-ink shadow-plate' : 'text-muted hover:text-body',
            )}
          >
            <Icon size={14} aria-hidden strokeWidth={1.8} />
            <span className="hidden sm:inline">{THEME_LABEL[p]}</span>
          </button>
        );
      })}
    </div>
  );
};
