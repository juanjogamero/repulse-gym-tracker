create table public.repulse_cloud_autosaves (
 user_id uuid not null,
 device_id uuid not null,
 revision bigint not null default 1 check (revision > 0),
 snapshot jsonb not null,
 previous_snapshot jsonb,
 saved_at timestamptz not null default now(),
 primary key (user_id, device_id),
 foreign key (user_id,device_id) references public.repulse_cloud_checkpoints(user_id,device_id) on delete cascade,
 constraint autosave_snapshot_valid check (jsonb_typeof(snapshot)='object' and snapshot->>'version'='2' and jsonb_typeof(snapshot->'history')='array' and jsonb_typeof(snapshot->'routines')='array' and jsonb_typeof(snapshot->'custom')='array' and octet_length(snapshot::text)<=10485760 and (snapshot->>'version' is not null) and (snapshot->'history' is not null) and (snapshot->'routines' is not null) and (snapshot->'custom' is not null)),
 constraint autosave_previous_size check (previous_snapshot is null or octet_length(previous_snapshot::text)<=10485760)
);
alter table public.repulse_cloud_autosaves enable row level security;
revoke all on public.repulse_cloud_autosaves from public, anon, authenticated;
grant select,insert,update on public.repulse_cloud_autosaves to authenticated;
create policy autosave_own_read on public.repulse_cloud_autosaves for select to authenticated using ((select auth.uid())=user_id);
create policy autosave_own_insert on public.repulse_cloud_autosaves for insert to authenticated with check ((select auth.uid())=user_id);
create policy autosave_own_update on public.repulse_cloud_autosaves for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create function public.repulse_autosave_guard() returns trigger language plpgsql security invoker set search_path = '' as $$
begin
 if tg_op='INSERT' then
   if new.revision<>1 then raise exception 'invalid initial revision'; end if;
   new.previous_snapshot:=null;
 else
   if new.user_id<>old.user_id or new.device_id<>old.device_id or new.revision<>old.revision+1 then raise exception 'invalid revision'; end if;
   new.previous_snapshot:=old.snapshot;
 end if;
 new.saved_at:=clock_timestamp();
 return new;
end;
$$;
revoke execute on function public.repulse_autosave_guard() from public, anon, authenticated;
create trigger repulse_autosave_revision before insert or update on public.repulse_cloud_autosaves for each row execute function public.repulse_autosave_guard();
