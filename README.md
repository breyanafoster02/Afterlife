# Legacy Repository

A private, PIN-protected web app for managing afterlife plans for multiple people.

## Stack
- Next.js 14 (Pages Router)
- Supabase (Postgres + service role API)
- Vercel (hosting)

---

## Setup

### 1. Supabase

1. Go to [supabase.com](https://supabase.com) and open your existing project (or create a new one)
2. Open **Database → SQL Editor → New query**
3. Paste the contents of `supabase-schema.sql` and run it
4. Go to **Project Settings → API** and copy:
   - Project URL
   - `anon` public key
   - `service_role` secret key

### 2. Environment variables

Copy `.env.local.example` to `.env.local` and fill in your values:

```
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

### 3. Local development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). You'll be prompted to set a PIN on first visit.

### 4. Deploy to Vercel

#### Option A — GitHub (recommended)
1. Push this project to a new **private** GitHub repo
2. Go to [vercel.com](https://vercel.com) → New Project → Import your repo
3. Add all three environment variables in Vercel's project settings
4. Deploy

#### Option B — Vercel CLI
```bash
npm install -g vercel
vercel
# Follow prompts, then add env vars:
vercel env add NEXT_PUBLIC_SUPABASE_URL
vercel env add NEXT_PUBLIC_SUPABASE_ANON_KEY
vercel env add SUPABASE_SERVICE_ROLE_KEY
vercel --prod
```

---

## Security notes

- The PIN is hashed with bcrypt before being stored in Supabase — it is never stored in plain text
- All data operations go through Next.js API routes that verify the PIN on every request
- The `service_role` key is only used server-side (never exposed to the browser)
- **Keep your GitHub repo private** — it contains your app code and `.env.local` should never be committed
- Consider enabling Vercel's password protection (Pro feature) for an extra layer if desired
- Back up plan data periodically using the "Export .txt" feature in version history

---

## Features

- PIN-protected access (set on first visit, changeable from dashboard)
- Manage plans for multiple people
- 7-section structured form per person (Personal Info, Estate & Legal, Financial Legacy, End-of-Life Wishes, Digital Afterlife, Business Interests, Notes)
- Auto-save on section change and navigation
- Manual version snapshots with notes
- Version history with red/green diff view
- One-click version restore (auto-saves current state first)
- Export any version as a .txt file
- Completion percentage per person
