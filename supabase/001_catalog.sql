begin;

create schema if not exists catalog_private;
revoke all on schema catalog_private from public, anon, authenticated;

create table if not exists catalog_private.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);
revoke all on table catalog_private.admins from public, anon, authenticated;

create or replace function public.is_catalog_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from catalog_private.admins where user_id = (select auth.uid())
  );
$$;
revoke all on function public.is_catalog_admin() from public, anon, authenticated;
grant execute on function public.is_catalog_admin() to authenticated;

create table if not exists public.catalog_themes (
  id uuid primary key default gen_random_uuid(),
  judul text not null check (char_length(btrim(judul)) between 1 and 120),
  versi text not null default '' check (char_length(versi) <= 80),
  thumbnail text not null check (
    thumbnail ~ '^assets/[a-zA-Z0-9_-]+[.](jpg|jpeg|png|webp)$'
    or thumbnail ~ '^uploads/[0-9a-f-]{36}[.](jpg|png|webp)$'
  ),
  tujuan text not null default '' check (
    char_length(tujuan) <= 2048 and (tujuan = '' or tujuan ~* '^https?://[^[:space:]]+$')
  ),
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.catalog_themes enable row level security;
revoke all on table public.catalog_themes from public, anon, authenticated;
grant select on table public.catalog_themes to anon, authenticated;
grant insert (id, judul, versi, thumbnail, tujuan, published),
      update (judul, versi, thumbnail, tujuan, published)
on table public.catalog_themes to authenticated;

create index if not exists catalog_themes_latest
on public.catalog_themes (created_at desc, id desc)
where published;

create or replace function catalog_private.touch_theme()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := statement_timestamp();
  return new;
end;
$$;
drop trigger if exists catalog_theme_updated on public.catalog_themes;
create trigger catalog_theme_updated
before update on public.catalog_themes
for each row execute function catalog_private.touch_theme();

drop policy if exists catalog_read_published on public.catalog_themes;
create policy catalog_read_published on public.catalog_themes
for select to anon, authenticated using (published);

drop policy if exists catalog_admin_read on public.catalog_themes;
create policy catalog_admin_read on public.catalog_themes
for select to authenticated using ((select public.is_catalog_admin()));

drop policy if exists catalog_admin_insert on public.catalog_themes;
create policy catalog_admin_insert on public.catalog_themes
for insert to authenticated with check ((select public.is_catalog_admin()));

drop policy if exists catalog_admin_update on public.catalog_themes;
create policy catalog_admin_update on public.catalog_themes
for update to authenticated
using ((select public.is_catalog_admin()))
with check ((select public.is_catalog_admin()));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('catalog-thumbnails', 'catalog-thumbnails', true, 6291456, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists catalog_admin_upload on storage.objects;
create policy catalog_admin_upload on storage.objects
for insert to authenticated
with check (
  bucket_id = 'catalog-thumbnails'
  and name ~ '^uploads/[0-9a-f-]{36}[.](jpg|png|webp)$'
  and (select public.is_catalog_admin())
);

insert into public.catalog_themes (id, judul, versi, thumbnail)
values ('1e85409b-98d2-4fd2-a4ca-1ff3e5d23153', 'Tema Sasuke', 'HGI 2.87 · Susanoo v2', 'assets/tema-sasuke.jpg')
on conflict (id) do nothing;

commit;
