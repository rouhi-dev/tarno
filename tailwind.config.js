/**
 * پیکربندی Tailwind — رنگ‌ها از توکن‌های CSS خوانده می‌شوند تا تم روشن/تاریک
 * در یک نقطه عوض شود.
 *
 * نکته فنی: توکن‌ها مقدار هگز دارند و نه سه‌گانه کانال رنگ؛ بنابراین برای آنکه
 * پیشوندهای شفافیت (مثل border-danger/40) هم کار کنند، هر رنگ به صورت تابع
 * تعریف شده و در صورت وجود شفافیت، از color-mix استفاده می‌کند.
 */

/** @param {string} varName */
const token = (varName) => ({ opacityValue }) =>
  opacityValue === undefined
    ? `var(${varName})`
    : `color-mix(in srgb, var(${varName}) calc(${opacityValue} * 100%), transparent)`;

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: token('--ink'),
        body: token('--text-body'),
        muted: token('--text-muted'),
        ground: token('--ground'),
        surface: token('--surface'),
        raised: token('--surface-raised'),
        line: token('--line'),
        'line-strong': token('--line-strong'),
        pine: {
          900: token('--pine-900'),
          700: token('--pine-700'),
          500: token('--pine-500'),
          100: token('--pine-100'),
        },
        clay: {
          700: token('--clay-700'),
          600: token('--clay-600'),
          100: token('--clay-100'),
        },
        'on-brand': token('--on-brand'),
        ok: token('--ok'),
        warn: token('--warn'),
        danger: token('--danger'),
      },
      fontFamily: {
        sans: ['Vazirmatn', 'Tahoma', 'system-ui', 'sans-serif'],
        display: ['"Markazi Text"', 'Vazirmatn', 'serif'],
      },
      borderRadius: { card: '14px' },
      boxShadow: {
        plate: 'var(--shadow-plate)',
        pop: 'var(--shadow-pop)',
      },
      maxWidth: { reading: '68ch' },
    },
  },
  plugins: [],
};
