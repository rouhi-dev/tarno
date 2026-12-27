# ماتریس ردیابی الزامات

هر الزام صورت پروژه به فایل، صفحه، کامپوننت یا آزمون متناظرش در مخزن نگاشت
شده است. ستون «وضعیت» وضعیت واقعی است، نه وضعیت مطلوب.

---

## فاز ۱ — کشف مسئله، ایده بالغ و استقرار اولیه

| الزام | محل پیاده‌سازی | آزمون / شاهد | وضعیت |
| --- | --- | --- | --- |
| صفحه فرود: عنوان، بیانیه ارزش، مخاطب، CTA | `src/pages/Landing.tsx` | UI-18، رندر `/` | ✅ |
| تبیین اصطکاک و صورت‌بندی مسئله | `src/lib/content/problem.ts` ← پرونده/صورت‌بندی مسئله | `docs/business/problem-and-value.md` | ✅ |
| پاسخ به هشت پرسش ایده بالغ | `src/lib/content/matureIdea.ts` | پرونده ← هشت پرسش | ✅ |
| طبقه‌بندی ایده و مرزبندی برخط/فیزیکی | `src/lib/content/classification.ts` | پرونده ← طبقه‌بندی | ✅ |
| مفاهیم فصل ۱ کتاب مرجع | `src/lib/content/concepts.ts` | پرونده ← مفاهیم پایه | ✅ |
| استقرار برخط عمومی | `.github/workflows/deploy-pages.yml` | https://rouhi-dev.github.io/tarno/ | ✅ |
| ناوبری دوگانه پرونده / محصول | `src/App.tsx`، `TopNav.tsx`، `Sidebar.tsx` | UI-20 | ✅ |
| سناریوی پایه با داده اولیه | SC-01 در `services.ts`؛ `store/seed.ts` | T-01…T-04، UI-04 | ✅ |
| مزیت‌بخش: مدل اتلاف زمان و هزینه | `content/waste.ts` + `charts/WasteChart.tsx` | UI-17 | ✅ |
| مزیت‌بخش: نقشه سفر مشتری | `content/journey.ts` | `docs/business/customer-journey-map.md` | ✅ |
| مزیت‌بخش: اعتبارسنجی میدانی | `content/validation.ts` + ابزار ثبت مصاحبه | UI-11، UI-12 | ⚠️ ابزار ساخته شده، مصاحبه انجام نشده |

## فاز ۲ — ارزش، واسطه‌گری و مدل کسب‌وکار

| الزام | محل پیاده‌سازی | آزمون / شاهد | وضعیت |
| --- | --- | --- | --- |
| فرمولاسیون گزاره ارزش | `content/value.ts → VALUE_CLAUSES` | پرونده ← ارزش پیشنهادی | ✅ |
| ارزش کاربردی در برابر مبادله‌ای | `content/value.ts → VALUE_FACETS` | همان لوح | ✅ |
| چهار کارکرد واسطه | `content/value.ts → INTERMEDIARY_FUNCTIONS` | پرونده ← کارکردهای واسطه‌گری | ✅ |
| تمایز از دلال غیرمولد | `content/value.ts → BROKER_CONTRASTS` | همان لوح | ✅ |
| سازوکار ضد دور زدن پلتفرم | `content/value.ts → BYPASS_GUARDS` | همان لوح | ✅ |
| بوم مدل کسب‌وکار ۹ بخشی | `content/bmc.ts` + `BmcSection.tsx` | `docs/business/business-model-canvas.md` | ✅ |
| معماری جریان درآمدی | `content/economics.ts` | T-26الف…د، `docs/business/revenue-model.md` | ✅ |
| ماتریس حداقل سه رقیب | `content/competitors.ts` | `docs/business/competitor-analysis.md` | ⚠️ خانه‌های «نامعلوم» تا راستی‌آزمایی |
| اتصال سناریوهای تازه به فاز ۱ | SC-08…SC-11 روی همان زنجیره | T-27د، T-29ج | ✅ |
| مسیر کامل تراکنشی | SC-04…SC-07 | UI-05، UI-06 | ✅ |
| خطاهای ورودی و حالت‌های خالی | `domain/validation.ts`، `EmptyState` | UI-03، UI-16 | ✅ |
| مزیت‌بخش: بوم تعاملی | `BmcSection.tsx` | رندر `/dossier` | ✅ |
| مزیت‌بخش: ماشین‌حساب صرفه | `RevenueSection.tsx` | T-26ه…ز | ✅ |
| مزیت‌بخش: دیاگرام گردش نقدینگی و داده | `content/flows.ts` + `FlowsSection.tsx` | رندر `/dossier` | ✅ |

