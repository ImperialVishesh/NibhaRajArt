# Nibha Raj — Fine Art Portfolio & Studio Manager

A contemporary fine-art portfolio, exhibition showcase, and private studio CMS built with **Next.js 16 (App Router + Turbopack)**, **React 19**, **TypeScript**, **Tailwind CSS v4**, **Supabase Auth**, **MongoDB**, and **Vercel Blob**.

> Live Production: [nibharajart.vercel.app](https://nibharajart.vercel.app)

---

## Features

### Public Gallery & Exhibition Experience
- **Exhibition Room (`/`)**: Interactive horizontal museum wall with overhead tube-light ignition, FLIP zoom transitions, and a thumbnail filmstrip dock.
  - **Paintings & Drawings**: Divided 3-piece macro detail inspection view (`DividedPaintingDetails`) when opened from the exhibition room.
  - **Photography**: Clean uncropped editorial view in the exhibition room and a dedicated **DSLR Rear LCD Display** viewer (`/photographs/[slug]`) with interactive `+` / `−` zoom, centered initial zoom, click-and-drag panning, and `◀` / `▶` photo navigation.
- **Catalogue & Discovery**:
  - Header tabs (`New Arrival`, `Paintings`, `Drawings`, `Photography`, `Commissions`, `About`, `Studio`).
  - Filter pills (`All`, `New Arrivals`, `Most Liked`, `Commissions`, and dynamic series with > 2 works) + availability toggle (`All Works` / `Available`).
  - Hover/tap search matching `title`, `medium`, `series`, `year`, `description`, and clickable `#tags`.
- **Liquid Heart Likes**: Animated SVG wave-fill heart button (`LiquidHeartButton`) persisted per visitor (`nra_vid` cookie) in MongoDB with live count syncing across exhibition room, catalogue, detail pages, and history navigation.
- **Collector Inquiries & Commissions (`/inquire`, `/about`)**: Inquiry forms on individual artwork pages and `/inquire`, plus artist statement and biography on `/about`.
- **Layout-Matched Skeleton Shimmers**: Route-level `loading.tsx` skeletons matching each page's exact layout.

### Artist Studio Admin (`/studio`)
- **Admin-Only Sign In (`/studio/login`)**: Email + password authentication via Supabase Auth, strictly gated by `ADMIN_EMAILS` (fail-closed).
- **Analytics Overview**:
  - 6 metric cards: **Total Visitors (Lifetime)**, **New Visitors (7D)**, **Paintings**, **Drawings**, **Photography**, and **Feedbacks**.
  - **Recharts Graphs**: Lifetime Monthly Visitors (`AreaChart`) and whole-month daily **Most Opened Art Categories** (`AreaChart` with per-session deduplication).
- **Artwork Management**:
  - **All Works**, **Paintings**, **Drawings**, **Photography**, and **Private** (admin-only hidden vault) tabs.
  - Dedicated **Post Painting** and **Post Photograph** workflows with searchable tags, availability, featured spotlight toggle, public/private visibility toggle, edit, delete (MongoDB + Vercel Blob cleanup), and **Full-Resolution Original Download** (`/api/paintings/[id]/download`).
- **Feedbacks & Bio Settings**: 2-column feedback cards with status management, `mailto:` reply, and delete; live Artist Bio & Portfolio Settings editor.

### Performance, Caching & Security
- **Web-Sized Image Proxy (`/api/image/[id]`)**: Serves `<= 50%` resolution / `50%` quality WebP previews with `403` protection against direct new-tab opens and cross-site hotlinking, plus Edge CDN caching (`s-maxage=2592000`). Original print-resolution files stay private to `/studio`.
- **Image-Only Protection**: Scopes right-click and drag blocking strictly to `<img>` / `<picture>` elements so text and links remain unaffected.
- **Security Hardening**: Escaped JSON-LD (`\u003c`), fail-closed admin checks, strict `typeof === "string"` API validation, `sharp` magic-byte upload verification, and `unstable_cache` with tag revalidation.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 16.3.7 (App Router, Turbopack), React 19, TypeScript |
| Styling | Tailwind CSS v4, Lucide Icons |
| Authentication | Supabase Auth (`@supabase/ssr`) |
| Database | MongoDB (`mongodb` driver) |
| Media Storage & Processing | Vercel Blob (`@vercel/blob`), `sharp` |
| Charts | Recharts |
| Deployment | Vercel (`main` → Production, `dev` → Preview) |

---

## Getting Started

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environments
The repository separates **development** and **production** databases via `.env.development` (`nibha_raj_art_dev`) and `.env.production` (`nibha_raj_art_prod`). Create your local secret files from `.env.example`:

```bash
cp .env.example .env.development.local
cp .env.example .env.production.local
```

Fill in your keys in `.env.development.local` (and `.env.production.local` if building locally):
- `NEXT_PUBLIC_SUPABASE_URL` & `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `ADMIN_EMAILS` (comma-separated admin emails)
- `MONGODB_URI` & `MONGODB_DB_NAME`
- `BLOB_READ_WRITE_TOKEN`

### 3. Run Locally
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) for the gallery and [http://localhost:3000/studio](http://localhost:3000/studio) for the Studio Manager.

### 4. Lint & Production Build
```bash
npm run lint
npm run build
```

---

## Documentation

- **[Architecture, Routes & Security Reference](docs/ARCHITECTURE.md)** — Full breakdown of pages, API endpoints, MongoDB collections & indexes, caching/cookie strategy, and security controls.
