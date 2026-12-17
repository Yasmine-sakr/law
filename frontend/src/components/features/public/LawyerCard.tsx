import Link from 'next/link';
import type { Locale } from '@/i18n/config';
import { getPublicMediaUrl } from '@/lib/api';
import { getLocalizedText } from '@/lib/i18n-helpers';
import type { PublicLawyer } from '@/types/public';
import { DirectionalArrow } from '@/components/ui/DirectionalArrow';

interface LawyerCardProps {
  lawyer: PublicLawyer;
  locale: Locale;
  viewDetailsLabel: string;
  experienceTemplate: string;
}

export function LawyerCard({
  lawyer,
  locale,
  viewDetailsLabel,
  experienceTemplate,
}: LawyerCardProps) {
  const name = getLocalizedText(lawyer.name, locale);
  const title = getLocalizedText(lawyer.professionalTitle, locale);
  const specialization = getLocalizedText(lawyer.specialization, locale);
  const imageUrl = getPublicMediaUrl(lawyer.profileImage?.storageKey);

  return (
    <article className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs transition hover:border-amber-300 hover:shadow-md">
      {imageUrl ? (
        <img
          src={imageUrl}
          alt={name}
          className="h-56 w-full object-cover"
          loading="lazy"
        />
      ) : (
        <div className="flex h-56 w-full items-center justify-center bg-slate-100 text-2xl font-semibold text-slate-400">
          {name.slice(0, 2).toUpperCase()}
        </div>
      )}

      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-lg font-semibold text-slate-900">{name}</h3>
        <p className="mt-0.5 text-sm font-medium text-amber-700">{title}</p>
        <p className="mt-2 text-sm text-slate-600">{specialization}</p>
        {lawyer.experienceYears !== undefined && (
          <p className="mt-1 text-xs text-slate-500">
            {experienceTemplate.replace('{years}', String(lawyer.experienceYears))}
          </p>
        )}

        <div className="mt-4 pt-3 border-t border-slate-100">
          <Link
            href={`/${locale}/lawyers/${lawyer._id}`}
            className="text-sm font-medium text-amber-700 hover:text-amber-800"
          >
            {viewDetailsLabel} <DirectionalArrow />
          </Link>
        </div>
      </div>
    </article>
  );
}
