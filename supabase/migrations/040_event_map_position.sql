-- トップページの立体地図に会場の位置を出すため、イベントに住所と位置を持たせる（2026-12-31）。
-- 住所は任意。位置は保存時に API が住所から調べて入れる（管理画面で直接は入力しない）
alter table public.events
  add column if not exists address text check (char_length(address) <= 200),
  add column if not exists map_lng double precision,
  add column if not exists map_lat double precision;
