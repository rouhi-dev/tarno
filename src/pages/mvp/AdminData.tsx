/**
 * ابزار داده و سلامت — فقط برای مدیر سامانه.
 *
 * این ابزار پیش‌تر در نوار بالای همه کاربران بود؛ چون برای خریدار و فروشنده
 * کاربردی ندارد، به پنل مدیریت منتقل شد. کارکردهای واقعی آن حفظ شده است:
 * پایش ناوردای موجودی، وضعیت لایه ذخیره‌سازی، خروجی JSON برای بازرسی و
 * بازنشانی داده پایه برای تکرار آزمون سناریوها.
 */

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, RotateCcw } from 'lucide-react';
import { useStore } from '../../lib/store/StoreProvider';
import { auditInventory } from '../../lib/domain/queries';
import {
  exportDatabase,
  isStorageAvailable,
  storageFootprintKb,
} from '../../lib/store/repository';
import { Badge, Button, Note, Stat } from '../../components/ui/primitives';
import { faNum } from '../../lib/format';

export const AdminData = () => {
  const { db, currentUser, reset, notify } = useStore();
  const [confirming, setConfirming] = useState(false);

  if (!currentUser || currentUser.role !== 'admin')
    return (
      <Note kind="warn" title="دسترسی محدود">
        ابزار داده تنها برای مدیر سامانه در دسترس است.{' '}
        <Link to="/mvp/login" className="text-pine-700 underline">
          ورود با حساب مدیر
        </Link>
      </Note>
    );

  const audit = auditInventory(db);
  const broken = audit.filter((a) => !a.ok);

  const download = () => {
    try {
      const blob = new Blob([exportDatabase(db)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `tarno-data-${new Date().toISOString().slice(0, 10)}.json`;
      link.click();
      URL.revokeObjectURL(url);
      notify({ tone: 'success', title: 'خروجی JSON داده سامانه ساخته شد' });
    } catch {
      notify({ tone: 'error', title: 'ساخت خروجی ممکن نشد' });
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h2 className="text-[17px] font-bold text-ink">ابزار داده و سلامت</h2>
        <p className="mt-1 max-w-reading text-[12.5px] leading-7 text-muted">
          وضعیت لایه ذخیره‌سازی، بررسی ناوردای موجودی و بازنشانی داده پایه برای تکرار آزمون
          سناریوها. این ابزار فقط در اختیار مدیر سامانه است.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <section className="rounded-card border border-line bg-surface p-5">
          <p className="label-eyebrow mb-3">سلامت ناوردای موجودی</p>
          {broken.length === 0 ? (
            <p className="text-[12.5px] leading-7 text-ok">
              ✓ ناوردا در همه {faNum(audit.length)} آگهی برقرار است: کل = قابل عرضه + رزرو +
              فروخته‌شده
            </p>
          ) : (
            <ul className="flex flex-col gap-1">
              {broken.map((b) => (
                <li key={b.listingId} className="num text-[12.5px] text-danger">
                  {b.code}: کل {faNum(b.total)} ≠ جمع اجزا {faNum(b.sum)}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-card border border-line bg-surface p-5">
          <p className="label-eyebrow mb-3">لایه ذخیره‌سازی</p>
          <ul className="flex flex-col gap-1.5 text-[12px] text-body">
            <li>درایور: LocalStorage مرورگر (کلید tarno.db.v1)</li>
            <li className="num">حجم داده: {faNum(storageFootprintKb(db), 1)} کیلوبایت</li>
            <li className="flex items-center gap-2">
              وضعیت دسترسی:
              {isStorageAvailable() ? (
                <Badge tone="ok">فعال</Badge>
              ) : (
                <Badge tone="warn">مسدود — داده فقط تا پایان نشست</Badge>
              )}
            </li>
          </ul>
          <div className="mt-3">
            <Button variant="secondary" size="sm" onClick={download}>
              <Download size={15} aria-hidden />
              خروجی JSON برای بازرسی
            </Button>
          </div>
        </section>

        <section className="rounded-card border border-line bg-surface p-5">
          <p className="label-eyebrow mb-3">شمارش رکوردها</p>
          <div className="grid grid-cols-2 gap-4">
            <Stat label="آگهی" value={faNum(db.listings.length)} />
            <Stat label="کاربر" value={faNum(db.users.length)} />
            <Stat label="درخواست خرید" value={faNum(db.purchaseRequests.length)} />
            <Stat label="سفارش" value={faNum(db.orders.length)} />
            <Stat label="تراکنش موجودی" value={faNum(db.inventoryTransactions.length)} />
            <Stat label="پیش‌فاکتور" value={faNum(db.proformas.length)} />
          </div>
        </section>
      </div>

      <section className="rounded-card border border-danger/35 bg-clay-100 p-5">
        <p className="label-eyebrow mb-2">بازنشانی داده پایه</p>
        <p className="mb-3 max-w-reading text-[12.5px] leading-7 text-body">
          همه داده‌ها به وضعیت پایه برمی‌گردد: آگهی‌ها، درخواست‌ها، سفارش‌ها و حساب‌های
          ساخته‌شده در این مرورگر حذف می‌شوند. این کار برای تکرار سناریوها از ابتدا کاربرد دارد و
          قابل بازگشت نیست.
        </p>
        {confirming ? (
          <div className="flex flex-wrap gap-2">
            <Button
              variant="danger"
              size="sm"
              onClick={() => {
                reset();
                setConfirming(false);
                notify({ tone: 'info', title: 'داده سامانه به وضعیت پایه بازگشت' });
              }}
            >
              بله، همه داده بازنشانی شود
            </Button>
            <Button variant="quiet" size="sm" onClick={() => setConfirming(false)}>
              انصراف
            </Button>
          </div>
        ) : (
          <Button variant="danger" size="sm" onClick={() => setConfirming(true)}>
            <RotateCcw size={15} aria-hidden />
            بازنشانی داده پایه
          </Button>
        )}
      </section>
    </div>
  );
};
