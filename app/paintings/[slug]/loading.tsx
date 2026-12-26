import { SiteHeaderSkeleton } from "@/components/SkeletonPrimitives";

export default function PaintingDetailLoading() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeaderSkeleton />

      <main className="mx-auto w-full max-w-6xl flex-1 px-6 pb-24 pt-10 lg:px-10">
        <div className="skeleton-shimmer mb-8 h-4 w-32 rounded-full" />

        <div className="grid gap-12 lg:grid-cols-12 lg:items-start">
          {/* Artwork Canvas Frame Skeleton */}
          <div className="lg:col-span-7">
            <div className="rounded-3xl border border-border bg-surface-elevated p-4 sm:p-6">
              <div className="skeleton-shimmer aspect-[4/5] max-h-[75vh] w-full rounded-2xl" />
            </div>
          </div>

          {/* Provenance & Inquiry Skeleton */}
          <div className="space-y-8 lg:col-span-5">
            <div className="space-y-3 border-b border-border pb-6">
              <div className="skeleton-shimmer h-3 w-24 rounded-full" />
              <div className="skeleton-shimmer h-10 w-3/4 rounded-xl" />
              <div className="flex items-center justify-between pt-2">
                <div className="skeleton-shimmer h-7 w-28 rounded-full" />
                <div className="skeleton-shimmer h-7 w-24 rounded-md" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-y-4 border-b border-border pb-6">
              {[0, 1, 2, 3].map((idx) => (
                <div key={idx} className="space-y-1.5">
                  <div className="skeleton-shimmer h-3 w-16 rounded-full" />
                  <div className="skeleton-shimmer h-4 w-28 rounded-md" />
                </div>
              ))}
            </div>

            <div className="space-y-2">
              <div className="skeleton-shimmer h-3 w-24 rounded-full" />
              <div className="skeleton-shimmer h-4 w-full rounded-md" />
              <div className="skeleton-shimmer h-4 w-5/6 rounded-md" />
            </div>

            <div className="skeleton-shimmer h-12 w-full rounded-2xl" />

            <div className="rounded-2xl border border-border bg-surface/35 p-6">
              <div className="skeleton-shimmer h-6 w-48 rounded-md" />
              <div className="skeleton-shimmer mt-2 h-3 w-64 rounded-md" />
              <div className="mt-5 space-y-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="skeleton-shimmer h-10 rounded-xl" />
                  <div className="skeleton-shimmer h-10 rounded-xl" />
                </div>
                <div className="skeleton-shimmer h-10 rounded-xl" />
                <div className="skeleton-shimmer h-24 rounded-xl" />
                <div className="skeleton-shimmer h-11 w-44 rounded-full" />
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
