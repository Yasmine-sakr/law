import Link from 'next/link';
import type { Locale } from '@/i18n/config';
import { getPublicMediaUrl } from '@/lib/api';
import { getLocalizedText } from '@/lib/i18n-helpers';
import type { PublicService } from '@/types/public';
import { DirectionalArrow } from '@/components/ui/DirectionalArrow';

interface ServiceCardProps {
  service: PublicService;
  locale: Locale;
  viewDetailsLabel: string;
}

export function ServiceCard({ service, locale, viewDetailsLabel }: ServiceCardProps) {
  const title = getLocalizedText(service.title, locale);
  const description = getLocalizedText(service.description, locale);
  const imageUrl = getPublicMediaUrl(service.image?.storageKey);

  return (
    <article className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs transition hover:border-amber-300 hover:shadow-md">
      {imageUrl ? (
        <img
          src={imageUrl}
          alt={title}
          className="h-44 w-full object-cover"
          loading="lazy"
        />
      ) : (
        <div className="flex h-44 w-full items-center justify-center bg-slate-100 text-3xl font-bold text-slate-300">
          §
        </div>
      )}

      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-lg font-semibold text-slate-900">{title}</h3>
        <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-slate-600">
          {description}
        </p>
        <div className="mt-4 pt-3 border-t border-slate-100">
          <Link
            href={`/${locale}/services/${service._id}`}
            className="text-sm font-medium text-amber-700 hover:text-amber-800"
          >
            {viewDetailsLabel} <DirectionalArrow />
          </Link>
        </div>
      </div>
    </article>
  );
}
