-- MindSnap Optional Cloud Persistence Schema (Supabase / PostgreSQL)
-- Run this SQL in your Supabase SQL Editor when enabling account sync.

create extension if not exists "pgcrypto";

create table if not exists public.study_packs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete cascade not null,
  title text not null,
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

create index if not exists idx_study_packs_user_created
  on public.study_packs (user_id, created_at desc);

alter table public.study_packs enable row level security;

create policy "Users can view their own study packs"
  on public.study_packs
  for select
  using (auth.uid() = user_id);

create policy "Users can insert their own study packs"
  on public.study_packs
  for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own study packs"
  on public.study_packs
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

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
