-- リンク集（/links）に載せるリンク（2026-12-26）。Google フォーム等の URL を管理画面から登録する。
-- event_date を入れたリンクは、その翌日（日本時間 0:00）から公開ページに出なくなり、
-- 毎日の /api/cron/cleanup が行を削除する。null なら期限なしで表示し続ける
create table if not exists public.link_items (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 50),
  url text not null check (url like 'https://%' and char_length(url) <= 2000),
  event_date date,
  is_visible boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.link_items enable row level security;

drop policy if exists "link_items_select_public" on public.link_items;
create policy "link_items_select_public" on public.link_items
  for select using (
    is_visible
    and (event_date is null or event_date >= (now() at time zone 'Asia/Tokyo')::date)
  );

drop policy if exists "link_items_select_admin" on public.link_items;
create policy "link_items_select_admin" on public.link_items
  for select using (public.is_admin());

drop policy if exists "link_items_insert_admin" on public.link_items;
create policy "link_items_insert_admin" on public.link_items
  for insert with check (public.is_admin());

drop policy if exists "link_items_update_admin" on public.link_items;
create policy "link_items_update_admin" on public.link_items
  for update using (public.is_admin()) with check (public.is_admin());

drop policy if exists "link_items_delete_admin" on public.link_items;
create policy "link_items_delete_admin" on public.link_items
  for delete using (public.is_admin());
