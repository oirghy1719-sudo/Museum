# Our Museum — Couple Memories Archive

A romantic museum-style gallery and chronological timeline for couple memories, built with **React**, **Vite**, **Tailwind CSS**, and **Supabase**.

## Features

- **Public Exhibition (`/`)**: No login required. Displays hero couple names & intro from the Supabase `settings` table (`couple_names`, `intro`), plus all photographs from the `memories` table & `photos` storage bucket sorted by date.
- **Gallery & Timeline Views**: Toggle between an archival museum grid and a year-grouped chronological timeline, with a keyboard/touch-friendly full-screen lightbox.
- **Curator Admin (`/admin`)**: Protected by Supabase Auth (email + password). Add, edit, and delete memories (uploading photos directly to the `photos` bucket and saving `image_path`) and edit `couple_names` / `intro`.

## Supabase Setup

1. Create a Supabase project and run [`supabase/schema.sql`](./supabase/schema.sql) in the SQL Editor.
2. Create an admin user under **Authentication -> Users** in your Supabase dashboard.
3. Copy `.env.example` to `.env` and fill in your project keys:
   ```env
   VITE_SUPABASE_URL="https://your-project-id.supabase.co"
   VITE_SUPABASE_ANON_KEY="your-supabase-anon-key"
   ```

## Local Development & Vercel Deployment

```bash
npm install
npm run dev
npm run build
```

Push to GitHub and deploy to Vercel with `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` set in Vercel Environment Variables (`vercel.json` handles `/admin` SPA routing).
