# Nibha Raj — Fine Art Portfolio: Project Overview, Business Logic & Flows

This document describes the architecture, data models, business rules, user/admin flows, APIs, animations, and environment setup for **Nibha Raj — Fine Art Portfolio** (`nibha-raj-art`).

---

## 1. Tech Stack & Service Responsibilities

| Layer | Technology | Responsibility |
| --- | --- | --- |
| **Framework & UI** | Next.js 16.3.7 (App Router, Turbopack), React 19, TypeScript, Tailwind CSS v4, `lucide-react` | Server-rendered gallery pages, Route Handlers, Proxy middleware, interactive animations |
| **Authentication & Session Guard** | Supabase (`@supabase/supabase-js`, `@supabase/ssr`) | Artist/admin login (email/password, magic link, account signup), SSR cookie refresh, route & API authorization |
| **Database** | MongoDB (`mongodb` official driver) | Stores paintings (`paintings`), collector inquiries (`inquiries`), and artist bio/settings (`settings`) |
| **Image Storage** | Vercel Blob (`@vercel/blob`) | Stores high-resolution painting images with multipart upload and automatic deletion on replace/delete |
| **Typography & Theme** | `next/font/google` (`Cormorant Garamond` + `Plus Jakarta Sans`) | Museum-inspired editorial typography and warm archival palette (`#FAF8F5`, `#1A1816`, `#B86B4B`) |

---

## 2. Repository File Structure

```text
nibha-raj-art/
├── proxy.ts                              # Next.js 16 Proxy (session refresh + /studio protection)
├── next.config.ts                        # allowedDevOrigins (LAN/tunnel dev) + Vercel Blob remotePatterns
├── .env.development                      # Non-secret dev defaults (NEXT_PUBLIC_APP_ENV, MONGODB_DB_NAME)
├── .env.production                       # Non-secret prod defaults (NEXT_PUBLIC_APP_ENV, MONGODB_DB_NAME)
├── .env.example                          # Template for local .env.development.local / .env.production.local
├── app/
│   ├── globals.css                       # Theme tokens + gallery zoom/title/tube-light keyframes
│   ├── layout.tsx                        # Root layout with Google Fonts
│   ├── page.tsx                          # Home gallery (reads URL filters, auth status, paintings, profile)
│   ├── about/page.tsx                    # Artist statement, biography, exhibitions, studio contact
│   ├── inquire/page.tsx                  # General acquisitions & commissions inquiry page
│   ├── paintings/[slug]/page.tsx         # Dedicated artwork page + divided detail studies + inquiry form
│   ├── studio/page.tsx                   # Protected Artist Studio Manager (supports ?action=new)
│   ├── studio/login/page.tsx             # Supabase Studio login page
│   ├── auth/callback/route.ts            # Supabase PKCE/magic-link code exchange handler
│   └── api/
│       ├── health/route.ts               # Service configuration & MongoDB ping status
│       ├── upload/route.ts               # Vercel Blob POST upload & DELETE cleanup
│       ├── paintings/route.ts            # GET list & POST create painting
│       ├── paintings/[id]/route.ts       # GET single, PATCH update, DELETE painting (+ Blob cleanup)
│       ├── inquiries/route.ts            # GET list (admin), POST submit (public), PATCH status (admin)
│       └── profile/route.ts              # GET artist profile, PUT update profile (admin)
├── components/
│   ├── SiteHeader.tsx                    # Sticky navigation bar with active tab highlight & mobile drawer
│   ├── SiteFooter.tsx                    # Footer with tagline, location, contact email, Studio link
│   ├── GalleryWallExperience.tsx         # Sunlit sliding gallery wall, filmstrip dock, FLIP zoom, tube light
│   ├── DividedPaintingDetails.tsx        # 4-piece macro detail crop breakdown with scroll reveal
│   ├── GalleryShowcase.tsx               # Featured hero, catalogue filter pills, search, masonry grid, lightbox
│   ├── InquiryForm.tsx                   # Collector inquiry form (used on /inquire & /paintings/[slug])
│   ├── StudioLoginForm.tsx               # Sign In / Magic Link / Create Account UI
│   ├── StudioDashboard.tsx               # Paintings manager, Inquiries inbox, Artist Bio & Settings editor
│   └── PaintingFormModal.tsx             # Drag-drop Vercel Blob uploader + artwork metadata form
└── lib/
    ├── types.ts                          # Shared TypeScript interfaces
    ├── env.ts                            # Environment detection, DB name resolution, ADMIN_EMAILS checks
    ├── format.ts                         # Date cutoff helper, dimensions & currency formatting, status badges
    ├── auth.ts                           # Server-side getStudioAuth() authorization helper
    ├── mongodb.ts                        # Singleton MongoClient + automatic index creation
    ├── paintings.ts                      # Painting CRUD, slug generation, safe Vercel Blob deletion
    ├── inquiries.ts                      # Collector inquiry CRUD
    ├── profile.ts                        # Artist profile read/upsert in MongoDB
    ├── sample-data.ts                    # Default artist profile & curated sample SVGs (when DB unconfigured)
    └── supabase/
        ├── client.ts                     # Browser Supabase client
        ├── server.ts                     # Server Component / Route Handler Supabase client
        └── proxy.ts                      # Proxy session refresher & /studio redirect guard
```

