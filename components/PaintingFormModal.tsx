"use client";

import Image from "next/image";
import { useState, type ChangeEvent, type DragEvent, type FormEvent } from "react";
import { ChevronDown, ImagePlus, Loader2, UploadCloud, X } from "lucide-react";
import type { AvailabilityStatus, Painting } from "@/lib/types";

interface PaintingFormModalProps {
  painting?: Painting | null;
  postType?: "painting" | "photograph";
  existingSeries: string[];
  blobConfigured: boolean;
  onClose: () => void;
  onSaved: (painting: Painting, mode: "create" | "edit") => void;
}

const MEDIUM_GROUPS = [
  {
    label: "Paintings",
    options: [
      "Oil on Canvas",
      "Oil on Linen",
      "Acrylic on Canvas",
      "Acrylic on Paper",
      "Watercolor on Paper",
      "Gouache on Paper",
      "Mixed Media on Canvas",
      "Mixed Media on Paper",
    ],
  },
  {
    label: "Drawings",
    options: [
      "Graphite on Paper",
      "Ink on Paper",
      "Graphite & Ink on Paper",
      "Charcoal on Paper",
      "Colored Pencil on Paper",
      "Ballpoint Pen on Paper",
      "Pastel on Paper",
    ],
  },
  {
    label: "Digital & Other",
    options: ["Digital Illustration", "Other"],
  },
] as const;

const ALL_MEDIUM_OPTIONS: string[] = MEDIUM_GROUPS.flatMap((g) => [
  ...g.options,
]);

const SERIES_OPTIONS = [
  "Standalone",
  "Canvas Works",
  "Sketchbook",
  "Quick Sketches",
  "Notebook Pages",
  "Miniatures",
  "Large Scale",
  "Commissions",
  "Erotica",
  "Archive",
] as const;

const PHOTO_SERIES_OPTIONS = [
  "Portraits",
  "Street & Urban",
  "Landscapes & Nature",
  "Architecture & Geometry",
  "Still Life",
  "Candid & Everyday",
  "Travel & Places",
  "Macro & Details",
  "Flora & Botanical",
] as const;

function measureImageDimensions(
  file: File
): Promise<{ width: number; height: number }> {
  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new window.Image();
    img.onload = () => {
      resolve({
        width: img.naturalWidth || 1200,
        height: img.naturalHeight || 1500,
      });
      URL.revokeObjectURL(objectUrl);
    };
    img.onerror = () => {
      resolve({ width: 1200, height: 1500 });
      URL.revokeObjectURL(objectUrl);
    };
    img.src = objectUrl;
  });
}

