-- Pause and resume for an active workout. Apply once in the Supabase SQL editor
-- after 016_workouts.sql. Safe to run again.
--
-- Adds the pause clock to workout_sessions and exposes it on the family_api view.
-- Does not delete workouts, sets, or exercise rows.

alter table family_private.workout_sessions
  add column if not exists paused_at timestamptz;

alter table family_private.workout_sessions
  add column if not exists paused_seconds integer not null default 0;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'workout_sessions_paused_seconds_check'
      and conrelid = 'family_private.workout_sessions'::regclass
  ) then
    alter table family_private.workout_sessions
      add constraint workout_sessions_paused_seconds_check check (paused_seconds >= 0);
  end if;
end $$;

create or replace view family_api.workout_sessions with (security_invoker = true) as
  select id, routine_id, title, started_at, ended_at, notes, status, performed_on, did_cardio,
         created_at, updated_at, paused_at, paused_seconds
  from family_private.workout_sessions;

grant select, insert, update, delete on family_api.workout_sessions to authenticated;
