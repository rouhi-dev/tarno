import { Link } from 'react-router-dom';
import { BRAND, STUDENT } from '../../lib/content/brand';
import { Logo } from '../brand/Logo';

export const Footer = () => (
  <footer className="no-print mt-16 border-t border-line bg-surface">
    <div className="mx-auto grid max-w-[1180px] gap-8 px-4 py-10 sm:grid-cols-2 lg:grid-cols-4">
      <div className="flex flex-col items-start gap-3">
        <Logo variant="lockup" height={62} />
        <p className="text-[12.5px] leading-7 text-muted">{BRAND.businessTitle}</p>
        <p className="text-[12px] leading-6 text-muted">{BRAND.nameNote}</p>
      </div>
      <nav className="flex flex-col gap-1.5 text-[13px]" aria-label="پرونده کسب‌وکار">
        <p className="label-eyebrow mb-1">پرونده کسب‌وکار</p>
        <Link to="/dossier#problem" className="text-body hover:text-pine-700">صورت‌بندی مسئله</Link>
        <Link to="/dossier#waste" className="text-body hover:text-pine-700">مدل اتلاف زمان و هزینه</Link>
        <Link to="/dossier#journey" className="text-body hover:text-pine-700">نقشه سفر مشتری</Link>
        <Link to="/dossier#validation" className="text-body hover:text-pine-700">اعتبارسنجی میدانی</Link>
      </nav>
      <nav className="flex flex-col gap-1.5 text-[13px]" aria-label="بازارگاه">
        <p className="label-eyebrow mb-1">بازارگاه</p>
        <Link to="/mvp" className="text-body hover:text-pine-700">جست‌وجوی موجودی</Link>
        <Link to="/mvp/seller" className="text-body hover:text-pine-700">داشبورد فروشنده</Link>
        <Link to="/mvp/buyer/requests" className="text-body hover:text-pine-700">درخواست‌های خرید</Link>
        <Link to="/report" className="text-body hover:text-pine-700">گزارش محصول و سناریوها</Link>
      </nav>
      <div className="flex flex-col gap-2 text-[12px] leading-6 text-muted">
        <p className="label-eyebrow mb-1">شفافیت</p>
        <p>
          این نسخه یک محصول کمینه پذیرفتنی است. همه تراکنش‌های مالی شبیه‌سازی‌شده‌اند؛ هیچ درگاه
          پرداخت واقعی یا داده بانکی و هویتی در سامانه وجود ندارد.
        </p>
        <p className="border-t border-line pt-2">
          ساخته‌شده توسط{' '}
          <strong className="font-medium text-ink">{STUDENT.name}</strong> — پروژه درس{' '}
          {STUDENT.course}، {STUDENT.university}؛ شماره دانشجویی{' '}
          <span className="num">{STUDENT.id}</span>.
        </p>
      </div>
    </div>
  </footer>
);
