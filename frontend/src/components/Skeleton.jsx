export function Skeleton({ className = '' }) {
  return (
    <div
      className={`animate-pulse rounded-xl bg-[#141B2B] border border-[#293040]/40 ${className}`}
      aria-hidden="true"
    />
  );
}

export function ShieldHeroSkeleton() {
  return (
    <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
      <div className="flex flex-col items-center justify-center lg:col-span-5">
        <Skeleton className="h-44 w-44 rounded-full" />
        <Skeleton className="mt-4 h-4 w-40" />
      </div>
      <div className="space-y-4 lg:col-span-7">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Skeleton className="h-20" />
          <Skeleton className="h-20" />
          <Skeleton className="h-20" />
          <Skeleton className="h-20" />
        </div>
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-11 w-full" />
      </div>
    </div>
  );
}
