# AAC Companion

An AAC (Augmentative and Alternative Communication) app for parents of autistic
or nonverbal/minimally-verbal children: a tappable symbol board that speaks
each word aloud, with a family board that syncs across devices.

- **App**: Expo (React Native) + TypeScript, offline-first via a local SQLite
  board that works with no connection.
- **Backend**: Supabase (Postgres + Auth + Storage) for cross-device sync,
  gated by Row Level Security so each family only ever sees its own board.

## Setup

1. Install dependencies: `npm install`
2. Create a free project at [supabase.com](https://supabase.com).
3. In the Supabase SQL editor, run `supabase/schema.sql` (tables, RLS
   policies, and the storage bucket).
4. Copy `.env.example` to `.env` and fill in your project's URL and anon key
   (Project Settings → API in the Supabase dashboard).
5. (Optional) Deploy the account-deletion Edge Function:
   ```
   supabase functions deploy delete-account
   supabase secrets set ALLOWED_ORIGINS=http://localhost:8081
   ```
6. Start the app: `npx expo start`

## How the board works

- Tap a tile to hear it spoken aloud and add it to the sentence strip at the
  top; tap ▶ to speak the whole strip in sequence.
- Hold the "Parent Tools" button (about a second) to enter edit mode without
  a child accidentally wandering in with a single tap - add/edit/delete
  symbols and categories there, including custom photos from the camera or
  library.
- A second parent can join the same board from Settings → Family, using the
  invite code shown there.

## Sync model

Every category/symbol row carries a client-set `updated_at`. Sync pulls and
pushes the full board and keeps whichever side (local or remote) has the
newer `updated_at` per row - simple and robust for a small, low-write board,
but it's last-write-wins by wall-clock time, not a field-level CRDT merge.
Two offline edits to the *same* tile on two devices will resolve to whichever
device's clock is later, not a merge of both edits.

Custom symbol photos start as local files and get uploaded to the
`symbol-images` Supabase Storage bucket (public, unguessable per-family
paths) the first time a sync pushes that symbol - see the comment in
`supabase/schema.sql` for the tradeoff this implies.

## Branching

`main` is protected; every change goes through a short-lived feature branch
and a PR (e.g. `feature/edit-mode`, `feature/settings-screen`).
