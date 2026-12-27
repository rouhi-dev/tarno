/**
 * تولید نسخه PDF اسناد Markdown پروژه.
 *
 * چرا بدون کتابخانه؟ اسناد این مخزن از زیرمجموعه محدودی از Markdown استفاده
 * می‌کنند (عنوان، فهرست، جدول، نقل‌قول، بلوک کد و تأکید). یک مبدل کوچک و قابل
 * بازرسی، از افزودن وابستگی تازه به پروژه بهتر است و خروجی آن هم قابل پیش‌بینی
 * می‌ماند. تبدیل HTML به PDF با همان مرورگر نصب‌شده روی سیستم انجام می‌شود.
 *
 * اجرا:  npm run docs:pdf
 */

import { readFileSync, writeFileSync, existsSync, mkdtempSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, basename } from 'node:path';
import { tmpdir } from 'node:os';

const DOCS = [
  'README.md',
  'AI_DISCLOSURE.md',
  'docs/technical/architecture.md',
  'docs/technical/SRS.md',
  'docs/technical/ADR.md',
  'docs/technical/DATA_MODEL.md',
  'docs/technical/security.md',
  'docs/technical/DEPLOYMENT.md',
  'docs/testing/TEST_RESULTS.md',
  'docs/testing/test-strategy.md',
  'docs/business/problem-and-value.md',
  'docs/business/business-model-canvas.md',
  'docs/business/competitor-analysis.md',
  'docs/business/customer-journey-map.md',
  'docs/business/personas.md',
  'docs/business/revenue-model.md',
  'docs/business/digital-presence-and-funnel.md',
  'docs/product/scenarios.md',
  'docs/product/feature-status.md',
  'docs/product/qfd.md',
  'docs/product/roadmap.md',
  'docs/evaluation/self-assessment.md',
  'docs/evaluation/traceability.md',
  'docs/evaluation/development-narrative.md',
  'docs/presentation/pitch-8min.md',
  'docs/presentation/demo-script.md',
  'docs/presentation/demo-checklist.md',
  'docs/presentation/qa-prep.md',
  'docs/presentation/one-pager.md',
];

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/snap/bin/chromium',
  '/usr/bin/chromium-browser',
].filter(Boolean);

const chrome = CHROME_CANDIDATES.find((p) => existsSync(p));
if (!chrome) {
  console.error('مرورگری برای تولید PDF پیدا نشد. مسیر آن را در CHROME_PATH بگذارید.');
  process.exit(1);
}

const escapeHtml = (text) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** تأکید، کد درون‌خطی و پیوند — پس از گریز HTML اعمال می‌شوند. */
const inline = (text) =>
  escapeHtml(text)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[\s(])_([^_]+)_/g, '$1<em>$2</em>')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');

const isTableRow = (line) => line.trim().startsWith('|') && line.trim().endsWith('|');
const cells = (line) =>
  line
    .trim()
    .slice(1, -1)
    .split('|')
    .map((c) => c.trim());

/** مبدل Markdown → HTML برای همان زیرمجموعه‌ای که اسناد پروژه به کار می‌برند. */
const toHtml = (markdown) => {
  const lines = markdown.split('\n');
  const out = [];
  let i = 0;
  let inList = false;

  const closeList = () => {
    if (inList) {
      out.push('</ul>');
      inList = false;
    }
  };

  while (i < lines.length) {
    const line = lines[i];

    if (line.startsWith('```')) {
      closeList();
      const buffer = [];
      i += 1;
      while (i < lines.length && !lines[i].startsWith('```')) {
        buffer.push(lines[i]);
        i += 1;
      }
      i += 1;
      out.push(`<pre><code>${escapeHtml(buffer.join('\n'))}</code></pre>`);
      continue;
    }

    if (isTableRow(line) && i + 1 < lines.length && /^\|[\s:|-]+\|$/.test(lines[i + 1].trim())) {
      closeList();
      const head = cells(line);
      i += 2;
      const body = [];
      while (i < lines.length && isTableRow(lines[i])) {
        body.push(cells(lines[i]));
        i += 1;
      }
      out.push('<table><thead><tr>');
      for (const h of head) out.push(`<th>${inline(h)}</th>`);
      out.push('</tr></thead><tbody>');
      for (const row of body) {
        out.push('<tr>');
        for (const c of row) out.push(`<td>${inline(c)}</td>`);
        out.push('</tr>');
      }
      out.push('</tbody></table>');
      continue;
    }

    const heading = /^(#{1,6})\s+(.*)$/.exec(line);
    if (heading) {
      closeList();
      const level = heading[1].length;
      out.push(`<h${level}>${inline(heading[2])}</h${level}>`);
      i += 1;
      continue;
    }

    if (/^\s*[-*]\s+/.test(line)) {
      if (!inList) {
        out.push('<ul>');
        inList = true;
      }
      out.push(`<li>${inline(line.replace(/^\s*[-*]\s+/, ''))}</li>`);
      i += 1;
      continue;
    }

    if (/^>\s?/.test(line)) {
      closeList();
      const buffer = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) {
        buffer.push(lines[i].replace(/^>\s?/, ''));
        i += 1;
      }
      out.push(`<blockquote>${inline(buffer.join(' '))}</blockquote>`);
      continue;
    }

    if (/^---+$/.test(line.trim())) {
      closeList();
      out.push('<hr />');
      i += 1;
      continue;
    }

    if (line.trim() === '') {
      closeList();
      i += 1;
      continue;
    }

    // پاراگراف: خطوط پیوسته تا نخستین خط خالی
    closeList();
    const buffer = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !lines[i].startsWith('#') &&
      !lines[i].startsWith('```') &&
      !/^\s*[-*]\s+/.test(lines[i]) &&
      !isTableRow(lines[i])
    ) {
      buffer.push(lines[i]);
      i += 1;
    }
    out.push(`<p>${inline(buffer.join(' '))}</p>`);
  }

  closeList();
  return out.join('\n');
};

