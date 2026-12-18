-- MindSnap Cloud Persistence & Daily Usage Schema (Supabase / PostgreSQL)
-- Safe to re-run multiple times (Idempotent).

create extension if not exists "pgcrypto";

-- ============================================================================
-- 1. Study Packs Table
-- ============================================================================
create table if not exists public.study_packs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete cascade not null,
  title text not null,
  subject text not null default '',
  source_type text not null check (source_type in ('youtube', 'pdf', 'text')),
  source_label text not null default '',
  output_language text not null default 'auto' check (output_language in ('auto', 'ar', 'en')),
  detected_language text not null default 'ar' check (detected_language in ('ar', 'en')),
  source_word_count integer not null default 0,
  was_truncated boolean not null default false,
  summary jsonb not null default '[]'::jsonb,
  flashcards jsonb not null default '[]'::jsonb,
  mind_map jsonb not null default '{}'::jsonb,
  quiz jsonb not null default '[]'::jsonb,
  mastered_card_ids jsonb not null default '[]'::jsonb,
  review_card_ids jsonb not null default '[]'::jsonb,
  last_quiz_score jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.study_packs
  add column if not exists subject text not null default '';

create index if not exists idx_study_packs_user_created
  on public.study_packs (user_id, created_at desc);

create index if not exists idx_study_packs_user_subject
  on public.study_packs (user_id, subject);

alter table public.study_packs enable row level security;

drop policy if exists "Users can view their own study packs" on public.study_packs;
create policy "Users can view their own study packs"
  on public.study_packs
  for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own study packs" on public.study_packs;
create policy "Users can insert their own study packs"
  on public.study_packs
  for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own study packs" on public.study_packs;
create policy "Users can update their own study packs"
  on public.study_packs
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own study packs" on public.study_packs;
create policy "Users can delete their own study packs"
  on public.study_packs
  for delete
  using (auth.uid() = user_id);

create or replace function public.handle_study_packs_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_study_packs_updated_at on public.study_packs;
create trigger set_study_packs_updated_at
  before update on public.study_packs
  for each row
  execute function public.handle_study_packs_updated_at();

-- ============================================================================
-- 2. Daily Usage Table (tracks daily free quota for signed-in users & guests)
-- ============================================================================
create table if not exists public.daily_usage (
  id uuid primary key default gen_random_uuid(),
  subject_key text not null,
  user_id uuid references auth.users (id) on delete cascade,
  client_key text,
  usage_date date not null default current_date,
  count integer not null default 0 check (count >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint daily_usage_subject_date_unique unique (subject_key, usage_date)
);

create index if not exists idx_daily_usage_user_date
  on public.daily_usage (user_id, usage_date);

create index if not exists idx_daily_usage_client_date
  on public.daily_usage (client_key, usage_date);

alter table public.daily_usage enable row level security;

drop policy if exists "Users can view their own daily usage" on public.daily_usage;
create policy "Users can view their own daily usage"
  on public.daily_usage
  for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own daily usage" on public.daily_usage;
create policy "Users can insert their own daily usage"
  on public.daily_usage
  for insert
  with check (auth.uid() = user_id and subject_key = ('user:' || auth.uid()::text));

drop policy if exists "Users can update their own daily usage" on public.daily_usage;
create policy "Users can update their own daily usage"
  on public.daily_usage
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id and subject_key = ('user:' || auth.uid()::text));

drop trigger if exists set_daily_usage_updated_at on public.daily_usage;
create trigger set_daily_usage_updated_at
  before update on public.daily_usage
  for each row
  execute function public.handle_study_packs_updated_at();

create or replace function public.increment_daily_usage(
  p_subject_key text,
  p_user_id uuid,
  p_client_key text,
  p_usage_date date default current_date
)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer;
begin
  insert into public.daily_usage (subject_key, user_id, client_key, usage_date, count)
  values (p_subject_key, p_user_id, p_client_key, p_usage_date, 1)
  on conflict (subject_key, usage_date)
  do update set
    count = public.daily_usage.count + 1,
    updated_at = now()
  returning count into v_count;

  return v_count;
end;
$$;
