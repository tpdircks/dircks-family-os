-- Workout logger columns for the Dircks Family OS. Apply in the Supabase SQL
-- editor after 016_workouts.sql and 017_eos_murray_plan.sql. Safe to run again.
--
-- Adds a remembered rest on each exercise, a set kind, and a superset group.
-- Recreates the family_api views so the browser can read the new columns.
-- Does not delete sessions, sets, exercises, or logged workouts.
-- Does not insert body weight, loads, or personal records.
--
-- Owner-only RLS already exists on these tables. The policies below match
-- supabase/016_workouts.sql and are replaced so a partial install still
-- restricts every row to private.family_is_owner().

alter table family_private.workout_exercises
  add column if not exists default_rest_seconds integer;

alter table family_private.workout_exercises
  drop constraint if exists workout_exercises_default_rest_seconds_check;

alter table family_private.workout_exercises
  add constraint workout_exercises_default_rest_seconds_check
  check (default_rest_seconds is null or default_rest_seconds between 0 and 600);

alter table family_private.workout_session_exercises
  add column if not exists superset_group integer;

alter table family_private.workout_session_exercises
  drop constraint if exists workout_session_exercises_superset_group_check;

alter table family_private.workout_session_exercises
  add constraint workout_session_exercises_superset_group_check
  check (superset_group is null or superset_group >= 0);

alter table family_private.workout_sets
  add column if not exists set_kind text not null default 'normal';

alter table family_private.workout_sets
  drop constraint if exists workout_sets_set_kind_check;

alter table family_private.workout_sets
  add constraint workout_sets_set_kind_check
  check (set_kind in ('normal', 'warmup', 'drop', 'failure'));

update family_private.workout_sets
set set_kind = 'warmup'
where is_warmup = true
  and set_kind is distinct from 'warmup';

do $$
declare t text;
begin
  foreach t in array array[
    'workout_exercises', 'workout_session_exercises', 'workout_sets'
  ] loop
    execute format('alter table family_private.%I enable row level security', t);
    execute format('alter table family_private.%I force row level security', t);
    execute format('drop policy if exists owner_read on family_private.%I', t);
    execute format('drop policy if exists owner_insert on family_private.%I', t);
    execute format('drop policy if exists owner_update on family_private.%I', t);
    execute format('drop policy if exists owner_delete on family_private.%I', t);
    execute format('create policy owner_read on family_private.%I for select to authenticated using ((select private.family_is_owner()))', t);
    execute format('create policy owner_insert on family_private.%I for insert to authenticated with check ((select private.family_is_owner()))', t);
    execute format('create policy owner_update on family_private.%I for update to authenticated using ((select private.family_is_owner())) with check ((select private.family_is_owner()))', t);
    execute format('create policy owner_delete on family_private.%I for delete to authenticated using ((select private.family_is_owner()))', t);
    execute format('revoke all on family_private.%I from anon, public', t);
    execute format('grant select, insert, update, delete on family_private.%I to authenticated', t);
  end loop;
end $$;

create or replace view family_api.workout_exercises with (security_invoker = true) as
  select id, slug, name_en, name_pt, muscle_group, secondary_muscle, equipment, is_custom, is_archived, created_at,
         default_rest_seconds
  from family_private.workout_exercises;

create or replace view family_api.workout_session_exercises with (security_invoker = true) as
  select id, session_id, exercise_id, sort_order, notes, rest_seconds, count_unit, cue_en, cue_pt,
         superset_group
  from family_private.workout_session_exercises;

create or replace view family_api.workout_sets with (security_invoker = true) as
  select id, session_exercise_id, set_index, weight_kg, reps, rpe, is_warmup, is_done, completed_at,
         set_kind
  from family_private.workout_sets;

revoke all on
  family_api.workout_exercises,
  family_api.workout_session_exercises,
  family_api.workout_sets
from anon, public;

grant select, insert, update, delete on
  family_api.workout_exercises,
  family_api.workout_session_exercises,
  family_api.workout_sets
to authenticated;

-- Library additions for a commercial gym floor: machines, Smith, dumbbells, and cables.
-- Barbell back squat stays out of the picker. Hack squat stays available.
insert into family_private.workout_exercises
  (slug, name_en, name_pt, muscle_group, secondary_muscle, equipment, is_custom, is_archived)
values
  ('smith-bench-press', 'Smith machine bench press', 'Supino reto no Smith', 'chest', 'triceps', 'machine', false, false),
  ('smith-incline-press', 'Smith machine incline press', 'Supino inclinado no Smith', 'chest', 'shoulders', 'machine', false, false),
  ('smith-shoulder-press', 'Smith machine shoulder press', 'Desenvolvimento no Smith', 'shoulders', 'triceps', 'machine', false, false),
  ('smith-rdl', 'Smith machine Romanian deadlift', 'Romeno no Smith', 'hamstrings', 'glutes', 'machine', false, false),
  ('smith-hip-thrust', 'Smith machine hip thrust', 'Elevação pélvica no Smith', 'glutes', 'hamstrings', 'machine', false, false),
  ('dumbbell-row', 'Dumbbell row', 'Remada com halter', 'upper_back', 'biceps', 'dumbbell', false, false),
  ('dumbbell-fly', 'Dumbbell fly', 'Crucifixo com halteres', 'chest', null, 'dumbbell', false, false),
  ('dumbbell-shrug', 'Dumbbell shrug', 'Encolhimento com halteres', 'upper_back', null, 'dumbbell', false, false),
  ('machine-hip-abduction', 'Hip abduction machine', 'Abdutor na máquina', 'glutes', null, 'machine', false, false),
  ('machine-hip-adduction', 'Hip adduction machine', 'Adutor na máquina', 'quads', null, 'machine', false, false),
  ('machine-preacher-curl', 'Machine preacher curl', 'Rosca scott na máquina', 'biceps', null, 'machine', false, false),
  ('machine-crunch', 'Machine crunch', 'Abdominal na máquina', 'core', null, 'machine', false, false),
  ('cable-pullover', 'Cable pullover', 'Pullover no cabo', 'upper_back', 'chest', 'cable', false, false),
  ('cable-kickback', 'Cable glute kickback', 'Coice no cabo', 'glutes', 'hamstrings', 'cable', false, false)
on conflict (slug) do update set
  name_en = excluded.name_en,
  name_pt = excluded.name_pt,
  muscle_group = excluded.muscle_group,
  secondary_muscle = excluded.secondary_muscle,
  equipment = excluded.equipment,
  is_archived = false;

update family_private.workout_exercises
set is_archived = true
where slug = 'back-squat';

update family_private.workout_exercises
set is_archived = false
where slug = 'hack-squat';

notify pgrst, 'reload schema';
