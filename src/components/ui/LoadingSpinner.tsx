export function LoadingSpinner({ className = "" }: { className?: string }) {
  return (
    <div
      className={`animate-spin rounded-full border-4 border-neutral-200 border-t-brand-600 ${className}`}
      role="status"
      aria-label="Loading"
    />
  );
}
