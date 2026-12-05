import { cn } from '@/lib/utils';

export function LoadingSkeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'animate-pulse rounded-2xl bg-gradient-to-r from-[#E8EFE6] via-[#F2F7F0] to-[#E8EFE6]',
        className
      )}
    />
  );
}

export function PageLoadingSkeleton() {
  return (
    <div className="mx-auto w-full max-w-6xl space-y-5 px-4 py-6 sm:px-6">
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <LoadingSkeleton className="h-7 w-48" />
          <LoadingSkeleton className="h-4 w-64" />
        </div>
        <LoadingSkeleton className="h-10 w-28" />
      </div>
      <LoadingSkeleton className="h-48 w-full rounded-3xl" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <LoadingSkeleton className="h-72 rounded-3xl" />
        <LoadingSkeleton className="h-72 rounded-3xl" />
        <LoadingSkeleton className="h-72 rounded-3xl" />
      </div>
    </div>
  );
}