---

## 3. Data Models & Database Business Rules

### 3.1 `paintings` Collection
Defined in `lib/types.ts` and managed in `lib/paintings.ts`:

| Field | Type | Rules & Defaults |
| --- | --- | --- |
| `id` | `string` | Serialized MongoDB `ObjectId` hex string |
| `slug` | `string` | Unique URL slug auto-generated from `title` (`slugifyTitle`); collisions auto-increment (`title-2`, `title-3`, ...) |
| `title` | `string` | Required; trimmed |
| `year` | `number` | Defaults to current year |
| `medium` | `string` | Required; selected from grouped options in `PaintingFormModal` |
| `series` | `string` | Defaults to `"Standalone"` |
| `dimensions` | `{ width, height, unit }` | `unit` is `"in"` or `"cm"` |
| `price` | `number \| null` | Optional; `null` renders as `"Inquire for price"` |
| `currency` | `string` | Uppercase code (`USD`, `INR`, `EUR`, `GBP`); defaults to `"USD"` |
| `availability` | `"available" \| "sold" \| "reserved" \| "not_for_sale"` | Defaults to `"not_for_sale"` (**Private Collection**) in `PaintingFormModal` |
| `description` | `string` | Artist notes & curatorial story |
| `imageUrl` | `string` | Required; public Vercel Blob URL |
| `imagePathname` | `string` | Blob store pathname |
| `imageWidth` / `imageHeight` | `number` | Measured automatically in browser on upload for zero-CLS aspect ratios |
| `featured` | `boolean` | Controls hero spotlight selection |
| `published` | `boolean` | `true` = visible in public gallery; `false` = Draft (visible only in `/studio`) |
| `sortOrder` | `number` | Sort priority (`featured: -1, sortOrder: 1, createdAt: -1`) |
| `createdAt` / `updatedAt` | `Date` (serialized ISO) | Managed automatically |

**MongoDB Indexes** (`lib/mongodb.ts`):
- `{ slug: 1 }` (`unique: true`)
- `{ published: 1, featured: -1, sortOrder: 1, createdAt: -1 }`
- `{ series: 1 }`

### 3.2 `inquiries` Collection
Managed in `lib/inquiries.ts` (indexed on `{ createdAt: -1 }`):
- Fields: `name`, `email` (lowercased), `paintingId` (nullable), `paintingTitle` (nullable), `subject`, `message`, `status` (`"unread" | "read" | "replied" | "archived"`), `createdAt`.
- Public visitors can submit via `POST /api/inquiries` (with email format validation). Only an authorized studio admin can read (`GET`) or update status (`PATCH`).

### 3.3 `settings` Collection (`_id: "artist-profile"`)
Managed in `lib/profile.ts`:
- Stores `artistName`, `tagline`, `location` (default `"Patna, Bihar, India"`), `statement`, `biography`, `exhibitions` (`string[]`), `commissionsOpen`, `contactEmail` (default `"nibharaj1279@gmail.com"`), `instagramHandle`, `updatedAt`.
- Falls back to `DEFAULT_ARTIST_PROFILE` (`lib/sample-data.ts`) if MongoDB is unconfigured or the document hasn't been saved yet.

