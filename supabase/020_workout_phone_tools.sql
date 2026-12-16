-- Supersets and a saved starting weight for the plate calculator.
-- Apply once in the Supabase SQL editor after 016_workouts.sql and 019_workout_swap_photos.sql.
-- Safe to run again. Does not delete workouts, sets, or exercise rows.

alter table family_private.workout_exercises
  add column if not exists bar_kg numeric(6,2);

alter table family_private.workout_exercises
  drop constraint if exists workout_exercises_bar_kg_check;
alter table family_private.workout_exercises
  add constraint workout_exercises_bar_kg_check
  check (bar_kg is null or bar_kg between 0 and 200);

alter table family_private.workout_routine_items
  add column if not exists superset_key text;

alter table family_private.workout_routine_items
  drop constraint if exists workout_routine_items_superset_key_check;
alter table family_private.workout_routine_items
  add constraint workout_routine_items_superset_key_check
  check (superset_key is null or char_length(superset_key) between 1 and 40);

alter table family_private.workout_session_exercises
  add column if not exists superset_key text;

alter table family_private.workout_session_exercises
  drop constraint if exists workout_session_exercises_superset_key_check;
alter table family_private.workout_session_exercises
  add constraint workout_session_exercises_superset_key_check
  check (superset_key is null or char_length(superset_key) between 1 and 40);

create or replace view family_api.workout_exercises with (security_invoker = true) as
  select id, slug, name_en, name_pt, muscle_group, secondary_muscle, equipment, is_custom, is_archived, created_at,
         photo_path, cue_en, cue_pt, setup_note, bar_kg
  from family_private.workout_exercises;

create or replace view family_api.workout_routine_items with (security_invoker = true) as
  select id, routine_id, exercise_id, sort_order, target_sets, rep_min, rep_max, rest_seconds, count_unit, cue_en, cue_pt,
         superset_key
  from family_private.workout_routine_items;

create or replace view family_api.workout_session_exercises with (security_invoker = true) as
  select id, session_id, exercise_id, sort_order, notes, rest_seconds, count_unit, cue_en, cue_pt,
         superset_key
  from family_private.workout_session_exercises;

grant select, insert, update, delete on family_api.workout_exercises to authenticated;
grant select, insert, update, delete on family_api.workout_routine_items to authenticated;
grant select, insert, update, delete on family_api.workout_session_exercises to authenticated;
