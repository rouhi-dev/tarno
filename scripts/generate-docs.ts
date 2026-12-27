/**
 * تولید مستندات کسب‌وکار و محصول از روی خود کد.
 *
 * چرا تولیدی و نه دست‌نویس؟ محتوای تحلیلی تارنو (بوم، رقبا، پرسونا، سفر مشتری،
 * سناریوها، QFD و نقشه راه) به صورت داده تایپ‌دار در `src/lib/content/` نگه
 * داشته می‌شود و همان داده به رابط کاربری تغذیه می‌شود. اگر مستندات را جداگانه
 * می‌نوشتیم، با نخستین تغییر محصول از آن عقب می‌افتادند. این اسکریپت همان منبع
 * واحد را به Markdown تبدیل می‌کند؛ بنابراین مستند و محصول نمی‌توانند واگرا شوند.
 *
 * اجرا:  npm run docs:generate
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

import { BRAND, AUDIENCES, DIFFERENTIATORS } from '../src/lib/content/brand';
import { BMC, BMC_ORDER, BMC_SIDE, BMC_SIDE_LABEL } from '../src/lib/content/bmc';
import {
  COMPETITORS,
  COMPARISON_AXES,
  KIND_LABEL,
  KNOWLEDGE_LABEL,
  MATRIX,
  MATRIX_CAVEAT,
  SUPPORT_LABEL,
} from '../src/lib/content/competitors';
import { JOURNEY, EMOTION_LABEL } from '../src/lib/content/journey';
import { PERSONAS, PERSONA_NOTE } from '../src/lib/content/personas';
import { CHANNELS, CHANNEL_ROLE_LABEL, SEO_TARGETS } from '../src/lib/content/presence';
import { FUNNEL, AIDA_LABEL, INBOUND_SAMPLE } from '../src/lib/content/funnel';
import {
  COMMISSION_TIERS,
  REVENUE_ARCHITECTURE_NOTE,
  REVENUE_IMPLEMENTATION_NOTE,
  REVENUE_STREAMS,
} from '../src/lib/content/economics';
import { SCENARIOS, OUT_OF_SCOPE } from '../src/lib/content/scenarios';
import { TRUST_MECHANISMS, TRUST_GROUP_LABEL, TRUST_STATUS_LABEL, POLICIES } from '../src/lib/content/trust';
import {
  ASSUMPTION_CHECKS,
  BOTTLENECKS,
  CHANGE_LABEL,
  HORIZON_LABEL,
  LEVEL_LABEL,
  NARRATIVE,
  RISKS,
  ROADMAP_GOALS,
  SCENARIO_EVOLUTION,
  VERDICT_LABEL,
  EVIDENCE_LABEL,
  ASSUMPTION_REVISIONS,
} from '../src/lib/content/retrospective';
import {
  CUSTOMER_NEEDS,
  QFD_CONCLUSION,
  QFD_MATRIX,
  TECHNICAL_FEATURES,
  featureWeights,
} from '../src/lib/content/qfd';
import { CAPABILITIES } from '../src/lib/content/capabilities';

const ROOT = process.cwd();

const GENERATED_NOTE =
  '> این فایل به صورت خودکار از محتوای کد پروژه ساخته می‌شود (`npm run docs:generate`).\n> برای تغییر آن، منبع متناظر در `src/lib/content/` را ویرایش کنید تا مستند و محصول هم‌زمان به‌روز شوند.';

const write = (relativePath: string, title: string, body: string) => {
  const target = join(ROOT, relativePath);
  mkdirSync(dirname(target), { recursive: true });
  const content = `# ${title}\n\n${GENERATED_NOTE}\n\n${body.trim()}\n`;
  writeFileSync(target, content, 'utf8');
  console.log(`✓ ${relativePath}`);
};

/** جدول Markdown از سرستون‌ها و ردیف‌ها */
const table = (headers: string[], rows: (string | number)[][]): string => {
  const head = `| ${headers.join(' | ')} |`;
  const sep = `| ${headers.map(() => '---').join(' | ')} |`;
  const body = rows.map((r) => `| ${r.map((c) => String(c).replace(/\n/g, ' ')).join(' | ')} |`);
  return [head, sep, ...body].join('\n');
};

