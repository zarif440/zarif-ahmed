# Zarif — Personal Universe

A private personal home for memories, life stories, journals, projects, goals and time capsules.

- Next.js App Router with Supabase SSR authentication.
- All non-login routes require a valid Supabase session in middleware.
- Personal entries are protected by row-level security (RLS).
- Private photo bucket with per-user storage policies; images are not public.
- Search engine indexing disabled via robots metadata.
- Vercel serverless functions should run in Mumbai (bom1) to stay near the Supabase ap-south-1 project.

## Required environment variables

- NEXT_PUBLIC_SUPABASE_URL
- NEXT_PUBLIC_SUPABASE_ANON_KEY (the Supabase publishable key can be used here)

Disable public signups in Supabase Auth and create/reset the single owner account through the Supabase dashboard. Never commit credentials.
