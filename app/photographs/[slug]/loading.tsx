import { SiteHeaderSkeleton } from "@/components/SkeletonPrimitives";

export default function PhotographDetailLoading() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeaderSkeleton />

      <main className="mx-auto w-full max-w-6xl flex-1 px-6 pb-20 pt-8 lg:px-10">
        <div className="skeleton-shimmer mb-6 h-4 w-32 rounded-full" />

        {/* DSLR Rear LCD Frame Skeleton */}
        <section className="rounded-[2rem] border border-[#D8D0C2] bg-gradient-to-b from-[#F5F1E8] via-[#ECE6DA] to-[#E3DCCE] p-3 sm:rounded-[2.25rem] sm:p-4 lg:p-5">
          <div className="mb-2.5 flex items-center justify-between px-2">
            <div className="skeleton-shimmer h-3 w-36 rounded-full" />
            <div className="skeleton-shimmer h-5 w-14 rounded-full" />
          </div>

          <div className="flex items-stretch gap-3 sm:gap-5">
            <div className="flex-1 rounded-2xl border-2 border-[#C8BFB0] bg-[#24201D] p-2.5 sm:p-4">
              <div className="mb-2.5 flex items-center justify-between border-b border-white/10 pb-2">
                <div className="skeleton-shimmer-dark h-4 w-44 rounded-md" />
                <div className="skeleton-shimmer-dark h-3 w-28 rounded-md" />
              </div>
              <div className="mx-auto max-w-4xl">
                <div
                  className="skeleton-shimmer-dark mx-auto aspect-[4/3] w-full rounded-md"
                  style={{ maxHeight: "min(52vh, 520px)" }}
                />
              </div>
              <div className="mt-2.5 flex items-center justify-between border-t border-white/10 pt-2">
                <div className="skeleton-shimmer-dark h-3 w-40 rounded-md" />
                <div className="skeleton-shimmer-dark hidden h-3 w-36 rounded-md sm:block" />
              </div>
            </div>

            <div className="hidden items-center py-6 lg:flex">
              <div className="skeleton-shimmer h-24 w-24 rounded-full" />
            </div>
          </div>

          <div className="mt-3.5 flex flex-wrap items-end justify-between gap-3 border-t border-[#D5CCB9] px-2 pt-3.5">
            <div className="space-y-2">
              <div className="skeleton-shimmer h-3 w-32 rounded-full" />
              <div className="skeleton-shimmer h-9 w-56 rounded-xl" />
            </div>
            <div className="flex items-center gap-3">
              <div className="skeleton-shimmer h-7 w-28 rounded-full" />
              <div className="skeleton-shimmer h-7 w-24 rounded-md" />
              <div className="skeleton-shimmer h-7 w-12 rounded-full" />
            </div>
          </div>
        </section>

        {/* Story & Inquiry Skeleton */}
        <section className="mt-14 grid gap-12 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-6">
            <div className="skeleton-shimmer h-3 w-36 rounded-full" />
            <div className="skeleton-shimmer h-7 w-full rounded-lg" />
            <div className="skeleton-shimmer h-7 w-4/5 rounded-lg" />
            <div className="skeleton-shimmer h-12 w-full rounded-2xl" />
          </div>
          <div className="rounded-2xl border border-border bg-surface/35 p-6 lg:col-span-6">
            <div className="skeleton-shimmer h-6 w-52 rounded-md" />
            <div className="mt-4 space-y-3">
              <div className="skeleton-shimmer h-10 rounded-xl" />
              <div className="skeleton-shimmer h-24 rounded-xl" />
              <div className="skeleton-shimmer h-11 w-40 rounded-full" />
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
