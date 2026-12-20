-- Exercise tracking types for the Workouts app.
-- Apply once in the Supabase SQL editor after 016_workouts.sql through 020_workout_phone_tools.sql.
-- Safe to run again. Does not delete logged sessions or sets.
--
-- Adds tracking_type on exercises and duration, speed, incline, and level on sets.
-- Speed is stored as kilometers per hour. Weight stays kilograms.
-- Existing completed sessions keep their rows. Cardio notes that already name a
-- speed or incline are copied into the new columns when those columns are empty.

alter table family_private.workout_exercises
  add column if not exists tracking_type text;

alter table family_private.workout_exercises
  alter column tracking_type set default 'weighted_reps';

update family_private.workout_exercises
set tracking_type = 'weighted_reps'
where tracking_type is null or btrim(tracking_type) = '';

alter table family_private.workout_exercises
  alter column tracking_type set not null;

alter table family_private.workout_exercises
  drop constraint if exists workout_exercises_tracking_type_check;
alter table family_private.workout_exercises
  add constraint workout_exercises_tracking_type_check
  check (tracking_type in (
    'cardio_incline',
    'cardio_stairs',
    'timed_hold',
    'bodyweight_reps',
    'assisted_reps',
    'weighted_reps'
  ));

update family_private.workout_exercises
set tracking_type = case
  when slug = 'incline-walk' then 'cardio_incline'
  when slug = 'stair-climber' then 'cardio_stairs'
  when slug in ('plank', 'side-plank') then 'timed_hold'
  when slug in ('assisted-dip', 'assisted-pull-up') then 'assisted_reps'
  when slug in (
    'push-up', 'dip', 'pull-up', 'ab-wheel', 'bicycle-crunch', 'dead-bug',
    'hanging-knee-raise', 'reverse-crunch', 'glute-bridge', 'back-extension'
  ) then 'bodyweight_reps'
  when muscle_group = 'cardio' and (
    slug ilike '%walk%' or slug ilike '%tread%' or name_en ilike '%walk%' or name_en ilike '%tread%'
  ) then 'cardio_incline'
  when muscle_group = 'cardio' then 'cardio_stairs'
  when slug ilike 'assisted-%' or name_en ilike 'assisted %' then 'assisted_reps'
  when slug in ('plank', 'side-plank') or name_en ilike '%plank%' then 'timed_hold'
  when equipment = 'bodyweight' then 'bodyweight_reps'
  else 'weighted_reps'
end;

alter table family_private.workout_sets
  add column if not exists duration_seconds integer;

alter table family_private.workout_sets
  add column if not exists speed_kph numeric(5,2);

alter table family_private.workout_sets
  add column if not exists incline_pct numeric(4,1);

alter table family_private.workout_sets
  add column if not exists level numeric(4,1);

alter table family_private.workout_sets
  drop constraint if exists workout_sets_duration_seconds_check;
alter table family_private.workout_sets
  add constraint workout_sets_duration_seconds_check
  check (duration_seconds is null or duration_seconds between 0 and 14400);

alter table family_private.workout_sets
  drop constraint if exists workout_sets_speed_kph_check;
alter table family_private.workout_sets
  add constraint workout_sets_speed_kph_check
  check (speed_kph is null or speed_kph between 0 and 40);

alter table family_private.workout_sets
  drop constraint if exists workout_sets_incline_pct_check;
alter table family_private.workout_sets
  add constraint workout_sets_incline_pct_check
  check (incline_pct is null or incline_pct between 0 and 40);

alter table family_private.workout_sets
  drop constraint if exists workout_sets_level_check;
alter table family_private.workout_sets
  add constraint workout_sets_level_check
  check (level is null or level between 0 and 40);

alter table family_private.workout_routine_items
  drop constraint if exists workout_routine_items_count_unit_check;
alter table family_private.workout_routine_items
  add constraint workout_routine_items_count_unit_check
  check (count_unit in ('reps', 'seconds', 'minutes'));

alter table family_private.workout_session_exercises
  drop constraint if exists workout_session_exercises_count_unit_check;
alter table family_private.workout_session_exercises
  add constraint workout_session_exercises_count_unit_check
  check (count_unit in ('reps', 'seconds', 'minutes'));

-- Timed holds already store seconds in reps. Copy that into duration_seconds.
update family_private.workout_sets as s
set duration_seconds = s.reps
from family_private.workout_session_exercises as se
join family_private.workout_exercises as e on e.id = se.exercise_id
where s.session_exercise_id = se.id
  and e.tracking_type = 'timed_hold'
  and s.duration_seconds is null
  and s.reps is not null
  and s.reps between 0 and 14400;

-- Older cardio logs used reps for minutes, or occasionally for seconds.
update family_private.workout_sets as s
set duration_seconds = case
  when s.reps between 1 and 180 then s.reps * 60
  when s.reps between 181 and 14400 then s.reps
  else s.duration_seconds
end
from family_private.workout_session_exercises as se
join family_private.workout_exercises as e on e.id = se.exercise_id
where s.session_exercise_id = se.id
  and e.tracking_type in ('cardio_incline', 'cardio_stairs')
  and s.duration_seconds is null
  and s.reps is not null;

