import type { AppEnvironment, BackendStatus } from "./types";

export function getSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) {
    return explicit.replace(/\/+$/, "");
  }
  const vercelProd = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercelProd) {
    return `https://${vercelProd.replace(/^https?:\/\//, "").replace(/\/+$/, "")}`;
  }
  const vercelUrl = process.env.VERCEL_URL?.trim();
  if (vercelUrl) {
    return `https://${vercelUrl.replace(/^https?:\/\//, "").replace(/\/+$/, "")}`;
  }
  return getAppEnvironment() === "production"
    ? "https://nibharajart.vercel.app"
    : "http://localhost:3000";
}

export function getAppEnvironment(): AppEnvironment {
  const explicit = process.env.NEXT_PUBLIC_APP_ENV?.trim().toLowerCase();
  if (explicit === "production" || explicit === "prod") return "production";
  if (explicit === "preview" || explicit === "staging") return "preview";
  if (explicit === "development" || explicit === "dev") return "development";

  if (process.env.VERCEL_ENV === "production") return "production";
  if (process.env.VERCEL_ENV === "preview") return "preview";
  return process.env.NODE_ENV === "production" ? "production" : "development";
}

export function getMongoDbName(): string {
  const explicit = process.env.MONGODB_DB_NAME?.trim();
  if (explicit) return explicit;
  return getAppEnvironment() === "production"
    ? "nibha_raj_art_prod"
    : "nibha_raj_art_dev";
}

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim()
  );
}

export function isMongoConfigured(): boolean {
  return Boolean(process.env.MONGODB_URI?.trim());
}

export function isBlobConfigured(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN?.trim());
}

export function getAdminEmails(): string[] {
  const raw = process.env.ADMIN_EMAILS?.trim();
  if (!raw) return [];
  return raw
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

export function isAdminEmail(email?: string | null): boolean {
  const allowlist = getAdminEmails();
  if (allowlist.length === 0) return true;
  if (!email) return false;
  return allowlist.includes(email.toLowerCase());
}

export function getBackendStatus(): BackendStatus {
  return {
    environment: getAppEnvironment(),
    mongoDbName: getMongoDbName(),
    supabaseConfigured: isSupabaseConfigured(),
    mongodbConfigured: isMongoConfigured(),
    blobConfigured: isBlobConfigured(),
    adminRestricted: getAdminEmails().length > 0,
  };
}
