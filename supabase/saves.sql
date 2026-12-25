-- One private row per signed in person. Run once in the Supabase SQL editor.
-- Supabase Auth signs people in with Google. auth.uid() is their user id.
create table public.saves (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  data jsonb not null check (jsonb_typeof(data) = 'object' and octet_length(data::text) < 100000),
  rev integer not null default 1,
  updated_at timestamptz not null default now()
);

alter table public.saves enable row level security;
revoke all on public.saves from anon, authenticated;
grant select, insert (data), update (data) on public.saves to authenticated;

create policy "Only your own row" on public.saves for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- The app sends the rev it last saw, so two phones cannot overwrite each other.
create function public.saves_rev() returns trigger language plpgsql set search_path = '' as $$
begin
  new.rev := old.rev + 1;
  new.updated_at := now();
  return new;
end $$;
revoke execute on function public.saves_rev() from public, anon, authenticated;
create trigger saves_rev before update on public.saves for each row execute function public.saves_rev();

-- People delete their own account from the app. The saved row goes with it.
create function public.delete_my_account() returns void language sql security definer set search_path = '' as $$
  delete from auth.users where id = (select auth.uid());
$$;
revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
