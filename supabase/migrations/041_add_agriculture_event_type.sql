-- イベント種別に農業体験を追加する
alter table public.events
  drop constraint if exists events_event_type_check;

alter table public.events
  add constraint events_event_type_check
  check (event_type in ('yoga', 'training', 'running', 'boxing', 'pilates', 'agriculture'));

-- 月間バッジ「Agriculture First」を追加する（他の種別の「〜 First」バッジと同様）。2回実行しても増えない
insert into public.badges (name, description, condition_type, condition_value)
select 'Agriculture First', '今月農業体験に初参加', 'monthly_first_agriculture', 1
where not exists (
  select 1 from public.badges where condition_type = 'monthly_first_agriculture'
);
