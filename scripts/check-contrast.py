"""بررسی کنتراست جفت‌های رنگ کلیدی در هر دو تم (WCAG)."""
def lum(hexstr):
    h = hexstr.lstrip('#')
    r, g, b = (int(h[i:i+2], 16) / 255 for i in (0, 2, 4))
    f = lambda c: c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)

def ratio(a, b):
    la, lb = lum(a), lum(b)
    hi, lo = max(la, lb), min(la, lb)
    return (hi + 0.05) / (lo + 0.05)

light = {
    'ink': '#1f2933', 'body': '#344054', 'muted': '#5d6675', 'ground': '#f7f4ee',
    'surface': '#ffffff', 'raised': '#f2efe8', 'pine700': '#0f5b5b', 'pine900': '#0b4747',
    'pine100': '#e6f0ef', 'clay600': '#a84e32', 'clay100': '#f7e8e1', 'onbrand': '#ffffff',
    'ok': '#1f6f4a', 'warn': '#8a5a00', 'danger': '#a3291f', 'line': '#d8d2c8',
}
dark = {
    'ink': '#f2f4f1', 'body': '#d6dad2', 'muted': '#9aa3a0', 'ground': '#101616',
    'surface': '#17201f', 'raised': '#1e2827', 'pine700': '#7fc2b6', 'pine900': '#cfe7e0',
    'pine100': '#14302e', 'clay600': '#e09a76', 'clay100': '#332019', 'onbrand': '#0b1716',
    'ok': '#5cc48d', 'warn': '#e0a734', 'danger': '#ef8279', 'line': '#33403f',
}

pairs = [
    ('متن اصلی روی سطح', 'ink', 'surface', 4.5),
    ('متن بدنه روی سطح', 'body', 'surface', 4.5),
    ('متن کم‌رنگ روی سطح', 'muted', 'surface', 4.5),
    ('متن کم‌رنگ روی زمینه برجسته', 'muted', 'raised', 4.5),
    ('متن اصلی روی زمینه صفحه', 'ink', 'ground', 4.5),
    ('متن دکمه اصلی', 'onbrand', 'pine700', 4.5),
    ('پیوند برند روی سطح', 'pine700', 'surface', 4.5),
    ('متن روی جعبه برند کم‌رنگ', 'pine900', 'pine100', 4.5),
    ('نشان خاک‌رس روی سطح', 'clay600', 'surface', 4.5),
    ('متن موفق روی سطح', 'ok', 'surface', 4.5),
    ('متن هشدار روی سطح', 'warn', 'surface', 4.5),
    ('متن خطا روی سطح', 'danger', 'surface', 4.5),
    ('مرز روی سطح (غیرمتنی)', 'line', 'surface', 1.5),
]

for theme_name, theme in (('روشن', light), ('تاریک', dark)):
    print(f'\n— تم {theme_name}')
    for label, fg, bg, need in pairs:
        r = ratio(theme[fg], theme[bg])
        mark = '✓' if r >= need else '✗'
        print(f'  {mark} {label}: {r:.2f} (حداقل {need})')
