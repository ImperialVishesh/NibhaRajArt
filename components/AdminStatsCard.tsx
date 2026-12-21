import type { ReactNode } from "react";

interface AdminStatsCardProps {
  label: string;
  value: number | string;
  icon: ReactNode;
  accentClass: string;
  glowClass: string;
  hoverBorderClass: string;
}

export function AdminStatsCard({
  label,
  value,
  icon,
  accentClass,
  glowClass,
  hoverBorderClass,
}: AdminStatsCardProps) {
  return (
    <div
      className={`group relative overflow-hidden rounded-2xl border border-border bg-surface-elevated p-6 shadow-xs transition-all duration-300 hover:-translate-y-1 hover:shadow-lg ${hoverBorderClass}`}
    >
      {/* Subtle aesthetic glow at the top right, inspired by Mellow-Tools AdminStatsCard */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -right-5 -top-5 h-20 w-20 rounded-full opacity-15 blur-xl transition-opacity duration-300 group-hover:opacity-25 ${glowClass}`}
      />

      <div className="mb-4 flex items-center justify-between gap-2">
        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-muted">
          {label}
        </p>
        <div className={`text-lg ${accentClass}`}>{icon}</div>
      </div>

      <p className="font-serif text-4xl font-semibold leading-none text-foreground">
        {value}
      </p>
    </div>
  );
}