### 3.4 Sample-Mode Fallback
When `MONGODB_URI` is not set (`isMongoConfigured() === false`), `listPaintings()` and `getPaintingBySlugOrId()` return curated sample artworks from `lib/sample-data.ts` (`public/sample-art/*.svg`) and display a **Gallery Preview Mode** banner. Once `MONGODB_URI` is configured, sample works are no longer returned—only real MongoDB documents are shown.

---

## 4. Authentication & Authorization Flow (Supabase)

```mermaid
flowchart TD
  A["Visitor / Artist requests /studio"] --> B["proxy.ts (updateSession)"]
  B -->|No Supabase session or not in ADMIN_EMAILS| C["Redirect to /studio/login"]
  B -->|Valid session & authorized email| D["app/studio/page.tsx"]
  D --> E["Double-check getStudioAuth() on Server"]
  E -->|Authorized| F["Render StudioDashboard"]
  C --> G["StudioLoginForm: Password / Magic Link / Sign Up"]
  G -->|Magic Link or Email Confirm| H["/auth/callback exchanges code for session"]
  H --> F
```

1. **Session Refresh (`proxy.ts` → `lib/supabase/proxy.ts`)**: Runs on every non-static request, refreshing `@supabase/ssr` cookies and redirecting unauthorized `/studio` requests to `/studio/login`.
2. **Server & API Guard (`lib/auth.ts` → `getStudioAuth()`)**:
   - Checks `isSupabaseConfigured()`, calls `supabase.auth.getUser()`, and validates `isAdminEmail(user.email)` against the comma-separated `ADMIN_EMAILS` env var.
   - If `ADMIN_EMAILS` is empty/unset, any authenticated user on the Supabase project is allowed; if `ADMIN_EMAILS` is set, only listed emails are authorized (`401` / `forbidden` otherwise).
   - Used on `/studio`, `/`, and all write Route Handlers (`/api/upload`, `POST/PATCH/DELETE /api/paintings`, `GET/PATCH /api/inquiries`, `PUT /api/profile`).

---

## 5. Image Upload & Lifecycle (Vercel Blob)

1. **Upload (`POST /api/upload`)**:
   - Requires `getStudioAuth().authorized === true` and `BLOB_READ_WRITE_TOKEN`.
   - Validates MIME type (`image/jpeg`, `image/png`, `image/webp`, `image/avif`) and max size (**25 MB**).
   - Uploads to `paintings/<timestamp>-<slug>.<ext>` via `put(..., { access: "public", addRandomSuffix: true, multipart: true })`.
2. **Browser Dimension Detection (`components/PaintingFormModal.tsx`)**:
   - Before uploading, `measureImageDimensions(file)` reads `naturalWidth` and `naturalHeight` so the gallery frames match each painting's exact aspect ratio.
3. **Automatic Blob Cleanup (`lib/paintings.ts`)**:
   - When a painting is **deleted** (`deletePainting`) or its image is **replaced** (`updatePainting`), `safeDeleteBlob()` checks `isVercelBlobUrl(url)` and deletes the old blob via `del(url)` from `@vercel/blob`.

---

## 6. Public Portfolio & Animation Flows

### 6.1 Top Navigation (`components/SiteHeader.tsx` & `app/page.tsx`)
Section tabs appear in the exact order:
`New Arrival` → `Paintings` → `Drawings` → `Photography` → `Commissions` → `About` → `Studio`.
- Clicking a filter tab navigates to `/` with query parameters (`?sort=newest#catalogue`, `?medium=paintings#catalogue`, `?medium=drawings#catalogue`, `?medium=photography#catalogue`, `?series=Commissions#catalogue`).
- `app/page.tsx` computes `activeSection` from `searchParams` and passes it to `SiteHeader`, highlighting the active tab in **bold (`font-semibold`) with an accent underline** on both desktop and mobile.

