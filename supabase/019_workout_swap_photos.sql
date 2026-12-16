-- Swap notes and private exercise photos. Apply once in the Supabase SQL editor
-- after 016_workouts.sql. Safe to run again.
--
-- Adds cue and machine-setup text on exercises, plus a private Storage bucket
-- for custom exercise photos. Does not delete workouts, sets, or exercise rows.
-- Photos are not public. Only the signed-in family owner can read or write them.

alter table family_private.workout_exercises
  add column if not exists photo_path text;

alter table family_private.workout_exercises
  add column if not exists cue_en text;

alter table family_private.workout_exercises
  add column if not exists cue_pt text;

alter table family_private.workout_exercises
  add column if not exists setup_note text;

alter table family_private.workout_exercises
  drop constraint if exists workout_exercises_photo_path_check;
alter table family_private.workout_exercises
  add constraint workout_exercises_photo_path_check
  check (photo_path is null or char_length(photo_path) between 1 and 200);

alter table family_private.workout_exercises
  drop constraint if exists workout_exercises_cue_en_check;
alter table family_private.workout_exercises
  add constraint workout_exercises_cue_en_check
  check (cue_en is null or char_length(cue_en) <= 500);

alter table family_private.workout_exercises
  drop constraint if exists workout_exercises_cue_pt_check;
alter table family_private.workout_exercises
  add constraint workout_exercises_cue_pt_check
  check (cue_pt is null or char_length(cue_pt) <= 500);

alter table family_private.workout_exercises
  drop constraint if exists workout_exercises_setup_note_check;
alter table family_private.workout_exercises
  add constraint workout_exercises_setup_note_check
  check (setup_note is null or char_length(setup_note) <= 200);

create or replace view family_api.workout_exercises with (security_invoker = true) as
  select id, slug, name_en, name_pt, muscle_group, secondary_muscle, equipment, is_custom, is_archived, created_at,
         photo_path, cue_en, cue_pt, setup_note
  from family_private.workout_exercises;

grant select, insert, update, delete on family_api.workout_exercises to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('workout-photos', 'workout-photos', false, 524288, array['image/webp', 'image/jpeg'])
on conflict (id) do update set
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists workout_photos_select on storage.objects;
create policy workout_photos_select on storage.objects
  for select to authenticated
  using (bucket_id = 'workout-photos' and (select private.family_is_owner()));

drop policy if exists workout_photos_insert on storage.objects;
create policy workout_photos_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'workout-photos' and (select private.family_is_owner()));

drop policy if exists workout_photos_update on storage.objects;
create policy workout_photos_update on storage.objects
  for update to authenticated
  using (bucket_id = 'workout-photos' and (select private.family_is_owner()))
  with check (bucket_id = 'workout-photos' and (select private.family_is_owner()));

drop policy if exists workout_photos_delete on storage.objects;
create policy workout_photos_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'workout-photos' and (select private.family_is_owner()));