const bullets = (items: string[]): string => items.map((i) => `- ${i}`).join('\n');

/* ----------------------------- کسب‌وکار ----------------------------- */

const businessModelCanvas = () => {
  const blocks = BMC_ORDER.map((key) => {
    const block = BMC[key];
    return [
      `## ${block.title}`,
      `**پرسش کلیدی:** ${block.question}  `,
      `**جایگاه در بوم:** ${BMC_SIDE_LABEL[BMC_SIDE[key]]}`,
      '',
      bullets(block.items.map((i) => (i.emphasis ? `**${i.text}**` : i.text))),
      '',
      `**سازگاری با سایر بخش‌ها:** ${block.coherenceNote}`,
      block.tension ? `\n> **تنش باقی‌مانده.** ${block.tension}` : '',
    ].join('\n');
  });

  write(
    'docs/business/business-model-canvas.md',
    'بوم مدل کسب‌وکار تارنو',
    [
      `**محصول:** ${BRAND.name} — ${BRAND.businessTitle}  `,
      `**شعار:** ${BRAND.tagline}`,
      '',
      'نسخه تعاملی این بوم در خود سامانه (پرونده کسب‌وکار ← بوم مدل کسب‌وکار) در دسترس است و پیوند سازگاری میان بخش‌ها را به صورت زنده نشان می‌دهد.',
      '',
      blocks.join('\n\n---\n\n'),
    ].join('\n'),
  );
};

const competitorAnalysis = () => {
  const profiles = COMPETITORS.map((c) =>
    [
      `## ${c.name}`,
      table(
        ['ویژگی', 'مقدار'],
        [
          ['نوع رقیب', KIND_LABEL[c.kind]],
          ['سطح دانش ما', KNOWLEDGE_LABEL[c.knowledge]],
          ['مشتری هدف', c.targetCustomer],
          ['تمرکز محصولی', c.productFocus],
          ['هم‌پوشانی با موجودی مازاد', c.surplusOverlap],
        ],
      ),
      '',
      `**جایگاه:** ${c.positioning}`,
      '',
      '**نقاط قوت در برابر تارنو**',
      bullets(c.strengths),
      '',
      '**پرسش‌های باز (نه ادعای ضعف)**',
      bullets(c.openQuestions),
      '',
      `**کار راستی‌آزمایی:** ${c.verificationTask}`,
    ].join('\n'),
  );

  const matrixRows = Object.keys(MATRIX).map((key) => {
    const name = key === 'tarno' ? 'تارنو' : (COMPETITORS.find((c) => c.id === key)?.name ?? key);
    return [name, ...COMPARISON_AXES.map((axis) => SUPPORT_LABEL[MATRIX[key][axis.id]] ?? '—')];
  });

  write(
    'docs/business/competitor-analysis.md',
    'تحلیل رقبا و جایگزین‌ها',
    [
      '## ماتریس مقایسه',
      '',
      table(['رقیب / جایگزین', ...COMPARISON_AXES.map((a) => a.title)], matrixRows),
      '',
      '**چرا این محورها:**',
      bullets(COMPARISON_AXES.map((a) => `**${a.title}** — ${a.why}`)),
      '',
      `> ${MATRIX_CAVEAT}`,
      '',
      '---',
      '',
      profiles.join('\n\n---\n\n'),
    ].join('\n'),
  );
};

