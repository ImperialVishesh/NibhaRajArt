import { SiteHeaderSkeleton } from "@/components/SkeletonPrimitives";

export default function InquireLoading() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeaderSkeleton />

      <main className="mx-auto w-full max-w-5xl flex-1 px-6 pb-24 pt-14 lg:px-10">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-5">
            <div className="skeleton-shimmer h-3 w-44 rounded-full" />
            <div className="space-y-2">
              <div className="skeleton-shimmer h-10 w-full rounded-xl" />
              <div className="skeleton-shimmer h-10 w-3/4 rounded-xl" />
            </div>
            <div className="space-y-2">
              <div className="skeleton-shimmer h-4 w-full rounded-md" />
              <div className="skeleton-shimmer h-4 w-5/6 rounded-md" />
            </div>
            <div className="rounded-2xl border border-border bg-surface/50 p-6">
              <div className="skeleton-shimmer h-6 w-44 rounded-md" />
              <div className="mt-4 space-y-2">
                <div className="skeleton-shimmer h-3 w-full rounded-md" />
                <div className="skeleton-shimmer h-3 w-11/12 rounded-md" />
                <div className="skeleton-shimmer h-3 w-4/5 rounded-md" />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-surface-elevated p-6 sm:p-8 lg:col-span-7">
            <div className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="skeleton-shimmer h-11 rounded-xl" />
                <div className="skeleton-shimmer h-11 rounded-xl" />
              </div>
              <div className="skeleton-shimmer h-11 rounded-xl" />
              <div className="skeleton-shimmer h-32 rounded-xl" />
              <div className="skeleton-shimmer h-11 w-44 rounded-full" />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
