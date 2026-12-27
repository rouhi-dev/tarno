/**
 * کارت آگهی بازار پارچه.
 *
 * قاعده نمایش: هر داده‌ای که برای یک آگهی وجود نداشته باشد، نمایش داده نمی‌شود
 * و هیچ مقدار جایگزینی ساخته نمی‌شود. سلسله‌مراتب کارت بر پایه سه چیزی است که
 * خریدار صنفی اول از همه می‌خواهد بداند: چه پارچه‌ای، چه مقدار، چه قیمتی.
 */

import { Link } from 'react-router-dom';
import { ArrowLeft, MapPin, Percent, Ruler, Scissors } from 'lucide-react';
import type { FabricListing } from '../../lib/domain/types';
import { LISTING_STATUS_LABEL } from '../../lib/domain/transitions';
import { faNum, qty, toman } from '../../lib/format';
import { Badge, cx } from '../ui/primitives';
import { LedgerBar } from '../charts/LedgerBar';

const GRADE_TONE = { A: 'ok', B: 'warn', C: 'danger' } as const;
const GRADE_LABEL = {
  A: 'درجه A — بدون ایراد اعلامی',
  B: 'درجه B — ایراد جزئی',
  C: 'درجه C — ایراد مشخص',
} as const;

export const GradeBadge = ({ grade }: { grade: FabricListing['qualityGrade'] }) => (
  <Badge tone={GRADE_TONE[grade]}>{GRADE_LABEL[grade]}</Badge>
);

export const StatusBadge = ({ status }: { status: FabricListing['status'] }) => {
  const tone =
    status === 'active'
      ? 'ok'
      : status === 'pending'
        ? 'warn'
        : status === 'rejected'
          ? 'danger'
          : 'neutral';
  return <Badge tone={tone}>{LISTING_STATUS_LABEL[status]}</Badge>;
};

/** بیشترین درصد تخفیف حجمی تعریف‌شده روی آگهی */
const bestDiscount = (listing: FabricListing): number =>
  listing.volumeTiers.reduce((max, tier) => Math.max(max, tier.discountPercent), 0);