const customerJourney = () => {
  const stages = JOURNEY.map((s) =>
    [
      `## گام ${s.index}. ${s.title}`,
      table(
        ['مؤلفه', 'مقدار'],
        [
          ['هدف کاربر', s.goal],
          ['حال کاربر', EMOTION_LABEL[s.emotion]],
          ['شدت درد (۱ تا ۵)', s.severity],
          ['زمان کار فعال (ساعت، مدل‌شده)', s.activeHours],
          ['زمان انتظار (ساعت تقویمی)', s.waitingHours],
        ],
      ),
      '',
      '**کارهایی که انجام می‌دهد**',
      bullets(s.actions),
      '',
      '**نقاط تماس**',
      bullets(s.touchpoints),
      '',
      '**پرسش‌های بی‌پاسخ**',
      bullets(s.questions),
      '',
      '**نقاط درد**',
      bullets(s.painPoints),
      '',
      `**فرصت بهبود با تارنو:** ${s.opportunity}`,
      '',
      `**پرسش اعتبارسنجی میدانی:** ${s.validationProbe}`,
    ].join('\n'),
  );

  write(
    'docs/business/customer-journey-map.md',
    'نقشه سفر مشتری (وضعیت موجود)',
    [
      'این نقشه، سفر کنونی خریدار پارچه را **بدون تارنو** توصیف می‌کند. اعداد زمانی، تخمین مدل‌شده‌اند و نه داده میدانی؛ هر مرحله یک «پرسش اعتبارسنجی» دارد که باید در مصاحبه میدانی سنجیده شود.',
      '',
      stages.join('\n\n---\n\n'),
    ].join('\n'),
  );
};

const personas = () => {
  const items = PERSONAS.map((p) =>
    [
      `## ${p.name} — ${p.role}`,
      table(
        ['مؤلفه', 'مقدار'],
        [
          ['سمت بازار', p.side === 'seller' ? 'عرضه (فروشنده)' : 'تقاضا (خریدار)'],
          ['کسب‌وکار', p.org],
          ['بازه سنی', p.ageRange],
          ['سطح اطمینان', p.evidence === 'observed' ? 'مبتنی بر مشاهده میدانی' : 'فرضیه — آزمون‌نشده'],
          ['سناریوهای مرتبط', p.scenarios.join('، ')],
        ],
      ),
      '',
      `**کاری که می‌خواهد انجام دهد:** ${p.jobToBeDone}`,
      '',
      `**محرک مراجعه:** ${p.trigger}`,
      '',
      '**رفتار دیجیتال**',
      bullets(p.digitalHabits),
      '',
      '**اصطکاک‌های امروز**',
      bullets(p.frustrations),
      '',
      '**اعتراض‌هایی که محصول باید پاسخ دهد**',
      bullets(p.objections),
      '',
      '**مصرف محتوا**',
      bullets(p.contentDiet),
      '',
      `> «${p.quote}»`,
    ].join('\n'),
  );

  write(
    'docs/business/personas.md',
    'پرسوناهای مشتری',
    [items.join('\n\n---\n\n'), '', '---', '', `> ${PERSONA_NOTE}`].join('\n'),
  );
};

