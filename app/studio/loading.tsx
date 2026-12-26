export default function StudioLoading() {
  return (
    <div className="min-h-screen bg-background">
      {/* Studio Top Bar Skeleton */}
      <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-4 lg:px-10">
          <div className="space-y-2">
            <div className="skeleton-shimmer h-3 w-64 rounded-full" />
            <div className="skeleton-shimmer h-8 w-56 rounded-xl" />
          </div>
          <div className="flex flex-wrap gap-3">
            <div className="skeleton-shimmer h-9 w-28 rounded-full" />
            <div className="skeleton-shimmer h-9 w-36 rounded-full" />
            <div className="skeleton-shimmer h-9 w-40 rounded-full" />
            <div className="skeleton-shimmer h-9 w-24 rounded-full" />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-8 px-6 py-8 lg:px-10">
        {/* Service Health Strip Skeleton */}
        <section className="grid gap-3 rounded-2xl border border-border bg-surface/50 p-4 sm:grid-cols-3">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="flex items-center justify-between rounded-xl border border-border/60 bg-surface-elevated px-4 py-3"
            >
              <div className="skeleton-shimmer h-3.5 w-28 rounded-md" />
              <div className="skeleton-shimmer h-3.5 w-20 rounded-full" />
            </div>
          ))}
        </section>

        {/* Admin Overview Stats + Charts Skeleton */}
        <section className="space-y-4">
          <div className="skeleton-shimmer h-3 w-32 rounded-full" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6">
            {[0, 1, 2, 3, 4, 5].map((idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-border bg-surface-elevated p-6"
              >
                <div className="mb-4 flex items-center justify-between">
                  <div className="skeleton-shimmer h-3 w-20 rounded-full" />
                  <div className="skeleton-shimmer h-5 w-5 rounded-full" />
                </div>
                <div className="skeleton-shimmer h-9 w-16 rounded-md" />
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {[0, 1].map((idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-border bg-surface-elevated p-6"
              >
                <div className="skeleton-shimmer mb-2 h-6 w-48 rounded-md" />
                <div className="skeleton-shimmer mb-6 h-3 w-40 rounded-md" />
                <div className="skeleton-shimmer h-[260px] w-full rounded-xl" />
              </div>
            ))}
          </div>
        </section>

        {/* Studio Tabs + Cards Skeleton */}
        <div className="flex flex-wrap gap-2 border-b border-border pb-3">
          {["w-28", "w-28", "w-28", "w-32", "w-24", "w-28", "w-44"].map(
            (w, idx) => (
              <div
                key={idx}
                className={`skeleton-shimmer h-9 ${w} rounded-full`}
              />
            )
          )}
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="overflow-hidden rounded-2xl border border-border bg-surface-elevated"
            >
              <div className="skeleton-shimmer aspect-[4/3] w-full" />
              <div className="space-y-3 p-5">
                <div className="skeleton-shimmer h-6 w-44 rounded-md" />
                <div className="skeleton-shimmer h-3 w-36 rounded-md" />
                <div className="skeleton-shimmer h-8 w-full rounded-lg" />
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