export const ListingCard = ({
  listing,
  image,
  categoryTitle,
  sellerName,
  showLedger = true,
  href,
}: {
  listing: FabricListing;
  image?: string;
  categoryTitle: string;
  sellerName: string;
  showLedger?: boolean;
  href?: string;
}) => {
  // فقط مشخصه‌هایی که واقعاً ثبت شده‌اند نمایش داده می‌شوند.
  const specs = [
    listing.specs.fiber && { label: 'الیاف', value: listing.specs.fiber },
    listing.specs.width && { label: 'عرض', value: `${faNum(listing.specs.width)} سانتی‌متر` },
    listing.specs.gsm && { label: 'گراماژ', value: `${faNum(listing.specs.gsm)} گرم` },
    listing.specs.color && { label: 'رنگ', value: listing.specs.color },
    listing.specs.pattern && { label: 'طرح', value: listing.specs.pattern },
    listing.specs.rubCycles && {
      label: 'سایش',
      value: `${faNum(listing.specs.rubCycles)} چرخه`,
    },
  ].filter(Boolean) as { label: string; value: string }[];

  const discount = bestDiscount(listing);
  const soldOut = listing.availableQuantity <= 0;
  const partial = listing.reservedQuantity > 0 || listing.soldQuantity > 0;
  const to = href ?? `/mvp/listing/${listing.id}`;

  return (
    <article
      className={cx(
        'group relative flex h-full flex-col overflow-hidden rounded-card border border-line bg-surface transition-all',
        'hover:-translate-y-0.5 hover:border-pine-700/40 hover:shadow-plate',
        'focus-within:border-pine-700/40 focus-within:shadow-plate',
        soldOut && 'opacity-85',
      )}
    >
      {/* تصویر و نشان‌های وضعیت */}
      <div className="relative">
        {image ? (
          <img
            src={image}
            alt={`نمونه بافت ${listing.title}`}
            className="aspect-[16/9] w-full object-cover"
            loading="lazy"
          />
        ) : (
          <div aria-hidden className="weave aspect-[16/9] w-full" />
        )}

        <div className="absolute inset-x-2 top-2 flex flex-wrap items-start justify-between gap-1.5">
          <StatusBadge status={listing.status} />
          {discount > 0 && (
            <span className="num inline-flex items-center gap-1 rounded-md bg-clay-600 px-2 py-0.5 text-[11px] font-bold text-on-brand">
              <Percent size={11} aria-hidden />
              تا {faNum(discount)}٪ تخفیف حجمی
            </span>
          )}
        </div>

        <span className="absolute bottom-2 start-2 rounded bg-[var(--overlay)] px-1.5 py-0.5 text-[10px] text-white backdrop-blur-sm">
          نمونه بافت شبیه‌سازی‌شده
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-[14.5px] font-semibold leading-7 text-ink">
            <Link to={to} className="outline-none after:absolute after:inset-0 after:content-['']">
              {listing.title}
            </Link>
          </h3>
          <span className="num shrink-0 text-[11px] text-muted">{listing.code}</span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <Badge tone="pine">{categoryTitle}</Badge>
          <GradeBadge grade={listing.qualityGrade} />
          {listing.negotiable && <Badge tone="outline">قیمت قابل مذاکره</Badge>}
          {partial && !soldOut && (
            <Badge tone="neutral">
              <Scissors size={11} aria-hidden className="inline" /> فروش جزئی
            </Badge>
          )}
        </div>

        {specs.length > 0 && (
          <dl className="grid grid-cols-2 gap-x-3 gap-y-1 border-y border-line py-2.5">
            {specs.slice(0, 4).map((s) => (
              <div key={s.label} className="flex items-baseline gap-1.5 text-[11.5px]">
                <dt className="shrink-0 text-muted">{s.label}:</dt>
                <dd className="num truncate font-medium text-body">{s.value}</dd>
              </div>
            ))}
          </dl>
        )}

        {/* قیمت و موجودی — برجسته‌ترین بخش کارت */}
        <div className="flex items-end justify-between gap-2">
          <div>
            <p className="num text-[18px] font-bold leading-7 text-ink">
              {toman(listing.pricePerUnit)}
            </p>
            <p className="text-[11px] text-muted">
              هر {listing.unit === 'meter' ? 'متر' : 'کیلوگرم'}
            </p>
          </div>
          <div className="text-end">
            <p
              className={cx(
                'num text-[14px] font-bold leading-6',
                soldOut ? 'text-muted' : 'text-pine-700',
              )}
            >
              {soldOut ? 'موجودی تمام' : qty(listing.availableQuantity, listing.unit)}
            </p>
            <p className="num flex items-center justify-end gap-1 text-[11px] text-muted">
              <Ruler size={11} aria-hidden />
              حداقل سفارش {qty(listing.minOrderQuantity, listing.unit)}
            </p>
          </div>
        </div>

        {showLedger && (
          <LedgerBar
            total={listing.totalQuantity}
            available={listing.availableQuantity}
            reserved={listing.reservedQuantity}
            sold={listing.soldQuantity}
            unit={listing.unit}
            compact
          />
        )}

        <div className="mt-auto flex items-center justify-between gap-2 border-t border-line pt-3">
          <span className="flex min-w-0 items-center gap-1 text-[11px] text-muted">
            <MapPin size={12} aria-hidden className="shrink-0" />
            <span className="truncate">
              {sellerName} · {listing.city}
            </span>
          </span>
          <span className="relative z-10 flex shrink-0 items-center gap-1 text-[12.5px] font-medium text-pine-700 transition-transform group-hover:-translate-x-0.5">
            مشاهده و استعلام
            <ArrowLeft size={14} aria-hidden />
          </span>
        </div>
      </div>
    </article>
  );
};