const revenueModel = () => {
  write(
    'docs/business/revenue-model.md',
    'مدل درآمدی و اقتصاد معامله',
    [
      '## جریان‌های درآمدی',
      '',
      table(
        ['جریان', 'الگو', 'پرداخت‌کننده', 'نقش', 'وضعیت'],
        REVENUE_STREAMS.map((s) => [
          s.title,
          s.pattern,
          s.payer,
          s.role === 'primary' ? 'اصلی' : s.role === 'secondary' ? 'مکمل' : 'کنار گذاشته شد',
          s.status === 'modelled' ? 'مدل‌شده و محاسبه‌شده در محصول' : s.status === 'planned' ? 'در نقشه راه' : 'رد شده',
        ]),
      ),
      '',
      ...REVENUE_STREAMS.map((s) =>
        [
          `### ${s.title}`,
          `**قیمت‌گذاری:** ${s.pricing}`,
          '',
          `**تناسب با بازار هدف:** ${s.marketFit}`,
          '',
          `**ریسک:** ${s.risk}`,
        ].join('\n'),
      ),
      '',
      '## پله‌های کارمزد',
      '',
      table(
        ['بازه ارزش سفارش', 'نرخ'],
        COMMISSION_TIERS.map((t) => [t.label, `${t.rate * 100}٪`]),
      ),
      '',
      'کارمزد پلکانی است و هر پله تنها روی سهم خودش از مبلغ اعمال می‌شود؛ بنابراین نرخ مؤثر در مرز پله‌ها پرش ندارد. پیاده‌سازی در `src/lib/content/economics.ts` و آزمون آن در `tests/domain.test.ts` (موارد T-26) است.',
      '',
      `## منطق معماری\n\n${REVENUE_ARCHITECTURE_NOTE}`,
      '',
      `> **وضعیت پیاده‌سازی.** ${REVENUE_IMPLEMENTATION_NOTE}`,
    ].join('\n'),
  );
};

const marketingPresence = () => {
  write(
    'docs/business/digital-presence-and-funnel.md',
    'حضور دیجیتال، قیف بازاریابی و اعتماد',
    [
      '## نقشه حضور چندکاناله',
      '',
      table(
        ['کانال', 'نقش', 'مخاطب', 'وضعیت', 'مرز'],
        CHANNELS.map((c) => [
          c.title,
          c.roles.map((r) => CHANNEL_ROLE_LABEL[r]).join('، '),
          c.audience === 'seller' ? 'عرضه' : c.audience === 'buyer' ? 'تقاضا' : 'هر دو',
          c.status === 'active' ? 'فعال' : 'در نقشه راه',
          c.boundary,
        ]),
      ),
      '',
      '## راهبرد سئو',
      '',
      table(
        ['عبارت هدف', 'نیت', 'صفحه فرود'],
        SEO_TARGETS.map((t) => [t.keyword, t.intent === 'transactional' ? 'تجاری' : 'آموزشی', t.landing]),
      ),
      '',
      '## قیف بازاریابی (AIDA)',
      '',
      table(
        ['مرحله', 'پرسش کاربر', 'اقدام سامانه', 'سنجه'],
        FUNNEL.map((f) => [AIDA_LABEL[f.stage], f.userQuestion, f.platformMove, f.metric]),
      ),
      '',
      'شبیه‌ساز تعاملی این قیف در پرونده کسب‌وکار سامانه در دسترس است و اثر تغییر هر نرخ را بر تعداد سفارش و درآمد کارمزد نشان می‌دهد.',
      '',
      `## نمونه محتوای درون‌گرا\n\n**${INBOUND_SAMPLE.title}**  \n${INBOUND_SAMPLE.format} · عبارت هدف: ${INBOUND_SAMPLE.keyword}`,
      '',
      bullets(INBOUND_SAMPLE.outline.map((o) => `**${o.heading}** — ${o.body}`)),
      '',
      `**فراخوان اقدام:** ${INBOUND_SAMPLE.cta}`,
      '',
      '## سازوکارهای اعتماد، امنیت و حریم خصوصی',
      '',
      table(
        ['دسته', 'سازوکار', 'ریسکی که پاسخ می‌دهد', 'وضعیت'],
        TRUST_MECHANISMS.map((m) => [
          TRUST_GROUP_LABEL[m.group],
          m.title,
          m.risk,
          TRUST_STATUS_LABEL[m.status],
        ]),
      ),
      '',
      '## سیاست کیفیت، انصراف و عودت وجه',
      '',
      table(
        ['بند', 'شرح', 'مهلت', 'وضعیت'],
        POLICIES.map((p) => [p.title, p.body, p.window ?? '—', TRUST_STATUS_LABEL[p.status]]),
      ),
    ].join('\n'),
  );
};

/* ------------------------------ محصول ------------------------------ */

