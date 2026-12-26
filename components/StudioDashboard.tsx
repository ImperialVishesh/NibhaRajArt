"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, type FormEvent } from "react";
import {
  Camera,
  CheckCircle2,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Inbox,
  Loader2,
  Lock,
  LogOut,
  MessageSquareText,
  Palette,
  Pencil,
  PenTool,
  Plus,
  Star,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
} from "lucide-react";
import {
  isDrawingArtwork,
  isPaintingArtwork,
  isPhotographyArtwork,
} from "@/lib/categories";
import {
  AVAILABILITY_META,
  formatDimensions,
  formatPrice,
} from "@/lib/format";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type {
  ArtistProfile,
  AvailabilityStatus,
  BackendStatus,
  CollectorInquiry,
  InquiryStatus,
  Painting,
} from "@/lib/types";
import type {
  DailyCategoryViewPoint,
  MonthlyVisitorPoint,
} from "@/lib/visitors";
import { AdminCharts } from "./AdminCharts";
import { AdminStatsCard } from "./AdminStatsCard";
import { PaintingFormModal } from "./PaintingFormModal";

interface StudioDashboardProps {
  initialPaintings: Painting[];
  initialInquiries: CollectorInquiry[];
  initialProfile: ArtistProfile;
  backendStatus: BackendStatus;
  userEmail: string;
  usingSampleData: boolean;
  newVisitors7d: number;
  totalVisitors: number;
  monthlyVisitors: MonthlyVisitorPoint[];
  categoryViews: DailyCategoryViewPoint[];
  initialOpenNew?: boolean;
}

