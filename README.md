# Nibha Raj — Fine Art Portfolio

A contemporary fine-art painting portfolio and artist studio manager built with **Next.js 16 (App Router)**, **Supabase** (authentication & protected studio sessions), **MongoDB** (paintings metadata, artist profile, and collector inquiries), and **Vercel Blob** (high-resolution painting image storage).

## Architecture

- **Frontend & Public Gallery (`/` & `/paintings/[slug]`, `/about`, `/inquire`)**:
  - Editorial gallery showcase with series filtering, availability filtering, keyword search, and keyboard-navigable lightbox modal.
  - Individual artwork provenance pages with collector inquiry forms.
- **Backend Auth & Session Protection (`proxy.ts`, `lib/supabase/*`, `/studio/login`, `/auth/callback`)**:
  - Powered by **Supabase Auth** (`@supabase/ssr`) with email/password, magic link, and optional `ADMIN_EMAILS` allowlist guarding `/studio` and all write API routes.
- **Database (`lib/mongodb.ts`, `lib/paintings.ts`, `lib/inquiries.ts`, `lib/profile.ts`)**:
  - Powered by **MongoDB** (`paintings`, `inquiries`, and `settings` collections) with unique slug indexing and graceful sample-gallery preview mode when `MONGODB_URI` is not yet configured.
- **Image Storage (`/api/upload`)**:
  - Powered by **Vercel Blob** (`@vercel/blob`) with multipart image uploads and automatic cleanup when paintings are deleted or images are replaced.

## Dev vs Prod Environments

The app separates **development** and **production** databases automatically using Next.js environment files and `MONGODB_DB_NAME`:

| Environment | When Used | Local Secret File | Default MongoDB DB |
| --- | --- | --- | --- |
| **Development** | `npm run dev` (or Vercel `dev` Preview) | `.env.development.local` | `nibha_raj_art_dev` |
| **Production** | `npm run build && npm run start` (or Vercel `main` Production) | `.env.production.local` | `nibha_raj_art_prod` |

Non-secret defaults live in `.env.development` and `.env.production`. Secret keys live in `.env.development.local` and `.env.production.local` (both gitignored).

### Local Setup

1. Create your two local secret files from `.env.example`:

```bash
cp .env.example .env.development.local
cp .env.example .env.production.local
```

2. In `.env.development.local`, set `MONGODB_DB_NAME=nibha_raj_art_dev` alongside your dev Supabase, MongoDB, and Vercel Blob keys.
3. In `.env.production.local`, set `MONGODB_DB_NAME=nibha_raj_art_prod` (and your prod cluster/Supabase/Blob keys if separate).
   - *Tip:* If you previously used `.env.local`, remove or rename it to `.env.development.local` so it doesn't override `.env.production.local`.
4. In your Supabase Dashboard under **Authentication -> URL Configuration**, add your local (`http://localhost:3000/auth/callback` or `3001`) and production (`/auth/callback`) Redirect URLs.
5. Start the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to view the gallery and [http://localhost:3000/studio](http://localhost:3000/studio) to sign in and post paintings. The Studio header displays the active environment and MongoDB database name (`development · nibha_raj_art_dev` vs `production · nibha_raj_art_prod`).