const scenarioSpecs = () => {
  const items = SCENARIOS.map((s) =>
    [
      `## شناسه سناریو: ${s.id}`,
      '',
      `- **عنوان سناریو:** ${s.title}`,
      `- **نقش کاربری:** ${s.role}`,
      `- **هدف و ارزش تجاری:** ${s.businessValue}`,
      `- **پیش‌شرط‌ها:** ${s.preconditions.join('؛ ')}`,
      '- **مسیر اصلی اقدام:**',
      s.mainFlow.map((step, i) => `  ${i + 1}. ${step}`).join('\n'),
      '- **مدیریت خطاهای مرزی:**',
      s.edgeCases.map((e) => `  - ${e}`).join('\n'),
      '- **معیار پذیرش آزمون (Acceptance Criteria):**',
      `  - **Given:** ${s.acceptance.given}`,
      `  - **When:** ${s.acceptance.when}`,
      `  - **Then:** ${s.acceptance.then}`,
      `- **محل قاعده در سورس‌کد:** \`${s.sourceRef}\``,
      `- **مسیر آزمون در سامانه:** ${s.testPath}`,
    ].join('\n'),
  );

  write(
    'docs/product/scenarios.md',
    'شناسنامه رسمی سناریوهای مصوب',
    [
      `سامانه ${SCENARIOS.length} سناریوی تجاری فعال دارد. هر سناریو ورودی می‌گیرد، اعتبارسنجی می‌شود، قاعده کسب‌وکار را اعمال می‌کند، وضعیت داده را تغییر می‌دهد و خروجی مشخصی صادر می‌کند؛ ویژگی‌های عمومی رابط کاربری در این فهرست سناریو شمرده نشده‌اند.`,
      '',
      '## فهرست سریع',
      '',
      table(
        ['شناسه', 'سناریو', 'نقش', 'مسیر آزمون'],
        SCENARIOS.map((s) => [s.id, s.title, s.role, s.testPath]),
      ),
      '',
      '---',
      '',
      items.join('\n\n---\n\n'),
      '',
      '---',
      '',
      '## آنچه عامدانه ساخته نشده است',
      '',
      table(
        ['مورد', 'دلیل'],
        OUT_OF_SCOPE.map((o) => [o.title, o.reason]),
      ),
    ].join('\n'),
  );
};

const featureStatus = () => {
  write(
    'docs/product/feature-status.md',
    'وضعیت واقعی قابلیت‌های محصول',
    [
      'این جدول، مرز میان «پیاده‌سازی‌شده»، «شبیه‌سازی‌شده» و «خارج از دامنه» را روشن می‌کند. هیچ قابلیت شبیه‌سازی‌شده‌ای در جای دیگری از مستندات به عنوان قابلیت عملیاتی معرفی نشده است.',
      '',
      '## قابلیت‌های رو به کاربر',
      '',
      table(
        ['قابلیت', 'سمت', 'سناریوهای پشتیبان'],
        CAPABILITIES.map((c) => [
          c.title,
          c.side === 'seller' ? 'فروشنده' : c.side === 'buyer' ? 'خریدار' : 'هر دو',
          c.scenarios.join('، '),
        ]),
      ),
      '',
      '## ویژگی‌های فنی و وضعیت آن‌ها',
      '',
      table(
        ['ویژگی فنی', 'محل پیاده‌سازی', 'وضعیت'],
        TECHNICAL_FEATURES.map((f) => [
          f.title,
          `\`${f.implementation}\``,
          f.status === 'implemented' ? 'پیاده‌سازی‌شده' : f.status === 'partial' ? 'نسخه کمینه' : 'در نقشه راه',
        ]),
      ),
      '',
      '## مرزهای صریح این نسخه',
      '',
      bullets([
        '**پرداخت** شبیه‌سازی‌شده است؛ هیچ درگاه بانکی واقعی وصل نیست و هیچ وجهی جابه‌جا نمی‌شود.',
        '**کد تأیید شماره موبایل** بدون سرویس پیامکی کار می‌کند و کد با برچسب «حالت نمایشی» روی صفحه نشان داده می‌شود؛ مهلت اعتبار، سقف تلاش و فاصله میان دو درخواست واقعی و اعمال‌شده‌اند.',
        '**تصاویر پارچه** تولیدشده‌اند و در رابط کاربری با برچسب «نمونه بافت شبیه‌سازی‌شده» مشخص شده‌اند.',
        '**نشان «کسب‌وکار تأییدشده»** در این نسخه نمایشی است؛ استعلام جواز کسب انجام نمی‌شود.',
        '**داده‌های آماری سامانه** از داده پایه و فعالیت کاربر در همین مرورگر می‌آیند و آمار بازار نیستند.',
      ]),
    ].join('\n'),
  );
};