### 6.2 Interactive Gallery Wall & Zoom (`components/GalleryWallExperience.tsx`)
- **Exhibition Wall**: Warm taupe plaster backdrop with diagonal daylight wash and a horizontal sliding track (`translate3d` with `850ms cubic-bezier(0.22, 1, 0.36, 1)`) centered on `activeIndex`. Supports drag/swipe, prev/next arrows, clicking side paintings, and hovering/clicking the bottom thumbnail filmstrip dock.
- **Filmstrip Dock**: Straddles the border between the gallery wall and the concrete floor (`bottom-20 sm:bottom-24` with `translate-y-1/2`). Thumbnails are non-draggable (`draggable={false}`).
- **Hover-Only Title**: Painting titles and zoom rings stay hidden (`opacity-0`) and appear only on hover/focus (`group-hover:opacity-100`).
- **Seamless FLIP Zoom & Overhead Tube Light**:
  - In the room view, `OverheadTubeLight` hangs unlit (`lit={false}`).
  - Clicking the active painting measures its `DOMRect`, fades out the neighboring paintings, floor, arrows, and dock, and performs a shared-element **FLIP transition** (`820ms`) scaling the painting into the zoomed showcase while the overhead tube light ignites (`lit={true}`) and illuminates the wall beneath it.
  - The sticky `SiteHeader` (`z-[60]`) remains visible above the zoomed stage (`top: headerHeight`).
  - `Close` sits in the top-right corner (`right-3 top-4 sm:right-10 sm:top-5`) and triggers a reverse-FLIP back onto the wall (`720ms`, or clean fade-out if scrolled down).

### 6.3 Divided Multi-Piece Detail Studies (`components/DividedPaintingDetails.tsx`)
Displayed both below the zoomed gallery stage and on `/paintings/[slug]`:
- Automatically divides each painting into **4 cropped macro detail panels** (Primary Composition, Surface & Line square study, Overlapping Brushwork fragment, and Lower Pigment fragment) with `IntersectionObserver` scroll reveals and hover zoom, followed by the curatorial note and inquiry actions.

### 6.4 Catalogue Filtering & Empty-State Rules (`components/GalleryShowcase.tsx`)
- **Pill Bar Order**:
  1. `All` (always)
  2. `New Arrivals` (always — filters `createdAt` within the last **3 days** using `THREE_DAYS_MS` and sorts newest-first)
  3. `Commissions` (always — filters `series === "Commissions"`)
  4. Any other `series` with **more than 2 artworks** (`count > 2`)
- **Medium Tab Matching**:
  - `Paintings`: matches `oil`, `acrylic`, `watercolor`, `gouache`, `mixed media`, `canvas`, or `linen`.
  - `Drawings`: matches `draw`, `pencil`, `graphite`, `charcoal`, `ink`, `pastel`, or `sketch`.
  - `Photography`: matches `photo` in `medium` or `series`.
- **Empty State**:
  - Always displays `"No art match your current filter"`.
  - If `paintings.length === 0` and the visitor is **not** an authenticated admin (`isAdmin === false`), no Studio CTA is shown.
  - If `isAdmin === true` and `paintings.length === 0`, shows **"Post First Painting"** linking to `/studio?action=new` (which opens `PaintingFormModal` immediately on load).

---

## 7. Studio Manager (`/studio`)

1. **Direct Upload Launch**: `/studio?action=new` passes `initialOpenNew={true}` to `StudioDashboard`, opening `PaintingFormModal` automatically.
2. **`PaintingFormModal` Defaults & Options**:
   - **Availability**: Defaults to `"not_for_sale"` (**Private Collection**).
   - **Medium**: Grouped dropdown (`Paintings`, `Drawings`, `Digital & Other`) with 17 standard media options plus preservation of any existing custom medium.
   - **Series / Collection**: Dropdown with `Standalone`, `Canvas Works`, `Sketchbook`, `Quick Sketches`, `Notebook Pages`, `Miniatures`, `Large Scale`, `Commissions`, `Erotica`, `Archive`, plus any existing DB series.
3. **Dashboard Tabs**:
   - **Paintings**: Live stats, quick toggles (`Featured` star, `Published`/`Draft` eye, `Availability` selector), `Edit` modal, and `Delete` (removes MongoDB doc + Vercel Blob image).
   - **Collector Inquiries**: View messages, update status (`unread`, `read`, `replied`, `archived`), and reply via `mailto:`.
   - **Artist Bio & Settings**: Edit name, tagline, location, statement, biography, exhibitions, `commissionsOpen`, email, and Instagram handle (`PUT /api/profile`).

---

## 8. API Route Handlers Summary

