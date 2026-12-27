/**
 * مدیریت تم روشن/تاریک.
 *
 * سه حالت دارد: روشن، تاریک و «هماهنگ با سیستم». انتخاب کاربر در حافظه مرورگر
 * می‌ماند و در بارگذاری بعدی اعمال می‌شود. حالت فعال روی عنصر ریشه به صورت
 * ویژگی `data-theme` نوشته می‌شود؛ همان ویژگی‌ای که توکن‌های رنگ در
 * `styles/index.css` با آن عوض می‌شوند. بنابراین هیچ کامپوننتی لازم نیست از تم
 * خبر داشته باشد و رنگ ثابتی در کد باقی نمی‌ماند.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

export type ThemePreference = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';

const STORAGE_KEY = 'tarno.theme';

export const THEME_LABEL: Record<ThemePreference, string> = {
  light: 'روشن',
  dark: 'تاریک',
  system: 'هماهنگ با سیستم',
};

const isPreference = (value: unknown): value is ThemePreference =>
  value === 'light' || value === 'dark' || value === 'system';

/** خواندن انتخاب ذخیره‌شده؛ در مرور ناشناس یا حافظه مسدود، به «سیستم» برمی‌گردد. */
const readStored = (): ThemePreference => {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return isPreference(raw) ? raw : 'system';
  } catch {
    return 'system';
  }
};

const systemTheme = (): ResolvedTheme => {
  try {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  } catch {
    return 'light';
  }
};

interface ThemeValue {
  preference: ThemePreference;
  resolved: ResolvedTheme;
  setPreference: (next: ThemePreference) => void;
  /** چرخش میان سه حالت — برای دکمه تک‌کلیکی نوار بالا */
  cycle: () => void;
}

const ThemeContext = createContext<ThemeValue | null>(null);

export const ThemeProvider = ({ children }: { children: ReactNode }) => {
  const [preference, setPreferenceState] = useState<ThemePreference>(() =>
    typeof window === 'undefined' ? 'system' : readStored(),
  );
  const [systemValue, setSystemValue] = useState<ResolvedTheme>(() =>
    typeof window === 'undefined' ? 'light' : systemTheme(),
  );

  // دنبال کردن تغییر تنظیم سیستم تا حالت «هماهنگ با سیستم» واقعاً هماهنگ بماند
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const query = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => setSystemValue(query.matches ? 'dark' : 'light');
    onChange();
    query.addEventListener?.('change', onChange);
    return () => query.removeEventListener?.('change', onChange);
  }, []);

  const resolved: ResolvedTheme = preference === 'system' ? systemValue : preference;

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    if (preference === 'system') root.removeAttribute('data-theme');
    else root.setAttribute('data-theme', preference);
  }, [preference]);

  const setPreference = useCallback((next: ThemePreference) => {
    setPreferenceState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* حافظه مسدود است؛ انتخاب فقط تا پایان همین نشست می‌ماند */
    }
  }, []);

  const cycle = useCallback(() => {
    const order: ThemePreference[] = ['light', 'dark', 'system'];
    setPreference(order[(order.indexOf(preference) + 1) % order.length]);
  }, [preference, setPreference]);

  const value = useMemo<ThemeValue>(
    () => ({ preference, resolved, setPreference, cycle }),
    [preference, resolved, setPreference, cycle],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export const useTheme = (): ThemeValue => {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme باید درون ThemeProvider استفاده شود.');
  return ctx;
};
