begin;
create table if not exists public.sleep_logs (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 sleep text not null check (sleep ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
 wake text not null check (wake ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
 minutes integer not null check (minutes between 1 and 1439),
 note text not null default '', location text, document text, photo boolean not null default false,
 photo_path text,
 created_at timestamptz not null default now()
);
-- Additive migration for both module 4 (bedtime/wake_time) and modules 5/6.
-- Existing logs are kept. Run once before using the UAP version.
alter table public.sleep_logs add column if not exists sleep text;
alter table public.sleep_logs add column if not exists wake text;
alter table public.sleep_logs add column if not exists minutes integer;
alter table public.sleep_logs add column if not exists note text not null default '';
alter table public.sleep_logs add column if not exists location text;
alter table public.sleep_logs add column if not exists document text;
alter table public.sleep_logs add column if not exists photo boolean not null default false;
alter table public.sleep_logs add column if not exists photo_path text;
alter table public.sleep_logs add column if not exists sleep_date date;
alter table public.sleep_logs add column if not exists bedtime time;
alter table public.sleep_logs add column if not exists wake_time time;
alter table public.sleep_logs add column if not exists duration_minutes integer;
alter table public.sleep_logs add column if not exists quality integer default 3;
alter table public.sleep_logs add column if not exists notes text not null default '';
alter table public.sleep_logs add column if not exists display_name text default '';
alter table public.sleep_logs add column if not exists mood text default '';

-- Backfill the newer columns from the legacy schema, then fill missing legacy fields.
update public.sleep_logs set
  sleep = coalesce(sleep, left(bedtime::text, 5)),
  wake = coalesce(wake, left(wake_time::text, 5)),
  minutes = coalesce(minutes, duration_minutes),
  note = case when note = '' then notes else note end
where sleep is null or wake is null or minutes is null;
update public.sleep_logs set
  sleep_date = coalesce(sleep_date, (created_at at time zone 'Asia/Jakarta')::date),
  bedtime = coalesce(bedtime, sleep::time),
  wake_time = coalesce(wake_time, wake::time),
  duration_minutes = coalesce(duration_minutes, minutes),
  quality = coalesce(quality, 3),
  notes = case when notes = '' then left(note,500) else notes end
where sleep_date is null or bedtime is null or wake_time is null or duration_minutes is null or quality is null;

alter table public.sleep_logs enable row level security;
drop policy if exists sleeptrack_own_logs on public.sleep_logs;
create policy sleeptrack_own_logs on public.sleep_logs for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
grant select, insert, update, delete on public.sleep_logs to authenticated;

insert into storage.buckets (id, name, public)
values ('sleep-photos', 'sleep-photos', false)
on conflict (id) do update set public = false;

drop policy if exists sleep_photos_select_own on storage.objects;
create policy sleep_photos_select_own on storage.objects
for select to authenticated
using (bucket_id = 'sleep-photos' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists sleep_photos_insert_own on storage.objects;
create policy sleep_photos_insert_own on storage.objects
for insert to authenticated
with check (bucket_id = 'sleep-photos' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists sleep_photos_delete_own on storage.objects;
create policy sleep_photos_delete_own on storage.objects
for delete to authenticated
using (bucket_id = 'sleep-photos' and (storage.foldername(name))[1] = auth.uid()::text);

commit;