| Endpoint | Methods | Auth | Purpose |
| --- | --- | --- | --- |
| `/api/health` | `GET` | Public | Returns `BackendStatus` (`environment`, `mongoDbName`, config flags) + `mongoReachable` ping |
| `/api/upload` | `POST`, `DELETE` | Admin (`getStudioAuth`) | Uploads image to Vercel Blob or deletes unattached blob |
| `/api/paintings` | `GET`, `POST` | `GET` public (`?scope=studio` admin); `POST` admin | Lists paintings or creates a new painting in MongoDB + revalidates `/` & `/studio` |
| `/api/paintings/[id]` | `GET`, `PATCH`, `DELETE` | `GET` public (unpublished requires admin); `PATCH/DELETE` admin | Fetches, updates, or deletes a painting (+ cleans up Vercel Blob) |
| `/api/inquiries` | `GET`, `POST`, `PATCH` | `POST` public; `GET/PATCH` admin | Submits collector inquiries or manages inquiry status |
| `/api/profile` | `GET`, `PUT` | `GET` public; `PUT` admin | Reads or updates artist profile in MongoDB + revalidates `/`, `/about`, `/inquire`, `/studio` |
| `/auth/callback` | `GET` | Public (PKCE code) | Exchanges Supabase auth code for SSR session cookies |

---

## 9. Environments (`dev` vs `prod`) & Deployment

- **Database Isolation (`lib/env.ts` & `lib/mongodb.ts`)**:
  - `getAppEnvironment()` resolves `"development"`, `"preview"`, or `"production"` via `NEXT_PUBLIC_APP_ENV`, `VERCEL_ENV`, and `NODE_ENV`.
  - `getMongoDbName()` uses `MONGODB_DB_NAME` if set, otherwise defaults to `nibha_raj_art_dev` (dev/preview) or `nibha_raj_art_prod` (production).
- **Local Files**:
  - `.env.development` & `.env.production` hold non-secret defaults (`NEXT_PUBLIC_APP_ENV`, `MONGODB_DB_NAME`).
  - `.env.development.local` & `.env.production.local` (gitignored) hold secrets (`MONGODB_URI`, `BLOB_READ_WRITE_TOKEN`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `ADMIN_EMAILS`).
- **Vercel Branch Deployment**:
  - `dev` branch → **Preview** (`nibha_raj_art_dev` + `nibha-raj-art-blob` + dev `ADMIN_EMAILS`).
  - `main` branch → **Production** (`nibha_raj_art_prod` + `nibha-raj-art-blob-prod` + `ADMIN_EMAILS=nibharaj1279@gmail.com`).
- **LAN / Mobile Dev Testing (`next.config.ts`)**:
  - `allowedDevOrigins` permits `10.10.1.9`, `10.*.*.*`, `192.168.*.*`, `*.local`, `*.loca.lt`, and `*.trycloudflare.com` so Next.js 16 serves `/_next/*` hydration scripts to phones on the same Wi-Fi or tunnel.

---

## 10. How Everything Works — Step-by-Step Feature Walkthrough

### 10.1 Posting a New Painting (Admin Flow)
1. Sign into **`/studio`** via Supabase Auth (or click **"Post First Painting"** on the empty home screen when already signed in, which opens `/studio?action=new` directly).
2. Click **Post Painting** (or drag-and-drop an image directly if the modal opened automatically).
3. **Image Upload**: Selecting or dropping a JPEG/PNG/WebP/AVIF file measures its pixel width & height in the browser and immediately uploads the image to **Vercel Blob** (`POST /api/upload`), auto-filling `imageUrl` and `imagePathname`.
4. **Metadata**:
   - **Title** & **Year** (required; generates a unique URL `slug` automatically).
   - **Medium** (grouped dropdown: Paintings, Drawings, Digital & Other).
   - **Series / Collection** (dropdown: `Standalone`, `Canvas Works`, `Sketchbook`, `Quick Sketches`, `Notebook Pages`, `Miniatures`, `Large Scale`, `Commissions`, `Erotica`, `Archive`, plus any existing series).
   - **Dimensions** (`Width × Height` in `in` or `cm`).
   - **Price** (optional — leave blank to show `"Inquire for price"`) & **Currency** (`USD`, `INR`, `EUR`, `GBP`).
   - **Availability** (defaults to **`Private Collection`** / `not_for_sale`; can also be `Available`, `Reserved`, or `Sold`).
   - **Feature in Hero Spotlight** (`featured`) & **Published in Public Gallery** (`published` — uncheck to save as a private `Draft`).
5. Click **Publish Painting** → saves to **MongoDB** (`POST /api/paintings`) and immediately refreshes `/` and `/studio`.