export function PaintingFormModal({
  painting,
  postType = "painting",
  existingSeries,
  blobConfigured,
  onClose,
  onSaved,
}: PaintingFormModalProps) {
  const isEditing = Boolean(painting);
  const isPhotograph = postType === "photograph";

  const [title, setTitle] = useState(painting?.title ?? "");
  const [year, setYear] = useState(
    String(painting?.year ?? new Date().getFullYear())
  );
  const [medium, setMedium] = useState(
    painting?.medium ?? (isPhotograph ? "Photography" : "Oil on Canvas")
  );
  const [series, setSeries] = useState(
    painting?.series ?? (isPhotograph ? "Portraits" : "Standalone")
  );
  const seriesOptions = Array.from(
    new Set([
      ...(isPhotograph ? PHOTO_SERIES_OPTIONS : SERIES_OPTIONS),
      ...(isPhotograph ? [] : existingSeries),
      ...(painting?.series ? [painting.series] : []),
    ])
  );
  const hasCustomMedium =
    Boolean(painting?.medium) &&
    !ALL_MEDIUM_OPTIONS.includes(painting!.medium);
  const [width, setWidth] = useState(
    String(painting?.dimensions.width ?? 24)
  );
  const [height, setHeight] = useState(
    String(painting?.dimensions.height ?? 30)
  );
  const [unit, setUnit] = useState<"in" | "cm">(
    painting?.dimensions.unit ?? "in"
  );
  const [price, setPrice] = useState(
    painting?.price !== null && painting?.price !== undefined
      ? String(painting.price)
      : ""
  );
  const [currency, setCurrency] = useState(painting?.currency ?? "USD");
  const [availability, setAvailability] = useState<AvailabilityStatus>(
    painting?.availability ?? "not_for_sale"
  );
  const [description, setDescription] = useState(painting?.description ?? "");
  const [tags, setTags] = useState<string[]>(painting?.tags ?? []);
  const [tagInput, setTagInput] = useState("");
  const [featured, setFeatured] = useState(painting?.featured ?? false);
  const [published, setPublished] = useState(painting?.published ?? true);

  const [imageUrl, setImageUrl] = useState(painting?.imageUrl ?? "");
  const [imagePathname, setImagePathname] = useState(
    painting?.imagePathname ?? ""
  );
  const [imageWidth, setImageWidth] = useState(painting?.imageWidth ?? 1200);
  const [imageHeight, setImageHeight] = useState(
    painting?.imageHeight ?? 1500
  );

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function uploadFile(file: File) {
    setError(null);
    setUploading(true);
    try {
      const dims = await measureImageDimensions(file);
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      const data = (await response.json()) as {
        url?: string;
        pathname?: string;
        error?: string;
      };

      if (!response.ok || !data.url) {
        throw new Error(data.error || "Failed to upload image.");
      }

      setImageUrl(data.url);
      setImagePathname(data.pathname ?? "");
      setImageWidth(dims.width);
      setImageHeight(dims.height);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) {
      void uploadFile(file);
    }
  }

  function handleDrop(e: DragEvent<HTMLLabelElement>) {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void uploadFile(file);
    }
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (!imageUrl.trim()) {
      setError("Please upload a painting image to Vercel Blob first.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        year: Number(year) || new Date().getFullYear(),
        medium: isPhotograph ? "Photography" : medium.trim(),
        series:
          series.trim() || (isPhotograph ? "Portraits" : "Standalone"),
        dimensions: isPhotograph
          ? {
            width: painting?.dimensions.width ?? 24,
            height: painting?.dimensions.height ?? 30,
            unit: painting?.dimensions.unit ?? "in",
          }
          : {
            width: Number(width) || 24,
            height: Number(height) || 30,
            unit,
          },
        price: price.trim() === "" ? null : Number(price),
        currency,
        availability,
        description: description.trim(),
        tags: (() => {
          const pending = tagInput
            .split(",")
            .map((t) => t.trim().replace(/^#+/, "").toLowerCase())
            .filter(Boolean);
          return Array.from(new Set([...tags, ...pending])).slice(0, 15);
        })(),
        imageUrl: imageUrl.trim(),
        imagePathname,
        imageWidth,
        imageHeight,
        featured,
        published,
      };

      const endpoint = isEditing
        ? `/api/paintings/${painting!.id}`
        : "/api/paintings";
      const method = isEditing ? "PATCH" : "POST";

      const response = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await response.json()) as {
        painting?: Painting;
        error?: string;
      };

      if (!response.ok || !data.painting) {
        throw new Error(data.error || "Unable to save painting.");
      }

      onSaved(data.painting, isEditing ? "edit" : "create");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to save painting."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/75 p-4 backdrop-blur-sm sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={isEditing ? "Edit Painting" : "Post New Painting"}
    >
      <div className="relative flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-border bg-background shadow-2xl">
        <div className="flex items-center justify-between border-b border-border px-6 py-4 sm:px-8">
          <div>
            <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-muted">
              Vercel Blob &rarr; MongoDB
            </p>
            <h2 className="font-serif text-2xl font-medium text-foreground">
              {isEditing
                ? `Edit "${painting?.title}"`
                : isPhotograph
                  ? "Post New Photograph"
                  : "Post New Painting"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border text-foreground transition-colors hover:bg-foreground hover:text-background"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="grid flex-1 gap-6 overflow-y-auto p-6 sm:p-8 lg:grid-cols-12"
        >
          {/* Image Upload Column */}
          <div className="space-y-4 lg:col-span-5">
            <label
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={handleDrop}
              className={`group relative flex min-h-[280px] cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed p-4 text-center transition-colors ${dragActive
                  ? "border-accent bg-accent/5"
                  : "border-border bg-surface/50 hover:border-foreground/40"
                }`}
            >
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                onChange={handleFileChange}
                className="sr-only"
                disabled={uploading}
              />

              {imageUrl ? (
                <>
                  <div
                    className="relative w-full overflow-hidden rounded-xl bg-surface"
                    style={{
                      aspectRatio: `${imageWidth} / ${imageHeight}`,
                      maxHeight: "320px",
                    }}
                  >
                    <Image
                      src={imageUrl}
                      alt={title || "Artwork preview"}
                      fill
                      sizes="360px"
                      className="object-contain"
                    />
                  </div>
                  <span className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-muted group-hover:text-foreground">
                    <ImagePlus className="h-3.5 w-3.5" />
                    {uploading ? "Uploading to Vercel Blob..." : "Click or drop to replace image"}
                  </span>
                </>
              ) : (
                <div className="space-y-3 py-8">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-border bg-background text-accent">
                    {uploading ? (
                      <Loader2 className="h-5 w-5 animate-spin" />
                    ) : (
                      <UploadCloud className="h-5 w-5" />
                    )}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-foreground">
                      {uploading
                        ? "Uploading to Vercel Blob..."
                        : isPhotograph
                          ? "Drop photograph here"
                          : "Drop painting photo here"}
                    </p>
                    <p className="mt-1 text-xs text-muted">
                      JPEG, PNG, WebP or AVIF up to 25 MB
                    </p>
                  </div>
                </div>
              )}
            </label>

            {!blobConfigured && (
              <p className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
                <strong>Note:</strong>{" "}
                <code className="font-mono">BLOB_READ_WRITE_TOKEN</code> is not
                set. Configure Vercel Blob in{" "}
                <code className="font-mono">.env.local</code> for file uploads,
                or paste an image URL below.
              </p>
            )}

            <div>
              <label className="mb-1 block text-[11px] font-medium uppercase tracking-[0.14em] text-muted">
                Image URL (Auto-filled by Vercel Blob)
              </label>
              <input
                type="url"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://...public.blob.vercel-storage.com/..."
                className="w-full rounded-xl border border-border bg-surface-elevated px-3.5 py-2 text-xs text-foreground outline-none focus:border-accent"
              />
            </div>
          </div>

          {/* Metadata Column */}
          <div className="space-y-4 lg:col-span-7">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-medium uppercase tracking-[0.14em] text-muted">
                  {isPhotograph ? "Photograph Title *" : "Painting Title *"}
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={isPhotograph ? "Morning Light" : "Monsoon Ochre V"}
                  className="w-full rounded-xl border border-border bg-surface-elevated px-4 py-2.5 text-sm outline-none focus:border-accent"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium uppercase tracking-[0.14em] text-muted">
                  Year *
                </label>
                <input
                  type="number"
                  required
                  min={1950}
                  max={2100}
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                  className="w-full rounded-xl border border-border bg-surface-elevated px-4 py-2.5 text-sm outline-none focus:border-accent"
                />
              </div>
            </div>

            <div className={`grid gap-4 ${isPhotograph ? "" : "sm:grid-cols-2"}`}>
              {!isPhotograph && (
                <div>
                  <label className="mb-1.5 block text-xs font-medium uppercase tracking-[0.14em] text-muted">
                    Medium *
                  </label>
                  <div className="relative">
                    <select
                      required
                      value={medium}
                      onChange={(e) => setMedium(e.target.value)}
                      className="w-full appearance-none rounded-xl border border-border bg-surface-elevated py-2.5 pl-3.5 pr-10 text-sm outline-none focus:border-accent"
                    >
                      {hasCustomMedium && (
                        <option value={painting!.medium}>
                          {painting!.medium}
                        </option>
                      )}
                      {MEDIUM_GROUPS.map((group) => (
                        <optgroup key={group.label} label={group.label}>
                          {group.options.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                  </div>
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-medium uppercase tracking-[0.14em] text-muted">
                  Series / Collection
                </label>
                <div className="relative">
                  <select
                    value={series}
                    onChange={(e) => setSeries(e.target.value)}
                    className="w-full appearance-none rounded-xl border border-border bg-surface-elevated py-2.5 pl-3.5 pr-10 text-sm outline-none focus:border-accent"
                  >
                    {seriesOptions.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                </div>
              </div>
            </div>

            {!isPhotograph && (
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="mb-1.5 block text-xs font-medium uppercase tracking-[0.14em] text-muted">
                    Width
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min={1}
                    required
                    value={width}
                    onChange={(e) => setWidth(e.target.value)}
                    className="w-full rounded-xl border border-border bg-surface-elevated px-3.5 py-2.5 text-sm outline-none focus:border-accent"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium uppercase tracking-[0.14em] text-muted">
                    Height
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min={1}
                    required
                    value={height}
                    onChange={(e) => setHeight(e.target.value)}
                    className="w-full rounded-xl border border-border bg-surface-elevated px-3.5 py-2.5 text-sm outline-none focus:border-accent"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium uppercase tracking-[0.14em] text-muted">
                    Unit
                  </label>
                  <div className="relative">
                    <select
                      value={unit}
                      onChange={(e) => setUnit(e.target.value as "in" | "cm")}
                      className="w-full appearance-none rounded-xl border border-border bg-surface-elevated py-2.5 pl-3.5 pr-10 text-sm outline-none focus:border-accent"
                    >
                      <option value="in">inches (in)</option>
                      <option value="cm">centimeters (cm)</option>
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                  </div>
                </div>
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-12">
              <div className="sm:col-span-4">
                <label className="mb-1.5 block text-xs font-medium uppercase tracking-[0.14em] text-muted">
                  Price (Optional)
                </label>
                <input
                  type="number"
                  min={0}
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="Inquire"
                  className="w-full rounded-xl border border-border bg-surface-elevated px-3.5 py-2.5 text-sm outline-none focus:border-accent"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="mb-1.5 block text-xs font-medium uppercase tracking-[0.14em] text-muted">
                  Currency
                </label>
                <div className="relative">
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className="w-full appearance-none rounded-xl border border-border bg-surface-elevated py-2.5 pl-3 pr-9 text-sm outline-none focus:border-accent"
                  >
                    <option value="USD">USD ($)</option>
                    <option value="INR">INR (₹)</option>
                    <option value="EUR">EUR (€)</option>
                    <option value="GBP">GBP (£)</option>
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                </div>
              </div>
              <div className="sm:col-span-5">
                <label className="mb-1.5 block text-xs font-medium uppercase tracking-[0.14em] text-muted">
                  Availability
                </label>
                <div className="relative">
                  <select
                    value={availability}
                    onChange={(e) =>
                      setAvailability(e.target.value as AvailabilityStatus)
                    }
                    className="w-full appearance-none rounded-xl border border-border bg-surface-elevated py-2.5 pl-3.5 pr-10 text-sm outline-none focus:border-accent"
                  >
                    <option value="not_for_sale">Private Collection</option>
                    <option value="available">Available</option>
                    <option value="reserved">Reserved</option>
                    <option value="sold">Sold</option>
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                </div>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium uppercase tracking-[0.14em] text-muted">
                Artist Notes &amp; Story
              </label>
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Share inspiration, pigments used, framing details, or exhibition notes..."
                className="w-full rounded-xl border border-border bg-surface-elevated px-4 py-2.5 text-sm outline-none focus:border-accent"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium uppercase tracking-[0.14em] text-muted">
                Tags (Search Keywords)
              </label>
              <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-surface-elevated px-3 py-2 focus-within:border-accent">
                {tags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 rounded-full border border-border bg-surface px-2.5 py-0.5 text-xs text-foreground"
                  >
                    #{tag}
                    <button
                      type="button"
                      onClick={() =>
                        setTags((prev) => prev.filter((item) => item !== tag))
                      }
                      aria-label={`Remove tag ${tag}`}
                      className="text-muted hover:text-foreground"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
                <input
                  type="text"
                  value={tagInput}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val.includes(",")) {
                      const parts = val
                        .split(",")
                        .map((t) => t.trim().replace(/^#+/, "").toLowerCase())
                        .filter(Boolean);
                      if (parts.length > 0) {
                        setTags((prev) =>
                          Array.from(new Set([...prev, ...parts])).slice(0, 15)
                        );
                      }
                      setTagInput("");
                    } else {
                      setTagInput(val);
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      const cleaned = tagInput
                        .trim()
                        .replace(/^#+/, "")
                        .toLowerCase();
                      if (cleaned) {
                        setTags((prev) =>
                          Array.from(new Set([...prev, cleaned])).slice(0, 15)
                        );
                        setTagInput("");
                      }
                    } else if (
                      e.key === "Backspace" &&
                      !tagInput &&
                      tags.length > 0
                    ) {
                      setTags((prev) => prev.slice(0, -1));
                    }
                  }}
                  placeholder={
                    tags.length === 0
                      ? "e.g. monsoon, portrait, charcoal (press Enter or comma)"
                      : "Add another tag..."
                  }
                  className="min-w-[180px] flex-1 bg-transparent py-0.5 text-sm outline-none"
                />
              </div>
              <p className="mt-1 text-[11px] text-muted">
                Up to 15 tags. Viewers can search your catalogue using these
                tags.
              </p>
            </div>

            <div className="flex flex-wrap gap-6 pt-1 text-sm">
              <label className="inline-flex cursor-pointer items-center gap-2.5">
                <input
                  type="checkbox"
                  checked={featured}
                  onChange={(e) => setFeatured(e.target.checked)}
                  className="h-4 w-4 rounded border-border accent-accent"
                />
                <span>Feature in Hero Spotlight</span>
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2.5">
                <input
                  type="checkbox"
                  checked={published}
                  onChange={(e) => setPublished(e.target.checked)}
                  className="h-4 w-4 rounded border-border accent-accent"
                />
                <span>
                  Published in Public Gallery (uncheck to keep Private for admin
                  only)
                </span>
              </label>
            </div>

            {error && (
              <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-800">
                {error}
              </p>
            )}

            <div className="flex items-center justify-end gap-3 border-t border-border pt-4">
              <button
                type="button"
                onClick={onClose}
                className="rounded-full border border-border px-5 py-2.5 text-xs font-medium uppercase tracking-[0.16em] text-muted hover:text-foreground"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || uploading}
                className="inline-flex items-center gap-2 rounded-full bg-foreground px-6 py-2.5 text-xs font-medium uppercase tracking-[0.16em] text-background transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {isEditing
                  ? "Save Changes"
                  : isPhotograph
                    ? "Publish Photograph"
                    : "Publish Painting"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
