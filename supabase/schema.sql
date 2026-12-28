-- Jotdesk database schema
-- Run this once in Supabase: SQL Editor > New query > paste > Run.
-- It is safe to run again.

-- ---------------------------------------------------------------------------
-- Tables
-- Every row belongs to a user, so more people can sign in later with no changes.
-- ---------------------------------------------------------------------------

create table if not exists public.notes (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  type         text not null default 'note' check (type in ('note', 'todo')),
  title        text not null default '' check (char_length(title) <= 200),
  content      text not null default '' check (char_length(content) <= 1000000),
  content_text text not null default '' check (char_length(content_text) <= 500000),
  color        text not null default 'none'
               check (color in ('none', 'sky', 'mint', 'sand', 'coral', 'pink', 'lavender')),
  is_favorite  boolean not null default false,
  is_archived  boolean not null default false,
  deleted_at   timestamptz,                       -- null = not in Trash
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (id, user_id)
);

create table if not exists public.todo_items (
  id         uuid primary key default gen_random_uuid(),
  note_id    uuid not null,
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  text       text not null default '' check (char_length(text) <= 500),
  note       text not null default '' constraint todo_items_note_length check (char_length(note) <= 2000),
  completed  boolean not null default false,
  position   double precision not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- The pair guarantees an item can only sit in a note owned by the same user.
  foreign key (note_id, user_id) references public.notes (id, user_id) on delete cascade
);

alter table public.todo_items add column if not exists note text not null default '';

do $$
begin
  if not exists (
    select 1 from pg_constraint
     where conrelid = 'public.todo_items'::regclass
       and conname = 'todo_items_note_length'
  ) then
    alter table public.todo_items
      add constraint todo_items_note_length check (char_length(note) <= 2000);
  end if;
end $$;

create table if not exists public.labels (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name       text not null check (char_length(btrim(name)) between 1 and 30),
  created_at timestamptz not null default now(),
  unique (id, user_id)
);

create table if not exists public.note_labels (
  note_id  uuid not null,
  label_id uuid not null,
  user_id  uuid not null default auth.uid() references auth.users (id) on delete cascade,
  primary key (note_id, label_id),
  foreign key (note_id, user_id)  references public.notes (id, user_id)  on delete cascade,
  foreign key (label_id, user_id) references public.labels (id, user_id) on delete cascade
);

create index if not exists notes_user_updated_idx   on public.notes (user_id, updated_at desc);
create index if not exists todo_items_note_idx      on public.todo_items (note_id, user_id);
create index if not exists todo_items_user_idx      on public.todo_items (user_id);
create index if not exists note_labels_label_idx    on public.note_labels (label_id, user_id);
create index if not exists note_labels_note_idx     on public.note_labels (note_id, user_id);
create index if not exists note_labels_user_idx     on public.note_labels (user_id);
create unique index if not exists labels_user_name_idx on public.labels (user_id, lower(btrim(name)));

-- ---------------------------------------------------------------------------
-- Timestamps
-- "Last modified" moves when the writing changes, not when a note is
-- favorited, recolored, archived or moved to Trash.
-- ---------------------------------------------------------------------------

create or replace function public.touch_note()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.created_at := old.created_at;
  if (new.title, new.content) is distinct from (old.title, old.content) then
    new.updated_at := now();
  end if;
  return new;
end $$;

drop trigger if exists notes_touch on public.notes;
create trigger notes_touch before update on public.notes
  for each row execute function public.touch_note();

create or replace function public.touch_todo_item()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists todo_items_touch on public.todo_items;
create trigger todo_items_touch before update on public.todo_items
  for each row execute function public.touch_todo_item();

create or replace function public.touch_parent_note()
returns trigger language plpgsql set search_path = '' as $$
begin
  update public.notes set updated_at = now()
   where id = coalesce(new.note_id, old.note_id);
  return null;
end $$;

drop trigger if exists todo_items_touch_parent on public.todo_items;
create trigger todo_items_touch_parent after insert or update or delete on public.todo_items
  for each row execute function public.touch_parent_note();

-- ---------------------------------------------------------------------------
-- Row Level Security: a signed-in user can only reach their own rows.
-- Visitors who are not signed in can reach nothing.
-- ---------------------------------------------------------------------------

alter table public.notes       enable row level security;
alter table public.todo_items  enable row level security;
alter table public.labels      enable row level security;
alter table public.note_labels enable row level security;

drop policy if exists "Own notes" on public.notes;
create policy "Own notes" on public.notes for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

drop policy if exists "Own todo items" on public.todo_items;
create policy "Own todo items" on public.todo_items for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

drop policy if exists "Own labels" on public.labels;
create policy "Own labels" on public.labels for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

drop policy if exists "Own note labels" on public.note_labels;
create policy "Own note labels" on public.note_labels for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

revoke all on public.notes, public.todo_items, public.labels, public.note_labels from anon;
grant select, insert, update, delete
  on public.notes, public.todo_items, public.labels, public.note_labels to authenticated;

-- Tell the API to pick up the new tables straight away.
notify pgrst, 'reload schema';
