import { SiteHeaderSkeleton } from "@/components/SkeletonPrimitives";

export default function AboutLoading() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeaderSkeleton />

      <main className="mx-auto w-full max-w-5xl flex-1 px-6 pb-24 pt-14 lg:px-10">
        <div className="space-y-4 border-b border-border pb-10">
          <div className="skeleton-shimmer h-3 w-44 rounded-full" />
          <div className="skeleton-shimmer h-12 w-64 rounded-xl sm:h-14" />
          <div className="flex flex-wrap gap-5 pt-2">
            <div className="skeleton-shimmer h-4 w-40 rounded-full" />
            <div className="skeleton-shimmer h-4 w-44 rounded-full" />
          </div>
        </div>

        <div className="mt-12 grid gap-12 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <div className="space-y-2 border-l-2 border-border pl-6">
              <div className="skeleton-shimmer h-6 w-full rounded-md" />
              <div className="skeleton-shimmer h-6 w-11/12 rounded-md" />
              <div className="skeleton-shimmer h-6 w-3/4 rounded-md" />
            </div>
            <div className="space-y-3 pt-2">
              <div className="skeleton-shimmer h-4 w-full rounded-md" />
              <div className="skeleton-shimmer h-4 w-full rounded-md" />
              <div className="skeleton-shimmer h-4 w-5/6 rounded-md" />
              <div className="skeleton-shimmer h-4 w-4/6 rounded-md" />
            </div>
            <div className="flex gap-4 pt-4">
              <div className="skeleton-shimmer h-11 w-40 rounded-full" />
              <div className="skeleton-shimmer h-11 w-48 rounded-full" />
            </div>
          </div>

          <aside className="lg:col-span-5">
            <div className="space-y-4 rounded-2xl border border-border bg-surface-elevated p-6 sm:p-8">
              <div className="skeleton-shimmer h-7 w-40 rounded-md" />
              <div className="skeleton-shimmer h-4 w-52 rounded-md" />
              <div className="skeleton-shimmer h-4 w-36 rounded-md" />
              <div className="skeleton-shimmer h-4 w-44 rounded-md" />
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