const qfd = () => {
  const weights = featureWeights();
  const matrixRows = CUSTOMER_NEEDS.map((need) => [
    need.title,
    need.weight,
    ...TECHNICAL_FEATURES.map((f) => {
      const relation = QFD_MATRIX[need.id]?.[f.id] ?? 0;
      return relation === 0 ? '' : String(relation);
    }),
  ]);

  write(
    'docs/product/qfd.md',
    'ماتریس QFD — از نیاز مشتری تا ویژگی فنی',
    [
      'شدت رابطه بر پایه مدل استاندارد QFD: **۹** رابطه قوی، **۳** متوسط، **۱** ضعیف و خانه خالی یعنی بدون رابطه. وزن فنی هر ویژگی برابر مجموع (وزن نیاز × شدت رابطه) است.',
      '',
      '## نیازهای مشتری و وزن آن‌ها',
      '',
      table(
        ['نیاز', 'سمت', 'وزن', 'منبع نیاز در پرونده'],
        CUSTOMER_NEEDS.map((n) => [
          n.title,
          n.side === 'seller' ? 'فروشنده' : n.side === 'buyer' ? 'خریدار' : 'هر دو',
          n.weight,
          n.source,
        ]),
      ),
      '',
      '## ماتریس رابطه',
      '',
      table(['نیاز مشتری', 'وزن', ...TECHNICAL_FEATURES.map((f) => f.title)], matrixRows),
      '',
      '## اولویت توسعه (وزن فنی)',
      '',
      table(
        ['رتبه', 'ویژگی فنی', 'وزن فنی', 'سهم'],
        weights.map((w, i) => [i + 1, w.title, w.weight, `${(w.share * 100).toFixed(1)}٪`]),
      ),
      '',
      `> ${QFD_CONCLUSION}`,
    ].join('\n'),
  );
};

const roadmap = () => {
  write(
    'docs/product/roadmap.md',
    'نقشه راه محصول، گلوگاه‌ها و ریسک‌ها',
    [
      '## نقشه راه',
      '',
      ...(['now', 'm3', 'm6'] as const).map((h) =>
        [
          `### ${HORIZON_LABEL[h]}`,
          '',
          table(
            ['هدف', 'شرح', 'سنجه تحقق'],
            ROADMAP_GOALS.filter((g) => g.horizon === h).map((g) => [g.title, g.detail, g.successMetric]),
          ),
        ].join('\n'),
      ),
      '',
      '## گلوگاه‌های فنی و عملیاتی',
      '',
      table(
        ['گلوگاه', 'حوزه', 'آستانه فعال شدن', 'راه عبور'],
        BOTTLENECKS.map((b) => [b.title, b.area, b.threshold, b.mitigation]),
      ),
      '',
      '## ریسک‌های کسب‌وکار',
      '',
      table(
        ['ریسک', 'احتمال', 'شدت اثر', 'پاسخ', 'نشانه زودهنگام'],
        RISKS.map((r) => [
          r.title,
          LEVEL_LABEL[r.likelihood],
          LEVEL_LABEL[r.impact],
          r.response,
          r.earlySignal,
        ]),
      ),
    ].join('\n'),
  );
};

