"""بررسی پیوندهای داخلی مستندات پروژه."""

import os
import re
import glob
import sys

broken = []
checked = 0

files = ['README.md', 'AI_DISCLOSURE.md'] + glob.glob('docs/**/*.md', recursive=True)
for path in files:
    base = os.path.dirname(path)
    text = open(path, encoding='utf-8').read()
    for match in re.finditer(r'\[([^\]]+)\]\(([^)]+)\)', text):
        target = match.group(2).split('#')[0].strip()
        if not target or target.startswith(('http://', 'https://', 'mailto:')):
            continue
        checked += 1
        if not os.path.exists(os.path.normpath(os.path.join(base, target))):
            broken.append(f'{path} -> {target}')

print(f'پیوند داخلی بررسی‌شده: {checked}')
if broken:
    print(f'شکسته: {len(broken)}')
    for item in broken:
        print('  x', item)
    sys.exit(1)
print('همه پیوندهای داخلی معتبرند')