export function StudioDashboard({
  initialPaintings,
  initialInquiries,
  initialProfile,
  backendStatus,
  userEmail,
  usingSampleData,
  newVisitors7d,
  totalVisitors,
  monthlyVisitors,
  categoryViews,
  initialOpenNew = false,
}: StudioDashboardProps) {
  const router = useRouter();
  const [paintings, setPaintings] = useState<Painting[]>(initialPaintings);
  const [inquiries, setInquiries] =
    useState<CollectorInquiry[]>(initialInquiries);
  const [profile, setProfile] = useState<ArtistProfile>(initialProfile);

  const [activeTab, setActiveTab] = useState<
    | "all"
    | "paintings"
    | "drawings"
    | "photography"
    | "private"
    | "inquiries"
    | "profile"
  >("all");
  const [modalOpen, setModalOpen] = useState(initialOpenNew);
  const [modalPostType, setModalPostType] = useState<"painting" | "photograph">(
    "painting"
  );
  const [editingPainting, setEditingPainting] = useState<Painting | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Profile form state
  const [artistName, setArtistName] = useState(profile.artistName);
  const [tagline, setTagline] = useState(profile.tagline);
  const [location, setLocation] = useState(profile.location);
  const [statement, setStatement] = useState(profile.statement);
  const [biography, setBiography] = useState(profile.biography);
  const [commissionsOpen, setCommissionsOpen] = useState(
    profile.commissionsOpen
  );
  const [contactEmail, setContactEmail] = useState(profile.contactEmail);
  const [instagramHandle, setInstagramHandle] = useState(
    profile.instagramHandle
  );
  const [savingProfile, setSavingProfile] = useState(false);

  const existingSeries = useMemo(() => {
    return Array.from(new Set(paintings.map((p) => p.series).filter(Boolean)));
  }, [paintings]);

  const stats = useMemo(() => {
    return {
      newVisitors7d,
      paintingsCount: paintings.filter((p) => isPaintingArtwork(p)).length,
      drawingsCount: paintings.filter((p) => isDrawingArtwork(p)).length,
      photographyCount: paintings.filter((p) => isPhotographyArtwork(p)).length,
      privateCount: paintings.filter((p) => !p.published).length,
      feedbacksCount: inquiries.length,
    };
  }, [paintings, inquiries.length, newVisitors7d]);

  const visibleArtworks = useMemo(() => {
    if (activeTab === "paintings") {
      return paintings.filter((p) => isPaintingArtwork(p));
    }
    if (activeTab === "drawings") {
      return paintings.filter((p) => isDrawingArtwork(p));
    }
    if (activeTab === "photography") {
      return paintings.filter((p) => isPhotographyArtwork(p));
    }
    if (activeTab === "private") {
      return paintings.filter((p) => !p.published);
    }
    return paintings;
  }, [paintings, activeTab]);

  function notify(message: string) {
    setToast(message);
    setTimeout(() => setToast(null), 4000);
  }

  async function handleSignOut() {
    const supabase = createSupabaseBrowserClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    router.push("/studio/login");
    router.refresh();
  }

  async function handleQuickPatch(
    painting: Painting,
    updates: Partial<Painting>
  ) {
    if (usingSampleData) {
      notify("Connect MongoDB in .env.local to persist changes.");
      return;
    }

    setBusyId(painting.id);
    try {
      const response = await fetch(`/api/paintings/${painting.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      const data = (await response.json()) as {
        painting?: Painting;
        error?: string;
      };
      if (!response.ok || !data.painting) {
        throw new Error(data.error || "Update failed.");
      }

      setPaintings((prev) =>
        prev.map((item) => (item.id === painting.id ? data.painting! : item))
      );
      notify(`Updated "${data.painting.title}".`);
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not update painting.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(painting: Painting) {
    if (usingSampleData) {
      notify("Sample paintings cannot be deleted. Connect MongoDB first.");
      return;
    }
    if (
      !window.confirm(
        `Delete "${painting.title}" from MongoDB and remove its image from Vercel Blob?`
      )
    ) {
      return;
    }

    setBusyId(painting.id);
    try {
      const response = await fetch(`/api/paintings/${painting.id}`, {
        method: "DELETE",
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        throw new Error(data.error || "Delete failed.");
      }
      setPaintings((prev) => prev.filter((item) => item.id !== painting.id));
      notify(`Deleted "${painting.title}".`);
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to delete painting.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleInquiryStatus(id: string, status: InquiryStatus) {
    setBusyId(id);
    try {
      const response = await fetch("/api/inquiries", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      const data = (await response.json()) as {
        inquiry?: CollectorInquiry;
        error?: string;
      };
      if (!response.ok || !data.inquiry) {
        throw new Error(data.error || "Failed to update inquiry.");
      }
      setInquiries((prev) =>
        prev.map((item) => (item.id === id ? data.inquiry! : item))
      );
      notify("Inquiry status updated.");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Update failed.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeleteInquiry(id: string) {
    if (!window.confirm("Delete this feedback permanently from MongoDB?")) {
      return;
    }

    setBusyId(id);
    try {
      const response = await fetch("/api/inquiries", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        throw new Error(data.error || "Failed to delete feedback.");
      }
      setInquiries((prev) => prev.filter((item) => item.id !== id));
      notify("Feedback deleted.");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Delete failed.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleSaveProfile(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const response = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          artistName,
          tagline,
          location,
          statement,
          biography,
          exhibitions: profile.exhibitions,
          commissionsOpen,
          contactEmail,
          instagramHandle,
        }),
      });
      const data = (await response.json()) as {
        profile?: ArtistProfile;
        error?: string;
      };
      if (!response.ok || !data.profile) {
        throw new Error(data.error || "Failed to save artist profile.");
      }
      setProfile(data.profile);
      notify("Artist bio & settings saved to MongoDB.");
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "Could not save profile settings."
      );
    } finally {
      setSavingProfile(false);
    }
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Studio Top Bar */}
      <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-4 lg:px-10">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium uppercase tracking-[0.2em] text-muted">
              <UserCheck className="h-3.5 w-3.5 text-emerald-700" />
              <span>Supabase Authenticated &middot; {userEmail}</span>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold tracking-[0.16em] ${backendStatus.environment === "production"
                  ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                  : "border-amber-300 bg-amber-50 text-amber-900"
                  }`}
              >
                {backendStatus.environment} &middot; {backendStatus.mongoDbName}
              </span>
            </div>
            <h1 className="font-serif text-2xl font-medium text-foreground sm:text-3xl">
              {profile.artistName} &mdash; Studio Manager
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full border border-border px-4 py-2 text-xs font-medium uppercase tracking-[0.14em] text-foreground transition-colors hover:border-foreground"
            >
              View Gallery
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
            <button
              type="button"
              onClick={() => {
                setEditingPainting(null);
                setModalPostType("painting");
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-2 rounded-full bg-foreground px-5 py-2 text-xs font-medium uppercase tracking-[0.14em] text-background transition-colors hover:bg-accent"
            >
              <Plus className="h-3.5 w-3.5" />
              Post Painting
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingPainting(null);
                setModalPostType("photograph");
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-2 rounded-full bg-foreground px-5 py-2 text-xs font-medium uppercase tracking-[0.14em] text-background transition-colors hover:bg-accent"
            >
              <Camera className="h-3.5 w-3.5" />
              Post Photograph
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 rounded-full border border-border px-4 py-2 text-xs font-medium uppercase tracking-[0.14em] text-muted transition-colors hover:border-foreground hover:text-foreground"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-8 px-6 py-8 lg:px-10">
        {toast && (
          <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-3 text-xs font-medium text-emerald-900">
            <CheckCircle2 className="h-4 w-4 text-emerald-700" />
            {toast}
          </div>
        )}

        {/* Service Health Strip */}
        <section className="grid gap-3 rounded-2xl border border-border bg-surface/50 p-4 text-xs sm:grid-cols-3">
          <div className="flex items-center justify-between rounded-xl bg-surface-elevated px-4 py-3 border border-border/60">
            <span className="font-medium text-foreground">Supabase Auth</span>
            <span className="inline-flex items-center gap-1.5 text-emerald-700">
              <span className="h-2 w-2 rounded-full bg-emerald-600" />
              Connected
            </span>
          </div>
          <div className="flex items-center justify-between rounded-xl bg-surface-elevated px-4 py-3 border border-border/60">
            <span className="font-medium text-foreground">MongoDB Database</span>
            <span
              className={`inline-flex items-center gap-1.5 ${backendStatus.mongodbConfigured
                ? "text-emerald-700"
                : "text-amber-700"
                }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${backendStatus.mongodbConfigured
                  ? "bg-emerald-600"
                  : "bg-amber-500"
                  }`}
              />
              {backendStatus.mongodbConfigured
                ? `Connected (${backendStatus.mongoDbName})`
                : "Needs MONGODB_URI"}
            </span>
          </div>
          <div className="flex items-center justify-between rounded-xl bg-surface-elevated px-4 py-3 border border-border/60">
            <span className="font-medium text-foreground">Vercel Blob Storage</span>
            <span
              className={`inline-flex items-center gap-1.5 ${backendStatus.blobConfigured
                ? "text-emerald-700"
                : "text-amber-700"
                }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${backendStatus.blobConfigured ? "bg-emerald-600" : "bg-amber-500"
                  }`}
              />
              {backendStatus.blobConfigured ? "Configured" : "Needs BLOB_READ_WRITE_TOKEN"}
            </span>
          </div>
        </section>

        {/* Admin Overview Stats (Mellow-Tools inspired subset) */}
        <section className="space-y-4">
          <h2 className="text-xs font-bold uppercase tracking-[0.2em] text-muted">
            Admin Overview
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6">
            <AdminStatsCard
              label="Total Visitors"
              value={totalVisitors}
              icon={<Users className="h-5 w-5" />}
              accentClass="text-teal-600"
              glowClass="bg-teal-500"
              hoverBorderClass="hover:border-teal-400"
            />
            <AdminStatsCard
              label="New Visitors (7D)"
              value={stats.newVisitors7d}
              icon={<UserPlus className="h-5 w-5" />}
              accentClass="text-emerald-600"
              glowClass="bg-emerald-500"
              hoverBorderClass="hover:border-emerald-400"
            />
            <AdminStatsCard
              label="Paintings"
              value={stats.paintingsCount}
              icon={<Palette className="h-5 w-5" />}
              accentClass="text-amber-600"
              glowClass="bg-amber-500"
              hoverBorderClass="hover:border-amber-400"
            />
            <AdminStatsCard
              label="Drawings"
              value={stats.drawingsCount}
              icon={<PenTool className="h-5 w-5" />}
              accentClass="text-sky-600"
              glowClass="bg-sky-500"
              hoverBorderClass="hover:border-sky-400"
            />
            <AdminStatsCard
              label="Photography"
              value={stats.photographyCount}
              icon={<Camera className="h-5 w-5" />}
              accentClass="text-violet-600"
              glowClass="bg-violet-500"
              hoverBorderClass="hover:border-violet-400"
            />
            <AdminStatsCard
              label="Feedbacks"
              value={stats.feedbacksCount}
              icon={<MessageSquareText className="h-5 w-5" />}
              accentClass="text-accent"
              glowClass="bg-accent"
              hoverBorderClass="hover:border-accent"
            />
          </div>

          <AdminCharts
            monthlyVisitors={monthlyVisitors}
            categoryViews={categoryViews}
          />
        </section>

        {/* Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-border pb-3">
          <button
            type="button"
            onClick={() => setActiveTab("all")}
            className={`rounded-full px-5 py-2 text-xs font-medium uppercase tracking-[0.14em] transition-colors ${activeTab === "all"
              ? "bg-foreground text-background"
              : "text-muted hover:text-foreground"
              }`}
          >
            All Works ({paintings.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("paintings")}
            className={`rounded-full px-5 py-2 text-xs font-medium uppercase tracking-[0.14em] transition-colors ${activeTab === "paintings"
              ? "bg-foreground text-background"
              : "text-muted hover:text-foreground"
              }`}
          >
            Paintings ({stats.paintingsCount})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("drawings")}
            className={`rounded-full px-5 py-2 text-xs font-medium uppercase tracking-[0.14em] transition-colors ${activeTab === "drawings"
              ? "bg-foreground text-background"
              : "text-muted hover:text-foreground"
              }`}
          >
            Drawings ({stats.drawingsCount})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("photography")}
            className={`rounded-full px-5 py-2 text-xs font-medium uppercase tracking-[0.14em] transition-colors ${activeTab === "photography"
              ? "bg-foreground text-background"
              : "text-muted hover:text-foreground"
              }`}
          >
            Photography ({stats.photographyCount})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("private")}
            className={`inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-medium uppercase tracking-[0.14em] transition-colors ${activeTab === "private"
              ? "bg-foreground text-background"
              : "text-muted hover:text-foreground"
              }`}
          >
            <Lock className="h-3.5 w-3.5" />
            Private ({stats.privateCount})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("inquiries")}
            className={`inline-flex items-center gap-2 rounded-full px-5 py-2 text-xs font-medium uppercase tracking-[0.14em] transition-colors ${activeTab === "inquiries"
              ? "bg-foreground text-background"
              : "text-muted hover:text-foreground"
              }`}
          >
            <Inbox className="h-3.5 w-3.5" />
            Feedbacks ({inquiries.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("profile")}
            className={`rounded-full px-5 py-2 text-xs font-medium uppercase tracking-[0.14em] transition-colors ${activeTab === "profile"
              ? "bg-foreground text-background"
              : "text-muted hover:text-foreground"
              }`}
          >
            Artist Bio &amp; Settings
          </button>
        </div>

        {/* Artworks Tab (All Works / Paintings / Drawings / Photography / Private) */}
        {(activeTab === "paintings" ||
          activeTab === "drawings" ||
          activeTab === "photography" ||
          activeTab === "private" ||
          activeTab === "all") && (
          <section className="space-y-4">
            {usingSampleData && (
              <div className="rounded-2xl border border-amber-200 bg-amber-50/70 px-5 py-3 text-xs text-amber-950">
                Showing sample gallery artworks because{" "}
                <code className="font-mono">MONGODB_URI</code> is not yet set.
                Add MongoDB and Vercel Blob keys in{" "}
                <code className="font-mono">.env.local</code> to publish your
                own paintings.
              </div>
            )}

            {visibleArtworks.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border bg-surface/40 p-12 text-center">
                <p className="font-serif text-2xl text-foreground">
                  No {activeTab === "all" ? "artworks" : activeTab} yet
                </p>
              </div>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {visibleArtworks.map((painting) => {
                const isBusy = busyId === painting.id;
                const avail = AVAILABILITY_META[painting.availability];
                return (
                  <div
                    key={painting.id}
                    className="flex flex-col overflow-hidden rounded-2xl border border-border bg-surface-elevated shadow-xs"
                  >
                    <div className="relative aspect-[4/3] w-full bg-surface">
                      <Image
                        src={painting.imageUrl}
                        alt={painting.title}
                        fill
                        sizes="(max-width: 1024px) 50vw, 33vw"
                        className="object-cover"
                      />
                      <div className="absolute left-3 top-3 flex gap-1.5">
                        {painting.featured && (
                          <span className="rounded-full bg-foreground/90 px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.14em] text-background">
                            Featured
                          </span>
                        )}
                        {!painting.published && (
                          <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.14em] text-amber-900">
                            Private &middot; Admin Only
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-1 flex-col justify-between p-5">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-serif text-2xl font-medium text-foreground">
                            {painting.title}
                          </h3>
                          <span className="text-xs text-muted">
                            {painting.year}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-muted">
                          {painting.series} &middot; {painting.medium}
                        </p>
                        <p className="mt-1 text-xs text-muted">
                          {!isPhotographyArtwork(painting) && (
                            <>{formatDimensions(painting.dimensions)} &middot; </>
                          )}
                          {formatPrice(painting.price, painting.currency)}
                        </p>
                      </div>

                      <div className="mt-5 space-y-3 border-t border-border pt-4">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium ${avail.badgeClass}`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${avail.dotClass}`}
                            />
                            {avail.label}
                          </span>
                          <select
                            aria-label={`Availability for ${painting.title}`}
                            value={painting.availability}
                            disabled={isBusy}
                            onChange={(e) =>
                              void handleQuickPatch(painting, {
                                availability: e.target
                                  .value as AvailabilityStatus,
                              })
                            }
                            className="rounded-lg border border-border bg-background px-2.5 py-1 text-xs text-foreground outline-none"
                          >
                            <option value="available">Available</option>
                            <option value="reserved">Reserved</option>
                            <option value="sold">Sold</option>
                            <option value="not_for_sale">Private</option>
                          </select>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                void handleQuickPatch(painting, {
                                  featured: !painting.featured,
                                })
                              }
                              title="Toggle featured"
                              className={`inline-flex h-8 w-8 items-center justify-center rounded-full border transition-colors ${painting.featured
                                ? "border-amber-300 bg-amber-50 text-amber-700"
                                : "border-border text-muted hover:text-foreground"
                                }`}
                            >
                              <Star className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                void handleQuickPatch(painting, {
                                  published: !painting.published,
                                })
                              }
                              title={
                                painting.published
                                  ? "Visible to public (click to move to Private)"
                                  : "Private admin-only (click to publish)"
                              }
                              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-border text-muted transition-colors hover:text-foreground"
                            >
                              {painting.published ? (
                                <Eye className="h-3.5 w-3.5" />
                              ) : (
                                <EyeOff className="h-3.5 w-3.5" />
                              )}
                            </button>
                            <a
                              href={`/api/paintings/${encodeURIComponent(painting.id)}/download`}
                              download
                              title="Download full-resolution original"
                              aria-label={`Download full-resolution original for ${painting.title}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-border text-muted transition-colors hover:border-foreground hover:text-foreground"
                            >
                              <Download className="h-3.5 w-3.5" />
                            </a>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => {
                                setEditingPainting(painting);
                                setModalPostType(
                                  painting.medium.toLowerCase() === "photography"
                                    ? "photograph"
                                    : "painting"
                                );
                                setModalOpen(true);
                              }}
                              className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-foreground"
                            >
                              <Pencil className="h-3 w-3" />
                              Edit
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleDelete(painting)}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-red-200 text-red-700 transition-colors hover:bg-red-50"
                              title="Delete painting"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
              </div>
            )}
          </section>
        )}

        {/* Feedbacks Tab (Mellow-Tools FeedbackViewer grid layout) */}
        {activeTab === "inquiries" && (
          <section className="space-y-4">
            <h2 className="text-xs font-bold uppercase tracking-[0.2em] text-muted">
              User Feedbacks &amp; Inquiries
            </h2>
            {inquiries.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border bg-surface/40 p-12 text-center">
                <p className="font-serif text-2xl text-foreground">
                  No feedbacks received yet.
                </p>
                <p className="mt-2 text-sm text-muted">
                  Messages submitted from your artwork pages and Inquire page
                  will appear here.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                {inquiries.map((inq) => (
                  <div
                    key={inq.id}
                    className="flex flex-col justify-between rounded-2xl border border-border bg-surface-elevated p-5 shadow-xs transition-all duration-200 hover:shadow-md"
                  >
                    <div>
                      <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-semibold text-foreground">
                            {inq.name || "Unknown User"}
                          </p>
                          <p className="text-xs text-muted">
                            {inq.email || "No Email"}
                          </p>
                        </div>
                        <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-[11px] font-medium text-sky-700">
                          {new Date(inq.createdAt).toLocaleDateString()}
                        </span>
                      </div>

                      <div className="mb-2 flex flex-wrap items-center gap-2">
                        <p className="font-serif text-xl font-medium text-foreground">
                          {inq.subject}
                        </p>
                        <span className="rounded-full border border-border bg-surface px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-[0.14em] text-muted">
                          {inq.status}
                        </span>
                      </div>

                      {inq.paintingTitle && (
                        <p className="mb-2 text-xs text-muted">
                          Artwork: {inq.paintingTitle}
                        </p>
                      )}

                      <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground/85">
                        {inq.message}
                      </p>
                    </div>

                    <div className="mt-5 flex items-center justify-end gap-2 border-t border-border/70 pt-3">
                      <select
                        value={inq.status}
                        disabled={busyId === inq.id}
                        onChange={(e) =>
                          void handleInquiryStatus(
                            inq.id,
                            e.target.value as InquiryStatus
                          )
                        }
                        className="rounded-full border border-border bg-background px-3 py-1.5 text-xs outline-none"
                      >
                        <option value="unread">Unread</option>
                        <option value="read">Read</option>
                        <option value="replied">Replied</option>
                        <option value="archived">Archived</option>
                      </select>
                      <a
                        href={`mailto:${inq.email}?subject=${encodeURIComponent(`Re: ${inq.subject}`)}`}
                        className="rounded-full bg-foreground px-4 py-1.5 text-xs font-medium text-background transition-colors hover:bg-accent"
                      >
                        Reply
                      </a>
                      <button
                        type="button"
                        disabled={busyId === inq.id}
                        onClick={() => void handleDeleteInquiry(inq.id)}
                        title="Delete feedback"
                        aria-label={`Delete feedback from ${inq.name}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-red-200 text-red-700 transition-colors hover:bg-red-50 disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Artist Profile Tab */}
        {activeTab === "profile" && (
          <section className="max-w-3xl rounded-2xl border border-border bg-surface-elevated p-6 sm:p-8">
            <h2 className="font-serif text-3xl font-medium text-foreground">
              Artist Bio &amp; Portfolio Settings
            </h2>
            <p className="mt-1 text-xs text-muted">
              Changes saved here update your home statement, About page, and
              footer across the site.
            </p>

            <form onSubmit={handleSaveProfile} className="mt-6 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium uppercase tracking-[0.14em] text-muted">
                    Artist Name
                  </label>
                  <input
                    type="text"
                    required
                    value={artistName}
                    onChange={(e) => setArtistName(e.target.value)}
                    className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm outline-none focus:border-accent"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium uppercase tracking-[0.14em] text-muted">
                    Location
                  </label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm outline-none focus:border-accent"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium uppercase tracking-[0.14em] text-muted">
                  Hero Tagline
                </label>
                <input
                  type="text"
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value)}
                  className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm outline-none focus:border-accent"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium uppercase tracking-[0.14em] text-muted">
                  Artist Statement
                </label>
                <textarea
                  rows={3}
                  required
                  value={statement}
                  onChange={(e) => setStatement(e.target.value)}
                  className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm outline-none focus:border-accent"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium uppercase tracking-[0.14em] text-muted">
                  Biography
                </label>
                <textarea
                  rows={4}
                  value={biography}
                  onChange={(e) => setBiography(e.target.value)}
                  className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm outline-none focus:border-accent"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium uppercase tracking-[0.14em] text-muted">
                    Contact Email
                  </label>
                  <input
                    type="email"
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm outline-none focus:border-accent"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium uppercase tracking-[0.14em] text-muted">
                    Instagram Handle
                  </label>
                  <input
                    type="text"
                    value={instagramHandle}
                    onChange={(e) => setInstagramHandle(e.target.value)}
                    className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm outline-none focus:border-accent"
                  />
                </div>
              </div>

              <label className="inline-flex cursor-pointer items-center gap-2.5 pt-2 text-sm">
                <input
                  type="checkbox"
                  checked={commissionsOpen}
                  onChange={(e) => setCommissionsOpen(e.target.checked)}
                  className="h-4 w-4 accent-accent"
                />
                <span>Open for select commissions</span>
              </label>

              <div className="pt-4">
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="inline-flex items-center gap-2 rounded-full bg-foreground px-6 py-3 text-xs font-medium uppercase tracking-[0.16em] text-background transition-colors hover:bg-accent disabled:opacity-60"
                >
                  {savingProfile && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  )}
                  Save Profile Settings
                </button>
              </div>
            </form>
          </section>
        )}
      </main>

      {modalOpen && (
        <PaintingFormModal
          painting={editingPainting}
          postType={modalPostType}
          existingSeries={existingSeries}
          blobConfigured={backendStatus.blobConfigured}
          onClose={() => {
            setModalOpen(false);
            setEditingPainting(null);
          }}
          onSaved={(saved, mode) => {
            if (mode === "create") {
              setPaintings((prev) => [saved, ...prev]);
              notify(`Published "${saved.title}" to your portfolio.`);
            } else {
              setPaintings((prev) =>
                prev.map((item) => (item.id === saved.id ? saved : item))
              );
              notify(`Saved changes to "${saved.title}".`);
            }
            setModalOpen(false);
            setEditingPainting(null);
          }}
        />
      )}
    </div>
  );
}
