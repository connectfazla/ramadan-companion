-- Run in the SQL editor after saves.sql. It changes nothing: everything is rolled back.
begin;
create temp table result (check_name text, ok boolean) on commit drop;
grant all on result to anon, authenticated;
insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-00000000000a', 'a@example.invalid'),
  ('00000000-0000-4000-8000-00000000000b', 'b@example.invalid');

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-00000000000a","role":"authenticated"}';
insert into public.saves (data) values ('{"goal":1}');
update public.saves set data = '{"goal":2}';
insert into result select 'own row is saved and rev goes up', count(*) = 1 and max(rev) = 2 from public.saves;

set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-00000000000b","role":"authenticated"}';
insert into result select 'another person sees nothing', count(*) = 0 from public.saves;
with u as (update public.saves set data = '{}' returning 1) insert into result select 'another person cannot change it', count(*) = 0 from u;
do $$ begin
  delete from public.saves;
  insert into result values ('nobody can delete rows directly', false);
exception when insufficient_privilege then insert into result values ('nobody can delete rows directly', true); end $$;
do $$ begin
  insert into public.saves (user_id, data) values ('00000000-0000-4000-8000-00000000000a', '{}');
  insert into result values ('nobody can pick a user id', false);
exception when insufficient_privilege then insert into result values ('nobody can pick a user id', true); end $$;
do $$ begin
  insert into public.saves (data) values (jsonb_build_object('x', repeat('a', 100000)));
  insert into result values ('a huge save is refused', false);
exception when check_violation then insert into result values ('a huge save is refused', true); end $$;
select public.delete_my_account();

set local request.jwt.claims = '{"role":"authenticated"}';
do $$ begin
  insert into public.saves (data) values ('{}');
  insert into result values ('no user id is refused', false);
exception when others then insert into result values ('no user id is refused', true); end $$;
select public.delete_my_account();

set local role anon;
do $$ begin
  perform * from public.saves;
  insert into result values ('signed out visitors are refused', false);
exception when insufficient_privilege then insert into result values ('signed out visitors are refused', true); end $$;
do $$ begin
  perform public.delete_my_account();
  insert into result values ('signed out visitors cannot delete accounts', false);
exception when insufficient_privilege then insert into result values ('signed out visitors cannot delete accounts', true); end $$;

reset role;
insert into result select 'deleting an account removes only that account',
  (select array_agg(email::text) from auth.users where email like '%@example.invalid') = array['a@example.invalid'] and (select count(*) from public.saves where data = '{"goal":2}') = 1;
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-00000000000a","role":"authenticated"}';
select public.delete_my_account();
reset role;
insert into result select 'the saved row goes with the account', not exists (select 1 from public.saves where data = '{"goal":2}');
select * from result;
rollback;
