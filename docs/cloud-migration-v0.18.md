# REPULSE v0.18 — cloud foundation (draft)

Owner approved Google sign-in, cloud storage and preservation of both existing installations. No production frontend changes yet. Current IndexedDB database, store, localStorage key and schema remain unchanged.

## Migration protocol

1. Keep the existing installed PWA on its existing origin. Wait for saveLocal and pendingWrite to confirm the persisted state. Read and validate the committed snapshot (not a fresh empty state); I/O or corruption errors must stop migration. Offer existing JSON export as an independent recovery route.
2. Google OAuth with Supabase Auth and PKCE. Explicitly confirm the Google identity and local ownership before any upload. Bind the installation UUID to that account; different-account login must not upload or replace local data. Never use a secret key in the browser.
3. Create an immutable checkpoint with the entire snapshot (history, routines, current session, exercise records, preferences, measurements, custom exercises, personal media and progress photos when consented). Confirm remote equality, not merely HTTP status or counts. If the checkpoint is already present and different, halt for human review; no upsert, overwrite, deletion or auto-restore. Size failures leave original intact; larger media requires separate private Storage design before migration.
4. Subsequent cloud sync is separate: revision-aware conflict handling, explicit read/restore, offline outbox, partition by account, recover from network interruption and sign-out, no automatic replacement of existing mobile data by empty/new remote state. Do not mark synchronized until verified.
5. Test populated sample data, two accounts, duplicate/retry, loss of network, account switch, storage errors, active session, browser/PWA reload, and compare actual counts and records on both phones independently. Do not clear the original local data.

## Current implementation

- Supabase additive migration 20261217064141: immutable checkpoint per account and installation. SELECT and INSERT only for own authenticated rows. Existing push tables untouched. No real cloud backups exist. Max 10 MiB JSON per initial checkpoint (technical constraint; no truncation).
- SQL fixture tests rolled back; own read, cross-account read/insert denial, anon access denial, immutable update/delete, duplicate, malformed snapshot. No new security advisor findings on checkpoint; existing pg_net and private push RLS notices remain.
- Pure checkpoint client primitive + seven local Node tests; not loaded by production or wired to UI yet. Caller MUST supply authenticated official Supabase client, validated committed read, explicit opt-in and installation owner check.
- Google provider requires Google Cloud OAuth client ID and secret configured only on Supabase, HTTPS callback https://eladrccmstfxanpixyhm.supabase.co/auth/v1/callback, allowed app return https://juanjogamero.github.io/repulse-gym-tracker/. OAuth consent screen and test users as needed. No secrets in code.
- Provider configuration, pinned official JS SDK/build integration, account UI, automated backup/sync, account deletion policy, conflict UX and device QA pending. No new release published.
