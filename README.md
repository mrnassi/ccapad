# CCAPAD Opportunity Hub

AI-assisted global opportunities, NGO development workspace, International Days calendar, and capacity-building resource platform for Nigerian civil society organisations, grassroots groups, students, and development practitioners — built for the **Centre for Community Action for Peace and Development (CCAPAD)**.

## Architecture Overview

- **Frontend**: React 19 + TypeScript + Vite + Tailwind CSS v4 (editorial deep-green institutional theme, mobile-first and low-bandwidth friendly).
- **Backend Server (`server.ts`)**: Express server hosting Vite middleware in development and hardened static asset serving in production, with rate-limited API endpoints, zero-credit RSS syncing & deadline extraction, security headers, graceful shutdown, and SEO routes (`/sitemap.xml`, `/robots.txt`).
- **Database & Authentication**: Firebase Firestore (Enterprise Edition) and Firebase Authentication (Google Sign-In popup), secured by hardened role-based rules (`firestore.rules`).
- **AI Engine (`@google/genai`)**: Server-side Interactions API (`gemini-helium`) protected by daily caps, 24-hour caching, and zero-credit local fallbacks for platform sustainability.

## Core Modules

1. **Opportunity Discovery** (`/opportunities`, `/opportunities/:category`, `/opportunities/:category/:slug`) — **8 categories** (Grants, Scholarships, Jobs, Fellowships, Training, Calls, Events, and **International Days for NGOs**), multi-criteria filtering, automatic deadline formatting & countdowns, bookmarking, `.ics` calendar export, and listing reports.
2. **International Days for NGOs** (`/opportunities/international-days`) — **113 observances from 1 January to 31 December** across all 12 months with briefs, organising bodies, themes, practical NGO action ideas, search/filters, copy button, official links, and `.ics` calendar export.
3. **Smart RSS Sync & Deadline Recovery** — Aggregates live verified feeds across 7 trusted sources, strips roundup recap noise, purges expired deadlines, and enriches missing deadlines from trusted official post pages with zero AI credits.
4. **NGO Resource Centre** (`/resources`) — Searchable library plus a directory of **31 verified external platforms** for grants, scholarships, NGO jobs, learning, and Nigerian regulatory compliance (CAC, SCUML, FIRS, NDPC), with admin CRUD.
5. **AI NGO Development Studio** (`/ngo-studio`) — 7 tools (Proposal Writer, Concept Note, Budget Calculator, Logframe Builder, Report Writer, Policy Drafter with **35 grouped templates + custom title**, and Strategic Plan). Features **zero-credit creative multi-angle Instant Drafts** ("Try New Angle"), quick local edits, and a one-click **Polish with AI** upgrade for donor-ready prose.
6. **CCAPAD Assistant** (`/ai-assistant`) — Zero-credit synonym-aware knowledge base and live catalogue matching (CAC, SCUML, NDPA, TIN, platform guides) with optional AI guidance.
7. **User Accounts & Dashboard** (`/dashboard`) — Individual and NGO/CBO profiles, personalised recommendations, bookmarks with notes/reminders, recently viewed listings, and NDPA 2023 account deletion.
8. **External Submission Portal** (`/submit`) & **Weekly Digest** (`/unsubscribe`) — Spam-protected community submissions and consent-based newsletter management.
9. **Administrator Portal** (`/admin`) — RBAC-protected dashboard with analytics, Opportunity CRUD, saved Online Pool sync (**Fetch All: Feeds + Web**), Platforms manager, Resources manager, AI usage monitor, Users & Roles, and Audit Logs.

## Environment Variables

Copy `.env.example` to `.env` on your server (never commit `.env` or secret keys):

- `GEMINI_API_KEY` — Optional. Enables AI Draft, Polish with AI, and deep AI web search. All core features, RSS feeds, Instant Drafts, and International Days work with zero AI credits without it.
- `APP_URL` — Public base URL (e.g., `https://opportunities.ccapadngo.org`) used for `/sitemap.xml` and `/robots.txt`.
- `NODE_ENV` — Set to `production` when running on a live server.
- `PORT` — HTTP port (defaults to `3000`).
- `DAILY_AI_LIMIT` — Optional daily cap for standard AI requests (defaults to `35`).
- `DAILY_SEARCH_AI_LIMIT` — Optional daily cap for deep web-search AI requests (defaults to `10`).

Firebase client configuration lives in `firebase-applet-config.json` and connects to the explicit `firestoreDatabaseId` (`ai-studio-d52b01ec-e481-4b86-98ae-379b3ed934e1`).

## Deploying on Your Own Server (Launch Checklist)

1. **Install & Build**
   ```bash
   npm install
   npm run build
   NODE_ENV=production npm start
   ```
2. **Add Authorized Domain in Firebase Auth** — In Firebase Console → Authentication → Settings → **Authorized domains**, add your live domain so Google Sign-In works.
3. **Run Behind HTTPS** — Proxy traffic via Nginx, Caddy, or a managed cloud router terminating TLS/SSL.
4. **Keep Disk Storage Persistent** — Preserve the app's runtime cache directory (RSS cache, AI usage tracker, and admin file uploads) across restarts/deployments.
5. **Pre-Launch Security & Data Check**
   - Review `firestore.rules` in the Firebase Console before opening widely.
   - Restrict the browser Firebase API key to your production domain(s) in Google Cloud Console.
   - In **Admin Portal**, click **Clear Demo Data** if any sample records are present.
   - Keep an offline backup of your `.env` values separately from GitHub.
