# Architecture & Technical Reference

This document details the routes, APIs, database schema, caching, analytics, and security design of **Nibha Raj — Fine Art Portfolio**.

---

## 1. Application Routes

| Route | Access | Purpose |
| --- | --- | --- |
| `/` | Public | Exhibition Room wall, Featured Work spotlight, and filterable/searchable Catalogue |
| `/paintings/[slug]` | Public | Painting/Drawing detail page with specs, tags, likes, and inquiry form (redirects photographs to `/photographs/[slug]`) |
| `/photographs/[slug]` | Public | Dedicated vintage silver DSLR Rear LCD viewer with `+`/`−` zoom, drag-to-pan, and `◀`/`▶` photo navigation |
| `/about` | Public | Artist statement, biography, location, commission status, and studio contact |
| `/inquire` | Public | Collector & commission inquiry page |
| `/studio` | Admin | Protected Studio Manager (analytics cards, Recharts graphs, artworks, private vault, feedbacks, bio settings) |
| `/studio/login` | Public | Admin-only email + password sign-in (`noindex`) |
| `/robots.txt` & `/sitemap.xml` | Public | Dynamic SEO sitemap and robots directives |

---

## 2. API Endpoints

### Public Endpoints
| Method & Path | Purpose |
| --- | --- |
| `GET /api/health` | Service configuration health check |
| `GET /api/paintings` | List published artworks (admin `scope=studio` requires `getStudioAuth()`) |
| `GET /api/paintings/[id]` | Get single artwork (unpublished drafts require `getStudioAuth()`) |
| `GET /api/paintings/likes` | Fetch fresh `likedIds` for current `nra_vid` cookie and live `likesById` counts |
| `POST /api/paintings/[id]/like` | Toggle like for an artwork atomically per `nra_vid` cookie |
| `GET /api/image/[id]` | Web-sized (`<= 50%` resolution, `50%` WebP quality) image proxy; returns `403` on direct new-tab opens or cross-site hotlinking |
| `POST /api/inquiries` | Submit a collector inquiry / feedback |
| `GET /api/profile` | Read artist profile & studio settings |
| `POST /api/track` | Record unique visitor (`nra_vid`) and issue session cookie (`nra_sid`), skipping bots |
| `POST /api/track/artwork` | Record unique artwork detail open per `(sessionId, paintingId)` |

### Admin-Protected Endpoints (`getStudioAuth()` required, fail-closed)
| Method & Path | Purpose |
| --- | --- |
| `POST /api/paintings` | Create painting or photograph (validates positive dimensions and non-negative price) |
| `PATCH /api/paintings/[id]` | Update artwork metadata, visibility (`published`), availability, or tags |
| `DELETE /api/paintings/[id]` | Delete artwork from MongoDB and remove asset from Vercel Blob |
| `GET /api/paintings/[id]/download` | Stream full-resolution original artwork file from Vercel Blob as attachment |
| `POST /api/upload` | Upload image to Vercel Blob after validating extension, size (`<= 25 MB`), and `sharp` magic bytes |
| `DELETE /api/upload` | Delete Vercel Blob asset by verified Blob URL |
| `GET / PATCH / DELETE /api/inquiries` | List, update status, or delete collector feedbacks |
| `PUT /api/profile` | Update artist statement, biography, location, tagline, email, and commission status |

---

## 3. MongoDB Collections & Indexes

Configured in [`lib/mongodb.ts`](../lib/mongodb.ts):

- **`paintings`**:
  - `{ slug: 1 }` (unique)
  - `{ published: 1, featured: -1, sortOrder: 1, createdAt: -1 }`
  - `{ series: 1 }`
  - `{ tags: 1 }`
- **`inquiries`**:
  - `{ createdAt: -1 }`
- **`settings`**:
  - Single document `_id: "artist-profile"` storing artist bio, tagline, location, contact email, and commission availability.
- **`visitors`**:
  - `{ visitorId: 1 }` (unique) — stores `firstSeenAt` (set on insert only) and `lastSeenAt` for **Total Visitors**, **New Visitors (7D)**, and **Lifetime Monthly Visitors**.
- **`artwork_views`**:
  - `{ category: 1, viewedAt: -1 }`
  - `{ sessionId: 1, paintingId: 1 }` (unique partial index) — ensures multiple opens of the same artwork within one session count once.
- **`artwork_likes`**:
  - `{ visitorId: 1, paintingId: 1 }` (unique) — prevents duplicate likes per visitor.

---

## 4. Caching & Cookies

| Mechanism | Purpose |
| --- | --- |
| `unstable_cache` (`paintings`, `profile`) | Caches public artwork catalog, image source map, and artist profile for 5 minutes; invalidated via `revalidateTag(..., "max")` on mutations, with live `likes` overlaid per request |
| `/api/image/[id]` `Cache-Control` | `public, max-age=604800, s-maxage=2592000, stale-while-revalidate=86400` with `?v=<updatedAt>` cache-busting |
| `nra_vid` cookie | `HttpOnly`, `SameSite=Lax`, 1-year cookie identifying unique visitors & artwork likes |
| `nra_sid` cookie | `HttpOnly`, `SameSite=Lax` session cookie deduplicating artwork detail views |
| `nra_filters` cookie + `sessionStorage` | Persists visitor catalogue filter/search preferences across reloads |
| `sb-*` cookies | Supabase Auth session cookies; `getStudioAuth()` short-circuits in `0ms` for visitors without `sb-*` cookies |

---

## 5. Security Controls

1. **Auth & Admin Access**: `proxy.ts` refreshes Supabase sessions; `getStudioAuth()` verifies `supabase.auth.getUser()` and checks `ADMIN_EMAILS` (fails closed when unset).
2. **XSS Prevention**: All user-submitted text renders via escaped JSX; JSON-LD `<script>` tags escape `<` as `\u003c`.
3. **IDOR & Private Vault**: Unpublished works (`published: false`) are filtered out of all public queries, `/api/image/[id]`, and `/api/paintings/[id]` unless `auth.authorized` is true.
4. **Upload Validation**: `/api/upload` checks MIME allowlist, file extension allowlist, size bounds (`1B–25MB`), and `sharp(buffer).metadata()` magic-byte verification.
5. **NoSQL Injection Prevention**: API handlers enforce `typeof === "string"` and `ObjectId.isValid()` before database operations, and whitelist accepted fields on creates/updates.
