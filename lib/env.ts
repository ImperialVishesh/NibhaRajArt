import type { BackendStatus } from "./types";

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
    supabaseConfigured: isSupabaseConfigured(),
    mongodbConfigured: isMongoConfigured(),
    blobConfigured: isBlobConfigured(),
    adminRestricted: getAdminEmails().length > 0,
  };
}