## فاز ۳ — حضور چندکاناله، بازاریابی، اعتماد و سناریوها

| الزام | محل پیاده‌سازی | آزمون / شاهد | وضعیت |
| --- | --- | --- | --- |
| نقشه جامع حضور دیجیتال | `content/presence.ts` | `docs/business/digital-presence-and-funnel.md` | ✅ |
| حداقل دو پرسونا | `content/personas.ts` (سه پرسونا) | `docs/business/personas.md` | ✅ |
| قیف AIDA + محتوای درون‌گرا | `content/funnel.ts` + شبیه‌ساز | همان سند | ✅ |
| اعتماد، شفافیت و حریم خصوصی | `content/trust.ts` (۱۴ سازوکار) | `docs/technical/security.md` | ✅ |
| شناسنامه رسمی سناریوها (Given-When-Then) | `content/scenarios.ts` | `docs/product/scenarios.md` | ✅ |
| کدنویسی سناریوها منطبق بر شناسنامه | `domain/services.ts` | ۶۷ آزمون دامنه | ✅ |
| ذخیره‌سازی پایدار با اسکیمای مشخص | `store/repository.ts`، `domain/types.ts` | UI-09، UI-14 | ✅ |
| اعتبارسنجی، وضعیت بارگذاری، آزمون‌پذیری | `domain/validation.ts`، حالت‌های UI | ۱۲۴ آزمون خودکار | ✅ |
| مزیت‌بخش: شبیه‌ساز قیف | `FunnelSection.tsx` | رندر `/dossier` | ✅ |
| مزیت‌بخش: سند راهبردی سئو | `content/presence.ts → SEO_TARGETS` | `docs/business/digital-presence-and-funnel.md` | ✅ |
| مزیت‌بخش: سیاست کیفیت و عودت وجه | `content/trust.ts → POLICIES` | همان سند | ✅ |

## فاز ۴ — یکپارچه‌سازی، ارزیابی و تحویل

| الزام | محل پیاده‌سازی | آزمون / شاهد | وضعیت |
| --- | --- | --- | --- |
| روایت مسیر با زبان تردید | `content/retrospective.ts → NARRATIVE` | `docs/evaluation/development-narrative.md` | ✅ |
| سیر تحول و بازنگری سناریوها | `retrospective.ts → SCENARIO_EVOLUTION` | همان سند | ✅ |
| ماتریس نهایی حداقل ۱۰ سناریو | `content/scenarios.ts` (۱۳ سناریو) | `docs/product/scenarios.md` | ✅ |
| نقشه راه ۳ و ۶ ماهه، گلوگاه، ریسک | `retrospective.ts` | `docs/product/roadmap.md` | ✅ |
| یکپارچه‌سازی ۱۰+ سناریو بدون خطا | `domain/services.ts` | `npm test` — ۱۲۴ موفق | ✅ |
| داده پایه غنی | `store/seed.ts` | T-25ج | ✅ |
| تفکیک نقش‌های کاربری | `Sidebar.tsx` + کنترل دسترسی هر صفحه | رندر نقش‌محور (۲۹ مسیر) | ✅ |
| حساب‌های آزمایشی در README | `README.md` بخش ۱۲ | — | ✅ |
| مزیت‌بخش: داشبورد سنجه‌ها | `content/metrics.ts` + `OutlookSection.tsx` | رندر `/dossier` | ✅ |
| مزیت‌بخش: گزارش تطبیقی فرضیه‌ها | `retrospective.ts → ASSUMPTION_CHECKS` | `development-narrative.md` | ✅ |

## الزامات مهندسی و مستندسازی

