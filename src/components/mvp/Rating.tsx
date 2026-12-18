/** اجزای امتیازدهی دوطرفه پس از تحویل (SC-11). */

import { useState } from 'react';
import type { DatabaseShape, DealRating } from '../../lib/domain/types';
import { Button, Field, Textarea, cx } from '../ui/primitives';
import { faDate, faNum } from '../../lib/format';

const SCORES = [1, 2, 3, 4, 5];

export const Stars = ({ score }: { score: number }) => (
  <span className="inline-flex items-center gap-0.5" aria-label={`امتیاز ${faNum(score)} از ۵`}>
    {SCORES.map((s) => (
      <span
        key={s}
        aria-hidden
        className={cx('text-[14px] leading-none', s <= score ? 'text-warn' : 'text-line-strong')}
      >
        ★
      </span>
    ))}
  </span>
);

export const RatingForm = ({
  orderId,
  title,
  onSubmit,
}: {
  orderId: string;
  title: string;
  onSubmit: (score: number, comment: string) => boolean;
}) => {
  const [score, setScore] = useState(5);
  const [comment, setComment] = useState('');

  return (
    <div className="flex flex-col gap-3">
      <p className="label-eyebrow">{title}</p>
      <div className="flex flex-wrap items-center gap-2">
        {SCORES.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setScore(s)}
            aria-pressed={score === s}
            className={cx(
              'rounded-lg border px-3 py-1.5 text-[12.5px] transition-colors',
              score === s ? 'border-pine-700 bg-pine-100 text-pine-900' : 'border-line bg-surface text-body',
            )}
          >
            {faNum(s)}
          </button>
        ))}
        <Stars score={score} />
      </div>
      <Field
        label="توضیح"
        htmlFor={`rate-c-${orderId}`}
        hint="برای امتیاز ۱ یا ۲، ثبت دلیل الزامی است."
      >
        <Textarea
          id={`rate-c-${orderId}`}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="تجربه این معامله را کوتاه بنویسید"
        />
      </Field>
      <div>
        <Button
          size="sm"
          onClick={() => {
            if (onSubmit(score, comment)) setComment('');
          }}
        >
          ثبت امتیاز
        </Button>
      </div>
    </div>
  );
};

export const RatingList = ({ ratings, db }: { ratings: DealRating[]; db: DatabaseShape }) => (
  <div className="flex flex-col gap-2">
    <p className="label-eyebrow">امتیازهای ثبت‌شده این معامله</p>
    {ratings.map((r) => {
      const by = db.businessProfiles.find((p) => p.ownerUserId === r.byUserId);
      return (
        <div key={r.id} className="rounded-lg border border-line bg-raised p-3">
          <div className="flex flex-wrap items-center gap-2">
            <Stars score={r.score} />
            <span className="text-[12px] text-body">
              {by?.businessName ?? (r.byRole === 'buyer' ? 'خریدار' : 'فروشنده')}
            </span>
            <span className="num text-[11px] text-muted">{faDate(r.createdAt)}</span>
          </div>
          {r.comment && <p className="mt-1 text-[12px] leading-7 text-body">{r.comment}</p>}
        </div>
      );
    })}
  </div>
);
