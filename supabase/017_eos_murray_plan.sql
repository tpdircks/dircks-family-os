-- EOS Fitness Murray plan update. Apply once in the Supabase SQL editor
-- after 016_workouts.sql. Safe to run again.
--
-- Updates the seeded 6 day plan and adds machine exercises for that gym.
-- Does not delete workouts, sets, or exercise rows, so logged sessions stay.

insert into family_private.workout_exercises
  (slug, name_en, name_pt, muscle_group, secondary_muscle, equipment, is_custom)
values
  ('smith-machine-squat', 'Smith machine squat', 'Agachamento no Smith', 'quads', 'glutes', 'machine', false),
  ('leg-press-45', '45-degree leg press', 'Leg press a 45 graus', 'quads', 'glutes', 'machine', false),
  ('booty-builder-hip-thrust', 'Booty Builder hip thrust', 'Elevação pélvica no Booty Builder', 'glutes', 'hamstrings', 'machine', false),
  ('hammer-chest-supported-row', 'Hammer Strength chest-supported row', 'Remada Hammer Strength com peito apoiado', 'upper_back', null, 'machine', false),
  ('hammer-shoulder-press', 'Hammer Strength shoulder press', 'Desenvolvimento Hammer Strength', 'shoulders', 'triceps', 'machine', false),
  ('assisted-pull-up', 'Assisted pull-up', 'Barra fixa assistida', 'upper_back', 'biceps', 'machine', false),
  ('assisted-dip', 'Assisted dip', 'Paralelas assistidas', 'chest', 'triceps', 'machine', false)
on conflict (slug) do update set
  name_en = excluded.name_en,
  name_pt = excluded.name_pt,
  muscle_group = excluded.muscle_group,
  secondary_muscle = excluded.secondary_muscle,
  equipment = excluded.equipment,
  is_archived = false;

update family_private.workout_exercises
set name_en = '45-degree back extension',
    name_pt = 'Hiperextensão a 45 graus'
where slug = 'back-extension';

update family_private.workout_exercises
set name_en = 'Selectorized leg press',
    name_pt = 'Leg press com seletor'
where slug = 'leg-press';

-- Point plan rows at the Murray machines. A second run finds nothing to swap.
update family_private.workout_routine_items as item
set exercise_id = replacement.id
from family_private.workout_routines as routine,
     family_private.workout_exercises as current_exercise,
     family_private.workout_exercises as replacement,
     (values
       ('legs-a', 'back-squat', 'smith-machine-squat'),
       ('legs-b', 'hack-squat', 'leg-press-45'),
       ('legs-b', 'machine-hip-thrust', 'booty-builder-hip-thrust'),
       ('pull-a', 'pull-up', 'assisted-pull-up'),
       ('pull-a', 'chest-supported-row', 'hammer-chest-supported-row'),
       ('push-a', 'dumbbell-shoulder-press', 'hammer-shoulder-press'),
       ('push-b', 'machine-dip', 'assisted-dip')
     ) as swap(routine_slug, from_slug, to_slug)
where item.routine_id = routine.id
  and item.exercise_id = current_exercise.id
  and routine.slug = swap.routine_slug
  and current_exercise.slug = swap.from_slug
  and replacement.slug = swap.to_slug;

update family_private.workout_routine_items as item
set cue_en = note.cue_en,
    cue_pt = note.cue_pt