| الزام | محل | وضعیت |
| --- | --- | --- |
| README.md با همه بخش‌های خواسته‌شده | ریشه مخزن | ✅ |
| AI_DISCLOSURE.md | ریشه مخزن | ✅ |
| پوشه docs/ با اسناد مهندسی | `docs/` با هفت زیرپوشه | ✅ |
| SRS | `docs/technical/SRS.md` | ✅ |
| ADR | `docs/technical/ADR.md` (۱۳ تصمیم) | ✅ |
| دیاگرام معماری و مدل داده | `docs/technical/architecture.md`، `DATA_MODEL.md` | ✅ |
| تاریخچه کامیت منظم | `git log` | ✅ |
| تگ‌گذاری فازها | `v1.0-phase1`، `v2.0-final` | ✅ |
| CI/CD | `.github/workflows/` | ✅ |

---

## بازنگری UI/UX — نگاشت درخواست‌ها به پیاده‌سازی

| درخواست | محل پیاده‌سازی | آزمون | وضعیت |
| --- | --- | --- | --- |
| تم روشن و تاریک با ذخیره انتخاب | `src/lib/ui/theme.tsx`، `styles/index.css` | `npm run check:contrast` | ✅ |
| اعمال یکپارچه تم در همه کامپوننت‌ها | توکن‌های CSS؛ بدون رنگ ثابت در کامپوننت | بررسی کنتراست هر دو تم | ✅ |
| ورود فقط با نام کاربری و رمز | `pages/mvp/Login.tsx` | UI-01، UI-02 | ✅ |
| نمایش/مخفی‌سازی رمز، وضعیت بارگذاری، خطا | همان فایل | UI-02 | ✅ |
| حذف نمایش اطلاعات ورود از رابط کاربری | `Login.tsx` (بدون حساب دمو) | UI-01 (ادعای منفی) | ✅ |
| ثبت‌نام مرحله‌ای با OTP | `pages/mvp/Signup.tsx`، `services.ts` | UI-24، T-32، T-33 | ✅ (حالت نمایشی، برچسب‌خورده) |
| رمز بدون ذخیره متن ساده | `domain/crypto.ts` | T-31الف، UI-01ب | ✅ |
| جلوگیری از گرفتن نقش مدیر | `registerAccount` | T-33ج | ⚠️ محدودیت کارخواه‌محور در سند امنیت |
| حذف نوار بالایی معرفی از محیط کاری | `App.tsx` (دو قالب جدا) | UI-20 | ✅ |
| جایگزینی تب‌ها با Sidebar | `components/layout/Sidebar.tsx` | UI-20، رندر نقش‌محور | ✅ |
| پروفایل و اعلان با عملکرد واقعی | `Profile.tsx`، `Notifications.tsx`، `notifications.ts` | UI-25، UI-27، T-35 | ✅ |
| Sidebar جمع‌شونده + Drawer موبایل | `Sidebar.tsx` | — | ✅ |
| حذف «محیط عملیاتی تارنو» | `MvpLayout.tsx` | UI-20 | ✅ |
| انتقال ابزار داده به پنل مدیر | `pages/mvp/AdminData.tsx` | UI-10 | ✅ |
| بازطراحی کارت محصول | `components/mvp/ListingCard.tsx` | رندر `/mvp` | ✅ |
| نشان وضعیت و تخفیف روی کارت | همان فایل | — | ✅ |
| ردیف‌های قابل کلیک جدول مدیر | `AdminPanel.tsx` + `AdminListingDetail.tsx` | UI-26 | ✅ |
| حفظ منطق موجودی و سناریوها | `domain/` بدون تغییر منطق | ۱۲۴ آزمون | ✅ |
| مستندات چهار فاز حفظ شده | `docs/` + پرونده کسب‌وکار در سامانه | — | ✅ |
| جدول خودارزیابی بر پایه روبریک | `docs/evaluation/self-assessment.md` | — | ✅ |
| بسته ارائه ۸ دقیقه‌ای | `docs/presentation/` | — | ✅ |

**راهنمای نشانه‌ها:** ✅ کامل · ⚠️ انجام‌شده با قید صریح
