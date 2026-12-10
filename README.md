Personal workout web app — just for me to train and track my progress.

A superset-based training tracker: two phases (Ease-in full-body, Build upper/lower split), swappable exercises that stay locked to their muscle role so coverage never drifts, warm-up checklists, and a training log of every completed session. has photos but you can take skeleton and update the workouts(explained below how) . also has a small database so the logs are saved on all devices. 

## Stack

React + Vite, installable as a PWA (works offline after the first visit). The training log syncs to Supabase when configured; without keys it falls back to browser-only storage. Exercise photos come from [free-exercise-db](https://github.com/yuhonas/free-exercise-db) (public domain) and are cached offline after first view.

## Run locally

```bash
npm install
npm run dev
```

## Supabase (training log sync)

1. Create a free project at [supabase.com](https://supabase.com)
2. Open the SQL Editor and run [`supabase-setup.sql`](supabase-setup.sql)
3. Copy `.env.example` to `.env` and fill in the Project URL and anon key (Project Settings → API)

## Make your own copy (different workouts, same app)

Everything personal lives in [`src/plan.js`](src/plan.js) — app name, phases, workout days, supersets, rep ranges, swap menus, warm-ups. To create a version for someone else:

1. Copy this repo
2. Rewrite `src/plan.js` with their plan (keep the same structure)
3. Give them their own Supabase project (steps above) and their own `.env`
4. Deploy to their own Netlify site

Optionally extend `src/exerciseImages.js` so their exercises get photos too.

## Deploy (Netlify)

- Build command: `npm run build`
- Publish directory: `dist`
- Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` as environment variables in the site settings

---


