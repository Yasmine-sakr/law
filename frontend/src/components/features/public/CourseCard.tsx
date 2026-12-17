import Link from 'next/link';
import type { Locale } from '@/i18n/config';
import { getPublicMediaUrl } from '@/lib/api';
import { getLocalizedText } from '@/lib/i18n-helpers';
import type { PublicCourse } from '@/types/public';
import { DirectionalArrow } from '@/components/ui/DirectionalArrow';

interface CourseCardProps {
  course: PublicCourse;
  locale: Locale;
  labels: {
    free: string;
    paid: string;
    viewDetails: string;
  };
}

export function CourseCard({ course, locale, labels }: CourseCardProps) {
  const title = getLocalizedText(course.title, locale);
  const description = getLocalizedText(course.description, locale);
  const duration = getLocalizedText(course.duration, locale);
  const instructorName = course.instructorId
    ? getLocalizedText(course.instructorId.name, locale)
    : getLocalizedText(course.instructorName, locale);
  const thumbUrl = getPublicMediaUrl(course.thumbnail?.storageKey);

  return (
    <article className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs transition hover:border-amber-300 hover:shadow-md">
      {thumbUrl ? (
        <img
          src={thumbUrl}
          alt={title}
          className="h-44 w-full object-cover"
          loading="lazy"
        />
      ) : (
        <div className="flex h-44 w-full items-center justify-center bg-slate-900 text-sm font-medium text-amber-400">
          {title}
        </div>
      )}

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2">
          <span
            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
              course.pricingType === 'free'
                ? 'bg-emerald-100 text-emerald-800'
                : 'bg-amber-100 text-amber-800'
            }`}
          >
            {course.pricingType === 'free'
              ? labels.free
              : course.price !== undefined
                ? `${course.price} ${course.currency}`
                : labels.paid}
          </span>
          {duration && <span className="text-xs text-slate-500">{duration}</span>}
        </div>

        <h3 className="mt-3 text-lg font-semibold text-slate-900">{title}</h3>
        <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-slate-600">
          {description}
        </p>

        {instructorName && (
          <p className="mt-3 text-xs font-medium text-slate-500">{instructorName}</p>
        )}

        <div className="mt-4 border-t border-slate-100 pt-3">
          <Link
            href={`/${locale}/courses/${course.slug}`}
            className="text-sm font-medium text-amber-700 hover:text-amber-800"
          >
            {labels.viewDetails} <DirectionalArrow />
          </Link>
        </div>
      </div>
    </article>
  );
}
