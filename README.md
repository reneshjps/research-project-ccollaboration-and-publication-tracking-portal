# Research Project Collaboration and Publication Tracking Portal

Phase 2 adds Supabase Auth, a PostgreSQL foundation, trusted profiles, protected routes, faculty approval, administrator account management, profile editing and profile photo storage while preserving the Phase 1 React/Vite interface.

## Local setup

```bash
npm install
copy .env.example .env.local
```

Set the two browser-safe values in `.env.local`:

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your_publishable_or_anon_key
```

Never put a service-role key or database password in `.env.local` or frontend code. Restart Vite after changing environment variables:

```bash
npm run dev
```

## Database migration order

In the Supabase SQL Editor, run these files in order:

1. `supabase/migrations/001_schema.sql` — tables, constraints, indexes, timestamp triggers, department seed data and the auth profile trigger.
2. `supabase/migrations/002_rls.sql` — authorization helpers, protected profile fields and RLS policies for every application table.
3. `supabase/migrations/003_admin_and_storage.sql` — secure admin RPCs and the private `profile-photos` storage bucket/policies.

These scripts are intentionally not executed by the app and do not perform destructive drops of application data.

## First administrator

1. Create a normal account through `/register` and confirm its email.
2. In the Supabase SQL Editor, replace the email and run:

```sql
update public.profiles
set role = 'admin', approval_status = 'approved', account_status = 'active'
where email = 'admin@your-college.edu';
```

Only do this from a trusted SQL Editor session. Public registration maps any requested `admin` value to `student`, and the frontend never grants administrator access.

## Supabase Auth configuration

In Authentication → URL Configuration, add the local and production URLs to the allowed redirect URLs, including:

- `http://127.0.0.1:5173/login`
- `http://localhost:5173/login`
- `https://your-production-domain.example/login`
- `https://your-production-domain.example/reset-password`

The app sends password recovery links to `/reset-password`. Configure your email provider/templates before testing confirmation and recovery flows.

## Implemented Phase 2 routes

- `/login`, `/register`, `/forgot-password`, `/reset-password`
- `/pending-approval`, `/account-status`, `/unauthorized`
- `/admin/dashboard`, `/admin/users`
- `/faculty/dashboard`, `/faculty/settings`
- `/student/dashboard`, `/student/settings`

## Verification

```bash
npm run lint
npm run build
```

The UI can be built without Supabase credentials. Live registration, email confirmation, password recovery, RLS and admin actions require a configured Supabase project and the migrations above. The app deliberately shows empty states when there are no real records instead of fabricating dashboard statistics.
