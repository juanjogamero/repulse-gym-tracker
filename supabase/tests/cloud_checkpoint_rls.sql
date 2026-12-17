begin;
insert into auth.users(id,email,aud,role) values
('f0080000-0000-4000-8000-000000000001','repulse-test-a@example.invalid','authenticated','authenticated'),
('f0080000-0000-4000-8000-000000000002','repulse-test-b@example.invalid','authenticated','authenticated');
set local role authenticated;
select set_config('request.jwt.claim.sub','f0080000-0000-4000-8000-000000000001',true);
insert into public.repulse_cloud_checkpoints(user_id,device_id,snapshot) values ('f0080000-0000-4000-8000-000000000001','f0080000-0000-4000-8000-000000000003','{"version":2,"history":[{"test":"A"}],"routines":[],"custom":[]}');
do $$ begin
 if (select count(*) from public.repulse_cloud_checkpoints) <> 1 then raise exception 'own read failed'; end if;
 begin
  insert into public.repulse_cloud_checkpoints(user_id,device_id,snapshot) values ('f0080000-0000-4000-8000-000000000002','f0080000-0000-4000-8000-000000000003','{"version":2,"history":[],"routines":[],"custom":[]}');
  raise exception 'cross-account insert unexpectedly succeeded';
 exception when insufficient_privilege then null; end;
 begin
  update public.repulse_cloud_checkpoints set snapshot='{}';
  raise exception 'update unexpectedly succeeded';
 exception when insufficient_privilege then null; end;
 begin
  delete from public.repulse_cloud_checkpoints;
  raise exception 'delete unexpectedly succeeded';
 exception when insufficient_privilege then null; end;
 begin
  insert into public.repulse_cloud_checkpoints(user_id,device_id,snapshot) values ('f0080000-0000-4000-8000-000000000001','f0080000-0000-4000-8000-000000000003','{"version":2,"history":[],"routines":[],"custom":[]}');
  raise exception 'duplicate unexpectedly succeeded';
 exception when unique_violation then null; end;
 begin
  insert into public.repulse_cloud_checkpoints(user_id,device_id,snapshot) values ('f0080000-0000-4000-8000-000000000001','f0080000-0000-4000-8000-000000000004','{}');
  raise exception 'invalid snapshot unexpectedly succeeded';
 exception when check_violation then null; end;
end $$;
select set_config('request.jwt.claim.sub','f0080000-0000-4000-8000-000000000002',true);
do $$ begin
 if (select count(*) from public.repulse_cloud_checkpoints) <> 0 then raise exception 'cross-account read unexpectedly succeeded'; end if;
end $$;
reset role;
set local role anon;
do $$ begin
 begin perform count(*) from public.repulse_cloud_checkpoints; raise exception 'anonymous read unexpectedly succeeded';
 exception when insufficient_privilege then null; end;
end $$;
reset role;
rollback;