### 10.2 Featured Work (Hero Spotlight)
- On the home page (`/`), the **Featured Work** section displays the first published painting with `featured: true` (or falls back to the first published painting if none is starred).
- You can star/unstar any painting inline in `/studio` using the **Star** icon on its card.
- If there are 0 published paintings, the Featured Work card is hidden and only the Artist Name and Statement are shown.

### 10.3 New Arrivals
- Clicking **New Arrival** in the top header (`/?sort=newest#catalogue`) or the **New Arrivals** pill in the catalogue bar:
  1. Smoothly scrolls down to `#catalogue` and highlights **New Arrivals** (and bolds/underlines **New Arrival** in the top header).
  2. Filters the catalogue to paintings whose `createdAt` timestamp is within the **last 3 days** (`72 hours`), sorted newest-first.
  3. If no paintings were added in the last 3 days, it displays `"No art match your current filter"` with a **Reset Filters** button.

### 10.4 Catalogue, Tabs & Filtering
- **Top Header Tabs**:
  - **New Arrival**: Works added in the last 3 days.
  - **Paintings**: Works whose medium includes `oil`, `acrylic`, `watercolor`, `gouache`, `mixed media`, `canvas`, or `linen`.
  - **Drawings**: Works whose medium or series includes `draw`, `pencil`, `graphite`, `charcoal`, `ink`, `pastel`, or `sketch`.
  - **Photography**: Works whose medium or series includes `photo`.
  - **Commissions**: Works in the `Commissions` series.
  - **About**: Artist statement, biography, exhibitions, and studio contact (`/about`).
- **Catalogue Pill Bar**:
  - Always shows **`All`**, **`New Arrivals`**, and **`Commissions`** in that order, followed dynamically by any other series/collection that has **more than 2 artworks** (`count > 2`).
- **Availability Toggle & Search**:
  - Toggle between **`All Works`** and **`Available`**, or type in the search box to match across title, medium, series, year, and description.
- **Quick Lightbox vs Full Artwork Page**:
  - Hovering any card in the catalogue reveals an expand button (`Expand`) to open a keyboard-navigable Lightbox (`Escape`, `←`, `→`).
  - Clicking the painting image or title opens its dedicated provenance page (`/paintings/[slug]`) with full specs, 4 divided detail studies, related works from the same series, and a pre-filled collector inquiry form.

### 10.5 Gallery Wall, Zoom & Tube Light
- Above the hero on `/` (whenever at least 1 painting is published), the **Exhibition Room** displays paintings hanging on a warm taupe museum wall.
- Slide horizontally via the bottom thumbnail filmstrip dock, left/right arrows, or touch/mouse drag.
- Hovering a painting reveals its title, series/year, and zoom icon.
- Clicking the centered painting triggers a seamless **FLIP zoom** into the artwork while the overhead **tube light** switches on (`lit = true`) and illuminates the wall. Scrolling down reveals the **4 divided macro detail studies**; clicking **`Close`** (or pressing `Escape`) smoothly reverse-zooms the painting back onto the wall.

### 10.6 Collector Inquiries & Commissions
- Visitors can submit inquiries from any artwork page (`/paintings/[slug]#inquire`) or from `/inquire`.
- Inquiries are saved in MongoDB (`inquiries` collection) and appear in `/studio` under the **Collector Inquiries** tab, where the admin can mark them `Unread`, `Read`, `Replied`, or `Archived` and reply via `mailto:`.

### 10.7 Editing, Hiding & Deleting Artworks
- **Edit**: Opens `PaintingFormModal` pre-filled with the painting's data. Replacing the image uploads the new image to Vercel Blob and automatically deletes the previous blob.
- **Hide (Draft)**: Clicking the **Eye** icon toggles `published` off, hiding the work from the public gallery without deleting it.
- **Delete**: Clicking the **Trash** icon (after confirmation) deletes the document from MongoDB **and** deletes its image file from Vercel Blob.

### 10.8 Artist Bio & Settings
- In `/studio` → **Artist Bio & Settings**, the admin can update `Artist Name`, `Location` (default: `Patna, Bihar, India`), `Hero Tagline`, `Artist Statement`, `Biography`, `Selected Exhibitions`, `Contact Email` (default: `nibharaj1279@gmail.com`), `Instagram Handle`, and `Open for select commissions`. Saving updates MongoDB (`settings`) and refreshes `/`, `/about`, and the footer across the site.
