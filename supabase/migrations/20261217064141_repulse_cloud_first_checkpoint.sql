-- REPULSE: immutable first migration checkpoint, never overwrite local or cloud data.
begin;
create table public.repulse_cloud_checkpoints (
  user_id uuid not null references auth.users(id) on delete cascade,
  device_id uuid not null,
  created_at timestamptz not null default now(),
  snapshot jsonb not null,
  primary key(user_id, device_id),
  constraint repulse_checkpoint_shape check ((
    jsonb_typeof(snapshot) = 'object'
    and snapshot->'version' = '2'::jsonb
    and jsonb_typeof(snapshot->'history') = 'array'
    and jsonb_typeof(snapshot->'routines') = 'array'
    and jsonb_typeof(snapshot->'custom') = 'array'
    and octet_length(snapshot::text) <= 10485760
  ) is true)
);
alter table public.repulse_cloud_checkpoints enable row level security;
revoke all on public.repulse_cloud_checkpoints from public, anon, authenticated;
grant select on public.repulse_cloud_checkpoints to authenticated;
grant insert (user_id, device_id, snapshot) on public.repulse_cloud_checkpoints to authenticated;
create policy repulse_checkpoint_read_own on public.repulse_cloud_checkpoints for select to authenticated
using ((select auth.uid()) = user_id);
create policy repulse_checkpoint_insert_own on public.repulse_cloud_checkpoints for insert to authenticated
with check ((select auth.uid()) = user_id);
comment on table public.repulse_cloud_checkpoints is 'Immutable first import, one checkpoint per authenticated account and installation. Not live sync. No client updates or deletes.';
commit;