from family_private.workout_routines as routine,
     family_private.workout_exercises as exercise,
     (values
       ('legs-a'::text, 'smith-machine-squat'::text,
         'Feet a little forward so the knees track over the toes. This is a Smith machine squat, not a free barbell squat.'::text,
         'Pés um pouco à frente para os joelhos acompanharem os pés. É agachamento no Smith, não agachamento livre com barra.'::text),
       ('legs-a', 'leg-press',
         'Selectorized leg press. The seated leg press is the swap. The 45-degree plate-loaded press is on the other leg day.',
         'Leg press com seletor. O leg press sentado é a troca. O leg press a 45 graus com anilhas fica no outro dia de pernas.'),
       ('legs-a', 'seated-leg-curl',
         'Not confirmed on this gym floor. If it is missing, use the lying leg curl or add a set of Romanian deadlifts.',
         'Não confirmado nesta academia. Se não houver, use a mesa flexora ou some uma série de romeno.'),
       ('legs-a', 'standing-calf-raise',
         'Not confirmed on this gym floor. If it is missing, press through the toes on the leg press.',
         'Não confirmado nesta academia. Se não houver, faça a panturrilha no leg press.'),
       ('legs-a', 'back-extension',
         '45-degree back extension.',
         'Hiperextensão a 45 graus.'),
       ('legs-b', 'trap-bar-deadlift',
         'Conventional deadlift on the platform is the swap if the trap bar is not out.',
         'O terra convencional na plataforma é a troca se a barra hexagonal não estiver disponível.'),
       ('legs-b', 'leg-press-45',
         'Plate-loaded 45-degree leg press. There are several of these. This is not a free squat.',
         'Leg press a 45 graus com anilhas. Há várias máquinas dessas. Não é um agachamento livre.'),
       ('legs-b', 'back-extension',
         '45-degree back extension. Hold a plate when the reps are easy.',
         'Hiperextensão a 45 graus. Segure uma anilha quando as repetições ficarem fáceis.'),
       ('legs-b', 'lying-leg-curl',
         'Not confirmed on this gym floor. If it is missing, use the seated leg curl or add a set of Romanian deadlifts.',
         'Não confirmado nesta academia. Se não houver, use a cadeira flexora ou some uma série de romeno.'),
       ('legs-b', 'booty-builder-hip-thrust',
         'Use the Booty Builder hip thrust machine.',
         'Use a máquina Booty Builder de elevação pélvica.'),
       ('legs-b', 'seated-calf-raise',
         'Not confirmed on this gym floor. If it is missing, do calf presses on the leg press.',
         'Não confirmado nesta academia. Se não houver, faça a panturrilha no leg press.'),
       ('pull-a', 'assisted-pull-up',
         'Use the assisted pull-up and dip tower. Lat pulldown is the swap.',
         'Use a torre assistida de barra fixa e paralelas. A puxada alta é a troca.'),
       ('pull-a', 'hammer-chest-supported-row',
         'Plate-loaded chest-supported row.',
         'Remada com anilhas e peito apoiado.'),
       ('pull-a', 'single-arm-cable-row',
         'Each side.',
         'Cada lado.'),
       ('pull-b', 'barbell-row',
         'The Matrix platform row is the supported option if you do not want a free bar.',
         'A remada na plataforma Matrix é a opção apoiada se você não quiser a barra livre.'),
       ('pull-b', 'reverse-pec-deck',
         'Not confirmed on this gym floor. If it is missing, use a face pull or a rear-delt row.',
         'Não confirmado nesta academia. Se não houver, use o face pull ou a remada para o deltoide posterior.'),
       ('push-a', 'hammer-shoulder-press',
         'Iso-lateral seated shoulder press. Each arm moves on its own.',
         'Desenvolvimento sentado iso-lateral. Cada braço se move sozinho.'),
       ('push-b', 'pec-deck',
         'Not confirmed on this gym floor. If it is missing, use a cable fly.',
         'Não confirmado nesta academia. Se não houver, use o crucifixo no cabo.'),
       ('push-b', 'assisted-dip',
         'Use the assisted pull-up and dip tower.',
         'Use a torre assistida de barra fixa e paralelas.'),
       ('legs-a', 'bulgarian-split-squat',
         'Each leg. Dumbbells, not a free barbell squat.',
         'Cada perna. Halteres, não agachamento livre com barra.'),
       ('legs-b', 'bulgarian-split-squat',
         'Each leg. Dumbbells, not a free barbell squat.',
         'Cada perna. Halteres, não agachamento livre com barra.')
     ) as note(routine_slug, exercise_slug, cue_en, cue_pt)
where item.routine_id = routine.id
  and item.exercise_id = exercise.id
  and routine.slug = note.routine_slug
  and exercise.slug = note.exercise_slug;

update family_private.workout_routines as routine
set notes_en = note.notes_en,
    notes_pt = note.notes_pt
from (values
  ('push-a'::text,
    'Chest first. Shoulders are the Hammer Strength iso-lateral press.'::text,
    'Peito primeiro. Ombros no desenvolvimento iso-lateral Hammer Strength.'::text),
  ('pull-a',
    'Back width. Assisted pull-ups lead, then the plate-loaded chest-supported row.',
    'Largura das costas. Barra fixa assistida primeiro, depois a remada apoiada com anilhas.'),
  ('legs-a',
    'Smith squat first. The Romanian deadlift and the 45-degree back extension cover the lower back.',
    'Agachamento no Smith primeiro. O romeno e a hiperextensão a 45 graus cobrem a lombar.'),
  ('push-b',
    'Shoulders first, then an incline press. Dips are on the assisted tower.',
    'Ombros primeiro, depois o supino inclinado. Paralelas na torre assistida.'),
  ('pull-b',
    'Back thickness. A heavy row leads, then a pulldown and a seated row.',
    'Espessura das costas. Uma remada pesada primeiro, depois puxada e remada sentada.'),
  ('legs-b',
    'Deadlift first. The 45-degree leg press and the Booty Builder follow. Back extensions are 45 degrees.',
    'Terra primeiro. Depois o leg press a 45 graus e o Booty Builder. A hiperextensão é a 45 graus.')
) as note(slug, notes_en, notes_pt)
where routine.slug = note.slug;

update family_private.workout_programs
set summary_en = 'Built for EOS Fitness Murray. Six lifting days and one rest day. No free barbell squats: the main squat is on the Smith machine, and the other leg work is the leg press, deadlifts, the Booty Builder, and 45-degree back extensions. Pull-ups and dips use the assisted tower. The two pull days split back width and back thickness, with a plate-loaded chest-supported row. On a fat-loss phase, keep loads you can repeat with clean form, stop 1 to 2 reps before failure on the big lifts, and add weight only when every working set reaches the top of the range.',
    summary_pt = 'Feito para a EOS Fitness Murray. Seis dias de musculação e um dia de descanso. Sem agachamento livre com barra: o agachamento principal é no Smith, e o resto das pernas é leg press, terra, Booty Builder e hiperextensão a 45 graus. Barra fixa e paralelas usam a torre assistida. Os dois dias de puxar separam largura e espessura, com remada apoiada no peito. Em uma fase de perda de gordura, mantenha cargas que você repete com boa forma, pare 1 a 2 repetições antes da falha nos levantamentos grandes, e aumente a carga só quando todas as séries úteis chegarem ao topo da faixa.'
where slug = 'strength-6';

-- Hide free barbell squats and the unconfirmed hack squat from the picker.
-- Rows stay so any workout already logged against them still opens.
update family_private.workout_exercises
set is_archived = true
where slug in ('back-squat', 'front-squat', 'goblet-squat', 'hack-squat');

notify pgrst, 'reload schema';
