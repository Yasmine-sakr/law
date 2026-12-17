'use client';

import type { PaginationMeta } from '@/types/public';

interface PaginationProps {
  meta?: PaginationMeta;
  page: number;
  onPageChange: (nextPage: number) => void;
  previousLabel: string;
  nextLabel: string;
  pageOfTemplate: string;
}

export function Pagination({
  meta,
  page,
  onPageChange,
  previousLabel,
  nextLabel,
  pageOfTemplate,
}: PaginationProps) {
  if (!meta || meta.totalPages <= 1) return null;

  const label = pageOfTemplate
    .replace('{page}', String(meta.page))
    .replace('{totalPages}', String(meta.totalPages));

  return (
    <div className="mt-8 flex items-center justify-center gap-4">
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
        className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {previousLabel}
      </button>
      <span className="text-sm text-slate-600">{label}</span>
      <button
        type="button"
        disabled={page >= meta.totalPages}
        onClick={() => onPageChange(page + 1)}
        className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {nextLabel}
      </button>
    </div>
  );
}
