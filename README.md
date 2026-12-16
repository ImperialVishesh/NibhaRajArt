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

## Quick Setup

1. Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

2. Fill in your credentials in `.env.local`:
   - `NEXT_PUBLIC_SUPABASE_URL` & `NEXT_PUBLIC_SUPABASE_ANON_KEY` (and optional `ADMIN_EMAILS`)
   - `MONGODB_URI` & `MONGODB_DB_NAME`
   - `BLOB_READ_WRITE_TOKEN`
3. In your Supabase Dashboard under **Authentication -> URL Configuration**, add `http://localhost:3000/auth/callback` (and your production URL `/auth/callback`) to Redirect URLs.
4. Start the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to view the gallery and [http://localhost:3000/studio](http://localhost:3000/studio) to sign in and post paintings.
