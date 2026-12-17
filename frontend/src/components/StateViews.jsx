import { AlertTriangle, Inbox } from 'lucide-react';

export function LoadingSpinner({ label = 'Loading HunarHub...' }) {
  return (
    <div className="py-16 flex flex-col items-center justify-center gap-3 text-stone-600">
      <div className="w-10 h-10 border-4 border-amber-200 border-t-[#C2410C] rounded-full animate-spin" />
      <p className="text-sm font-medium">{label}</p>
    </div>
  );
}

export function CardSkeletonGrid({ count = 6 }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="card-craft p-5 animate-pulse space-y-3">
          <div className="h-40 bg-stone-200 rounded-xl" />
          <div className="h-5 bg-stone-200 rounded w-3/4" />
          <div className="h-4 bg-stone-100 rounded w-1/2" />
        </div>
      ))}
    </div>
  );
}

export function EmptyState({ title = 'Nothing here yet', subtitle = 'Check back soon.', action }) {
  return (
    <div className="card-craft py-14 px-6 text-center max-w-lg mx-auto">
      <Inbox className="w-12 h-12 mx-auto text-amber-600 mb-3" />
      <h3 className="font-bold text-lg text-stone-900">{title}</h3>
      <p className="text-sm text-stone-600 mt-1">{subtitle}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorBanner({ message, onRetry }) {
  if (!message) return null;
  return (
    <div className="rounded-xl bg-rose-50 border border-rose-200 text-rose-800 px-4 py-3 flex items-center justify-between gap-3 text-sm">
      <span className="inline-flex items-center gap-2 font-medium">
        <AlertTriangle className="w-4 h-4 shrink-0" />
        {message}
      </span>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="px-3 py-1 rounded-lg bg-rose-700 text-white text-xs font-semibold"
        >
          Retry
        </button>
      )}
    </div>
  );
}