-- Copy speed and incline out of free-text notes when the structured columns are empty.
with parsed as (
  select
    se.id as entry_id,
    e.tracking_type,
    nullif(replace(substring(se.notes from '([0-9]+(?:[.,][0-9]+)?)[[:space:]]*(mph|mi/h)'), ',', '.'), '') as mph_text,
    nullif(replace(substring(se.notes from '([0-9]+(?:[.,][0-9]+)?)[[:space:]]*(km/?h|kph)'), ',', '.'), '') as kph_text,
    nullif(replace(substring(se.notes from '([0-9]+(?:[.,][0-9]+)?)[[:space:]]*%'), ',', '.'), '') as incline_text,
    nullif(replace(substring(lower(se.notes) from 'incline[^0-9]{0,12}([0-9]+(?:[.,][0-9]+)?)'), ',', '.'), '') as incline_word,
    nullif(replace(substring(lower(se.notes) from 'level[^0-9]{0,12}([0-9]+(?:[.,][0-9]+)?)'), ',', '.'), '') as level_text
  from family_private.workout_session_exercises as se
  join family_private.workout_exercises as e on e.id = se.exercise_id
  where e.tracking_type in ('cardio_incline', 'cardio_stairs')
    and coalesce(se.notes, '') <> ''
)
update family_private.workout_sets as s
set
  speed_kph = coalesce(
    s.speed_kph,
    case
      when parsed.kph_text is not null then least(40, greatest(0, parsed.kph_text::numeric))
      when parsed.mph_text is not null then least(40, greatest(0, round(parsed.mph_text::numeric * 1.609344, 2)))
      else s.speed_kph
    end
  ),
  incline_pct = coalesce(
    s.incline_pct,
    case
      when parsed.incline_text is not null then least(40, greatest(0, parsed.incline_text::numeric))
      when parsed.incline_word is not null then least(40, greatest(0, parsed.incline_word::numeric))
      else s.incline_pct
    end
  ),
  level = coalesce(
    s.level,
    case
      when parsed.tracking_type = 'cardio_stairs' and parsed.level_text is not null
        then least(40, greatest(0, parsed.level_text::numeric))
      else s.level
    end
  )
from parsed
where s.session_exercise_id = parsed.entry_id;

update family_private.workout_session_exercises as se
set count_unit = 'minutes'
from family_private.workout_exercises as e
where se.exercise_id = e.id
  and e.tracking_type in ('cardio_incline', 'cardio_stairs')
  and se.count_unit is distinct from 'minutes';

update family_private.workout_session_exercises as se
set count_unit = 'seconds'
from family_private.workout_exercises as e
where se.exercise_id = e.id
  and e.tracking_type = 'timed_hold'
  and se.count_unit is distinct from 'seconds';

update family_private.workout_routine_items as item
set count_unit = 'minutes',
    target_sets = 1,
    rep_min = case when item.rep_min between 1 and 90 then item.rep_min else 20 end,
    rep_max = case when item.rep_max between 1 and 90 then greatest(item.rep_max, item.rep_min) else 30 end,
    rest_seconds = 0
from family_private.workout_exercises as e
where item.exercise_id = e.id
  and e.tracking_type in ('cardio_incline', 'cardio_stairs');

update family_private.workout_routine_items as item
set count_unit = 'seconds',
    target_sets = case when item.target_sets between 1 and 10 then item.target_sets else 3 end,
    rep_min = case when item.count_unit = 'seconds' and item.rep_min between 1 and 300 then item.rep_min else 30 end,
    rep_max = case when item.count_unit = 'seconds' and item.rep_max between 1 and 300 then greatest(item.rep_max, item.rep_min) else 45 end
from family_private.workout_exercises as e
where item.exercise_id = e.id
  and e.tracking_type = 'timed_hold';

update family_private.workout_sessions as session
set did_cardio = true,
    updated_at = now()
where session.did_cardio = false
  and exists (
    select 1
    from family_private.workout_session_exercises as se
    join family_private.workout_exercises as e on e.id = se.exercise_id
    join family_private.workout_sets as s on s.session_exercise_id = se.id
    where se.session_id = session.id
      and e.tracking_type in ('cardio_incline', 'cardio_stairs')
      and s.is_done = true
  );

create or replace view family_api.workout_exercises with (security_invoker = true) as
  select id, slug, name_en, name_pt, muscle_group, secondary_muscle, equipment, is_custom, is_archived, created_at,
         photo_path, cue_en, cue_pt, setup_note, bar_kg, tracking_type
  from family_private.workout_exercises;

create or replace view family_api.workout_sets with (security_invoker = true) as
  select id, session_exercise_id, set_index, weight_kg, reps, rpe, is_warmup, is_done, completed_at,
         duration_seconds, speed_kph, incline_pct, level
  from family_private.workout_sets;

create or replace view family_api.workout_routine_items with (security_invoker = true) as
  select id, routine_id, exercise_id, sort_order, target_sets, rep_min, rep_max, rest_seconds, count_unit, cue_en, cue_pt,
         superset_key
  from family_private.workout_routine_items;

create or replace view family_api.workout_session_exercises with (security_invoker = true) as
  select id, session_id, exercise_id, sort_order, notes, rest_seconds, count_unit, cue_en, cue_pt,
         superset_key
  from family_private.workout_session_exercises;

grant select, insert, update, delete on family_api.workout_exercises to authenticated;
grant select, insert, update, delete on family_api.workout_sets to authenticated;
grant select, insert, update, delete on family_api.workout_routine_items to authenticated;
grant select, insert, update, delete on family_api.workout_session_exercises to authenticated;

notify pgrst, 'reload schema';
