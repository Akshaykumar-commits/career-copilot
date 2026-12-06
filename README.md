# Career Copilot

A Next.js App Router starter for interview practice, resume feedback, skill planning, and career roadmaps.

## Requirements

- Node.js 20.9 or later
- A Supabase project

## Run locally

```powershell
cd career-copilot
npm install
Copy-Item .env.example .env.local
```

Put your Supabase project URL and **publishable key** (or legacy anon key) into `.env.local`:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_PUBLISHABLE_OR_ANON_KEY
```

Find these under your Supabase project's **Connect** or **Settings → API Keys** page. Do not use a `service_role` or secret key in a `NEXT_PUBLIC_` variable. Restart the dev server after changing environment variables.

In the Supabase dashboard, open **SQL Editor**, paste and run [`supabase/schema.sql`](supabase/schema.sql). The SQL creates the `profiles` table, enables row level security, permits each authenticated user to read and update their own profile fields, and creates a profile row from signup metadata.

Then start the app:

```powershell
npm run dev
```

Open http://localhost:3000. Supabase email confirmation may need to be completed before the first login, depending on your project's Auth settings.

## Routes

- `/` — landing page
- `/login` — email and password sign up / login
- `/dashboard` — authenticated dashboard

`.env.local` is ignored by Git; `.env.example` contains no credentials.
