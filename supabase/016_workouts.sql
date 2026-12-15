-- Workouts for the Dircks Family OS. Apply once in the Supabase SQL editor
-- (project nmwqbtlivqieocakwhrv). Safe to run again: tables use IF NOT EXISTS,
-- policies are replaced, and the generic library uses ON CONFLICT DO NOTHING.
-- Schema plus a generic exercise library and a 6 day commercial-gym program.
-- No personal logs, body weights, or nutrition numbers in this file.
--
-- Authenticated access is the family owner only, via private.family_is_owner().
-- The browser uses the security-invoker views in family_api. Weights are kilograms.

create table if not exists family_private.workout_programs (
  id uuid primary key default gen_random_uuid(),
  slug text unique check (slug is null or slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  name_en text not null check (char_length(btrim(name_en)) between 1 and 80),
  name_pt text not null check (char_length(btrim(name_pt)) between 1 and 80),
  summary_en text,
  summary_pt text,
  days_per_week integer not null default 6 check (days_per_week between 1 and 7),
  cardio_en text,
  cardio_pt text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists family_private.workout_exercises (
  id uuid primary key default gen_random_uuid(),
  slug text unique check (slug is null or slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  name_en text not null check (char_length(btrim(name_en)) between 1 and 80),
  name_pt text not null check (char_length(btrim(name_pt)) between 1 and 80),
  muscle_group text not null check (muscle_group in (
    'chest', 'upper_back', 'lower_back', 'shoulders', 'biceps', 'triceps',
    'quads', 'hamstrings', 'glutes', 'calves', 'core', 'cardio'
  )),
  secondary_muscle text check (secondary_muscle is null or secondary_muscle in (
    'chest', 'upper_back', 'lower_back', 'shoulders', 'biceps', 'triceps',
    'quads', 'hamstrings', 'glutes', 'calves', 'core', 'cardio'
  )),
  equipment text not null check (equipment in ('barbell', 'dumbbell', 'cable', 'machine', 'bodyweight', 'other')),
  is_custom boolean not null default false,
  is_archived boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists family_private.workout_routines (
  id uuid primary key default gen_random_uuid(),
  program_id uuid references family_private.workout_programs (id) on delete set null,
  slug text unique check (slug is null or slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  kind text not null check (kind in ('plan', 'custom', 'finisher')),
  day_index integer check (day_index is null or day_index between 0 and 6),
  rotation_index integer check (rotation_index is null or rotation_index >= 0),
  name_en text not null check (char_length(btrim(name_en)) between 1 and 80),
  name_pt text not null check (char_length(btrim(name_pt)) between 1 and 80),
  notes_en text,
  notes_pt text,
  sort_order integer not null default 0,
  is_archived boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists family_private.workout_routine_items (
  id uuid primary key default gen_random_uuid(),
  routine_id uuid not null references family_private.workout_routines (id) on delete cascade,
  exercise_id uuid not null references family_private.workout_exercises (id) on delete restrict,
  sort_order integer not null default 0 check (sort_order >= 0),
  target_sets integer not null check (target_sets between 1 and 10),
  rep_min integer not null check (rep_min between 1 and 300),
  rep_max integer not null check (rep_max between 1 and 300),
  rest_seconds integer not null default 90 check (rest_seconds between 0 and 600),
  count_unit text not null default 'reps' check (count_unit in ('reps', 'seconds')),
  cue_en text,
  cue_pt text,
  check (rep_max >= rep_min),
  unique (routine_id, sort_order)
);

create table if not exists family_private.workout_sessions (
  id uuid primary key default gen_random_uuid(),
  routine_id uuid references family_private.workout_routines (id) on delete set null,
  title text not null check (char_length(btrim(title)) between 1 and 120),
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  notes text check (notes is null or char_length(notes) <= 2000),
  status text not null default 'active' check (status in ('active', 'completed')),
  performed_on date not null,
  did_cardio boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists family_private.workout_session_exercises (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references family_private.workout_sessions (id) on delete cascade,
  exercise_id uuid not null references family_private.workout_exercises (id) on delete restrict,
  sort_order integer not null default 0 check (sort_order >= 0),
  notes text check (notes is null or char_length(notes) <= 2000),
  rest_seconds integer not null default 90 check (rest_seconds between 0 and 600),
  count_unit text not null default 'reps' check (count_unit in ('reps', 'seconds')),
  cue_en text,
  cue_pt text
);

create table if not exists family_private.workout_sets (
  id uuid primary key default gen_random_uuid(),
  session_exercise_id uuid not null references family_private.workout_session_exercises (id) on delete cascade,
  set_index integer not null default 0 check (set_index >= 0),
  weight_kg numeric(6,2) check (weight_kg is null or weight_kg between 0 and 500),
  reps integer check (reps is null or reps between 0 and 300),
  rpe numeric(3,1) check (rpe is null or rpe between 1 and 10),
  is_warmup boolean not null default false,
  is_done boolean not null default false,
  completed_at timestamptz,
  unique (session_exercise_id, set_index)
);

create table if not exists family_private.workout_abs_checks (
  id uuid primary key default gen_random_uuid(),
  checked_on date not null unique,
  done boolean not null default true,
  note text check (note is null or char_length(note) <= 500),
  updated_at timestamptz not null default now()
);

create index if not exists workout_exercises_muscle_idx
  on family_private.workout_exercises (muscle_group);
create index if not exists workout_routines_program_idx
  on family_private.workout_routines (program_id, day_index);
create index if not exists workout_routine_items_routine_idx
  on family_private.workout_routine_items (routine_id, sort_order);
create index if not exists workout_sessions_day_idx
  on family_private.workout_sessions (performed_on desc, started_at desc);
create index if not exists workout_sessions_active_idx
  on family_private.workout_sessions (started_at desc)
  where status = 'active';
create index if not exists workout_session_exercises_session_idx
  on family_private.workout_session_exercises (session_id, sort_order);
create index if not exists workout_sets_entry_idx
  on family_private.workout_sets (session_exercise_id, set_index);
create index if not exists workout_abs_checks_day_idx
  on family_private.workout_abs_checks (checked_on desc);

create or replace function family_private.workout_touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists workout_sessions_touch on family_private.workout_sessions;
create trigger workout_sessions_touch
  before update on family_private.workout_sessions
  for each row execute function family_private.workout_touch_updated_at();

drop trigger if exists workout_abs_checks_touch on family_private.workout_abs_checks;
create trigger workout_abs_checks_touch
  before insert or update on family_private.workout_abs_checks
  for each row execute function family_private.workout_touch_updated_at();

revoke all on function family_private.workout_touch_updated_at() from public, anon, authenticated;

do $$
declare t text;
begin
  foreach t in array array[
    'workout_programs', 'workout_exercises', 'workout_routines', 'workout_routine_items',
    'workout_sessions', 'workout_session_exercises', 'workout_sets', 'workout_abs_checks'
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

create or replace view family_api.workout_programs with (security_invoker = true) as
  select id, slug, name_en, name_pt, summary_en, summary_pt, days_per_week, cardio_en, cardio_pt, is_active, created_at
  from family_private.workout_programs;

create or replace view family_api.workout_exercises with (security_invoker = true) as
  select id, slug, name_en, name_pt, muscle_group, secondary_muscle, equipment, is_custom, is_archived, created_at
  from family_private.workout_exercises;

create or replace view family_api.workout_routines with (security_invoker = true) as
  select id, program_id, slug, kind, day_index, rotation_index, name_en, name_pt, notes_en, notes_pt, sort_order, is_archived, created_at
  from family_private.workout_routines;

create or replace view family_api.workout_routine_items with (security_invoker = true) as
  select id, routine_id, exercise_id, sort_order, target_sets, rep_min, rep_max, rest_seconds, count_unit, cue_en, cue_pt
  from family_private.workout_routine_items;

create or replace view family_api.workout_sessions with (security_invoker = true) as
  select id, routine_id, title, started_at, ended_at, notes, status, performed_on, did_cardio, created_at, updated_at
  from family_private.workout_sessions;

create or replace view family_api.workout_session_exercises with (security_invoker = true) as
  select id, session_id, exercise_id, sort_order, notes, rest_seconds, count_unit, cue_en, cue_pt
  from family_private.workout_session_exercises;

create or replace view family_api.workout_sets with (security_invoker = true) as
  select id, session_exercise_id, set_index, weight_kg, reps, rpe, is_warmup, is_done, completed_at
  from family_private.workout_sets;

create or replace view family_api.workout_abs_checks with (security_invoker = true) as
  select id, checked_on, done, note, updated_at
  from family_private.workout_abs_checks;

revoke all on
  family_api.workout_programs,
  family_api.workout_exercises,
  family_api.workout_routines,
  family_api.workout_routine_items,
  family_api.workout_sessions,
  family_api.workout_session_exercises,
  family_api.workout_sets,
  family_api.workout_abs_checks
from anon, public;

grant select on family_api.workout_programs to authenticated;
grant select, insert, update, delete on
  family_api.workout_exercises,
  family_api.workout_routines,
  family_api.workout_routine_items,
  family_api.workout_sessions,
  family_api.workout_session_exercises,
  family_api.workout_sets,
  family_api.workout_abs_checks
to authenticated;

insert into family_private.workout_programs
  (slug, name_en, name_pt, summary_en, summary_pt, days_per_week, cardio_en, cardio_pt, is_active)
values (
  'strength-6',
  'Six day strength',
  'Força em seis dias',
  'Six lifting days and one rest day for a full commercial gym with racks, plate-loaded and selectorized machines, cables, and dumbbells. The two pull days split back width and back thickness. Both leg days include a hinge or back extension for the lower back. A short core finisher rotates anti-rotation, obliques, and lower abs. On a fat-loss phase, keep loads you can repeat with clean form, stop 1 to 2 reps before failure on the big lifts, and add weight only when every working set reaches the top of the range.',
  'Seis dias de musculação e um dia de descanso para uma academia completa, com racks, máquinas, cabos e halteres. Os dois dias de puxar separam largura e espessura das costas. Os dois dias de pernas incluem um terra romeno ou hiperextensão para a lombar. O abdômen curto alterna antirrotação, oblíquos e abdômen inferior. Em uma fase de perda de gordura, mantenha cargas que você repete com boa forma, pare 1 a 2 repetições antes da falha nos levantamentos grandes, e aumente a carga só quando todas as séries úteis chegarem ao topo da faixa.',
  6,
  'Optional after lifting: 20 to 30 minutes of incline walking or a stair climber. Keep it easy enough to talk.',
  'Opcional depois dos pesos: 20 a 30 minutos de caminhada inclinada ou escada. Deixe fácil o bastante para conversar.',
  true
)
on conflict (slug) do nothing;

insert into family_private.workout_exercises
  (slug, name_en, name_pt, muscle_group, secondary_muscle, equipment, is_custom)
values
  ('barbell-bench-press', 'Barbell bench press', 'Supino reto com barra', 'chest', null::text, 'barbell', false),
  ('incline-barbell-press', 'Incline barbell press', 'Supino inclinado com barra', 'chest', null, 'barbell', false),
  ('dumbbell-bench-press', 'Dumbbell bench press', 'Supino reto com halteres', 'chest', null, 'dumbbell', false),
  ('incline-dumbbell-press', 'Incline dumbbell press', 'Supino inclinado com halteres', 'chest', null, 'dumbbell', false),
  ('decline-dumbbell-press', 'Decline dumbbell press', 'Supino declinado com halteres', 'chest', null, 'dumbbell', false),
  ('machine-chest-press', 'Machine chest press', 'Supino na máquina', 'chest', null, 'machine', false),
  ('incline-machine-press', 'Incline machine press', 'Supino inclinado na máquina', 'chest', null, 'machine', false),
  ('cable-fly', 'Cable fly', 'Crucifixo no cabo', 'chest', null, 'cable', false),
  ('pec-deck', 'Pec deck', 'Crucifixo na máquina', 'chest', null, 'machine', false),
  ('push-up', 'Push-up', 'Flexão', 'chest', null, 'bodyweight', false),
  ('dip', 'Dip', 'Paralelas', 'chest', null, 'bodyweight', false),
  ('machine-dip', 'Machine dip', 'Mergulho na máquina', 'chest', null, 'machine', false),
  ('pull-up', 'Pull-up', 'Barra fixa', 'upper_back', null, 'bodyweight', false),
  ('lat-pulldown', 'Lat pulldown', 'Puxada alta', 'upper_back', null, 'cable', false),
  ('neutral-lat-pulldown', 'Neutral-grip lat pulldown', 'Puxada alta neutra', 'upper_back', null, 'cable', false),
  ('straight-arm-pulldown', 'Straight-arm pulldown', 'Pulldown com braços estendidos', 'upper_back', null, 'cable', false),
  ('barbell-row', 'Barbell row', 'Remada curvada com barra', 'upper_back', null, 'barbell', false),
  ('chest-supported-row', 'Chest-supported dumbbell row', 'Remada com peito apoiado', 'upper_back', null, 'dumbbell', false),
  ('seated-cable-row', 'Seated cable row', 'Remada sentada', 'upper_back', null, 'cable', false),
  ('single-arm-cable-row', 'Single-arm cable row', 'Remada unilateral no cabo', 'upper_back', null, 'cable', false),
  ('machine-row', 'Machine row', 'Remada na máquina', 'upper_back', null, 'machine', false),
  ('dumbbell-pullover', 'Dumbbell pullover', 'Pullover com halter', 'upper_back', null, 'dumbbell', false),
  ('back-extension', 'Back extension', 'Hiperextensão lombar', 'lower_back', null, 'bodyweight', false),
  ('good-morning', 'Good morning', 'Good morning', 'lower_back', 'hamstrings', 'barbell', false),
  ('barbell-overhead-press', 'Barbell overhead press', 'Desenvolvimento com barra', 'shoulders', null, 'barbell', false),
  ('dumbbell-shoulder-press', 'Dumbbell shoulder press', 'Desenvolvimento com halteres', 'shoulders', null, 'dumbbell', false),
  ('machine-shoulder-press', 'Machine shoulder press', 'Desenvolvimento na máquina', 'shoulders', null, 'machine', false),
  ('lateral-raise', 'Dumbbell lateral raise', 'Elevação lateral com halteres', 'shoulders', null, 'dumbbell', false),
  ('cable-lateral-raise', 'Cable lateral raise', 'Elevação lateral no cabo', 'shoulders', null, 'cable', false),
  ('face-pull', 'Face pull', 'Face pull', 'shoulders', 'upper_back', 'cable', false),
  ('reverse-pec-deck', 'Reverse pec deck', 'Crucifixo inverso', 'shoulders', null, 'machine', false),
  ('rear-delt-row', 'Rear delt row', 'Remada para deltoide posterior', 'shoulders', null, 'dumbbell', false),
  ('arnold-press', 'Arnold press', 'Desenvolvimento Arnold', 'shoulders', null, 'dumbbell', false),
  ('ez-bar-curl', 'EZ-bar curl', 'Rosca direta na barra W', 'biceps', null, 'barbell', false),
  ('barbell-curl', 'Barbell curl', 'Rosca direta com barra', 'biceps', null, 'barbell', false),
  ('dumbbell-curl', 'Dumbbell curl', 'Rosca com halteres', 'biceps', null, 'dumbbell', false),
  ('incline-dumbbell-curl', 'Incline dumbbell curl', 'Rosca inclinada com halteres', 'biceps', null, 'dumbbell', false),
  ('hammer-curl', 'Hammer curl', 'Rosca martelo', 'biceps', null, 'dumbbell', false),
  ('cable-curl', 'Cable curl', 'Rosca no cabo', 'biceps', null, 'cable', false),
  ('triceps-pushdown', 'Triceps pushdown', 'Tríceps na polia', 'triceps', null, 'cable', false),
  ('overhead-cable-extension', 'Overhead cable extension', 'Tríceps no cabo acima da cabeça', 'triceps', null, 'cable', false),
  ('rope-overhead-extension', 'Rope overhead extension', 'Tríceps corda acima da cabeça', 'triceps', null, 'cable', false),
  ('skull-crusher', 'EZ-bar skull crusher', 'Tríceps testa', 'triceps', null, 'barbell', false),
  ('overhead-dumbbell-extension', 'Overhead dumbbell extension', 'Tríceps francês com halter', 'triceps', null, 'dumbbell', false),
  ('machine-pushdown', 'Machine triceps extension', 'Tríceps na máquina', 'triceps', null, 'machine', false),
  ('back-squat', 'Barbell back squat', 'Agachamento livre', 'quads', null, 'barbell', false),
  ('front-squat', 'Front squat', 'Agachamento frontal', 'quads', null, 'barbell', false),
  ('goblet-squat', 'Goblet squat', 'Agachamento goblet', 'quads', null, 'dumbbell', false),
  ('leg-press', 'Leg press', 'Leg press', 'quads', null, 'machine', false),
  ('hack-squat', 'Hack squat', 'Agachamento no hack', 'quads', null, 'machine', false),
  ('bulgarian-split-squat', 'Bulgarian split squat', 'Agachamento búlgaro', 'quads', 'glutes', 'dumbbell', false),
  ('walking-lunge', 'Walking lunge', 'Avanço caminhando', 'quads', 'glutes', 'dumbbell', false),
  ('leg-extension', 'Leg extension', 'Cadeira extensora', 'quads', null, 'machine', false),
  ('romanian-deadlift', 'Romanian deadlift', 'Levantamento terra romeno', 'hamstrings', 'lower_back', 'barbell', false),
  ('dumbbell-rdl', 'Dumbbell Romanian deadlift', 'Romeno com halteres', 'hamstrings', 'lower_back', 'dumbbell', false),
  ('lying-leg-curl', 'Lying leg curl', 'Mesa flexora', 'hamstrings', null, 'machine', false),
  ('seated-leg-curl', 'Seated leg curl', 'Cadeira flexora', 'hamstrings', null, 'machine', false),
  ('trap-bar-deadlift', 'Trap-bar deadlift', 'Terra com barra hexagonal', 'hamstrings', 'lower_back', 'barbell', false),
  ('conventional-deadlift', 'Conventional deadlift', 'Levantamento terra', 'hamstrings', 'lower_back', 'barbell', false),
  ('hip-thrust', 'Barbell hip thrust', 'Elevação pélvica com barra', 'glutes', 'hamstrings', 'barbell', false),
  ('machine-hip-thrust', 'Machine hip thrust', 'Elevação pélvica na máquina', 'glutes', 'hamstrings', 'machine', false),
  ('glute-bridge', 'Glute bridge', 'Ponte de glúteos', 'glutes', null, 'bodyweight', false),
  ('cable-pull-through', 'Cable pull-through', 'Pull-through no cabo', 'glutes', 'hamstrings', 'cable', false),
  ('standing-calf-raise', 'Standing calf raise', 'Panturrilha em pé', 'calves', null, 'machine', false),
  ('seated-calf-raise', 'Seated calf raise', 'Panturrilha sentada', 'calves', null, 'machine', false),
  ('leg-press-calf-raise', 'Leg press calf raise', 'Panturrilha no leg press', 'calves', null, 'machine', false),
  ('pallof-press', 'Pallof press', 'Pallof press', 'core', null, 'cable', false),
  ('dead-bug', 'Dead bug', 'Dead bug', 'core', null, 'bodyweight', false),
  ('plank', 'Plank', 'Prancha', 'core', null, 'bodyweight', false),
  ('side-plank', 'Side plank', 'Prancha lateral', 'core', null, 'bodyweight', false),
  ('cable-woodchop', 'Cable woodchop', 'Woodchop no cabo', 'core', null, 'cable', false),
  ('bicycle-crunch', 'Bicycle crunch', 'Abdominal bicicleta', 'core', null, 'bodyweight', false),
  ('hanging-knee-raise', 'Hanging knee raise', 'Elevação de joelhos na barra', 'core', null, 'bodyweight', false),
  ('reverse-crunch', 'Reverse crunch', 'Abdominal infra', 'core', null, 'bodyweight', false),
  ('cable-crunch', 'Cable crunch', 'Abdominal no cabo', 'core', null, 'cable', false),
  ('ab-wheel', 'Ab wheel', 'Roda abdominal', 'core', null, 'other', false),
  ('incline-walk', 'Incline walk', 'Caminhada inclinada', 'cardio', null, 'machine', false),
  ('stair-climber', 'Stair climber', 'Escada', 'cardio', null, 'machine', false)
on conflict (slug) do nothing;

insert into family_private.workout_routines
  (program_id, slug, kind, day_index, rotation_index, name_en, name_pt, notes_en, notes_pt, sort_order)
select p.id, v.slug, v.kind, v.day_index, v.rotation_index, v.name_en, v.name_pt, v.notes_en, v.notes_pt, v.sort_order
from family_private.workout_programs p
join (
  values
    ('push-a'::text, 'plan'::text, 0::int, null::int, 'Push A'::text, 'Empurrar A'::text, 'Chest first, then shoulders and triceps.'::text, 'Peito primeiro, depois ombros e tríceps.'::text, 0::int),
    ('pull-a', 'plan', 1, null, 'Pull A, back width', 'Puxar A, largura', 'Back width. Pull-ups lead, then a wide row and straight-arm work. Use a lat pulldown if you need a swap.', 'Largura das costas. Barra fixa primeiro, depois uma remada aberta e pulldown com braços estendidos. Use a puxada alta se precisar trocar.', 1),
    ('legs-a', 'plan', 2, null, 'Legs A', 'Pernas A', 'Squat first. The Romanian deadlift and back extension cover the lower back.', 'Agachamento primeiro. O romeno e a hiperextensão cobrem a lombar.', 2),
    ('push-b', 'plan', 3, null, 'Push B', 'Empurrar B', 'Shoulders first, then an incline press.', 'Ombros primeiro, depois o supino inclinado.', 3),
    ('pull-b', 'plan', 4, null, 'Pull B, back thickness', 'Puxar B, espessura', 'Back thickness. A heavy row leads, then a pulldown and a seated row.', 'Espessura das costas. Uma remada pesada primeiro, depois puxada e remada sentada.', 4),
    ('legs-b', 'plan', 5, null, 'Legs B', 'Pernas B', 'Hinge first. Back extensions again, then hips and leg curls. A conventional deadlift can replace the trap bar.', 'Dobradiça primeiro. Hiperextensão de novo, depois quadril e flexora. O terra convencional pode substituir a barra hexagonal.', 5),
    ('core-anti', 'finisher', null, 0, 'Anti-rotation', 'Antirrotação', '10 to 15 minutes. Rest about 45 seconds. Do this on lifting days and on the rest day.', '10 a 15 minutos. Descanse cerca de 45 segundos. Faça nos dias de treino e no dia de descanso.', 10),
    ('core-obliques', 'finisher', null, 1, 'Obliques', 'Oblíquos', '10 to 15 minutes. Rest about 45 seconds. Sides and waist.', '10 a 15 minutos. Descanse cerca de 45 segundos. Oblíquos e cintura.', 11),
    ('core-lower', 'finisher', null, 2, 'Lower abs', 'Abdômen inferior', '10 to 15 minutes. Rest about 45 seconds. Lower abs.', '10 a 15 minutos. Descanse cerca de 45 segundos. Abdômen inferior.', 12)
) as v(slug, kind, day_index, rotation_index, name_en, name_pt, notes_en, notes_pt, sort_order) on true
where p.slug = 'strength-6'
  and not exists (
    select 1 from family_private.workout_routines r where r.slug = v.slug
  );

insert into family_private.workout_routine_items
  (routine_id, exercise_id, sort_order, target_sets, rep_min, rep_max, rest_seconds, count_unit, cue_en, cue_pt)
select r.id, e.id, v.sort_order, v.target_sets, v.rep_min, v.rep_max, v.rest_seconds, v.count_unit, nullif(v.cue_en, ''), nullif(v.cue_pt, '')
from (
  values
    ('push-a'::text, 'barbell-bench-press'::text, 0::int, 4::int, 5::int, 8::int, 180::int, 'reps'::text, ''::text, ''::text),
    ('push-a', 'incline-dumbbell-press', 1, 3, 8, 12, 120, 'reps', '', ''),
    ('push-a', 'dumbbell-shoulder-press', 2, 3, 6, 10, 120, 'reps', '', ''),
    ('push-a', 'cable-fly', 3, 3, 10, 15, 75, 'reps', '', ''),
    ('push-a', 'cable-lateral-raise', 4, 3, 12, 15, 60, 'reps', '', ''),
    ('push-a', 'triceps-pushdown', 5, 3, 10, 15, 75, 'reps', '', ''),
    ('push-a', 'overhead-cable-extension', 6, 2, 12, 15, 60, 'reps', '', ''),
    ('pull-a', 'pull-up', 0, 4, 6, 10, 150, 'reps', 'Add load if bodyweight reps pass 10. Lat pulldown is the swap.', 'Se passar de 10 repetições com o peso do corpo, ponha carga. A puxada alta é a troca.'),
    ('pull-a', 'chest-supported-row', 1, 3, 8, 12, 120, 'reps', '', ''),
    ('pull-a', 'straight-arm-pulldown', 2, 3, 10, 15, 75, 'reps', '', ''),
    ('pull-a', 'single-arm-cable-row', 3, 3, 8, 12, 90, 'reps', 'Each side.', 'Cada lado.'),
    ('pull-a', 'face-pull', 4, 3, 12, 15, 60, 'reps', '', ''),
    ('pull-a', 'ez-bar-curl', 5, 3, 8, 12, 75, 'reps', '', ''),
    ('pull-a', 'incline-dumbbell-curl', 6, 2, 10, 15, 60, 'reps', '', ''),
    ('legs-a', 'back-squat', 0, 4, 5, 8, 180, 'reps', '', ''),
    ('legs-a', 'romanian-deadlift', 1, 3, 6, 10, 150, 'reps', '', ''),
    ('legs-a', 'leg-press', 2, 3, 8, 12, 120, 'reps', '', ''),
    ('legs-a', 'bulgarian-split-squat', 3, 3, 8, 12, 90, 'reps', 'Each leg.', 'Cada perna.'),
    ('legs-a', 'seated-leg-curl', 4, 3, 10, 15, 75, 'reps', '', ''),
    ('legs-a', 'standing-calf-raise', 5, 4, 8, 12, 60, 'reps', '', ''),
    ('legs-a', 'back-extension', 6, 3, 10, 15, 75, 'reps', '', ''),
    ('push-b', 'barbell-overhead-press', 0, 4, 5, 8, 180, 'reps', '', ''),
    ('push-b', 'incline-machine-press', 1, 3, 6, 10, 150, 'reps', '', ''),
    ('push-b', 'dumbbell-bench-press', 2, 3, 8, 12, 120, 'reps', '', ''),
    ('push-b', 'cable-lateral-raise', 3, 3, 12, 20, 60, 'reps', '', ''),
    ('push-b', 'pec-deck', 4, 3, 10, 15, 75, 'reps', '', ''),
    ('push-b', 'machine-dip', 5, 3, 6, 12, 120, 'reps', '', ''),
    ('push-b', 'rope-overhead-extension', 6, 2, 12, 15, 60, 'reps', '', ''),
    ('pull-b', 'barbell-row', 0, 4, 5, 8, 180, 'reps', '', ''),
    ('pull-b', 'neutral-lat-pulldown', 1, 3, 8, 12, 120, 'reps', '', ''),
    ('pull-b', 'seated-cable-row', 2, 3, 8, 12, 120, 'reps', '', ''),
    ('pull-b', 'reverse-pec-deck', 3, 3, 12, 15, 75, 'reps', '', ''),
    ('pull-b', 'straight-arm-pulldown', 4, 2, 10, 15, 75, 'reps', '', ''),
    ('pull-b', 'hammer-curl', 5, 3, 8, 12, 75, 'reps', '', ''),
    ('pull-b', 'face-pull', 6, 2, 15, 20, 60, 'reps', '', ''),
    ('legs-b', 'trap-bar-deadlift', 0, 4, 4, 6, 180, 'reps', 'Conventional deadlift is the swap.', 'O terra convencional é a troca.'),
    ('legs-b', 'bulgarian-split-squat', 1, 3, 8, 12, 120, 'reps', 'Each leg.', 'Cada perna.'),
    ('legs-b', 'hack-squat', 2, 3, 8, 12, 120, 'reps', '', ''),
    ('legs-b', 'back-extension', 3, 3, 8, 12, 90, 'reps', 'Hold a plate when the reps are easy.', 'Segure uma anilha quando as repetições ficarem fáceis.'),
    ('legs-b', 'lying-leg-curl', 4, 3, 10, 15, 75, 'reps', '', ''),
    ('legs-b', 'machine-hip-thrust', 5, 3, 8, 12, 90, 'reps', '', ''),
    ('legs-b', 'seated-calf-raise', 6, 4, 10, 15, 60, 'reps', '', ''),
    ('core-anti', 'pallof-press', 0, 3, 10, 12, 45, 'reps', 'Each side.', 'Cada lado.'),
    ('core-anti', 'dead-bug', 1, 3, 8, 10, 45, 'reps', 'Each side.', 'Cada lado.'),
    ('core-anti', 'plank', 2, 3, 30, 45, 45, 'seconds', 'Log the hold in seconds.', 'Anote a pausa em segundos.'),
    ('core-obliques', 'cable-woodchop', 0, 3, 10, 12, 45, 'reps', 'Each side.', 'Cada lado.'),
    ('core-obliques', 'side-plank', 1, 3, 20, 40, 45, 'seconds', 'Each side. Log the hold in seconds.', 'Cada lado. Anote a pausa em segundos.'),
    ('core-obliques', 'bicycle-crunch', 2, 3, 12, 15, 45, 'reps', 'Each side.', 'Cada lado.'),
    ('core-lower', 'hanging-knee-raise', 0, 3, 8, 12, 45, 'reps', '', ''),
    ('core-lower', 'reverse-crunch', 1, 3, 10, 15, 45, 'reps', '', ''),
    ('core-lower', 'dead-bug', 2, 3, 8, 10, 45, 'reps', 'Each side.', 'Cada lado.')
) as v(routine_slug, exercise_slug, sort_order, target_sets, rep_min, rep_max, rest_seconds, count_unit, cue_en, cue_pt)
join family_private.workout_routines r on r.slug = v.routine_slug
join family_private.workout_exercises e on e.slug = v.exercise_slug
where not exists (
  select 1
  from family_private.workout_routine_items i
  where i.routine_id = r.id and i.sort_order = v.sort_order
);

notify pgrst, 'reload schema';