const page = (title, body) => `<!doctype html>
<html lang="fa" dir="rtl"><head><meta charset="utf-8" /><title>${escapeHtml(title)}</title>
<link href="https://fonts.googleapis.com/css2?family=Vazirmatn:wght@400;600;700&display=swap" rel="stylesheet" />
<style>
  :root { --ink:#121a24; --body:#2c3542; --muted:#67707d; --line:#dfe2da; --pine:#14544f; --raised:#f7f8f5; }
  * { box-sizing: border-box; }
  body { font-family: 'Vazirmatn', Tahoma, sans-serif; color: var(--body); line-height: 1.9;
         font-size: 11.5pt; margin: 0; }
  h1 { font-size: 20pt; color: var(--ink); border-bottom: 2px solid var(--pine); padding-bottom: 8px; }
  h2 { font-size: 15pt; color: var(--ink); margin-top: 22px; }
  h3 { font-size: 13pt; color: var(--ink); }
  h4 { font-size: 11.5pt; color: var(--ink); }
  p { margin: 8px 0; }
  code { font-family: 'DejaVu Sans Mono', monospace; font-size: 9.5pt; background: var(--raised);
         padding: 1px 4px; border-radius: 3px; direction: ltr; display: inline-block; }
  pre { background: var(--raised); border: 1px solid var(--line); border-radius: 6px; padding: 10px 12px;
        overflow-x: auto; direction: ltr; text-align: left; }
  pre code { background: none; padding: 0; font-size: 9pt; line-height: 1.6; }
  table { border-collapse: collapse; width: 100%; margin: 12px 0; font-size: 9.5pt; }
  th, td { border: 1px solid var(--line); padding: 6px 8px; text-align: right; vertical-align: top; }
  th { background: var(--raised); color: var(--ink); font-weight: 600; }
  blockquote { border-right: 3px solid var(--pine); background: var(--raised); margin: 10px 0;
               padding: 8px 12px; color: var(--ink); }
  ul { padding-right: 20px; }
  li { margin: 4px 0; }
  hr { border: none; border-top: 1px solid var(--line); margin: 18px 0; }
  a { color: var(--pine); }
  @page { size: A4; margin: 18mm 16mm; }
</style></head><body>${body}</body></html>`;

const work = mkdtempSync(join(tmpdir(), 'tarno-pdf-'));
try {
  for (const file of DOCS) {
    if (!existsSync(file)) {
      console.warn(`رد شد (یافت نشد): ${file}`);
      continue;
    }
    const markdown = readFileSync(file, 'utf8');
    const title = basename(file, '.md');
    const html = page(title, toHtml(markdown));
    const htmlPath = join(work, `${title}.html`);
    writeFileSync(htmlPath, html, 'utf8');

    const pdfPath = file.replace(/\.md$/, '.pdf');
    execFileSync(
      chrome,
      [
        '--headless',
        '--disable-gpu',
        '--no-sandbox',
        '--virtual-time-budget=6000',
        `--print-to-pdf=${pdfPath}`,
        '--no-pdf-header-footer',
        `file://${htmlPath}`,
      ],
      { stdio: 'ignore' },
    );
    console.log(`✓ ${pdfPath}`);
  }
} finally {
  rmSync(work, { recursive: true, force: true });
}
