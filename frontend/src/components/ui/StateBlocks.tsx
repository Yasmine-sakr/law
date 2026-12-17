'use client';

interface LoadingGridProps {
  count?: number;
}

export function LoadingGrid({ count = 3 }: LoadingGridProps) {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="animate-pulse rounded-xl border border-slate-200 bg-white p-6"
        >
          <div className="h-40 w-full rounded-lg bg-slate-200" />
          <div className="mt-4 h-5 w-2/3 rounded bg-slate-200" />
          <div className="mt-2 h-4 w-full rounded bg-slate-100" />
          <div className="mt-1 h-4 w-4/5 rounded bg-slate-100" />
        </div>
      ))}
    </div>
  );
}

export function LoadingDetail() {
  return (
    <div className="animate-pulse rounded-xl border border-slate-200 bg-white p-8">
      <div className="h-8 w-1/2 rounded bg-slate-200" />
      <div className="mt-4 h-56 w-full rounded-lg bg-slate-100" />
      <div className="mt-6 space-y-3">
        <div className="h-4 w-full rounded bg-slate-100" />
        <div className="h-4 w-5/6 rounded bg-slate-100" />
        <div className="h-4 w-2/3 rounded bg-slate-100" />
      </div>
    </div>
  );
}

interface EmptyStateProps {
  message: string;
}

export function EmptyState({ message }: EmptyStateProps) {
  return (
    <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center text-sm text-slate-600">
      {message}
    </div>
  );
}

interface ErrorStateProps {
  title: string;
  message: string;
  retryLabel: string;
  onRetry?: () => void;
}

export function ErrorState({ title, message, retryLabel, onRetry }: ErrorStateProps) {
  return (
    <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center">
      <h3 className="text-base font-semibold text-red-900">{title}</h3>
      <p className="mt-1 text-sm text-red-700">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 inline-flex items-center rounded-md bg-red-700 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-800"
        >
          {retryLabel}
        </button>
      )}
    </div>
  );
}
