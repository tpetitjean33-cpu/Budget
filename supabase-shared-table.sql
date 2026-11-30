-- MES ENVELOPPES : base commune sans compte utilisateur
-- ATTENTION : accès public en lecture/ecriture via la clé publishable.
-- Toute personne connaissant l'URL du projet peut consulter/modifier les données.

create table if not exists public.shared_data (
  id integer primary key check (id = 1),
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.shared_data enable row level security;

drop policy if exists "Public can read shared budget" on public.shared_data;
drop policy if exists "Public can insert shared budget" on public.shared_data;
drop policy if exists "Public can update shared budget" on public.shared_data;

create policy "Public can read shared budget"
on public.shared_data for select
to anon, authenticated
using (true);

create policy "Public can insert shared budget"
on public.shared_data for insert
to anon, authenticated
with check (id = 1);

create policy "Public can update shared budget"
on public.shared_data for update
to anon, authenticated
using (id = 1)
with check (id = 1);

grant select, insert, update on public.shared_data to anon, authenticated;
