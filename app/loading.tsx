import { SiteHeaderSkeleton } from "@/components/SkeletonPrimitives";

export default function HomeLoading() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeaderSkeleton />

      <main className="flex-1">
        {/* Exhibition Room Wall Skeleton */}
        <section
          className="relative overflow-hidden border-b border-border/60"
          style={{
            background:
              "linear-gradient(122deg, #B3A59B 0%, #988A7F 38%, #83756B 72%, #74675E 100%)",
          }}
        >
          <div className="mx-auto flex min-h-[540px] max-w-7xl flex-col items-center justify-center px-6 py-16 sm:min-h-[620px]">
            <div className="skeleton-shimmer-dark mb-10 h-2.5 w-60 rounded-full sm:w-96" />
            <div className="skeleton-shimmer-dark aspect-[4/5] w-64 rounded-sm border-8 border-[#2A2623]/70 sm:w-80" />
          </div>
          <div className="border-t border-black/15 bg-[#9D8F84]/60 px-6 py-4">
            <div className="mx-auto flex max-w-2xl items-center justify-center gap-3">
              {[0, 1, 2, 3, 4].map((idx) => (
                <div
                  key={idx}
                  className="skeleton-shimmer-dark h-12 w-12 rounded-sm"
                />
              ))}
            </div>
          </div>
        </section>

        <div className="mx-auto max-w-7xl px-6 pb-24 pt-12 lg:px-10">
          {/* Featured Hero Spotlight Skeleton */}
          <section className="grid items-center gap-10 border-b border-border pb-16 lg:grid-cols-12 lg:gap-14">
            <div className="space-y-6 lg:col-span-6">
              <div className="skeleton-shimmer h-6 w-52 rounded-full" />
              <div className="space-y-3">
                <div className="skeleton-shimmer h-10 w-full rounded-xl sm:h-12" />
                <div className="skeleton-shimmer h-10 w-4/5 rounded-xl sm:h-12" />
              </div>
              <div className="space-y-2">
                <div className="skeleton-shimmer h-4 w-full rounded-md" />
                <div className="skeleton-shimmer h-4 w-11/12 rounded-md" />
                <div className="skeleton-shimmer h-4 w-3/4 rounded-md" />
              </div>
              <div className="flex flex-wrap gap-4 pt-2">
                <div className="skeleton-shimmer h-11 w-48 rounded-full" />
                <div className="skeleton-shimmer h-11 w-44 rounded-full" />
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-2xl border border-border bg-surface-elevated p-4 sm:p-6">
                <div className="skeleton-shimmer mb-3 h-3 w-40 rounded-full" />
                <div className="skeleton-shimmer aspect-[4/5] max-h-[540px] w-full rounded-lg" />
                <div className="mt-4 flex items-baseline justify-between gap-2 pt-1">
                  <div className="space-y-2">
                    <div className="skeleton-shimmer h-6 w-44 rounded-md" />
                    <div className="skeleton-shimmer h-3 w-52 rounded-md" />
                  </div>
                  <div className="skeleton-shimmer h-4 w-20 rounded-md" />
                </div>
              </div>
            </div>
          </section>

          {/* Catalogue Filter Bar Skeleton */}
          <section className="pt-12">
            <div className="flex flex-col gap-5 border-b border-border pb-6 lg:flex-row lg:items-start lg:justify-between">
              <div className="flex flex-wrap gap-2 lg:max-w-[50%]">
                {["w-14", "w-28", "w-24", "w-28", "w-24"].map((w, idx) => (
                  <div
                    key={idx}
                    className={`skeleton-shimmer h-7 ${w} rounded-full`}
                  />
                ))}
              </div>
              <div className="flex items-center gap-3">
                <div className="skeleton-shimmer h-8 w-40 rounded-full" />
                <div className="skeleton-shimmer h-9 w-9 rounded-full" />
              </div>
            </div>

            {/* 3-Column Artwork Cards Skeleton */}
            <div className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {[
                "aspect-[4/5]",
                "aspect-[4/3]",
                "aspect-[4/5]",
                "aspect-[3/4]",
                "aspect-[4/5]",
                "aspect-[4/3]",
              ].map((aspect, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl border border-border/80 bg-surface-elevated p-3.5"
                >
                  <div className={`skeleton-shimmer ${aspect} w-full rounded-xl`} />
                  <div className="px-1.5 pb-1 pt-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="skeleton-shimmer h-6 w-40 rounded-md" />
                      <div className="skeleton-shimmer h-4 w-10 rounded-md" />
                    </div>
                    <div className="skeleton-shimmer mt-2 h-3 w-36 rounded-md" />
                    <div className="mt-3 flex items-center justify-between border-t border-border/60 pt-3">
                      <div className="skeleton-shimmer h-3 w-24 rounded-full" />
                      <div className="flex items-center gap-2">
                        <div className="skeleton-shimmer h-3 w-16 rounded-md" />
                        <div className="skeleton-shimmer h-6 w-12 rounded-full" />
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
