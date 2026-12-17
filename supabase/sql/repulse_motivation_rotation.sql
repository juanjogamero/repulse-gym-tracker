-- Preserve existing subscriptions, permissions, confirmation and schedule.
alter table public.repulse_push_devices add column motivation_slot integer;
with ranked as (select token_hash,(row_number() over(order by token_hash)-1)::integer as slot from public.repulse_push_devices) update public.repulse_push_devices d set motivation_slot=r.slot from ranked r where d.token_hash=r.token_hash;
alter table public.repulse_push_devices alter column motivation_slot set not null;
alter table public.repulse_push_devices add constraint repulse_motivation_slot_range check(motivation_slot between 0 and 364), add constraint repulse_motivation_slot_unique unique(motivation_slot);
create or replace function public.repulse_push_register(p_hash text,p_endpoint text,p_subscription jsonb)
returns boolean language plpgsql security invoker set search_path='' as $$
declare chosen_slot integer;
begin
 perform 1 from public.repulse_push_config where id=1 for update;
 if exists(select 1 from public.repulse_push_devices where endpoint=p_endpoint and token_hash<>p_hash) then return false; end if;
 select motivation_slot into chosen_slot from public.repulse_push_devices where token_hash=p_hash;
 if chosen_slot is null then
   if (select count(*) from public.repulse_push_devices)>=100 then return false; end if;
   select g.slot into chosen_slot from pg_catalog.generate_series(0,364) as g(slot) where not exists(select 1 from public.repulse_push_devices d where d.motivation_slot=g.slot) order by random() limit 1;
   if chosen_slot is null then return false; end if;
 end if;
 insert into public.repulse_push_devices(token_hash,endpoint,subscription,motivation_slot) values(p_hash,p_endpoint,p_subscription,chosen_slot)
 on conflict(token_hash) do update set endpoint=excluded.endpoint,subscription=excluded.subscription,
 daily_enabled=case when repulse_push_devices.subscription=excluded.subscription then repulse_push_devices.daily_enabled else false end,
 test_accepted=case when repulse_push_devices.subscription=excluded.subscription then repulse_push_devices.test_accepted else false end,
 test_sent_at=case when repulse_push_devices.subscription=excluded.subscription then repulse_push_devices.test_sent_at else null end;
 return true;
end $$;
revoke all on function public.repulse_push_register(text,text,jsonb) from public,anon,authenticated;
grant execute on function public.repulse_push_register(text,text,jsonb) to service_role;
