import type { AvailabilityStatus, PaintingDimensions } from "./types";

export function getRecentCutoffMs(days = 3): number {
  return Date.now() - days * 24 * 60 * 60 * 1000;
}

export function formatDimensions(dimensions: PaintingDimensions): string {
  return `${dimensions.width} × ${dimensions.height} ${dimensions.unit}`;
}

export function formatPrice(price: number | null, currency = "USD"): string {
  if (price === null || price === undefined || Number.isNaN(price)) {
    return "Inquire for price";
  }

  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency || "USD",
      maximumFractionDigits: 0,
    }).format(price);
  } catch {
    return `${currency} ${price.toLocaleString()}`;
  }
}

export const AVAILABILITY_META: Record<
  AvailabilityStatus,
  { label: string; dotClass: string; badgeClass: string }
> = {
  available: {
    label: "Available",
    dotClass: "bg-emerald-600",
    badgeClass: "bg-emerald-50 text-emerald-800 border-emerald-200",
  },
  reserved: {
    label: "Reserved",
    dotClass: "bg-amber-600",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
  },
  sold: {
    label: "Sold",
    dotClass: "bg-stone-500",
    badgeClass: "bg-stone-100 text-stone-700 border-stone-200",
  },
  not_for_sale: {
    label: "Private Collection",
    dotClass: "bg-accent",
    badgeClass: "bg-orange-50 text-amber-900 border-orange-200",
  },
};
