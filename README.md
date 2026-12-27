# CCAPAD Opportunity Hub

AI-powered global opportunities, NGO development workspace, and capacity-building resource platform for Nigerian civil society organisations, grassroots groups, students, and development practitioners — built for the **Centre for Community Action for Peace and Development (CCAPAD)**.

## Architecture Overview

- **Frontend**: React 19 + TypeScript + Vite + Tailwind CSS v4 (editorial deep-green institutional theme, mobile-first and low-bandwidth friendly).
- **Backend Server (`server.ts`)**: Express server hosting Vite middleware in development and static assets in production, exposing rate-limited server-side API endpoints for Gemini AI and SEO routes (`/sitemap.xml`, `/robots.txt`).
- **Database & Authentication**: Firebase Firestore (Enterprise Edition) and Firebase Authentication (Google Sign-In popup), secured by hardened role-based rules (`firestore.rules`).
- **AI Engine (`@google/genai`)**: Server-side Interactions API using `gemini-helium` with Google Search Grounding (`{ type: "google_search" }`) and `url_citation` extraction.

## Core Modules

1. **Opportunity Discovery** (`/opportunities`, `/opportunities/:category`, `/opportunities/:category/:slug`) — 7 categories, multi-criteria filtering, automatic deadline-based status calculation, bookmarking, outbound click tracking, and listing reports.
2. **Gemini AI Opportunity Discovery Engine** (`/admin` -> AI Discovery) — Admin-initiated grounded web searches, structured Zod validation, duplicate detection alerts, source URL citations, saved schedule presets, and human-only approval before publication.
3. **CCAPAD AI Opportunity Assistant** (`/ai-assistant`) — Conversational guidance reading the published catalogue first with optional live Google Search Grounding and cited web links.
4. **Personal User Accounts & Dashboard** (`/dashboard`) — Supports both Individual and NGO/CBO profiles (voluntary CAC registration details, state, focus areas), profile completeness, personalised recommendations with reasons, saved bookmarks with personal notes and customizable deadline reminders (14/7/3/1 days), recently viewed listings, and NDPA 2023 account deletion.
5. **NGO Resource Centre** (`/resources`) — Searchable library across 7 categories with inline template reader and real client-side PDF (`jspdf`) and DOCX (`docx`) exports.
6. **AI NGO Development Studio** (`/ngo-studio`) — 7 editable tools: Proposal Writer, Concept Note, Budget Assistant (with interactive calculator), Logframe Builder, Report Writer, Policy Drafter, and Strategic Plan, with private draft saving and PDF/DOCX export.
7. **External Submission Portal** (`/submit`) — Community/donor submission form with honeypot spam filtering entering the admin review queue.
8. **Weekly Opportunity Digest** (Homepage + `/unsubscribe` + `/admin` -> Newsletter) — Consent-based subscriptions, unsubscribe request queue, and Gemini-drafted campaigns.
9. **Administrator Portal** (`/admin`) — RBAC-protected dashboard with analytics charts (`recharts`), Opportunity CRUD, demo record seeding/cleanup, AI Discovery queue, Submissions review, Resources manager, Users & Roles management, and immutable Audit Logs.

## Environment Variables

Configure these in **Settings > Secrets** (never commit secrets):

- `GEMINI_API_KEY` — Required for server-side Gemini AI Discovery, Assistant, NGO Studio, and Newsletter drafting.
- `APP_URL` — Public URL used for canonical links in `/sitemap.xml` and `/robots.txt`.

Firebase configuration is stored in `firebase-applet-config.json` and initialized with the explicit `firestoreDatabaseId`.

## Integration with ccapadngo.org

The application can be deployed standalone or mounted behind a reverse proxy at `https://ccapadngo.org/opportunities` without modifying or disrupting the main CCAPAD website.

## Administrator Guide

1. Sign in via **Sign In** with the authorised Super Admin Google account.
2. Open **Admin Portal** to:
   - Optionally click **Seed Preview Data** once to load clearly-labelled sample opportunities and NGO templates.
   - Click **Clear Demo Data** before production launch to remove all demonstration records.
   - Use **AI Discovery** to search live official calls with Google Search Grounding and approve verified entries.
   - Review external **Submissions** and user **Reports**.
   - Assign `reviewer`, `editor`, `admin`, or `super_admin` roles under **Users**.
3. Review and harden `firestore.rules` before broad public deployment. If Email/Password sign-in is required later, enable it in the Firebase Console under Authentication > Sign-in method.
