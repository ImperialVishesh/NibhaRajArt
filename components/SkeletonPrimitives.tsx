export function SiteHeaderSkeleton() {
  return (
    <header className="sticky top-0 z-[60] border-b border-border/80 bg-background/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-6 px-6 py-4 lg:px-10">
        <div className="space-y-1.5">
          <div className="skeleton-shimmer h-6 w-28 rounded-md" />
          <div className="skeleton-shimmer h-2.5 w-24 rounded-md" />
        </div>

        <div className="hidden items-center gap-6 md:flex lg:gap-7">
          {["w-20", "w-16", "w-16", "w-20", "w-20", "w-12"].map((w, idx) => (
            <div key={idx} className={`skeleton-shimmer h-3 ${w} rounded-full`} />
          ))}
          <div className="skeleton-shimmer h-8 w-20 rounded-full" />
        </div>

        <div className="skeleton-shimmer h-10 w-10 rounded-full md:hidden" />
      </div>
    </header>
  );
}
