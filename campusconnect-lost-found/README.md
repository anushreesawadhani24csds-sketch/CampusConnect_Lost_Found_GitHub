# CampusConnect Lost & Found Management System

A responsive campus lost-and-found application for reporting, browsing, and claiming items.

## Technology

- React 19 and TypeScript
- TanStack Start and TanStack Router
- Tailwind CSS 4 and shadcn/ui-based components
- Lovable Cloud (hosted PostgreSQL, authentication, and item-image storage)
- Supabase JavaScript client for browser-side data access

This repository does not use a Node/Express API or MySQL. The existing app is connected to Lovable Cloud; create or connect your own backend before running this copy.

## Run locally

1. Install Bun, then run `bun install`.
2. Create a Lovable Cloud project and configure authentication and storage as needed.
3. Copy `.env.example` to `.env` and set `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_URL`, and `SUPABASE_PUBLISHABLE_KEY` for your project. Do not commit `.env`.
4. Apply the SQL files in `supabase/migrations/` to your own project in timestamp order.
5. Run `bun run dev` and open the local address printed by Vite.

The TanStack route tree is generated automatically during development/build. Do not edit generated route files.

## Database overview

The migrations define `profiles`, `user_roles`, `items`, `claims`, and `notifications`, along with item/category/status enums, timestamps, indexes, and row-level security policies. Item images use the `items` storage bucket. The migration creates a student profile and role on account creation.

The database migrations are included, but hosted accounts, credentials, and data currently stored in the connected cloud project are not exported in this ZIP. Add demo records to your own project separately if needed.

## GitHub publishing

Create a repository on GitHub, then upload/extract this ZIP into it. Keep `.env`, passwords, and other private credentials out of the repository.