const retrospective = () => {
  write(
    'docs/evaluation/development-narrative.md',
    'روایت مسیر توسعه و بازنگری فرض‌ها',
    [
      'قاعده نگارشی این سند، «زبان تردید» است: هر گزاره سطح اطمینان خودش را اعلام می‌کند و آنچه آزمون نشده، صریحاً آزمون‌نشده نامیده می‌شود.',
      '',
      '## مراحل تکوین محصول',
      '',
      ...NARRATIVE.map((c) =>
        [
          `### ${c.stage} — ${c.title}`,
          `**سطح اطمینان:** ${EVIDENCE_LABEL[c.evidence]}`,
          '',
          c.body,
          '',
          `**آنچه آموختیم:** ${c.learning}`,
          c.openDoubt ? `\n> **تردید باقی‌مانده.** ${c.openDoubt}` : '',
        ].join('\n'),
      ),
      '',
      '## فرض‌هایی که اصلاح شدند',
      '',
      table(
        ['فرض اولیه', 'چه شد', 'فرض اصلاح‌شده', 'اثر بر محصول'],
        ASSUMPTION_REVISIONS.map((a) => [a.initial, a.whatHappened, a.revised, a.impact]),
      ),
      '',
      '## سیر تحول سناریوها',
      '',
      table(
        ['سناریو', 'نوع تغییر', 'مرحله', 'دلیل', 'محرک تغییر'],
        SCENARIO_EVOLUTION.map((e) => [e.scenario, CHANGE_LABEL[e.change], e.stage, e.reason, e.trigger]),
      ),
      '',
      '## فرضیه‌های آغاز در برابر واقعیت پایان',
      '',
      table(
        ['فرض', 'نتیجه', 'واقعیت'],
        ASSUMPTION_CHECKS.map((a) => [a.assumption, VERDICT_LABEL[a.verdict], a.reality]),
      ),
    ].join('\n'),
  );
};

const overview = () => {
  write(
    'docs/business/problem-and-value.md',
    'مسئله، ارزش پیشنهادی و مخاطب هدف',
    [
      `## محصول\n\n**${BRAND.name}** — ${BRAND.businessTitle}  \n_${BRAND.tagline}_`,
      '',
      `## بیانیه ارزش\n\n${BRAND.valueStatement}`,
      '',
      '## فرمول ارزش پیشنهادی',
      '',
      table(
        ['بند', 'محتوا'],
        [
          ['برای چه کسی', BRAND.valueFormula.for],
          ['که چه مشکلی دارد', BRAND.valueFormula.who],
          ['راه‌حل ما', BRAND.valueFormula.our],
          ['که چه می‌کند', BRAND.valueFormula.that],
          ['برخلاف', BRAND.valueFormula.unlike],
          ['و چه نتیجه‌ای می‌دهد', BRAND.valueFormula.weDeliver],
        ],
      ),
      '',
      '## تمایزهای اصلی',
      '',
      table(
        ['تمایز', 'شرح', 'ردپا در محصول'],
        DIFFERENTIATORS.map((d) => [d.title, d.body, d.inMvp]),
      ),
      '',
      '## مخاطب هدف',
      '',
      table(
        ['بخش', 'سمت', 'کاری که می‌خواهد انجام دهد', 'محرک مراجعه'],
        AUDIENCES.map((a) => [
          a.title,
          a.side === 'seller' ? 'عرضه' : 'تقاضا',
          a.jobToBeDone,
          a.trigger,
        ]),
      ),
    ].join('\n'),
  );
};

overview();
businessModelCanvas();
competitorAnalysis();
customerJourney();
personas();
revenueModel();
marketingPresence();
scenarioSpecs();
featureStatus();
qfd();
roadmap();
retrospective();

console.log('\nمستندات تولیدشده به‌روز شدند.');
