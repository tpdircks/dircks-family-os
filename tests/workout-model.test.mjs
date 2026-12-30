import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { existsSync, readFileSync, statSync } from 'node:fs';

const model = createRequire(import.meta.url)('../workout-model.js');

/* Invented gym numbers only. Nothing here is a real log or body weight. */

function ids() {
  let n = 0;
  return () => `00000000-0000-4000-8000-${String(++n).padStart(12, '0')}`;
}

function demoBundle() {
  return model.prepareBundle({
    programs: [{
      id: 'prog',
      slug: 'strength-6',
      name_en: 'Six day strength',
      name_pt: 'Força em seis dias',
      days_per_week: '6',
      is_active: true,
      cardio_en: 'Optional easy cardio.',
      cardio_pt: 'Cardio leve opcional.'
    }],
    exercises: [
      { id: 'bench', slug: 'barbell-bench-press', name_en: 'Barbell bench press', name_pt: 'Supino reto com barra', muscle_group: 'chest', equipment: 'barbell', is_custom: false },
      { id: 'row', slug: 'barbell-row', name_en: 'Barbell row', name_pt: 'Remada curvada com barra', muscle_group: 'upper_back', equipment: 'barbell' },
      { id: 'rdl', slug: 'romanian-deadlift', name_en: 'Romanian deadlift', name_pt: 'Levantamento terra romeno', muscle_group: 'hamstrings', secondary_muscle: 'lower_back', equipment: 'barbell' },
      { id: 'pullup', slug: 'pull-up', name_en: 'Pull-up', name_pt: 'Barra fixa', muscle_group: 'upper_back', equipment: 'bodyweight' },
      { id: 'plank', slug: 'plank', name_en: 'Plank', name_pt: 'Prancha', muscle_group: 'core', equipment: 'bodyweight' }
    ],
    routines: [
      { id: 'push', program_id: 'prog', slug: 'push-a', kind: 'plan', day_index: 0, name_en: 'Push A', name_pt: 'Empurrar A', sort_order: 0 },
      { id: 'pull', program_id: 'prog', slug: 'pull-a', kind: 'plan', day_index: 1, name_en: 'Pull A', name_pt: 'Puxar A', sort_order: 1 },
      { id: 'anti', program_id: 'prog', slug: 'core-anti', kind: 'finisher', rotation_index: 0, name_en: 'Anti-rotation', name_pt: 'Antirrotação', sort_order: 0 },
      { id: 'obl', program_id: 'prog', slug: 'core-obliques', kind: 'finisher', rotation_index: 1, name_en: 'Obliques', name_pt: 'Oblíquos', sort_order: 1 },
      { id: 'low', program_id: 'prog', slug: 'core-lower', kind: 'finisher', rotation_index: 2, name_en: 'Lower abs', name_pt: 'Abdômen inferior', sort_order: 2 }
    ],
    routineItems: [
      { id: 'ri1', routine_id: 'push', exercise_id: 'bench', sort_order: 0, target_sets: 4, rep_min: 5, rep_max: 8, rest_seconds: 180, count_unit: 'reps' },
      { id: 'ri2', routine_id: 'anti', exercise_id: 'plank', sort_order: 0, target_sets: 3, rep_min: 30, rep_max: 45, rest_seconds: 45, count_unit: 'seconds', cue_en: 'Log the hold in seconds.', cue_pt: 'Anote a pausa em segundos.' }
    ],
    sessions: [],
    sessionExercises: [],
    sets: [],
    absChecks: [],
    weighins: [
      { id: 'w1', measured_on: '2026-12-08', time_of_day: 'morning', weight_kg: '80.0', created_at: '2026-12-08T15:00:00Z' },
      { id: 'w2', measured_on: '2026-12-15', time_of_day: 'morning', weight_kg: 79.2, created_at: '2026-12-15T15:00:00Z' }
    ]
  });
}

test('converts pounds to stored kilograms and back to a gym plate', () => {
  const kg = model.weightToKg('135', 'en');
  assert.equal(kg, 61.23);
  assert.equal(model.formatWeight(kg, 'en'), '135 lb');
  assert.equal(model.formatWeight(100, 'pt'), '100 kg');
  assert.equal(model.formatWeight(kg, 'pt'), '61.2 kg');
});

test('double progression adds weight only after every peak set hits the top', () => {
  const hit = model.suggestNext({
    lastSets: [
      { is_done: true, is_warmup: false, weight_kg: model.weightToKg(135, 'en'), reps: 8 },
      { is_done: true, is_warmup: false, weight_kg: model.weightToKg(135, 'en'), reps: 8 },
      { is_done: true, is_warmup: true, weight_kg: model.weightToKg(95, 'en'), reps: 10 }
    ],
    repMin: 5,
    repMax: 8,
    equipment: 'barbell',
    lang: 'en'
  });
  assert.equal(hit.reason, 'add_weight');
  assert.equal(model.formatWeight(hit.weightKg, 'en'), '140 lb');
  assert.equal(hit.reps, 5);

  const short = model.suggestNext({
    lastSets: [
      { is_done: true, is_warmup: false, weight_kg: 100, reps: 8 },
      { is_done: true, is_warmup: false, weight_kg: 100, reps: 7 },
      { is_done: true, is_warmup: false, weight_kg: 90, reps: 8 }
    ],
    repMin: 5,
    repMax: 8,
    equipment: 'barbell',
    lang: 'pt'
  });
  assert.equal(short.reason, 'add_rep');
  assert.equal(short.weightKg, 100);
  assert.equal(short.reps, 8);

  const kilos = model.suggestNext({
    lastSets: [
      { is_done: true, is_warmup: false, weight_kg: 20, reps: 12 },
      { is_done: true, is_warmup: false, weight_kg: 20, reps: 12 }
    ],
    repMin: 8,
    repMax: 12,
    equipment: 'dumbbell',
    lang: 'pt'
  });
  assert.equal(kilos.weightKg, 22);
  assert.equal(kilos.reps, 8);

  const first = model.suggestNext({ lastSets: [], repMin: 6, repMax: 10, equipment: 'cable', lang: 'en' });
  assert.equal(first.reason, 'first');
  assert.equal(first.weightKg, null);
  assert.equal(first.reps, 6);
});

test('bodyweight progression asks for load instead of a fake plate jump', () => {
  const suggestion = model.suggestNext({
    lastSets: [
      { is_done: true, is_warmup: false, weight_kg: null, reps: 10 },
      { is_done: true, is_warmup: false, weight_kg: 0, reps: 10 }
    ],
    repMin: 6,
    repMax: 10,
    equipment: 'bodyweight',
    lang: 'en'
  });
  assert.equal(suggestion.reason, 'add_load');
  assert.equal(suggestion.reps, 6);
  assert.match(model.suggestionLine(suggestion, 'en', 'reps'), /Add a little load/);
  assert.equal(model.copyHasDash(model.suggestionLine(suggestion, 'pt', 'reps')), false);
});

test('smart next-set targets cover weighted, assisted, bodyweight, timed, and empty history', () => {
  const bench = { slug: 'barbell-bench-press', equipment: 'barbell', tracking_type: 'weighted_reps' };
  const assist = { slug: 'assisted-pull-up', equipment: 'machine', tracking_type: 'assisted_reps' };
  const push = { slug: 'push-up', equipment: 'bodyweight', tracking_type: 'bodyweight_reps' };
  const plank = { slug: 'plank', equipment: 'bodyweight', tracking_type: 'timed_hold' };
  const walk = { slug: 'incline-walk', equipment: 'machine', tracking_type: 'cardio_incline' };
  const lb135 = model.weightToKg(135, 'en');
  const lb100 = model.weightToKg(100, 'en');

  const empty = model.nextSetTarget({
    lastSets: [],
    todaySets: [],
    setIndex: 0,
    repMin: 8,
    repMax: 12,
    equipment: 'barbell',
    lang: 'en',
    exercise: bench
  });
  assert.equal(empty.reason, 'first');
  assert.equal(empty.weightKg, null);
  assert.equal(empty.label, '8-12 reps');
  assert.equal(empty.badge, 'Range');
  assert.equal(empty.fields.weight, '');
  assert.equal(model.copyHasDash(empty.label), false);
  assert.equal(model.copyHasDash(empty.badge), false);

  const emptyPt = model.nextSetTarget({
    lastSets: [],
    todaySets: [],
    setIndex: 0,
    repMin: 8,
    repMax: 12,
    equipment: 'cable',
    lang: 'pt',
    exercise: bench
  });
  assert.equal(emptyPt.badge, 'Faixa');
  assert.equal(emptyPt.weightKg, null);
  assert.equal(model.copyHasDash(emptyPt.badge), false);

  const set1Top = model.nextSetTarget({
    lastSets: [
      { is_done: true, is_warmup: false, set_index: 0, weight_kg: lb135, reps: 12 },
      { is_done: true, is_warmup: false, set_index: 1, weight_kg: lb135, reps: 12 }
    ],
    todaySets: [],
    setIndex: 0,
    repMin: 8,
    repMax: 12,
    equipment: 'barbell',
    lang: 'en',
    exercise: bench
  });
  assert.equal(set1Top.reason, 'add_weight');
  assert.equal(model.formatWeight(set1Top.weightKg, 'en'), '140 lb');
  assert.equal(set1Top.reps, 8);
  assert.equal(set1Top.badge, '+5 lb');

  const set1TopPt = model.nextSetTarget({
    lastSets: [
      { is_done: true, is_warmup: false, set_index: 0, weight_kg: 60, reps: 12 },
      { is_done: true, is_warmup: false, set_index: 1, weight_kg: 60, reps: 12 }
    ],
    todaySets: [],
    setIndex: 0,
    repMin: 8,
    repMax: 12,
    equipment: 'barbell',
    lang: 'pt',
    exercise: bench
  });
  assert.equal(set1TopPt.weightKg, 62.5);
  assert.equal(model.formatWeight(set1TopPt.weightKg, 'pt'), '62.5 kg');
  assert.equal(set1TopPt.badge, '+2.5 kg');

  const set1Short = model.nextSetTarget({
    lastSets: [
      { is_done: true, is_warmup: false, set_index: 0, weight_kg: lb135, reps: 6 },
      { is_done: true, is_warmup: false, set_index: 1, weight_kg: lb135, reps: 8 }
    ],
    todaySets: [],
    setIndex: 0,
    repMin: 8,
    repMax: 12,
    equipment: 'barbell',
    lang: 'en',
    exercise: bench
  });
  assert.equal(set1Short.reason, 'step_down');
  assert.equal(model.formatWeight(set1Short.weightKg, 'en'), '130 lb');
  assert.equal(set1Short.reps, 8);

  const set1Push = model.nextSetTarget({
    lastSets: [
      { is_done: true, is_warmup: false, set_index: 0, weight_kg: lb135, reps: 10 },
      { is_done: true, is_warmup: false, set_index: 1, weight_kg: lb135, reps: 9 }
    ],
    todaySets: [],
    setIndex: 0,
    repMin: 8,
    repMax: 12,
    equipment: 'barbell',
    lang: 'en',
    exercise: bench
  });
  assert.equal(set1Push.reason, 'add_rep');
  assert.equal(model.formatWeight(set1Push.weightKg, 'en'), '135 lb');
  assert.equal(set1Push.reps, 11);
  assert.equal(set1Push.badge, 'Last time');

  const liveBeat = model.nextSetTarget({
    lastSets: [{ is_done: true, is_warmup: false, set_index: 0, weight_kg: lb135, reps: 10 }],
    todaySets: [{ is_done: true, is_warmup: false, set_index: 0, weight_kg: lb135, reps: 12 }],
    setIndex: 1,
    repMin: 8,
    repMax: 12,
    equipment: 'barbell',
    lang: 'en',
    exercise: bench
  });
  assert.equal(liveBeat.reason, 'add_weight');
  assert.equal(model.formatWeight(liveBeat.weightKg, 'en'), '140 lb');
  assert.equal(liveBeat.badge, '+5 lb from Set 1');
  assert.equal(model.copyHasDash(liveBeat.badge), false);

  const liveBeatPt = model.nextSetTarget({
    lastSets: [],
    todaySets: [{ is_done: true, is_warmup: false, set_index: 0, weight_kg: 40, reps: 12 }],
    setIndex: 1,
    repMin: 8,
    repMax: 12,
    equipment: 'dumbbell',
    lang: 'pt',
    exercise: { slug: 'dumbbell-curl', equipment: 'dumbbell', tracking_type: 'weighted_reps' }
  });
  assert.equal(liveBeatPt.weightKg, 42);
  assert.equal(liveBeatPt.badge, '+2 kg da série 1');

  const liveMiss = model.nextSetTarget({
    lastSets: [],
    todaySets: [{ is_done: true, is_warmup: false, set_index: 0, weight_kg: lb100, reps: 6 }],
    setIndex: 1,
    repMin: 8,
    repMax: 12,
    equipment: 'machine',
    lang: 'en',
    exercise: { slug: 'leg-press', equipment: 'machine', tracking_type: 'weighted_reps' }
  });
  assert.equal(liveMiss.reason, 'step_down');
  assert.equal(model.formatWeight(liveMiss.weightKg, 'en'), '95 lb');
  assert.equal(liveMiss.reps, 8);
  assert.equal(liveMiss.badge, '-5 lb from Set 1');

  const assistedBeat = model.nextSetTarget({
    lastSets: [],
    todaySets: [{ is_done: true, is_warmup: false, set_index: 0, weight_kg: model.weightToKg(40, 'en'), reps: 12 }],
    setIndex: 1,
    repMin: 8,
    repMax: 12,
    equipment: 'machine',
    lang: 'en',
    exercise: assist
  });
  assert.equal(assistedBeat.reason, 'reduce_assist');
  assert.equal(model.formatWeight(assistedBeat.weightKg, 'en'), '35 lb');
  assert.equal(assistedBeat.badge, '-5 lb from Set 1');

  const assistedFloor = model.nextSetTarget({
    lastSets: [
      { is_done: true, is_warmup: false, set_index: 0, weight_kg: model.weightToKg(5, 'en'), reps: 12 }
    ],
    todaySets: [],
    setIndex: 0,
    repMin: 8,
    repMax: 12,
    equipment: 'machine',
    lang: 'en',
    exercise: assist
  });
  assert.equal(assistedFloor.weightKg, 0);
  assert.equal(assistedFloor.reason, 'reduce_assist');

  const assistedPt = model.nextSetTarget({
    lastSets: [],
    todaySets: [{ is_done: true, is_warmup: false, set_index: 0, weight_kg: 20, reps: 12 }],
    setIndex: 1,
    repMin: 8,
    repMax: 12,
    equipment: 'machine',
    lang: 'pt',
    exercise: assist
  });
  assert.equal(assistedPt.weightKg, 17.5);
  assert.equal(assistedPt.badge, '-2.5 kg da série 1');

  const body = model.nextSetTarget({
    lastSets: [{ is_done: true, is_warmup: false, set_index: 0, weight_kg: null, reps: 10 }],
    todaySets: [],
    setIndex: 0,
    repMin: 8,
    repMax: 15,
    equipment: 'bodyweight',
    lang: 'en',
    exercise: push
  });
  assert.equal(body.reason, 'add_rep');
  assert.equal(body.reps, 11);
  assert.equal(body.weightKg, null);
  assert.equal(body.badge, '+1 rep');

  const hold = model.nextSetTarget({
    lastSets: [{ is_done: true, is_warmup: false, set_index: 0, duration_seconds: 35, reps: 35 }],
    todaySets: [],
    setIndex: 0,
    repMin: 30,
    repMax: 45,
    equipment: 'bodyweight',
    lang: 'en',
    exercise: plank,
    countUnit: 'seconds'
  });
  assert.equal(hold.reason, 'add_hold');
  assert.equal(hold.durationSeconds, 40);
  assert.equal(hold.badge, '+5 sec');

  const holdLive = model.nextSetTarget({
    lastSets: [],
    todaySets: [{ is_done: true, is_warmup: false, set_index: 0, duration_seconds: 40, reps: 40 }],
    setIndex: 1,
    repMin: 30,
    repMax: 45,
    equipment: 'bodyweight',
    lang: 'pt',
    exercise: plank,
    countUnit: 'seconds'
  });
  assert.equal(holdLive.durationSeconds, 45);
  assert.equal(holdLive.badge, '+5 s da série 1');

  const cardioEmpty = model.nextSetTarget({
    lastSets: [],
    todaySets: [],
    setIndex: 0,
    repMin: 20,
    repMax: 30,
    equipment: 'machine',
    lang: 'en',
    exercise: walk,
    countUnit: 'minutes'
  });
  assert.equal(cardioEmpty.reason, 'first');
  assert.equal(cardioEmpty.speedKph, null);
  assert.equal(cardioEmpty.label, '20-30 min');

  const cardioLast = model.nextSetTarget({
    lastSets: [{ is_done: true, is_warmup: false, set_index: 0, duration_seconds: 1500, speed_kph: 4.8, incline_pct: 3, reps: 25 }],
    todaySets: [],
    setIndex: 0,
    repMin: 20,
    repMax: 30,
    equipment: 'machine',
    lang: 'en',
    exercise: walk,
    countUnit: 'minutes'
  });
  assert.equal(cardioLast.reason, 'last_time');
  assert.equal(cardioLast.durationSeconds, 1500);
  assert.equal(cardioLast.speedKph, 4.8);
  assert.equal(cardioLast.inclinePct, 3);
  assert.match(cardioLast.label, /mph/);
  assert.equal(cardioLast.badge, 'Last time');

  const typedKeep = model.applyNextSetTarget(
    { weight_kg: lb100, reps: 9 },
    liveBeat,
    { weight: true }
  );
  assert.equal(typedKeep.weight_kg, lb100);
  assert.equal(typedKeep.reps, 8);

  const filled = model.applyNextSetTarget(
    { weight_kg: lb135, reps: 10 },
    liveBeat,
    {}
  );
  assert.equal(model.formatWeight(filled.weight_kg, 'en'), '140 lb');
  assert.equal(filled.reps, 8);

  const notice = model.restDoneNoticeBody({
    exerciseName: 'Seated cable row',
    targetLabel: '60 lb x 11'
  }, 'en');
  assert.equal(notice, 'Seated cable row. Target: 60 lb x 11');
  assert.equal(model.copyHasDash(notice), false);
  assert.equal(model.restDoneNoticeBody({
    exerciseName: 'Remada sentada',
    targetLabel: '27.5 kg x 11'
  }, 'pt'), 'Remada sentada. Meta: 27.5 kg x 11');
});

test('estimates 1RM with Epley and ignores warmups for records', () => {
  assert.equal(model.estimated1RmKg(100, 1), 100);
  assert.equal(model.estimated1RmKg(100, 5), 116.67);
  assert.equal(model.estimated1RmKg(0, 10), null);
  const bundle = demoBundle();
  bundle.sessions.push(
    { id: 's1', status: 'completed', performed_on: '2026-12-01', started_at: '2026-12-01T16:00:00Z', title: 'Demo' },
    { id: 's2', status: 'completed', performed_on: '2026-12-08', started_at: '2026-12-08T16:00:00Z', title: 'Demo 2' }
  );
  bundle.sessionExercises.push(
    { id: 'e1', session_id: 's1', exercise_id: 'bench', sort_order: 0 },
    { id: 'e2', session_id: 's2', exercise_id: 'bench', sort_order: 0 },
    { id: 'e3', session_id: 's2', exercise_id: 'pullup', sort_order: 1 }
  );
  bundle.sets.push(
    { id: 'set-warm', session_exercise_id: 'e1', set_index: 0, weight_kg: 200, reps: 5, is_warmup: true, is_done: true, completed_at: '2026-12-01T16:01:00Z' },
    { id: 'set-a', session_exercise_id: 'e1', set_index: 1, weight_kg: 100, reps: 5, is_warmup: false, is_done: true, completed_at: '2026-12-01T16:05:00Z' },
    { id: 'set-b', session_exercise_id: 'e2', set_index: 0, weight_kg: 102.5, reps: 5, is_warmup: false, is_done: true, completed_at: '2026-12-08T16:05:00Z' },
    { id: 'set-c', session_exercise_id: 'e3', set_index: 0, weight_kg: null, reps: 8, is_warmup: false, is_done: true, completed_at: '2026-12-08T16:20:00Z' },
    { id: 'set-d', session_exercise_id: 'e3', set_index: 1, weight_kg: null, reps: 6, is_warmup: false, is_done: true, completed_at: '2026-12-08T16:22:00Z' }
  );
  const prepared = model.prepareBundle(bundle);
  const prs = model.prSetIds(prepared);
  assert.equal(prs.has('set-warm'), false);
  assert.equal(prs.has('set-a'), true);
  assert.equal(prs.has('set-b'), true);
  assert.equal(prs.has('set-c'), true);
  assert.equal(prs.has('set-d'), false);
  const best = model.exerciseBests(prepared, 'bench');
  assert.equal(best.e1rmKg, model.estimated1RmKg(102.5, 5));
  assert.equal(best.sessions, 2);
  assert.equal(model.setVolumeKg(prepared.sets.find((set) => set.id === 'set-warm')), 0);
  assert.equal(model.setVolumeKg(prepared.sets.find((set) => set.id === 'set-a')), 500);
});

test('attributes hinge volume to hamstrings and half to the lower back', () => {
  const bundle = demoBundle();
  bundle.sessions.push({ id: 's1', status: 'completed', performed_on: '2026-12-15', started_at: '2026-12-15T16:00:00Z' });
  bundle.sessionExercises.push({ id: 'e1', session_id: 's1', exercise_id: 'rdl', sort_order: 0 });
  bundle.sets.push({ id: 'set-a', session_exercise_id: 'e1', set_index: 0, weight_kg: 100, reps: 10, is_done: true, is_warmup: false });
  const muscles = model.volumeByMuscle(model.prepareBundle(bundle), '2026-12-14', '2026-12-20');
  const ham = muscles.find((row) => row.muscle === 'hamstrings');
  const low = muscles.find((row) => row.muscle === 'lower_back');
  assert.equal(ham.kg, 1000);
  assert.equal(low.kg, 500);
});

test('keeps a six day streak across one rest day and drops it after two', () => {
  const dates = ['2026-12-09', '2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13', '2026-12-14'];
  assert.equal(model.trainingStreak(dates, '2026-12-15').sessions, 6);
  assert.equal(model.trainingStreak(dates, '2026-12-16').sessions, 6);
  assert.equal(model.trainingStreak(dates, '2026-12-17').sessions, 0);
  assert.equal(model.absStreak([
    { checked_on: '2026-12-13', done: true },
    { checked_on: '2026-12-14', done: true },
    { checked_on: '2026-12-15', done: false }
  ], '2026-12-15'), 2);
});

test('rotates the core finisher by Denver calendar day and advances the plan', () => {
  const bundle = demoBundle();
  assert.equal(model.dayOfYear('2026-12-15'), 349);
  assert.equal(model.finisherForDate(bundle, '2026-12-15').slug, 'core-obliques');
  assert.equal(model.nextPlanRoutine(bundle).slug, 'push-a');
  bundle.sessions.push({ id: 's1', status: 'completed', routine_id: 'push', performed_on: '2026-12-14', started_at: '2026-12-14T16:00:00Z' });
  assert.equal(model.nextPlanRoutine(bundle).slug, 'pull-a');
  const week = model.weekSnapshot(bundle, '2026-12-14', '2026-12-20');
  assert.equal(week.sessions, 1);
  assert.equal(week.planned, 6);
  assert.equal(week.weightKg, 79.2);
});

test('builds a session with the coach prefilled and queues parent rows first', () => {
  const bundle = demoBundle();
  bundle.sessions.push({ id: 'old', status: 'completed', performed_on: '2026-12-10', started_at: '2026-12-10T16:00:00Z' });
  bundle.sessionExercises.push({ id: 'old-e', session_id: 'old', exercise_id: 'bench', sort_order: 0 });
  bundle.sets.push({ id: 'old-set', session_exercise_id: 'old-e', set_index: 0, weight_kg: 80, reps: 8, is_done: true, is_warmup: false });
  const built = model.buildSessionFromRoutine({
    routine: bundle.routines[0],
    bundle,
    lang: 'pt',
    now: new Date('2026-12-15T18:00:00Z'),
    idFactory: ids(),
    performedOn: '2026-12-15'
  });
  assert.equal(built.session.title, 'Empurrar A');
  assert.equal(built.session.status, 'active');
  assert.equal(built.sets.length, 4);
  assert.equal(built.sets[0].is_done, false);
  assert.equal(built.sets[0].weight_kg, 82.5);
  assert.equal(built.sets[0].reps, 5);
  const at = '2026-12-15T18:00:00.000Z';
  const ops = model.sessionToOps(built, at);
  const flushed = model.sortOpsForFlush(ops);
  assert.equal(flushed[0].table, 'workout_sessions');
  assert.equal(flushed[1].table, 'workout_session_exercises');
  const merged = model.applyOps(bundle, ops);
  assert.equal(model.activeSessions(merged.sessions)[0].id, built.session.id);
  const deleted = model.applyOps(merged, [{ kind: 'delete', table: 'workout_sessions', rowId: built.session.id, at }]);
  assert.equal(deleted.sets.some((set) => set.session_exercise_id === built.sessionExercises[0].id), false);
});

test('collapses the offline queue and escapes csv formulas', () => {
  const first = { kind: 'upsert', table: 'workout_sets', rowId: 'a', row: { id: 'a', reps: 5 }, at: '2026-12-15T18:00:00.000Z' };
  const second = { kind: 'upsert', table: 'workout_sets', rowId: 'a', row: { id: 'a', reps: 6 }, at: '2026-12-15T18:00:01.000Z' };
  const queued = model.queueOps([], [first, second]);
  assert.equal(queued.length, 1);
  assert.equal(queued[0].row.reps, 6);
  const bundle = demoBundle();
  bundle.sessions.push({ id: 's1', status: 'completed', performed_on: '2026-12-15', started_at: '2026-12-15T16:00:00Z', ended_at: '2026-12-15T17:00:00Z', title: '=cmd', notes: '- sore' });
  bundle.sessionExercises.push({ id: 'e1', session_id: 's1', exercise_id: 'bench', sort_order: 0, notes: '' });
  bundle.sets.push({ id: 'set-a', session_exercise_id: 'e1', set_index: 0, weight_kg: 100, reps: 5, is_done: true, is_warmup: false });
  const csv = model.workoutsCsv(model.prepareBundle(bundle), 'en');
  assert.match(csv, /'=cmd/);
  assert.match(csv, /'- sore/);
  assert.match(csv, /100\.00,220\.5/);
  assert.equal(csv.charCodeAt(0), 0xfeff);
});

test('parses english plate input and rejects an impossible load', () => {
  const ok = model.parseSetDraft({ weight: '225', reps: '5', rpe: '8.5' }, 'en');
  assert.deepEqual(ok.errors, []);
  assert.equal(model.formatWeight(ok.weight_kg, 'en'), '225 lb');
  assert.equal(ok.rpe, 8.5);
  const bad = model.parseSetDraft({ weight: '2000', reps: '5', rpe: '' }, 'en');
  assert.ok(bad.errors.includes('weight-range'));
  const draft = model.customExerciseDraft({ name: 'Demo press', muscle: 'chest', equipment: 'machine', lang: 'en' });
  assert.equal(draft.row.name_pt, 'Demo press');
  assert.equal(draft.row.is_custom, true);
});

test('every seeded exercise has a start and end photo under 60 KB', () => {
  const sql = readFileSync(new URL('../supabase/016_workouts.sql', import.meta.url), 'utf8');
  const block = sql.split('insert into family_private.workout_exercises')[1].split('on conflict')[0];
  const slugs = [...block.matchAll(/\('([a-z0-9-]+)'/g)].map((match) => match[1]);
  assert.ok(slugs.length >= 70);
  for (const slug of slugs) {
    const visual = model.exerciseImage({ slug, muscle_group: 'chest' });
    assert.equal(visual.kind, 'photo');
    assert.equal(visual.frames.length, 2);
    for (const frame of ['0', '1']) {
      const path = new URL(`../assets/exercises/${slug}/${frame}.webp`, import.meta.url);
      assert.equal(existsSync(path), true, slug);
      assert.ok(statSync(path).size < 60 * 1024, slug);
    }
  }
  const custom = model.exerciseImage({ slug: null, muscle_group: 'core' });
  assert.equal(custom.kind, 'fallback');
  assert.match(custom.frames[0], /fallback\/core\.svg$/);
  assert.equal(existsSync(new URL(`../${custom.frames[0]}`, import.meta.url)), true);
});

test('the Murray plan migration keeps logs and has photos for every new exercise', () => {
  const sql = readFileSync(new URL('../supabase/017_eos_murray_plan.sql', import.meta.url), 'utf8');
  assert.equal(model.copyHasDash(sql), false);
  assert.equal(/delete\s+from\s+family_private\.workout_(sessions|sets|session_exercises)/i.test(sql), false);
  const added = [...sql.matchAll(/^\s+\('([a-z0-9-]+)', '/gm)].map((match) => match[1]);
  for (const slug of ['smith-machine-squat', 'leg-press-45', 'booty-builder-hip-thrust', 'hammer-chest-supported-row', 'hammer-shoulder-press', 'assisted-pull-up', 'assisted-dip']) {
    assert.ok(added.includes(slug), slug);
    for (const frame of ['0', '1']) {
      const path = new URL(`../assets/exercises/${slug}/${frame}.webp`, import.meta.url);
      assert.equal(existsSync(path), true, slug);
      assert.ok(statSync(path).size < 60 * 1024, slug);
    }
    assert.equal(model.exerciseImage({ slug, muscle_group: 'quads' }).kind, 'photo');
  }
  assert.equal(/'legs-a', 'back-squat', 'smith-machine-squat'/.test(sql), true);
  assert.equal(/'legs-b', 'hack-squat', 'leg-press-45'/.test(sql), true);
  assert.equal(/front-squat|goblet-squat/.test(sql.split('is_archived')[0]), false);
});

test('corrected gym photos are the default, including the two lifts that now pass', () => {
  const smith = model.exerciseImage({ slug: 'smith-machine-squat', muscle_group: 'quads' });
  assert.match(smith.primary, /smith-machine-squat\/eos\.webp\?v=20261230a$/);
  assert.equal(smith.steps.length, 2);
  const cases = {
    'back-extension': '45-degree back extension demonstration at the gym',
    'hammer-chest-supported-row': 'Hammer Strength chest-supported row demonstration at the gym',
    'booty-builder-hip-thrust': 'Barbell hip thrust on a flat bench demonstration at the gym',
    'lying-leg-curl': 'Plate-loaded lying leg curl demonstration at the gym'
  };
  for (const [slug, alt] of Object.entries(cases)) {
    const visual = model.exerciseImage({ slug, muscle_group: 'glutes' });
    assert.match(visual.primary, new RegExp(`${slug}/eos\\.webp\\?v=20261230a$`));
    assert.equal(visual.alt, alt);
    assert.equal(visual.steps.length, 2);
    const file = new URL(`../${visual.primary.split('?')[0]}`, import.meta.url);
    assert.equal(existsSync(file), true, slug);
    assert.equal(model.copyHasDash(alt), false);
  }
});

test('new program and library heroes use the gym photos', () => {
  const cases = {
    'dumbbell-reverse-lunge': 'Dumbbell reverse lunge demonstration at the gym',
    'hammer-iso-lateral-high-row': 'Hammer Strength iso-lateral high row demonstration at the gym',
    'leg-extension': 'Leg extension demonstration at the gym',
    'machine-chest-press': 'Machine chest press demonstration at the gym',
    'lateral-raise': 'Dumbbell lateral raise demonstration at the gym',
    'hip-thrust': 'Barbell hip thrust demonstration at the gym',
    'skull-crusher': 'EZ-bar skull crusher demonstration at the gym',
    'leg-press-calf-raise': 'Leg press calf raise demonstration at the gym'
  };
  const index = JSON.parse(readFileSync(new URL('../assets/exercises/index.json', import.meta.url), 'utf8'));
  for (const [slug, alt] of Object.entries(cases)) {
    const visual = model.exerciseImage({ slug, muscle_group: 'chest' });
    assert.equal(visual.kind, 'photo', slug);
    assert.match(visual.primary, new RegExp(`${slug}/eos\\.webp\\?v=20261230a$`));
    assert.equal(visual.alt, alt);
    const file = new URL(`../${visual.primary.split('?')[0]}`, import.meta.url);
    assert.equal(existsSync(file), true, slug);
    assert.equal(index.includes(`./assets/exercises/${slug}/eos.webp`), true, slug);
    assert.equal(model.copyHasDash(alt), false);
  }
  assert.equal(model.exerciseImage({ slug: 'dumbbell-reverse-lunge', muscle_group: 'quads' }).steps, null);
  assert.equal(model.exerciseImage({ slug: 'hammer-iso-lateral-high-row', muscle_group: 'upper_back' }).steps, null);
  assert.equal(model.isPlateLoaded({ slug: 'hammer-iso-lateral-high-row', equipment: 'machine' }), true);
  assert.equal(model.defaultBarKg({ slug: 'hammer-iso-lateral-high-row', equipment: 'machine' }), 0);
});

test('approved EOS heroes load for the six new gym photos', () => {
  const cases = {
    'hack-squat': { alt: 'Cybex hack squat demonstration at the gym', steps: 2 },
    'hammer-mts-kneeling-leg-curl': { alt: 'Hammer Strength kneeling leg curl demonstration at the gym', steps: null },
    'hip-abductor-machine': { alt: 'Hip abductor machine demonstration at the gym', steps: null },
    'machine-back-extension': { alt: 'Matrix seated back extension demonstration at the gym', steps: null },
    'machine-hip-thrust': { alt: 'Matrix Glute Trainer hip thrust demonstration at the gym', steps: 2 },
    'machine-lateral-raise': { alt: 'Matrix seated lateral raise demonstration at the gym', steps: null }
  };
  const index = JSON.parse(readFileSync(new URL('../assets/exercises/index.json', import.meta.url), 'utf8'));
  for (const [slug, expected] of Object.entries(cases)) {
    const visual = model.exerciseImage({ slug, muscle_group: 'other' });
    assert.equal(visual.kind, 'photo', slug);
    assert.match(visual.primary, new RegExp(`${slug}/eos\\.webp\\?v=20261230a$`));
    assert.equal(visual.alt, expected.alt);
    if (expected.steps == null) assert.equal(visual.steps, null, slug);
    else assert.equal(visual.steps.length, expected.steps, slug);
    const file = new URL(`../${visual.primary.split('?')[0]}`, import.meta.url);
    assert.equal(existsSync(file), true, slug);
    assert.equal(index.includes(`./assets/exercises/${slug}/eos.webp`), true, slug);
    assert.equal(model.copyHasDash(expected.alt), false);
  }
});

test('FreeMotion Genesis DS heroes load for the two new gym photos', () => {
  const cases = {
    'freemotion-lat-pulldown': 'FreeMotion wide lat pulldown demonstration at the gym',
    'freemotion-high-row': 'FreeMotion seated high row demonstration at the gym'
  };
  const index = JSON.parse(readFileSync(new URL('../assets/exercises/index.json', import.meta.url), 'utf8'));
  for (const [slug, alt] of Object.entries(cases)) {
    const visual = model.exerciseImage({ slug, muscle_group: 'upper_back' });
    assert.equal(visual.kind, 'photo', slug);
    assert.match(visual.primary, new RegExp(`${slug}/eos\\.webp\\?v=20261230a$`));
    assert.equal(visual.alt, alt);
    assert.equal(visual.steps, null, slug);
    const file = new URL(`../${visual.primary.split('?')[0]}`, import.meta.url);
    assert.equal(existsSync(file), true, slug);
    assert.equal(index.includes(`./assets/exercises/${slug}/eos.webp`), true, slug);
    assert.equal(model.copyHasDash(alt), false);
  }
});

test('pause stops the clock and finish keeps only logged sets', () => {
  const session = {
    id: 's',
    status: 'active',
    title: 'Legs A',
    started_at: '2026-12-16T18:00:00.000Z',
    ended_at: null,
    paused_at: null,
    paused_seconds: 0,
    performed_on: '2026-12-16'
  };
  const paused = model.pauseSession(session, new Date('2026-12-16T18:10:00.000Z'));
  assert.equal(model.durationSeconds(paused.started_at, null, new Date('2026-12-16T18:25:00.000Z'), paused), 600);
  const fraction = model.pauseSession(session, new Date('2026-12-16T18:08:00.900Z'));
  assert.equal(model.durationSeconds(fraction.started_at, null, new Date('2026-12-16T18:08:02.000Z'), fraction), 480);
  const resumed = model.resumeSession(paused, new Date('2026-12-16T18:25:00.000Z'));
  assert.equal(resumed.paused_at, null);
  assert.equal(resumed.paused_seconds, 900);
  assert.equal(model.durationSeconds(resumed.started_at, null, new Date('2026-12-16T18:26:00.000Z'), resumed), 660);

  const bundle = model.emptyBundle();
  bundle.sessions.push(session);
  bundle.sessionExercises.push(
    { id: 'e1', session_id: 's', exercise_id: 'bench', sort_order: 0 },
    { id: 'e2', session_id: 's', exercise_id: 'row', sort_order: 1 }
  );
  bundle.sets.push(
    { id: 'a', session_exercise_id: 'e1', set_index: 0, reps: 8, weight_kg: 80, is_done: true, is_warmup: false },
    { id: 'b', session_exercise_id: 'e1', set_index: 1, reps: 8, weight_kg: 80, is_done: false, is_warmup: false },
    { id: 'c', session_exercise_id: 'e2', set_index: 0, reps: 10, weight_kg: 50, is_done: false, is_warmup: false }
  );
  const finished = model.applyOps(bundle, model.finishSessionOps(bundle, resumed, new Date('2026-12-16T18:26:00.000Z')));
  assert.deepEqual(finished.sets.map((row) => row.id), ['a']);
  assert.equal(finished.sessionExercises.some((row) => row.id === 'e2'), false);
  const saved = finished.sessions.find((row) => row.id === 's');
  assert.equal(saved.status, 'completed');
  assert.equal(saved.paused_seconds, 900);
  assert.equal(model.durationSeconds(saved.started_at, saved.ended_at, new Date('2026-12-16T19:00:00.000Z'), saved), 660);

  const empty = model.emptyBundle();
  empty.sessions.push({ ...session, id: 'empty' });
  empty.sessionExercises.push({ id: 'e3', session_id: 'empty', exercise_id: 'bench', sort_order: 0 });
  empty.sets.push({ id: 'd', session_exercise_id: 'e3', set_index: 0, reps: 8, weight_kg: 80, is_done: false, is_warmup: false });
  const cleared = model.applyOps(empty, model.finishSessionOps(empty, empty.sessions[0], new Date('2026-12-16T18:05:00.000Z')));
  assert.equal(cleared.sessions.length, 0);
  assert.equal(cleared.sets.length, 0);

  const merged = model.mergeSessionPauses(model.prepareBundle({
    sessions: [{ ...session, paused_at: null, paused_seconds: 0 }]
  }), { s: { paused_at: '2026-12-16T18:10:00.000Z', paused_seconds: 0 } });
  assert.equal(merged.sessions[0].paused_at, '2026-12-16T18:10:00.000Z');

  const sql = readFileSync(new URL('../supabase/018_workout_pause.sql', import.meta.url), 'utf8');
  assert.equal(model.copyHasDash(sql), false);
  assert.match(sql, /paused_at/);
  assert.match(sql, /paused_seconds/);
  assert.equal(/delete\s+from\s+family_private\.workout_/i.test(sql), false);
});

test('swap stays on Murray equipment and keeps logged sets', () => {
  const banned = new Set(['back-squat', 'front-squat', 'goblet-squat']);
  const sql16 = readFileSync(new URL('../supabase/016_workouts.sql', import.meta.url), 'utf8');
  const sql17 = readFileSync(new URL('../supabase/017_eos_murray_plan.sql', import.meta.url), 'utf8');
  const slugs = new Set([
    ...[...sql16.matchAll(/\('([a-z0-9-]+)', '/g)].map((match) => match[1]),
    ...[...sql17.matchAll(/\('([a-z0-9-]+)', '/g)].map((match) => match[1])
  ]);
  const library = [...slugs].map((slug) => ({
    id: slug,
    slug,
    name_en: slug,
    muscle_group: slug.includes('squat') || slug.includes('press') && slug.includes('leg') ? 'quads' : 'chest',
    equipment: 'machine',
    is_custom: false,
    is_archived: banned.has(slug)
  }));
  library.push({ id: 'mine', slug: null, name_en: 'Belt squat', muscle_group: 'quads', equipment: 'machine', is_custom: true, is_archived: false });
  const plan = ['smith-machine-squat', 'leg-press-45', 'barbell-bench-press', 'hammer-chest-supported-row', 'assisted-pull-up', 'booty-builder-hip-thrust', 'back-extension', 'romanian-deadlift', 'trap-bar-deadlift', 'pallof-press', 'dead-bug', 'plank'];
  for (const slug of plan) {
    const current = library.find((row) => row.slug === slug);
    current.muscle_group = slug === 'smith-machine-squat' ? 'quads' : current.muscle_group;
    const alts = model.swapAlternates(library, current);
    assert.ok(alts.length >= 4 && alts.length <= 6, `${slug} ${alts.length}`);
    assert.equal(alts.some((row) => banned.has(row.slug)), false, slug);
  }
  const smith = library.find((row) => row.slug === 'smith-machine-squat');
  smith.muscle_group = 'quads';
  const smithAlts = model.swapAlternates(library, smith);
  assert.equal(smithAlts.some((row) => row.id === 'mine'), true);
  assert.equal(smithAlts[0].slug, 'leg-press-45');
  assert.equal(smithAlts.some((row) => row.slug === 'hack-squat'), true);
  const press = library.find((row) => row.slug === 'leg-press');
  press.muscle_group = 'quads';
  assert.equal(model.swapAlternates(library, press).some((row) => row.slug === 'hack-squat'), true);
  const press45 = library.find((row) => row.slug === 'leg-press-45');
  if (press45) {
    press45.muscle_group = 'quads';
    assert.equal(model.swapAlternates(library, press45).some((row) => row.slug === 'hack-squat'), true);
  }

  const bundle = model.emptyBundle();
  bundle.exercises.push(smith, library.find((row) => row.slug === 'leg-press'));
  bundle.routines.push({ id: 'legs', kind: 'plan' });
  bundle.routineItems.push({ id: 'item', routine_id: 'legs', exercise_id: 'smith-machine-squat', sort_order: 0, target_sets: 3, rep_min: 5, rep_max: 8, rest_seconds: 180, count_unit: 'reps' });
  bundle.sessions.push({ id: 'now', routine_id: 'legs', status: 'active' });
  bundle.sessionExercises.push({ id: 'e1', session_id: 'now', exercise_id: 'smith-machine-squat', sort_order: 0, rest_seconds: 180, count_unit: 'reps', cue_en: '', cue_pt: '', notes: '' });
  bundle.sets.push(
    { id: 'done', session_exercise_id: 'e1', set_index: 0, weight_kg: 80, reps: 5, is_done: true, is_warmup: false },
    { id: 'open', session_exercise_id: 'e1', set_index: 1, weight_kg: 80, reps: 5, is_done: false, is_warmup: false }
  );
  const next = library.find((row) => row.slug === 'leg-press');
  const swapped = model.applyOps(bundle, model.swapSessionOps({
    bundle, entry: bundle.sessionExercises[0], nextExercise: next, makeDefault: true, now: new Date('2026-12-16T18:00:00Z'), idFactory: ids(), lang: 'en'
  }));
  assert.equal(swapped.sessionExercises.find((row) => row.id === 'e1').exercise_id, 'smith-machine-squat');
  assert.equal(swapped.sets.find((row) => row.id === 'done').session_exercise_id, 'e1');
  assert.equal(swapped.sets.some((row) => row.id === 'open'), false);
  assert.equal(swapped.sessionExercises.some((row) => row.exercise_id === 'leg-press'), true);
  assert.equal(swapped.routineItems[0].exercise_id, 'leg-press');

  const fresh = model.emptyBundle();
  fresh.sessions.push({ id: 'now', routine_id: null, status: 'active' });
  fresh.sessionExercises.push({ id: 'e1', session_id: 'now', exercise_id: 'smith-machine-squat', sort_order: 0, rest_seconds: 90, count_unit: 'reps', cue_en: '', cue_pt: '', notes: 'keep' });
  fresh.sets.push({ id: 'open', session_exercise_id: 'e1', set_index: 0, weight_kg: 60, reps: 8, is_done: false, is_warmup: false });
  const replaced = model.applyOps(fresh, model.swapSessionOps({
    bundle: fresh, entry: fresh.sessionExercises[0], nextExercise: next, makeDefault: false, now: new Date('2026-12-16T18:00:00Z'), idFactory: ids(), lang: 'en'
  }));
  assert.equal(replaced.sessionExercises.length, 1);
  assert.equal(replaced.sessionExercises[0].exercise_id, 'leg-press');
  assert.equal(replaced.sessionExercises[0].notes, 'keep');
  assert.equal(replaced.sets[0].is_done, false);

  const sql = readFileSync(new URL('../supabase/019_workout_swap_photos.sql', import.meta.url), 'utf8');
  assert.equal(model.copyHasDash(sql), false);
  assert.match(sql, /workout-photos/);
  assert.match(sql, /public = false|public, false/);
  assert.match(sql, /private\.family_is_owner\(\)/);
  assert.equal(/delete\s+from\s+family_private\.workout_/i.test(sql), false);
});

test('bodyweight dip is the first swap for assisted dip and shows the gym photo', () => {
  const library = [
    { id: 'ad', slug: 'assisted-dip', name_en: 'Assisted dip', muscle_group: 'chest', equipment: 'machine' },
    { id: 'd', slug: 'dip', name_en: 'Dip', muscle_group: 'chest', equipment: 'bodyweight' },
    { id: 'md', slug: 'machine-dip', name_en: 'Machine dip', muscle_group: 'chest', equipment: 'machine' },
    { id: 'tp', slug: 'triceps-pushdown', name_en: 'Triceps pushdown', muscle_group: 'triceps', equipment: 'cable' },
    { id: 'mp', slug: 'machine-pushdown', name_en: 'Machine pushdown', muscle_group: 'triceps', equipment: 'machine' },
    { id: 'pu', slug: 'push-up', name_en: 'Push-up', muscle_group: 'chest', equipment: 'bodyweight' }
  ];
  const assisted = model.swapAlternates(library, library[0]);
  assert.equal(assisted[0].slug, 'dip');
  const dip = model.swapAlternates(library, library[1]);
  assert.equal(dip[0].slug, 'assisted-dip');
  const visual = model.exerciseImage({ slug: 'dip', name_en: 'Dip', muscle_group: 'chest' });
  assert.equal(visual.kind, 'photo');
  assert.match(visual.primary, /dip\/eos\.webp\?v=20261230a$/);
  assert.equal(visual.alt, 'Bodyweight dip demonstration at the gym');
  assert.equal(existsSync(new URL('../assets/exercises/dip/eos.webp', import.meta.url)), true);
  const index = JSON.parse(readFileSync(new URL('../assets/exercises/index.json', import.meta.url), 'utf8'));
  assert.equal(index.includes('./assets/exercises/dip/eos.webp'), true);
  const clip = model.formVideo('dip');
  assert.equal(clip.youtubeId, '4LA1kF7yCGo');
  assert.equal(clip.durationSec <= model.MAX_FORM_VIDEO_SEC, true);
});

test('plates per side and supersets follow the gym rules', () => {
  const bar = { slug: 'barbell-row', equipment: 'barbell', bar_kg: null };
  assert.equal(model.isPlateLoaded(bar), true);
  assert.equal(model.isPlateLoaded({ slug: 'leg-press', equipment: 'machine' }), false);
  assert.equal(model.isPlateLoaded({ slug: 'smith-machine-squat', equipment: 'machine' }), true);
  const loaded = model.platesForWeight(model.weightToKg(185, 'en'), model.defaultBarKg(bar), 'en');
  assert.equal(loaded.bar, 45);
  assert.deepEqual(loaded.plates, [{ plate: 45, count: 1 }, { plate: 25, count: 1 }]);
  assert.equal(loaded.remainder, 0);
  const smith = model.platesForWeight(model.weightToKg(135, 'en'), model.defaultBarKg({ slug: 'smith-machine-squat', equipment: 'machine' }), 'en');
  assert.equal(smith.bar, 25);
  assert.deepEqual(smith.plates, [{ plate: 45, count: 1 }, { plate: 10, count: 1 }]);
  const metric = model.platesForWeight(100, 20, 'pt');
  assert.equal(metric.unit, 'kg');
  assert.deepEqual(metric.plates, [{ plate: 25, count: 1 }, { plate: 15, count: 1 }]);
  const light = model.platesForWeight(model.weightToKg(25, 'en'), model.defaultBarKg(bar), 'en');
  assert.equal(light.short, true);

  const rows = [
    { id: 'a', sort_order: 0, superset_key: null },
    { id: 'b', sort_order: 1, superset_key: null },
    { id: 'c', sort_order: 2, superset_key: null },
    { id: 'd', sort_order: 3, superset_key: null }
  ];
  const linked = model.linkSuperset(rows, ['a', 'b']);
  assert.equal(linked.error, null);
  const three = model.linkSuperset(linked.rows, ['b', 'c']);
  assert.equal(three.error, null);
  assert.equal(three.rows.filter((row) => row.superset_key).length, 3);
  assert.equal(model.linkSuperset(three.rows, ['c', 'd']).error, 'size');
  assert.deepEqual(model.restAfterSet(three.rows, 'a'), { rest: true, nextId: null, position: 1, size: 3 });
  assert.deepEqual(model.restAfterSet(three.rows, 'b'), { rest: true, nextId: null, position: 2, size: 3 });
  assert.equal(model.restAfterSet(three.rows, 'c').rest, true);
  assert.equal(model.restAfterSet(three.rows, 'c').nextId, null);
  assert.equal(model.restAfterSet(rows, 'a').rest, true);
  assert.equal(model.restAfterSet(rows, 'a').nextId, null);
  assert.equal(model.clearSuperset(three.rows, 'a').every((row) => !row.superset_key), true);

  const sql = readFileSync(new URL('../supabase/020_workout_phone_tools.sql', import.meta.url), 'utf8');
  assert.equal(model.copyHasDash(sql), false);
  assert.match(sql, /superset_key/);
  assert.match(sql, /bar_kg/);
  assert.equal(/delete\s+from\s+family_private\.workout_/i.test(sql), false);
});

test('coach copy and the migration omit personal stats and em dashes', () => {
  for (const lang of ['en', 'pt']) {
    for (const text of Object.values(model.COACH[lang])) assert.equal(model.copyHasDash(text), false);
  }
  const sql = readFileSync(new URL('../supabase/016_workouts.sql', import.meta.url), 'utf8');
  assert.equal(model.copyHasDash(sql), false);
  assert.equal(/102\s*kg|106\s*kg|2,?300|2,?500|210\s*g|kcal|EOS Fitness|Utah/i.test(sql), false);
  assert.match(sql, /family_private\.workout_sets/);
  assert.match(sql, /security_invoker = true/);
  assert.match(sql, /private\.family_is_owner\(\)/);
  assert.match(sql, /push-a/);
  assert.match(sql, /core-anti/);
});

test('a clock reads as minutes and seconds until it passes an hour', () => {
  assert.equal(model.formatDuration(0), '00:00');
  assert.equal(model.formatDuration(65), '01:05');
  assert.equal(model.formatDuration(3661), '1:01:01');
});

test('an open workout is not recorded until it is ended', () => {
  const bundle = demoBundle();
  bundle.sessions.push({
    id: 'live',
    status: 'active',
    routine_id: 'push',
    title: 'Push A',
    performed_on: '2026-12-15',
    started_at: '2026-12-15T18:00:00Z',
    ended_at: null,
    paused_at: '2026-12-15T18:10:00Z',
    paused_seconds: 0
  });
  bundle.sessionExercises.push({ id: 'live-e', session_id: 'live', exercise_id: 'bench', sort_order: 0 });
  bundle.sets.push({
    id: 'live-set',
    session_exercise_id: 'live-e',
    set_index: 0,
    weight_kg: 100,
    reps: 5,
    is_done: true,
    is_warmup: false,
    completed_at: '2026-12-15T18:05:00Z'
  });
  const open = model.prepareBundle(bundle);
  assert.equal(model.isRecordedSession(open.sessions.find((row) => row.id === 'live')), false);
  assert.equal(model.historySessions(open.sessions).some((row) => row.id === 'live'), false);
  assert.equal(model.weekSnapshot(open, '2026-12-14', '2026-12-20').sessions, 0);
  assert.equal(model.weekSnapshot(open, '2026-12-14', '2026-12-20').volumeKg, 0);
  assert.equal(model.recentPrs(open, 5).some((row) => row.set.id === 'live-set'), false);
  assert.equal(model.nextPlanRoutine(open).slug, 'push-a');
  assert.equal(model.weekSnapshot(open, '2026-12-14', '2026-12-20').inProgress, 1);
  assert.equal(model.workoutsCsv(open, 'en').includes('100.00'), false);

  const saved = model.applyOps(open, model.finishSessionOps(open, open.sessions.find((row) => row.id === 'live'), new Date('2026-12-15T18:20:00Z')));
  const ended = saved.sessions.find((row) => row.id === 'live');
  assert.equal(model.isRecordedSession(ended), true);
  assert.equal(ended.ended_at, '2026-12-15T18:20:00.000Z');
  assert.equal(model.historySessions(saved.sessions).some((row) => row.id === 'live'), true);
  assert.equal(model.weekSnapshot(saved, '2026-12-14', '2026-12-20').sessions, 1);
  assert.equal(model.weekSnapshot(saved, '2026-12-14', '2026-12-20').volumeKg, 500);
  assert.equal(model.recentPrs(saved, 5).some((row) => row.set.id === 'live-set'), true);
  assert.equal(model.nextPlanRoutine(saved).slug, 'pull-a');
  assert.equal(model.workoutsCsv(saved, 'en').includes('100.00'), true);
});

test('swapping a planned exercise does not start a session', () => {
  const bundle = demoBundle();
  const item = bundle.routineItems.find((row) => row.id === 'ri1');
  const next = bundle.exercises.find((row) => row.id === 'row');
  const ops = model.swapPlanItemOps({ item, nextExercise: next, now: new Date('2026-12-15T18:00:00Z') });
  const updated = model.applyOps(bundle, ops);
  assert.equal(updated.routineItems.find((row) => row.id === 'ri1').exercise_id, 'row');
  assert.equal(updated.routineItems.find((row) => row.id === 'ri1').cue_en, '');
  assert.equal(updated.sessions.length, 0);
  assert.equal(model.swapPlanItemOps({ item: updated.routineItems.find((row) => row.id === 'ri1'), nextExercise: next }).length, 0);
});

test('form demo videos match the verified 45 exercise map', () => {
  const expected = {
    'assisted-pull-up': '8ygapPMYK1I',
    'hammer-chest-supported-row': '_FrrYQxA6kc',
    'neutral-lat-pulldown': '--utaPT7XYQ',
    'seated-cable-row': 'UCXxvVItLoM',
    'straight-arm-pulldown': 'G9uNaXGTJ4w',
    'smith-machine-squat': 'QcmonZUuumg',
    'leg-press-45': 'q4W4_VJbKW0',
    'bulgarian-split-squat': 'RQVd4Jzwfxw',
    'leg-extension': 'm0FOpMEgero',
    'standing-calf-raise': 'hh5516HCu4k',
    'hammer-shoulder-press': 'WvLMauqrnK8',
    'lateral-raise': 'OuG1smZTsQQ',
    'cable-lateral-raise': 'lq7eLC30b9w',
    'reverse-pec-deck': '5YK4bgzXDp0',
    'face-pull': '-MODnZdnmAQ',
    'hanging-knee-raise': 'RD_A-Z15ER4',
    'ez-bar-curl': '-gSM-kqNlUw',
    'skull-crusher': 'eluOhtYkm-0',
    'incline-dumbbell-curl': 'aTYlqC_JacQ',
    'overhead-cable-extension': '1u18yJELsh0',
    'hammer-curl': 'RIEMoYL_h1Y',
    'triceps-pushdown': '6Fzep104f0s',
    'romanian-deadlift': 'xgusDooVfKU',
    'seated-leg-curl': 'Orxowest56U',
    'hip-thrust': 'EF7jXP17DPE',
    'lying-leg-curl': 'n5WDXD_mpVY',
    'back-extension': '5_ejbGfdAQE',
    'seated-calf-raise': 'N3awlEyTY98',
    'incline-dumbbell-press': '5CECBjd7HLQ',
    'machine-chest-press': 'NwzUje3z0qY',
    'assisted-dip': 'yZ83t4mrPrI',
    'dip': '4LA1kF7yCGo',
    'pec-deck': 'FDay9wFe5uE',
    'cable-fly': '4mfLHnFL0Uw',
    'cable-crunch': '6GMKPQVERzw',
    'pallof-press': 'HXrLaqNIkTs',
    'dead-bug': 'xtTIb6dC-vI',
    'plank': 'ao5nY7lb088',
    'cable-woodchop': 'Gwcf4TOj1hc',
    'side-plank': 'tbWPBOgju9g',
    'bicycle-crunch': 'wnuLak2onoA',
    'reverse-crunch': 'QYNZwyDKmhk',
    'dumbbell-reverse-lunge': 'Q2k3kYbtOcI',
    'hammer-iso-lateral-high-row': 'TZhDpyPJ0HM',
    'leg-press-calf-raise': 'Oj-eQ4UGOAI'
  };
  const slugs = Object.keys(expected);
  assert.equal(slugs.length, 45);
  assert.deepEqual(model.formVideoSlugs().slice().sort(), slugs.slice().sort());
  for (const slug of slugs) {
    const video = model.formVideo(slug);
    assert.equal(video.youtubeId, expected[slug], slug);
    assert.equal(video.youtubeId.length, 11, slug);
    assert.equal(typeof video.title, 'string');
    assert.equal(video.title.length > 0, true, slug);
    assert.equal(typeof video.channel, 'string');
    assert.equal(Number.isInteger(video.durationSec), true, slug);
    assert.equal(video.durationSec > 0, true, slug);
    assert.equal(video.durationSec <= model.MAX_FORM_VIDEO_SEC, true, slug);
    assert.equal(Number.isInteger(video.startSec), true, slug);
    assert.equal(Number.isInteger(video.endSec), true, slug);
    assert.equal(video.startSec >= 0, true, slug);
    assert.equal(video.startSec < video.endSec, true, slug);
    assert.equal(video.endSec - video.startSec, video.durationSec, slug);
    assert.equal(video.endSec - video.startSec <= model.MAX_FORM_VIDEO_SEC, true, slug);
    assert.equal(model.copyHasDash(`${video.title} ${video.channel}`), false, slug);
    const startFrame = new URL(`../assets/exercises/${slug}/0.webp`, import.meta.url);
    const hero = new URL(`../assets/exercises/${slug}/eos.webp`, import.meta.url);
    assert.equal(existsSync(startFrame) || existsSync(hero), true, slug);
  }
  assert.equal(model.formVideo('barbell-bench-press'), null);
  assert.equal(model.formVideo(''), null);
  assert.equal(model.formVideo(null), null);
  assert.equal(model.formVideo('romanian-deadlift').title.includes('Romanian Deadlift'), true);
  assert.equal(model.MAX_FORM_VIDEO_SEC, 12);
  const clipped = model.formVideo('seated-cable-row');
  assert.equal(clipped.clipped, true);
  assert.equal(clipped.startSec, 0);
  assert.equal(clipped.endSec, 12);
  assert.equal(clipped.durationSec, 12);
  const native = model.formVideo('cable-fly');
  assert.equal(native.clipped, false);
  assert.equal(native.durationSec, 12);
});

test('every form demo clip stays within the 12 second cap', () => {
  assert.equal(model.MAX_FORM_VIDEO_SEC, 12);
  for (const slug of model.formVideoSlugs()) {
    const video = model.formVideo(slug);
    assert.equal(video.durationSec > 0, true, slug);
    assert.equal(video.durationSec <= 12, true, slug);
    assert.equal(video.startSec >= 0, true, slug);
    assert.equal(video.startSec < video.endSec, true, slug);
    assert.equal(video.endSec - video.startSec <= 12, true, slug);
  }
});

test('workout screens do not use em dashes', () => {
  for (const file of ['../workout.js', '../workout-model.js', '../workout-summary.js', '../workouts/index.html', '../index.html', '../README.md', '../styles.css', '../tests/workout-focus-fixture.html', '../tests/workout-train-fixture.html', '../tests/workout-stale-fixture.html', '../tests/workout-extra-fixture.html', '../tests/workout-rest-fixture.html', '../tests/workout-model.test.mjs']) {
    const text = readFileSync(new URL(file, import.meta.url), 'utf8');
    assert.equal(model.copyHasDash(text), false, file);
  }
});

function dayBundle() {
  const bundle = demoBundle();
  bundle.programs[0].days_per_week = 6;
  bundle.routines = [
    { id: 'back', program_id: 'prog', slug: 'bb-back', kind: 'plan', day_index: 0, name_en: 'Day 1: Back', name_pt: 'Dia 1: Costas', sort_order: 0 },
    { id: 'quads', program_id: 'prog', slug: 'bb-quads', kind: 'plan', day_index: 1, name_en: 'Day 2: Quads and Calves', name_pt: 'Dia 2: Quadriceps', sort_order: 1 },
    { id: 'anti', program_id: 'prog', slug: 'core-anti', kind: 'finisher', rotation_index: 0, name_en: 'Anti-rotation', name_pt: 'Antirrotacao', sort_order: 0 }
  ];
  bundle.exercises.push(
    { id: 'walk', slug: 'incline-walk', name_en: 'Incline walk', name_pt: 'Caminhada inclinada', muscle_group: 'cardio', equipment: 'machine' },
    { id: 'crunch', slug: 'matrix-abdominal-crunch', name_en: 'Matrix Abdominal Crunch', name_pt: 'Abdominal Matrix', muscle_group: 'core', equipment: 'machine' },
    { id: 'twist', slug: 'matrix-rotary-torso', name_en: 'Matrix Rotary Torso', name_pt: 'Rotacao Matrix', muscle_group: 'core', equipment: 'machine' }
  );
  bundle.routineItems = [
    { id: 'ri-back', routine_id: 'back', exercise_id: 'row', sort_order: 0, target_sets: 3, rep_min: 8, rep_max: 12, rest_seconds: 90, count_unit: 'reps' },
    { id: 'ri-core', routine_id: 'anti', exercise_id: 'plank', sort_order: 0, target_sets: 3, rep_min: 30, rep_max: 45, rest_seconds: 45, count_unit: 'seconds' }
  ];
  return model.prepareBundle(bundle);
}

function addSession(bundle, session, exercises) {
  bundle.sessions.push(session);
  for (const [index, item] of exercises.entries()) {
    const entryId = `${session.id}-e${index}`;
    bundle.sessionExercises.push({
      id: entryId,
      session_id: session.id,
      exercise_id: item.exerciseId,
      sort_order: index,
      notes: item.notes || '',
      count_unit: item.countUnit || 'reps'
    });
    bundle.sets.push({
      id: `${entryId}-s0`,
      session_exercise_id: entryId,
      set_index: 0,
      weight_kg: item.weightKg ?? 0,
      reps: item.reps ?? 12,
      is_done: true,
      is_warmup: false
    });
  }
  return model.prepareBundle(bundle);
}

test('train day view follows saved sessions for each selected date', () => {
  const today = '2026-12-18';
  let bundle = dayBundle();
  const open = model.trainDayView(bundle, today, today, 'en');
  assert.equal(open.kind, 'today-open');
  assert.equal(open.next.slug, 'bb-back');
  assert.equal(open.showFinisher, true);
  assert.equal(open.canStart, true);

  bundle = addSession(bundle, {
    id: 'free',
    status: 'completed',
    routine_id: null,
    title: 'Treadmill and Abs',
    performed_on: today,
    started_at: '2026-12-18T16:00:00Z',
    ended_at: '2026-12-18T16:40:00Z',
    notes: 'Incline 8, 24 min',
    did_cardio: true
  }, [
    { exerciseId: 'walk', notes: 'Incline 8, 24 min', reps: 24, countUnit: 'minutes' },
    { exerciseId: 'crunch', weightKg: 40, reps: 12 },
    { exerciseId: 'twist', weightKg: 35, reps: 12 }
  ]);
  const done = model.trainDayView(bundle, today, today, 'en');
  assert.equal(done.kind, 'today-done');
  assert.equal(done.sessions.length, 1);
  assert.equal(done.sessions[0].title, 'Treadmill and Abs');
  assert.equal(done.showFinisher, false);
  assert.equal(done.hasCore, true);
  assert.equal(done.next.slug, 'bb-back');
  assert.equal(model.nextPlanRoutine(bundle).slug, 'bb-back');
  assert.match(done.cards[0].lines[0].note, /Incline 8/);
  assert.equal(done.cards[0].summary.setCount, 3);

  const strip = model.weekStrip(bundle, today, today, 'en');
  assert.equal(strip.length, 7);
  assert.equal(strip[4].day, today);
  assert.equal(strip[4].hit, true);
  assert.equal(strip[4].tag, 'Cardio');
  assert.equal(strip[4].isSelected, true);
  assert.equal(strip[5].isFuture, true);

  bundle = addSession(bundle, {
    id: 'past',
    status: 'completed',
    routine_id: 'back',
    title: 'Day 1: Back',
    performed_on: '2026-12-16',
    started_at: '2026-12-16T16:00:00Z',
    ended_at: '2026-12-16T17:00:00Z',
    notes: ''
  }, [{ exerciseId: 'row', weightKg: 50, reps: 10 }]);
  const pastDone = model.trainDayView(bundle, today, '2026-12-16', 'en');
  assert.equal(pastDone.kind, 'past-done');
  assert.equal(pastDone.sessions[0].id, 'past');
  assert.equal(model.weekStrip(bundle, today, '2026-12-16', 'en')[2].tag, 'Back');

  const pastRest = model.trainDayView(bundle, today, '2026-12-15', 'en');
  assert.equal(pastRest.kind, 'past-rest');
  assert.equal(pastRest.canLog, true);
  assert.equal(pastRest.sessions.length, 0);

  const future = model.trainDayView(bundle, today, '2026-12-19', 'en');
  assert.equal(future.kind, 'future');
  assert.equal(future.previewOnly, true);
  assert.equal(future.canStart, false);
  assert.equal(future.next.slug, 'bb-quads');
});

test('a multi session day stacks both saved workouts', () => {
  const today = '2026-12-18';
  let bundle = dayBundle();
  bundle = addSession(bundle, {
    id: 'am',
    status: 'completed',
    routine_id: null,
    title: 'Treadmill and Abs',
    performed_on: today,
    started_at: '2026-12-18T14:00:00Z',
    ended_at: '2026-12-18T14:30:00Z'
  }, [{ exerciseId: 'walk', reps: 20 }]);
  bundle = addSession(bundle, {
    id: 'pm',
    status: 'completed',
    routine_id: 'back',
    title: 'Day 1: Back',
    performed_on: today,
    started_at: '2026-12-18T18:00:00Z',
    ended_at: '2026-12-18T19:00:00Z'
  }, [{ exerciseId: 'row', weightKg: 55, reps: 8 }]);
  const view = model.trainDayView(bundle, today, today, 'en');
  assert.equal(view.kind, 'today-done');
  assert.deepEqual(view.sessions.map((row) => row.id), ['am', 'pm']);
  assert.equal(view.cards.length, 2);
  assert.equal(model.nextPlanRoutine(bundle).slug, 'bb-quads');
});

test('plan cycle view defaults to the rolling queue and ignores calendar dates', () => {
  const today = '2026-12-18';
  let bundle = dayBundle();
  const open = model.planCycleView(bundle, null, today, 'en');
  assert.equal(open.days.length, 2);
  assert.equal(open.days[0].label, 'Day 1');
  assert.equal(open.days[1].label, 'Day 2');
  assert.equal(open.selected.slug, 'bb-back');
  assert.equal(open.days[0].selected, true);
  assert.equal(open.days[0].completed, false);
  assert.equal(open.canStart, true);
  assert.equal(open.stats.exerciseCount, 1);
  assert.equal(open.stats.setCount, 3);
  assert.equal(open.stats.minutes > 0, true);
  assert.equal(model.planCycleView(bundle, 'quads', today, 'en').selected.slug, 'bb-quads');
  assert.equal(model.planCycleView(bundle, 'quads', today, 'pt').days[1].label, 'Dia 2');

  bundle = addSession(bundle, {
    id: 'plan',
    status: 'completed',
    routine_id: 'back',
    title: 'Day 1: Back',
    performed_on: '2026-12-16',
    started_at: '2026-12-16T16:00:00Z',
    ended_at: '2026-12-16T17:00:00Z'
  }, [{ exerciseId: 'row', weightKg: 50, reps: 10 }]);
  const afterRest = model.planCycleView(bundle, null, today, 'en');
  assert.equal(afterRest.selected.slug, 'bb-quads');
  assert.equal(afterRest.days[0].completed, true);
  assert.equal(afterRest.days[1].completed, false);
  assert.equal(afterRest.completedToday, null);
  assert.equal(afterRest.canStart, true);
  const previewDone = model.planCycleView(bundle, 'back', today, 'en');
  assert.equal(previewDone.selected.slug, 'bb-back');
  assert.match(previewDone.items[0].line, /50 kg|110/);
  assert.equal(model.copyHasDash(previewDone.items[0].line), false);

  bundle = addSession(bundle, {
    id: 'today-plan',
    status: 'completed',
    routine_id: 'quads',
    title: 'Day 2: Quads and Calves',
    performed_on: today,
    started_at: '2026-12-18T16:00:00Z',
    ended_at: '2026-12-18T17:00:00Z'
  }, [{ exerciseId: 'row', weightKg: 40, reps: 8 }]);
  const wrapped = model.planCycleView(bundle, null, today, 'en');
  assert.equal(wrapped.selected.slug, 'bb-back');
  assert.equal(wrapped.days.every((day) => day.completed === false), true);
  const doneToday = model.planCycleView(bundle, 'quads', today, 'en');
  assert.equal(doneToday.completedToday.id, 'today-plan');
  assert.equal(doneToday.canStart, true);
});

test('a seven day program lists Day 1 through Day 7', () => {
  const bundle = dayBundle();
  bundle.programs[0].days_per_week = 7;
  for (let index = 2; index < 7; index += 1) {
    bundle.routines.push({
      id: `day-${index + 1}`,
      program_id: 'prog',
      slug: `bb-day-${index + 1}`,
      kind: 'plan',
      day_index: index,
      name_en: `Day ${index + 1}`,
      name_pt: `Dia ${index + 1}`,
      sort_order: index
    });
  }
  const view = model.planCycleView(model.prepareBundle(bundle), null, '2026-12-18', 'en');
  assert.deepEqual(view.days.map((day) => day.label), ['Day 1', 'Day 2', 'Day 3', 'Day 4', 'Day 5', 'Day 6', 'Day 7']);
  assert.equal(view.canStart, true);
});

test('a freestyle session does not advance the plan rotation', () => {
  const bundle = dayBundle();
  bundle.sessions.push({
    id: 'free',
    status: 'completed',
    routine_id: null,
    title: 'Treadmill and Abs',
    performed_on: '2026-12-18',
    started_at: '2026-12-18T16:00:00Z'
  });
  assert.equal(model.nextPlanRoutine(model.prepareBundle(bundle)).slug, 'bb-back');
  bundle.sessions.push({
    id: 'plan',
    status: 'completed',
    routine_id: 'back',
    title: 'Day 1: Back',
    performed_on: '2026-12-17',
    started_at: '2026-12-17T16:00:00Z'
  });
  assert.equal(model.nextPlanRoutine(model.prepareBundle(bundle)).slug, 'bb-quads');
});

test('matrix machine hero photos load from the exercise catalog', () => {
  const cases = {
    'matrix-abdominal-crunch': 'Matrix abdominal crunch demonstration at the gym',
    'matrix-rotary-torso': 'Matrix rotary torso demonstration at the gym',
    'incline-walk': 'Matrix treadmill demonstration at the gym'
  };
  for (const [slug, alt] of Object.entries(cases)) {
    const visual = model.exerciseImage({ slug, muscle_group: 'core' });
    assert.equal(visual.kind, 'photo');
    assert.match(visual.primary, new RegExp(`${slug}/eos\\.webp\\?v=20261230a$`));
    assert.equal(visual.alt, alt);
    const file = new URL(`../${visual.primary.split('?')[0]}`, import.meta.url);
    assert.equal(existsSync(file), true, slug);
    assert.equal(model.copyHasDash(alt), false);
  }
  const named = model.exerciseImage({ slug: null, name_en: 'Matrix Abdominal Crunch', muscle_group: 'core' });
  assert.match(named.primary, /matrix-abdominal-crunch\/eos\.webp\?v=20261230a$/);
  const index = JSON.parse(readFileSync(new URL('../assets/exercises/index.json', import.meta.url), 'utf8'));
  assert.equal(index.includes('./assets/exercises/matrix-abdominal-crunch/eos.webp'), true);
  assert.equal(index.includes('./assets/exercises/matrix-rotary-torso/eos.webp'), true);
  assert.equal(model.exerciseImage({ slug: 'matrix-rotary-torso', muscle_group: 'core' }).steps, null);
});

test('focused session helpers group supersets and total live volume', () => {
  assert.equal(model.formatSessionClock(88), '0:01:28');
  assert.equal(model.formatSessionClock(0), '0:00:00');
  assert.equal(model.formatFocusTarget({ target_sets: 4, rep_min: 10, rep_max: 12, count_unit: 'reps' }, null, 'en'), '4 sets x 10-12 reps');
  assert.equal(model.formatFocusTarget({ target_sets: 3, rep_min: 8, rep_max: 8, count_unit: 'reps' }, null, 'pt'), '3 séries x 8 reps');
  assert.deepEqual(model.muscleBadge('upper_back'), { view: 'back', region: 'back', muscle: 'upper_back' });
  assert.deepEqual(model.muscleBadge('glutes'), { view: 'back', region: 'hamstrings', muscle: 'glutes' });
  assert.equal(model.muscleBadge('chest').view, 'front');
  assert.equal(model.isWarmupExercise({ slug: 'barbell-overhead-press', muscle_group: 'shoulders', equipment: 'barbell' }), true);
  assert.equal(model.isWarmupExercise({ slug: 'cable-fly', muscle_group: 'chest', equipment: 'cable' }), false);
  assert.equal(model.warmupSteps({ equipment: 'barbell' }, 'en')[0], '10 reps - Empty bar');
  const groups = model.sessionExerciseGroups([
    { id: 'a', sort_order: 0 },
    { id: 'b', sort_order: 1, superset_key: 'ss-1' },
    { id: 'c', sort_order: 2, superset_key: 'ss-1' },
    { id: 'd', sort_order: 3 }
  ]);
  assert.equal(groups.length, 3);
  assert.equal(groups[1].entries.length, 2);
  assert.equal(model.neighborEntry(groups.flatMap((row) => row.entries), 'b', 1).id, 'c');
  assert.equal(model.priorSetAt([{ weight_kg: 40, reps: 12 }, { weight_kg: 50, reps: 10 }], 1).reps, 10);
  const bundle = model.prepareBundle({
    sessions: [{ id: 'live', status: 'active', started_at: '2026-12-19T16:00:00Z', performed_on: '2026-12-19' }],
    sessionExercises: [{ id: 'e1', session_id: 'live', exercise_id: 'press', sort_order: 0 }],
    sets: [
      { id: 's1', session_exercise_id: 'e1', set_index: 0, weight_kg: 50, reps: 10, is_done: true, is_warmup: false },
      { id: 's2', session_exercise_id: 'e1', set_index: 1, weight_kg: 40, reps: 8, is_done: true, is_warmup: true },
      { id: 's3', session_exercise_id: 'e1', set_index: 2, weight_kg: 50, reps: 9, is_done: false, is_warmup: false }
    ]
  });
  const stats = model.sessionLiveStats(bundle, bundle.sessions[0], '2026-12-19T16:01:28Z');
  assert.equal(stats.duration, 88);
  assert.equal(stats.reps, 10);
  assert.equal(stats.sets, 1);
  assert.equal(stats.volumeKg, 500);
  assert.equal(model.copyHasDash(model.formatFocusTarget({ target_sets: 4, rep_min: 10, rep_max: 12 }, null, 'en')), false);
});

test('newly added exercises default to 4 working sets', () => {
  const bundle = model.prepareBundle({
    exercises: [
      { id: 'bench', slug: 'barbell-bench-press', name_en: 'Bench', name_pt: 'Supino', muscle_group: 'chest', equipment: 'barbell' },
      { id: 'row', slug: 'barbell-row', name_en: 'Row', name_pt: 'Remada', muscle_group: 'upper_back', equipment: 'barbell' }
    ],
    routines: [{ id: 'push', kind: 'custom', name_en: 'Push', name_pt: 'Push' }],
    routineItems: [
      { id: 'ri-saved', routine_id: 'push', exercise_id: 'bench', sort_order: 0, target_sets: 3, rep_min: 8, rep_max: 12, rest_seconds: 90, count_unit: 'reps' },
      { id: 'ri-new', routine_id: 'push', exercise_id: 'row', sort_order: 1, rep_min: 8, rep_max: 12, rest_seconds: 90, count_unit: 'reps' }
    ]
  });
  const built = model.buildSessionFromRoutine({
    bundle,
    routine: bundle.routines[0],
    now: new Date('2026-12-19T16:00:00Z'),
    idFactory: ids(),
    lang: 'en',
    performedOn: '2026-12-19'
  });
  const next = model.prepareBundle({
    ...bundle,
    sessions: [built.session],
    sessionExercises: built.sessionExercises,
    sets: built.sets
  });
  const saved = next.sessionExercises.find((row) => row.exercise_id === 'bench');
  const added = next.sessionExercises.find((row) => row.exercise_id === 'row');
  assert.equal(model.setsFor(next, saved.id).length, 3);
  assert.equal(model.setsFor(next, added.id).length, 4);
  assert.equal(bundle.routineItems.find((row) => row.id === 'ri-saved').target_sets, 3);
});

test('tracking types match the catalog and fall back from slug heuristics', () => {
  assert.equal(model.trackingTypeOf({ slug: 'incline-walk', muscle_group: 'cardio' }), 'cardio_incline');
  assert.equal(model.trackingTypeOf({ slug: 'stair-climber', muscle_group: 'cardio' }), 'cardio_stairs');
  assert.equal(model.trackingTypeOf({ slug: 'plank', equipment: 'bodyweight' }), 'timed_hold');
  assert.equal(model.trackingTypeOf({ slug: 'side-plank', equipment: 'bodyweight' }), 'timed_hold');
  assert.equal(model.trackingTypeOf({ slug: 'push-up', equipment: 'bodyweight' }), 'bodyweight_reps');
  assert.equal(model.trackingTypeOf({ slug: 'assisted-pull-up', equipment: 'machine' }), 'assisted_reps');
  assert.equal(model.trackingTypeOf({ slug: 'barbell-bench-press', equipment: 'barbell' }), 'weighted_reps');
  assert.equal(model.trackingTypeOf({ slug: 'incline-walk', tracking_type: 'weighted_reps' }), 'cardio_incline');
  assert.equal(model.inferTrackingType({ name_en: 'Hotel treadmill', muscle_group: 'cardio' }), 'cardio_incline');
  assert.equal(model.defaultSetCount('cardio_incline', 3), 1);
  assert.equal(model.defaultSetCount('weighted_reps'), 4);
  assert.equal(model.defaultSetCount('bodyweight_reps', null), 4);
  assert.equal(model.defaultSetCount('timed_hold', 0), 4);
  assert.equal(model.defaultSetCount('weighted_reps', 3), 3);
  assert.equal(model.defaultTargets('weighted_reps').target_sets, 4);
  assert.equal(model.defaultTargets('timed_hold').target_sets, 4);
  assert.equal(model.defaultTargets('cardio_incline').target_sets, 1);
  assert.equal(model.countUnitForTracking('timed_hold'), 'seconds');
  assert.equal(model.countUnitForTracking('cardio_stairs'), 'minutes');
});

test('speed converts between mph and stored km/h', () => {
  const kph = model.speedToKph('3.0', 'en');
  assert.equal(kph, 4.83);
  assert.equal(model.formatSpeed(kph, 'en'), '3 mph');
  assert.equal(model.formatSpeed(4.83, 'pt'), '4.8 km/h');
  assert.equal(model.speedToKph('8', 'pt'), 8);
  assert.equal(model.displaySpeed(8, 'en'), 5);
});

test('logged lines format cardio, holds, bodyweight, assist, and loaded sets', () => {
  const walk = { slug: 'incline-walk', muscle_group: 'cardio', tracking_type: 'cardio_incline' };
  const stairs = { slug: 'stair-climber', muscle_group: 'cardio' };
  const plank = { slug: 'plank', equipment: 'bodyweight' };
  const push = { slug: 'push-up', equipment: 'bodyweight' };
  const assist = { slug: 'assisted-dip', equipment: 'machine' };
  const bench = { slug: 'barbell-bench-press', equipment: 'barbell' };
  assert.equal(
    model.formatTrackedSet({ duration_seconds: 1800, speed_kph: model.speedToKph(3, 'en'), incline_pct: 2 }, 'en', walk, 'minutes'),
    '30 min · 3 mph · 2% incline'
  );
  assert.equal(
    model.formatTrackedSet({ duration_seconds: 1200, level: 6 }, 'en', stairs, 'minutes'),
    '20 min · level 6'
  );
  assert.equal(model.formatPerformance([
    { duration_seconds: 45, reps: 45 },
    { duration_seconds: 40, reps: 40 },
    { duration_seconds: 45, reps: 45 }
  ], 'en', 'seconds', plank), '45 sec, 40 sec, 45 sec');
  assert.equal(model.formatTrackedSet({ reps: 12, weight_kg: 0 }, 'en', push, 'reps'), '12 reps');
  assert.equal(model.formatTrackedSet({ reps: 8, weight_kg: model.weightToKg(40, 'en') }, 'en', assist, 'reps'), '40 lb assist x 8');
  assert.equal(model.formatTrackedSet({ reps: 8, weight_kg: model.weightToKg(135, 'en') }, 'en', bench, 'reps'), '135 lb x 8');
  assert.equal(model.formatFocusTarget({ target_sets: 1, rep_min: 20, rep_max: 30, count_unit: 'minutes' }, null, 'en', walk), '20-30 min');
  assert.equal(model.formatFocusTarget({ target_sets: 3, rep_min: 30, rep_max: 45, count_unit: 'seconds' }, null, 'en', plank), '3 x 30-45 sec');
  assert.equal(model.formatCycleLine({ target_sets: 3, rep_min: 8, rep_max: 12, count_unit: 'reps' }, 0, 'en', push).includes('0 lb'), false);
  assert.equal(model.copyHasDash(model.formatTrackedSet({ duration_seconds: 1800, speed_kph: 4.83, incline_pct: 2 }, 'pt', walk, 'minutes')), false);
});

test('completed exercises and the next remaining lift follow checked sets', () => {
  const bundle = model.prepareBundle({
    exercises: [
      { id: 'curl', slug: 'seated-leg-curl', name_en: 'Seated Leg Curl', name_pt: 'Mesa flexora', muscle_group: 'hamstrings', equipment: 'machine' },
      { id: 'press', slug: 'leg-press-45', name_en: 'Leg Press', name_pt: 'Leg press', muscle_group: 'quads', equipment: 'machine' },
      { id: 'ext', slug: 'leg-extension', name_en: 'Leg Extension', name_pt: 'Cadeira extensora', muscle_group: 'quads', equipment: 'machine' }
    ],
    sessions: [{ id: 'live', status: 'active', started_at: '2026-12-19T16:00:00Z', performed_on: '2026-12-19' }],
    sessionExercises: [
      { id: 'e-curl', session_id: 'live', exercise_id: 'curl', sort_order: 0 },
      { id: 'e-press', session_id: 'live', exercise_id: 'press', sort_order: 1 },
      { id: 'e-ext', session_id: 'live', exercise_id: 'ext', sort_order: 2 }
    ],
    sets: [
      { id: 'c1', session_exercise_id: 'e-curl', set_index: 0, weight_kg: 30, reps: 10, is_done: true },
      { id: 'c2', session_exercise_id: 'e-curl', set_index: 1, weight_kg: 30, reps: 10, is_done: true },
      { id: 'p1', session_exercise_id: 'e-press', set_index: 0, weight_kg: 80, reps: 10, is_done: false },
      { id: 'x1', session_exercise_id: 'e-ext', set_index: 0, weight_kg: 25, reps: 12, is_done: true },
      { id: 'x2', session_exercise_id: 'e-ext', set_index: 1, weight_kg: 25, reps: 12, is_done: false }
    ]
  });
  const entries = model.sessionExercisesFor(bundle, 'live');
  assert.equal(model.entryIsComplete(bundle, 'e-curl'), true);
  assert.equal(model.entryIsComplete(bundle, 'e-press'), false);
  assert.equal(model.entryIsComplete(bundle, 'e-ext'), false);
  assert.equal(model.entryIsComplete(bundle, 'missing'), false);
  assert.equal(model.nextUncompletedEntry(bundle, entries, 'e-curl')?.id, 'e-press');
  assert.equal(model.nextUncompletedEntry(bundle, entries, 'e-ext')?.id, 'e-press');
  assert.deepEqual(model.sessionExerciseProgress(bundle, 'live'), { total: 3, completed: 1, remaining: 2 });
});

function navBundle(state) {
  const pressDone = state?.pressDone || [];
  const flyDone = state?.flyDone || [];
  const chestDone = state?.chestDone || [];
  const triDone = state?.triDone || [];
  return model.prepareBundle({
    exercises: [
      { id: 'press', slug: 'barbell-overhead-press', name_en: 'Seated Barbell Overhead Press', name_pt: 'Desenvolvimento', muscle_group: 'shoulders', equipment: 'barbell' },
      { id: 'fly', slug: 'cable-fly', name_en: 'Cable Fly', name_pt: 'Crucifixo no cabo', muscle_group: 'chest', equipment: 'cable' },
      { id: 'chest', slug: 'machine-chest-press', name_en: 'Machine Chest Press', name_pt: 'Supino na maquina', muscle_group: 'chest', equipment: 'machine' },
      { id: 'tri', slug: 'triceps-pushdown', name_en: 'Triceps Pushdown', name_pt: 'Triceps na polia', muscle_group: 'triceps', equipment: 'cable' }
    ],
    sessions: [{ id: 'live', status: 'active', started_at: '2026-12-19T16:00:00Z', performed_on: '2026-12-19' }],
    sessionExercises: [
      { id: 'e-press', session_id: 'live', exercise_id: 'press', sort_order: 0 },
      { id: 'e-fly', session_id: 'live', exercise_id: 'fly', sort_order: 1, superset_key: 'ss-chest' },
      { id: 'e-chest', session_id: 'live', exercise_id: 'chest', sort_order: 2, superset_key: 'ss-chest' },
      { id: 'e-tri', session_id: 'live', exercise_id: 'tri', sort_order: 3 }
    ],
    sets: [
      { id: 'p1', session_exercise_id: 'e-press', set_index: 0, weight_kg: 40, reps: 8, is_done: pressDone.includes(0) },
      { id: 'p2', session_exercise_id: 'e-press', set_index: 1, weight_kg: 40, reps: 8, is_done: pressDone.includes(1) },
      { id: 'p3', session_exercise_id: 'e-press', set_index: 2, weight_kg: 40, reps: 8, is_done: pressDone.includes(2) },
      { id: 'p4', session_exercise_id: 'e-press', set_index: 3, weight_kg: 40, reps: 8, is_done: pressDone.includes(3) },
      { id: 'f1', session_exercise_id: 'e-fly', set_index: 0, weight_kg: 15, reps: 12, is_done: flyDone.includes(0) },
      { id: 'f2', session_exercise_id: 'e-fly', set_index: 1, weight_kg: 15, reps: 12, is_done: flyDone.includes(1) },
      { id: 'c1', session_exercise_id: 'e-chest', set_index: 0, weight_kg: 40, reps: 12, is_done: chestDone.includes(0) },
      { id: 'c2', session_exercise_id: 'e-chest', set_index: 1, weight_kg: 40, reps: 12, is_done: chestDone.includes(1) },
      { id: 't1', session_exercise_id: 'e-tri', set_index: 0, weight_kg: 20, reps: 12, is_done: triDone.includes(0) }
    ]
  });
}

test('active workout navigation labels stay in workout order and never auto-advance', () => {
  const session = { id: 'live' };
  const mid = navBundle({ pressDone: [0, 1] });
  assert.equal(model.stickyNextAction(mid, session, 'e-press', 'en'), null);
  const midContext = model.focusContext(mid, session, 'e-press', 'en');
  assert.equal(midContext.setLine, 'Set 3 of 4');
  assert.equal(midContext.upNext, 'Cable Fly');
  assert.equal(model.restNextCue(mid, session, 'e-press', 'en').label, 'Next: Set 3 of 4');
  assert.equal(model.restEndAction(mid, session, 'e-press', 'en').kind, 'same');
  assert.equal(model.restEndAction(mid, session, 'e-press', 'en').focusSet, true);
  assert.equal(model.focusContext(mid, session, 'e-press', 'pt').setLine, 'Série 3 de 4');
  assert.equal(model.restNextCue(mid, session, 'e-press', 'pt').label, 'Próxima: Série 3 de 4');

  const pressDone = navBundle({ pressDone: [0, 1, 2, 3] });
  const pressNext = model.stickyNextAction(pressDone, session, 'e-press', 'en');
  assert.equal(pressNext.kind, 'next');
  assert.equal(pressNext.label, 'Next: Cable Fly');
  assert.equal(pressNext.targetId, 'e-fly');
  assert.equal(model.restNextCue(pressDone, session, 'e-press', 'en').label, 'Next: Cable Fly');
  assert.equal(model.restEndAction(pressDone, session, 'e-press', 'en').label, 'Next: Cable Fly');
  assert.equal(model.restEndAction(pressDone, session, 'e-press', 'en').landAtTop, true);
  assert.equal(model.restEndAction(pressDone, session, 'e-press', 'en').focusSet, false);
  assert.equal(model.stickyNextAction(pressDone, session, 'e-press', 'pt').label, 'Próximo: Crucifixo no cabo');

  const partnerOpen = navBundle({ pressDone: [0, 1, 2, 3], flyDone: [0], chestDone: [0, 1] });
  const partner = model.stickyNextAction(partnerOpen, session, 'e-chest', 'en');
  assert.equal(partner.kind, 'partner');
  assert.equal(partner.label, 'Go to Cable Fly');
  assert.equal(partner.targetId, 'e-fly');
  assert.equal(model.restNextCue(partnerOpen, session, 'e-chest', 'en').label, 'Next: Cable Fly (Superset)');
  assert.equal(model.stickyNextAction(partnerOpen, session, 'e-chest', 'pt').label, 'Ir para Crucifixo no cabo');

  const pairDone = navBundle({ pressDone: [0, 1, 2, 3], flyDone: [0, 1], chestDone: [0, 1] });
  const afterPair = model.stickyNextAction(pairDone, session, 'e-chest', 'en');
  assert.equal(afterPair.kind, 'next');
  assert.equal(afterPair.label, 'Next: Triceps Pushdown');
  assert.equal(model.restNextCue(pairDone, session, 'e-chest', 'en').label, 'Next: Triceps Pushdown');

  const allDone = navBundle({ pressDone: [0, 1, 2, 3], flyDone: [0, 1], chestDone: [0, 1], triDone: [0] });
  assert.equal(model.stickyNextAction(allDone, session, 'e-tri', 'en').kind, 'finish');
  assert.equal(model.stickyNextAction(allDone, session, 'e-tri', 'en').label, 'Finish workout');
  assert.equal(model.restNextCue(allDone, session, 'e-tri', 'en').label, 'All sets complete');
  assert.equal(model.restEndAction(allDone, session, 'e-tri', 'en').label, 'Finish workout');
  assert.equal(model.focusContext(allDone, session, 'e-tri', 'en').upNext, 'Last exercise');
  assert.equal(model.focusContext(allDone, session, 'e-tri', 'pt').upNext, 'Último exercício');
  assert.equal(model.copyHasDash(model.stickyNextAction(pressDone, session, 'e-press', 'en').label), false);
  assert.equal(model.copyHasDash(model.restNextCue(partnerOpen, session, 'e-chest', 'pt').label), false);
});

test('stale overnight sessions finish with a sensible duration and block a silent start hijack', () => {
  const session = {
    id: 'day2',
    status: 'active',
    routine_id: 'quads',
    title: 'Day 2: Quads and Hamstrings',
    started_at: '2026-12-20T16:00:00.000Z',
    ended_at: null,
    paused_at: null,
    paused_seconds: 0,
    performed_on: '2026-12-20',
    updated_at: '2026-12-20T18:00:00.000Z'
  };
  const bundle = model.emptyBundle();
  bundle.sessions.push(session);
  bundle.sessionExercises.push({ id: 'e1', session_id: 'day2', exercise_id: 'squat', sort_order: 0 });
  bundle.sets.push({
    id: 's1',
    session_exercise_id: 'e1',
    set_index: 0,
    weight_kg: 80,
    reps: 8,
    is_done: true,
    is_warmup: false,
    completed_at: '2026-12-20T18:00:00.000Z'
  });
  const now = new Date('2026-12-21T18:00:00.000Z');
  assert.equal(model.sessionIsStale(session, now, '2026-12-21'), true);
  assert.equal(model.startConflictsWithActive(session, 'glutes', '2026-12-21', now), true);
  assert.equal(model.startConflictsWithActive(session, 'quads', '2026-12-21', now), true);
  assert.equal(model.sessionDurationSeconds(bundle, session, now), 7500);
  const finished = model.applyOps(bundle, model.finishSessionOps(bundle, session, now));
  const saved = finished.sessions.find((row) => row.id === 'day2');
  assert.equal(saved.status, 'completed');
  assert.equal(saved.ended_at, '2026-12-20T18:05:00.000Z');
  assert.equal(model.durationSeconds(saved.started_at, saved.ended_at, now, saved), 7500);
  assert.equal(model.durationSeconds(saved.started_at, saved.ended_at, now, saved) < 4 * 3600, true);

  const bare = model.emptyBundle();
  const bareSession = { ...session, id: 'bare', updated_at: '2026-12-20T16:10:00.000Z' };
  bare.sessions.push(bareSession);
  bare.sessionExercises.push({ id: 'e2', session_id: 'bare', exercise_id: 'squat', sort_order: 0 });
  bare.sets.push({
    id: 's2',
    session_exercise_id: 'e2',
    set_index: 0,
    weight_kg: 80,
    reps: 8,
    is_done: true,
    is_warmup: false
  });
  const capped = model.applyOps(bare, model.finishSessionOps(bare, bareSession, now));
  const cappedSaved = capped.sessions.find((row) => row.id === 'bare');
  const cappedDuration = model.durationSeconds(cappedSaved.started_at, cappedSaved.ended_at, now, cappedSaved);
  assert.equal(cappedDuration <= model.STALE_SESSION_SECONDS, true);
  assert.equal(cappedDuration > 0, true);

  const sameDay = {
    ...session,
    id: 'today',
    performed_on: '2026-12-21',
    started_at: '2026-12-21T16:00:00.000Z',
    updated_at: '2026-12-21T16:40:00.000Z'
  };
  assert.equal(model.startConflictsWithActive(sameDay, 'quads', '2026-12-21', new Date('2026-12-21T16:50:00.000Z')), false);
  assert.equal(model.startConflictsWithActive(sameDay, 'glutes', '2026-12-21', new Date('2026-12-21T16:50:00.000Z')), true);
});

test('user rest preference defaults to 90 seconds and ignores cardio', () => {
  assert.equal(model.REST_DEFAULT_SECONDS, 90);
  assert.equal(model.clampRestSeconds(null), 90);
  assert.equal(model.clampRestSeconds(5), 15);
  assert.equal(model.clampRestSeconds(900), 600);
  assert.equal(model.clampRestSeconds(120), 120);
  assert.deepEqual(model.REST_PRESETS, [45, 60, 90, 120, 150, 180]);
  const press = { slug: 'barbell-overhead-press', equipment: 'barbell' };
  const walk = { slug: 'incline-walk', muscle_group: 'cardio' };
  const stairs = { slug: 'stair-climber', muscle_group: 'cardio' };
  assert.equal(model.restSecondsForLoggedSet({ mode: 'user', userSeconds: 90, entry: { rest_seconds: 60 }, exercise: press }), 90);
  assert.equal(model.restSecondsForLoggedSet({ mode: 'user', userSeconds: 120, entry: { rest_seconds: 60 }, exercise: press }), 120);
  assert.equal(model.restSecondsForLoggedSet({ mode: 'exercise', userSeconds: 90, entry: { rest_seconds: 60 }, exercise: press }), 60);
  assert.equal(model.restSecondsForLoggedSet({ mode: 'user', userSeconds: 90, entry: { rest_seconds: 0 }, exercise: walk }), 0);
  assert.equal(model.restSecondsForLoggedSet({ mode: 'exercise', userSeconds: 90, entry: { rest_seconds: 45 }, exercise: stairs }), 0);
});

test('legacy cardio reps still format as minutes when duration is missing', () => {
  const walk = { slug: 'incline-walk', muscle_group: 'cardio' };
  assert.equal(model.durationSecondsOf({ reps: 30 }, 'cardio_incline', 'reps'), 1800);
  assert.equal(model.formatTrackedSet({ reps: 30 }, 'en', walk, 'reps'), '30 min');
  const parsed = model.parseTrackedDraft({ minutes: '25', speed: '3', incline: '2' }, 'en', walk);
  assert.equal(parsed.errors.length, 0);
  assert.equal(parsed.duration_seconds, 1500);
  assert.equal(parsed.speed_kph, 4.83);
  assert.equal(parsed.incline_pct, 2);
});

function extraLibrary() {
  const bundle = dayBundle();
  bundle.exercises.push(
    { id: 'pushup', slug: 'push-up', name_en: 'Push-up', name_pt: 'Flexao', muscle_group: 'chest', equipment: 'bodyweight' },
    { id: 'assist', slug: 'assisted-pull-up', name_en: 'Assisted pull-up', name_pt: 'Barra assistida', muscle_group: 'upper_back', equipment: 'machine' },
    { id: 'stairs', slug: 'stair-climber', name_en: 'Stair climber', name_pt: 'Escada', muscle_group: 'cardio', equipment: 'machine' }
  );
  return model.prepareBundle(bundle);
}

function saveExtra(bundle, exerciseId, sets, extra) {
  const exercise = model.exerciseMap(bundle).get(exerciseId);
  const built = model.buildExtraWorkSession({
    exercise,
    sets,
    note: extra?.note || '',
    lang: extra?.lang || 'en',
    now: extra?.now || new Date('2026-12-18T20:00:00.000Z'),
    idFactory: extra?.idFactory || ids(),
    performedOn: extra?.performedOn || '2026-12-18'
  });
  assert.equal(built.errors.length, 0, built.errors.join(','));
  return {
    built,
    bundle: model.applyOps(bundle, model.sessionToOps(built, built.session.ended_at))
  };
}

test('extra work sessions save tracking types without advancing the split', () => {
  const today = '2026-12-18';
  let bundle = extraLibrary();
  const nextId = ids();
  assert.equal(model.nextPlanRoutine(bundle).slug, 'bb-back');

  const pull = saveExtra(bundle, 'pullup', [{ reps: '8' }, { reps: '6' }], { idFactory: nextId });
  bundle = pull.bundle;
  assert.equal(pull.built.session.routine_id, null);
  assert.equal(pull.built.session.status, 'completed');
  assert.equal(pull.built.session.title, 'Extra: Pull-up');
  assert.equal(pull.built.session.performed_on, today);
  assert.equal(pull.built.session.did_cardio, false);
  assert.equal(pull.built.sessionExercises[0].count_unit, 'reps');
  assert.equal(pull.built.sets.every((row) => row.is_done && row.completed_at), true);
  assert.equal(model.nextPlanRoutine(bundle).slug, 'bb-back');

  const push = saveExtra(bundle, 'pushup', [{ reps: '15', weight: '10' }], { lang: 'en', idFactory: nextId });
  bundle = push.bundle;
  assert.equal(push.built.session.title, 'Extra: Push-up');
  assert.equal(push.built.sets[0].weight_kg, model.weightToKg(10, 'en'));
  assert.equal(push.built.sessionExercises[0].count_unit, 'reps');

  const assist = saveExtra(bundle, 'assist', [{ reps: '8', weight: '40' }], { idFactory: nextId });
  bundle = assist.bundle;
  assert.equal(assist.built.session.title, 'Extra: Assisted pull-up');
  assert.equal(assist.built.sets[0].weight_kg, model.weightToKg(40, 'en'));

  const plank = saveExtra(bundle, 'plank', [{ seconds: '45', weight: '' }], { idFactory: nextId });
  bundle = plank.bundle;
  assert.equal(plank.built.sessionExercises[0].count_unit, 'seconds');
  assert.equal(plank.built.sets[0].duration_seconds, 45);
  assert.equal(plank.built.sets[0].reps, 45);

  const walk = saveExtra(bundle, 'walk', [{ minutes: '40', speed: '3.2', incline: '8' }], {
    now: new Date('2026-12-18T21:00:00.000Z'),
    idFactory: nextId
  });
  bundle = walk.bundle;
  assert.equal(walk.built.session.title, 'Extra: Incline walk');
  assert.equal(walk.built.session.did_cardio, true);
  assert.equal(walk.built.sessionExercises[0].count_unit, 'minutes');
  assert.equal(walk.built.sets[0].duration_seconds, 2400);
  assert.equal(walk.built.sets[0].speed_kph, model.speedToKph(3.2, 'en'));
  assert.equal(walk.built.sets[0].incline_pct, 8);
  assert.equal(walk.built.session.ended_at, '2026-12-18T21:00:00.000Z');
  assert.equal(walk.built.session.started_at, '2026-12-18T20:20:00.000Z');

  const stairs = saveExtra(bundle, 'stairs', [{ minutes: '12', level: '7' }], { lang: 'pt', idFactory: nextId });
  bundle = stairs.bundle;
  assert.equal(stairs.built.session.title, 'Extra: Escada');
  assert.equal(stairs.built.sets[0].duration_seconds, 720);
  assert.equal(stairs.built.sets[0].level, 7);
  assert.equal(stairs.built.sessionExercises[0].count_unit, 'minutes');

  assert.equal(model.nextPlanRoutine(bundle).slug, 'bb-back');
  assert.equal(model.extraSessionsOnDate(bundle, today).length, 6);
  assert.equal(model.planCycleView(bundle, null, today, 'en').selected.slug, 'bb-back');
  assert.equal(model.copyHasDash(pull.built.session.title), false);
  assert.equal(model.copyHasDash(stairs.built.session.title), false);
});

test('today totals combine the planned workout and stacked extra work', () => {
  const today = '2026-12-18';
  let bundle = extraLibrary();
  bundle = addSession(bundle, {
    id: 'plan',
    status: 'completed',
    routine_id: 'back',
    title: 'Day 1: Back',
    performed_on: today,
    started_at: '2026-12-18T16:00:00Z',
    ended_at: '2026-12-18T17:00:00Z'
  }, [{ exerciseId: 'row', weightKg: 50, reps: 10 }]);
  const nextId = ids();
  bundle = saveExtra(bundle, 'pullup', [{ reps: '8' }, { reps: '7' }], { idFactory: nextId }).bundle;
  bundle = saveExtra(bundle, 'walk', [{ minutes: '40', speed: '3', incline: '6' }], { idFactory: nextId }).bundle;

  const totals = model.todayTotals(bundle, today);
  assert.equal(totals.sessionCount, 3);
  assert.equal(totals.extraCount, 2);
  assert.equal(totals.setCount, 4);
  assert.equal(totals.reps, 25);
  assert.equal(totals.volumeKg, 500);
  assert.equal(totals.cardioMinutes, 40);
  assert.equal(model.nextPlanRoutine(bundle).slug, 'bb-quads');
  assert.equal(model.weekSnapshot(bundle, '2026-12-14', '2026-12-20').sessions, 3);
  assert.equal(model.historySessions(bundle.sessions).length, 3);
  assert.equal(model.exerciseBests(bundle, 'pullup').sessions, 1);
});

test('metric extra cardio stores kph while English drafts stay in mph', () => {
  const bundle = extraLibrary();
  const walk = model.exerciseMap(bundle).get('walk');
  const built = model.buildExtraWorkSession({
    exercise: walk,
    sets: [{ minutes: '30', speed: '5', incline: '4' }],
    lang: 'pt',
    now: new Date('2026-12-18T19:00:00.000Z'),
    idFactory: ids(),
    performedOn: '2026-12-18'
  });
  assert.equal(built.errors.length, 0);
  assert.equal(built.sets[0].speed_kph, 5);
  const draft = model.extraDraftFromLast(walk, built.sets[0], 'en');
  assert.equal(draft.speed, '3.1');
  assert.equal(draft.minutes, '30');
});

function searchCatalog() {
  return [
    { id: 'abd', slug: 'hip-abductor-machine', name_en: 'Hip abductor machine (hip abduction)', name_pt: 'Cadeira abdutora', muscle_group: 'glutes', equipment: 'machine', setup_note: 'Seat 4, pad on the outer thigh' },
    { id: 'add', slug: 'hip-adductor-machine', name_en: 'Hip adductor machine (hip adduction)', name_pt: 'Cadeira adutora', muscle_group: 'glutes', equipment: 'machine' },
    { id: 'kneel', slug: 'kneeling-leg-curl', name_en: 'Kneeling leg curl', name_pt: 'Flexora ajoelhada', muscle_group: 'hamstrings', equipment: 'machine' },
    { id: 'lying', slug: 'lying-leg-curl', name_en: 'Lying leg curl', name_pt: 'Mesa flexora', muscle_group: 'hamstrings', equipment: 'machine' },
    { id: 'lat', slug: 'lat-pulldown', name_en: 'Lat pulldown', name_pt: 'Puxada alta', muscle_group: 'upper_back', equipment: 'cable' },
    { id: 'pushdown', slug: 'triceps-pushdown', name_en: 'Triceps pushdown', name_pt: 'Triceps na polia', muscle_group: 'triceps', equipment: 'cable' },
    { id: 'skull', slug: 'skull-crusher', name_en: 'EZ-bar skull crusher', name_pt: 'Triceps testa', muscle_group: 'triceps', equipment: 'barbell' },
    { id: 'lying-tri', slug: 'lying-triceps-extension', name_en: 'Lying triceps extension', name_pt: 'Extensao de triceps deitada', muscle_group: 'triceps', equipment: 'barbell' },
    { id: 'db-curl', slug: 'dumbbell-curl', name_en: 'Dumbbell curl', name_pt: 'Rosca com halteres', muscle_group: 'biceps', equipment: 'dumbbell' },
    { id: 'ez', slug: 'ez-bar-curl', name_en: 'EZ-bar curl', name_pt: 'Rosca direta na barra W', muscle_group: 'biceps', equipment: 'barbell' },
    { id: 'bb-curl', slug: 'barbell-curl', name_en: 'Barbell curl', name_pt: 'Rosca direta com barra', muscle_group: 'biceps', equipment: 'barbell' },
    { id: 'leg-ext', slug: 'leg-extension', name_en: 'Leg extension', name_pt: 'Cadeira extensora', muscle_group: 'quads', equipment: 'machine' },
    { id: 'rdl', slug: 'romanian-deadlift', name_en: 'Romanian deadlift', name_pt: 'Levantamento terra romeno', muscle_group: 'hamstrings', equipment: 'barbell' },
    { id: 'db-rdl', slug: 'dumbbell-rdl', name_en: 'Dumbbell Romanian deadlift', name_pt: 'Romeno com halteres', muscle_group: 'hamstrings', equipment: 'dumbbell' },
    { id: 'calf', slug: 'standing-calf-raise', name_en: 'Standing calf raise', name_pt: 'Panturrilha em pe', muscle_group: 'calves', equipment: 'machine' },
    { id: 'delt', slug: 'dumbbell-lateral-raise', name_en: 'Dumbbell lateral raise', name_pt: 'Elevacao lateral com halteres', muscle_group: 'shoulders', equipment: 'dumbbell' },
    { id: 'pec', slug: 'pec-deck', name_en: 'Pec deck', name_pt: 'Crucifixo na maquina', muscle_group: 'chest', equipment: 'machine' },
    { id: 'chest', slug: 'machine-chest-press', name_en: 'Machine chest press', name_pt: 'Supino na maquina', muscle_group: 'chest', equipment: 'machine' },
    { id: 'hack', slug: 'hack-squat', name_en: 'Hack squat', name_pt: 'Agachamento no hack', muscle_group: 'quads', equipment: 'machine' },
    { id: 'smith', slug: 'smith-machine-squat', name_en: 'Smith machine squat', name_pt: 'Agachamento no Smith', muscle_group: 'quads', equipment: 'machine' },
    { id: 'mlr', slug: 'machine-lateral-raise', name_en: 'Matrix lateral raise machine (seated)', name_pt: 'Elevacao lateral na maquina Matrix (sentado)', muscle_group: 'shoulders', equipment: 'machine' },
    { id: 'mbe', slug: 'machine-back-extension', name_en: 'Matrix back extension machine (seated)', name_pt: 'Extensao lombar na maquina Matrix (sentado)', muscle_group: 'lower_back', equipment: 'machine' },
    { id: 'be', slug: 'back-extension', name_en: '45-degree back extension', name_pt: 'Hiperextensao a 45 graus', muscle_group: 'lower_back', equipment: 'bodyweight' },
    { id: 'lr', slug: 'lateral-raise', name_en: 'Dumbbell lateral raise', name_pt: 'Elevacao lateral com halteres', muscle_group: 'shoulders', equipment: 'dumbbell' },
    { id: 'clr', slug: 'cable-lateral-raise', name_en: 'Cable lateral raise', name_pt: 'Elevacao lateral no cabo', muscle_group: 'shoulders', equipment: 'cable' },
    { id: 'row', slug: 'seated-cable-row', name_en: 'Seated cable row', name_pt: 'Remada sentada', muscle_group: 'upper_back', equipment: 'cable' },
    { id: 'fmlp', slug: 'freemotion-lat-pulldown', name_en: 'FreeMotion lat pulldown (wide)', name_pt: 'Puxada aberta na FreeMotion (sentado)', muscle_group: 'upper_back', equipment: 'machine' },
    { id: 'fmhr', slug: 'freemotion-high-row', name_en: 'FreeMotion high row (inner)', name_pt: 'Remada alta na FreeMotion (sentado)', muscle_group: 'upper_back', equipment: 'machine' },
    { id: 'hhr', slug: 'hammer-iso-lateral-high-row', name_en: 'Hammer Strength Iso-Lateral High Row', name_pt: 'Remada alta articulada Hammer Strength', muscle_group: 'upper_back', equipment: 'machine' },
    { id: 'nlp', slug: 'neutral-lat-pulldown', name_en: 'Neutral-grip lat pulldown', name_pt: 'Puxada alta neutra', muscle_group: 'upper_back', equipment: 'cable' },
    { id: 'glute', slug: 'glute-bridge', name_en: 'Glute bridge', name_pt: 'Ponte de gluteos', muscle_group: 'glutes', equipment: 'bodyweight' },
    { id: 'hidden', slug: 'archived-abductor', name_en: 'Archived abductor', name_pt: 'Abdutora oculta', muscle_group: 'glutes', equipment: 'machine', is_archived: true },
    { id: 'alpha-a', slug: 'cable-abduction', name_en: 'Cable abduction', name_pt: 'Abducao no cabo', muscle_group: 'glutes', equipment: 'cable' },
    { id: 'alpha-z', slug: 'machine-abduction', name_en: 'Machine abduction', name_pt: 'Abducao na maquina', muscle_group: 'glutes', equipment: 'machine' }
  ];
}

function searchIds(query, extra) {
  return model.filterExercises(searchCatalog(), { query, lang: 'en', ...extra }).map((row) => row.id);
}

test('exercise search finds abductor and adductor word forms', () => {
  for (const query of ['abductor', 'abduction', 'abduct', 'hip abd']) {
    assert.equal(searchIds(query).includes('abd'), true, query);
  }
  for (const query of ['adductor', 'adduction', 'adduct']) {
    assert.equal(searchIds(query).includes('add'), true, query);
  }
  assert.equal(searchIds('curls').includes('db-curl'), true);
  assert.equal(searchIds('curls').includes('ez'), true);
  assert.equal(searchIds('extensions').includes('leg-ext'), true);
  assert.equal(searchIds('extensions').includes('lying-tri'), true);
});

test('exercise search matches multi word queries in any order', () => {
  assert.deepEqual(searchIds('curl leg kneeling'), ['kneel']);
  assert.equal(searchIds('lat pull').includes('lat'), true);
});

test('exercise search ignores accents and punctuation', () => {
  assert.equal(searchIds('Cadeira abdutora').includes('abd'), true);
  assert.equal(searchIds('cadeira ABDUTORA').includes('abd'), true);
  assert.equal(searchIds('ez bar').includes('ez'), true);
  assert.equal(searchIds('EZ-bar').includes('ez'), true);
  assert.equal(searchIds('hip abductor machine (hip abduction)').includes('abd'), true);
});

test('exercise search covers slug muscle equipment and setup note', () => {
  assert.equal(searchIds('hip-abductor-machine').includes('abd'), true);
  assert.equal(searchIds('glutes').includes('abd'), true);
  assert.equal(searchIds('glutes').includes('glute'), true);
  assert.equal(searchIds('hamstrings').includes('lying'), true);
  assert.equal(searchIds('posterior').includes('lying'), true);
  assert.equal(searchIds('machine').includes('abd'), true);
  assert.equal(searchIds('cable').includes('lat'), true);
  assert.equal(searchIds('dumbbell').includes('db-curl'), true);
  assert.equal(searchIds('seat 4').includes('abd'), true);
});

test('exercise search understands common gym aliases', () => {
  assert.equal(searchIds('outer thigh').includes('abd'), true);
  assert.equal(searchIds('inner thigh').includes('add'), true);
  assert.equal(searchIds('RDL').includes('rdl'), true);
  assert.equal(searchIds('RDL').includes('db-rdl'), true);
  assert.equal(searchIds('DB').includes('db-curl'), true);
  assert.equal(searchIds('BB').includes('bb-curl'), true);
  assert.equal(searchIds('skull crusher').includes('skull'), true);
  assert.equal(searchIds('skull crusher').includes('lying-tri'), true);
  assert.equal(searchIds('lying triceps extension').includes('skull'), true);
  assert.equal(searchIds('pulldown').includes('lat'), true);
  assert.equal(searchIds('pull down').includes('lat'), true);
  assert.equal(searchIds('pushdown').includes('pushdown'), true);
  assert.equal(searchIds('push down').includes('pushdown'), true);
  assert.equal(searchIds('ham curl').includes('lying'), true);
  assert.equal(searchIds('leg curl').includes('kneel'), true);
  assert.equal(searchIds('calf').includes('calf'), true);
  assert.equal(searchIds('calves').includes('calf'), true);
  assert.equal(searchIds('delts').includes('delt'), true);
  assert.equal(searchIds('shoulders').includes('delt'), true);
  assert.equal(searchIds('lats').includes('lat'), true);
  assert.equal(searchIds('lats').includes('row'), true);
  assert.equal(searchIds('pec').includes('chest'), true);
  assert.equal(searchIds('chest').includes('pec'), true);
  assert.equal(searchIds('hack').includes('hack'), true);
  assert.equal(searchIds('smith').includes('smith'), true);
});

test('exercise search tolerates small typos', () => {
  assert.equal(searchIds('abducter').includes('abd'), true);
  assert.equal(searchIds('hamstirng').includes('lying'), true);
  assert.equal(searchIds('tricep').includes('pushdown'), true);
  assert.equal(searchIds('tricep').includes('skull'), true);
});

test('machine lateral raise and back extension search find the Matrix gym machines', () => {
  for (const query of ['lateral raise machine', 'matrix lateral']) {
    assert.equal(searchIds(query).includes('mlr'), true, query);
  }
  for (const query of ['back extension machine', 'lower back', 'hyperextension']) {
    const ids = searchIds(query);
    assert.equal(ids.includes('mbe'), true, query);
    assert.equal(ids.includes('be'), true, query);
  }
});

test('machine lateral raise and back extension swap with the matching free weight moves', () => {
  const library = [
    { id: 'clr', slug: 'cable-lateral-raise', name_en: 'Cable lateral raise', muscle_group: 'shoulders', equipment: 'cable' },
    { id: 'lr', slug: 'lateral-raise', name_en: 'Dumbbell lateral raise', muscle_group: 'shoulders', equipment: 'dumbbell' },
    { id: 'mlr', slug: 'machine-lateral-raise', name_en: 'Matrix lateral raise machine (seated)', muscle_group: 'shoulders', equipment: 'machine' },
    { id: 'face', slug: 'face-pull', name_en: 'Face pull', muscle_group: 'shoulders', equipment: 'cable' },
    { id: 'be', slug: 'back-extension', name_en: '45-degree back extension', muscle_group: 'lower_back', equipment: 'bodyweight' },
    { id: 'mbe', slug: 'machine-back-extension', name_en: 'Matrix back extension machine (seated)', muscle_group: 'lower_back', equipment: 'machine' },
    { id: 'rdl', slug: 'romanian-deadlift', name_en: 'Romanian deadlift', muscle_group: 'hamstrings', equipment: 'barbell' }
  ];
  const cable = model.swapAlternates(library, library[0]).map((row) => row.slug);
  const dumbbell = model.swapAlternates(library, library[1]).map((row) => row.slug);
  const machineRaise = model.swapAlternates(library, library[2]).map((row) => row.slug);
  assert.equal(cable.includes('machine-lateral-raise'), true);
  assert.equal(dumbbell.includes('machine-lateral-raise'), true);
  assert.equal(machineRaise.includes('cable-lateral-raise'), true);
  assert.equal(machineRaise.includes('lateral-raise'), true);
  const fortyFive = model.swapAlternates(library, library[4]).map((row) => row.slug);
  const seated = model.swapAlternates(library, library[5]).map((row) => row.slug);
  assert.equal(fortyFive.includes('machine-back-extension'), true);
  assert.equal(seated.includes('back-extension'), true);
});

test('FreeMotion search finds the Genesis DS pulldown and high row', () => {
  for (const query of ['freemotion', 'free motion', 'genesis ds']) {
    const ids = searchIds(query);
    assert.equal(ids.includes('fmlp'), true, query);
    assert.equal(ids.includes('fmhr'), true, query);
  }
  for (const query of ['wide lat pulldown', 'wide pulldown', 'puxada aberta']) {
    assert.equal(searchIds(query).includes('fmlp'), true, query);
  }
  for (const query of ['inner high row', 'high row', 'seated high row', 'remada alta']) {
    assert.equal(searchIds(query).includes('fmhr'), true, query);
  }
});

test('FreeMotion pulldown and high row swap with the matching pull and row moves', () => {
  const library = [
    { id: 'fmlp', slug: 'freemotion-lat-pulldown', name_en: 'FreeMotion lat pulldown (wide)', muscle_group: 'upper_back', equipment: 'machine' },
    { id: 'lat', slug: 'lat-pulldown', name_en: 'Lat pulldown', muscle_group: 'upper_back', equipment: 'cable' },
    { id: 'nlp', slug: 'neutral-lat-pulldown', name_en: 'Neutral-grip lat pulldown', muscle_group: 'upper_back', equipment: 'cable' },
    { id: 'assist', slug: 'assisted-pull-up', name_en: 'Assisted pull-up', muscle_group: 'upper_back', equipment: 'machine' },
    { id: 'sap', slug: 'straight-arm-pulldown', name_en: 'Straight-arm pulldown', muscle_group: 'upper_back', equipment: 'cable' },
    { id: 'fmhr', slug: 'freemotion-high-row', name_en: 'FreeMotion high row (inner)', muscle_group: 'upper_back', equipment: 'machine' },
    { id: 'hhr', slug: 'hammer-iso-lateral-high-row', name_en: 'Hammer Strength Iso-Lateral High Row', muscle_group: 'upper_back', equipment: 'machine' },
    { id: 'row', slug: 'seated-cable-row', name_en: 'Seated cable row', muscle_group: 'upper_back', equipment: 'cable' },
    { id: 'mrow', slug: 'machine-row', name_en: 'Machine row', muscle_group: 'upper_back', equipment: 'machine' }
  ];
  const pulldown = model.swapAlternates(library, library[0]).map((row) => row.slug);
  assert.equal(pulldown.includes('lat-pulldown'), true);
  assert.equal(pulldown.includes('neutral-lat-pulldown'), true);
  assert.equal(pulldown.includes('assisted-pull-up'), true);
  assert.equal(model.swapAlternates(library, library[1]).some((row) => row.slug === 'freemotion-lat-pulldown'), true);
  assert.equal(model.swapAlternates(library, library[2]).some((row) => row.slug === 'freemotion-lat-pulldown'), true);
  const highRow = model.swapAlternates(library, library[5]).map((row) => row.slug);
  assert.equal(highRow.includes('hammer-iso-lateral-high-row'), true);
  assert.equal(highRow.includes('seated-cable-row'), true);
  assert.equal(highRow.includes('machine-row'), true);
  assert.equal(model.swapAlternates(library, library[6]).some((row) => row.slug === 'freemotion-high-row'), true);
  assert.equal(model.swapAlternates(library, library[7]).some((row) => row.slug === 'freemotion-high-row'), true);
});

test('hack squat search ranks the Murray hack squat first', () => {
  const rows = [
    { id: 'hack', slug: 'hack-squat', name_en: 'Hack squat', name_pt: 'Agachamento no hack', muscle_group: 'quads', equipment: 'machine' },
    { id: 'smith', slug: 'smith-machine-squat', name_en: 'Smith machine squat', name_pt: 'Agachamento no Smith', muscle_group: 'quads', equipment: 'machine' },
    { id: 'goblet', slug: 'goblet-squat', name_en: 'Goblet squat', name_pt: 'Agachamento goblet', muscle_group: 'quads', equipment: 'dumbbell' },
    { id: 'front', slug: 'front-squat', name_en: 'Front squat', name_pt: 'Agachamento frontal', muscle_group: 'quads', equipment: 'barbell' },
    { id: 'back', slug: 'back-squat', name_en: 'Barbell back squat', name_pt: 'Agachamento livre', muscle_group: 'quads', equipment: 'barbell' },
    { id: 'press', slug: 'leg-press-45', name_en: '45-degree leg press', name_pt: 'Leg press 45', muscle_group: 'quads', equipment: 'machine' }
  ];
  for (const query of ['hack', 'hack squat', 'hack sq']) {
    const ranked = model.filterExercises(rows, { query, lang: 'en' });
    assert.equal(ranked[0]?.slug, 'hack-squat', query);
  }
});

test('exercise search ranks exact and name start matches first', () => {
  const ranked = model.filterExercises(searchCatalog(), { query: 'cable abduction', lang: 'en' });
  assert.equal(ranked[0].id, 'alpha-a');
  const start = model.filterExercises([
    { id: 'start', slug: 'abductor-machine', name_en: 'Abductor machine', name_pt: 'Maquina abdutora', muscle_group: 'glutes', equipment: 'machine' },
    { id: 'mid', slug: 'hip-abductor-machine', name_en: 'Hip abductor machine (hip abduction)', name_pt: 'Cadeira abdutora', muscle_group: 'glutes', equipment: 'machine' }
  ], { query: 'abductor', lang: 'en' });
  assert.equal(start[0].id, 'start');
  const whole = model.filterExercises([
    { id: 'word', slug: 'hip-abductor-machine', name_en: 'Hip abductor machine', name_pt: 'Cadeira abdutora', muscle_group: 'glutes', equipment: 'machine' },
    { id: 'field', slug: 'glute-bridge', name_en: 'Glute bridge', name_pt: 'Ponte de gluteos', muscle_group: 'glutes', equipment: 'bodyweight', setup_note: 'abductor pad' }
  ], { query: 'abductor', lang: 'en' });
  assert.equal(whole[0].id, 'word');
  const fuzzy = model.filterExercises([
    { id: 'exact', slug: 'hip-abductor-machine', name_en: 'Hip abductor machine', name_pt: 'Cadeira abdutora', muscle_group: 'glutes', equipment: 'machine' },
    { id: 'typo-only', slug: 'outer-thigh', name_en: 'Outer thigh press', name_pt: 'Coxa externa', muscle_group: 'glutes', equipment: 'machine' }
  ], { query: 'abducter', lang: 'en' });
  assert.equal(fuzzy[0].id, 'exact');
  const tied = model.filterExercises(searchCatalog(), { query: 'abduction', lang: 'en' }).map((row) => row.name_en);
  const abductionNames = tied.filter((name) => /abduction/i.test(name));
  assert.deepEqual(abductionNames, [...abductionNames].sort((a, b) => a.localeCompare(b)));
});

test('workout alert wav is the bip bip BOOP pattern', () => {
  const file = new URL('../assets/workout-alert.wav', import.meta.url);
  assert.equal(existsSync(file), true);
  const buf = readFileSync(file);
  assert.equal(buf.toString('ascii', 0, 4), 'RIFF');
  assert.equal(buf.toString('ascii', 8, 12), 'WAVE');
  const channels = buf.readUInt16LE(22);
  const rate = buf.readUInt32LE(24);
  const bits = buf.readUInt16LE(34);
  const dataSize = buf.readUInt32LE(40);
  const duration = dataSize / (rate * (bits / 8) * channels);
  assert.equal(channels, 1);
  assert.equal(rate, 44100);
  assert.equal(bits, 16);
  assert.equal(duration > 0.58 && duration < 0.62, true, String(duration));
  let peak = 0;
  for (let i = 44; i + 1 < buf.length; i += 2) {
    peak = Math.max(peak, Math.abs(buf.readInt16LE(i)));
  }
  assert.equal(peak >= 29100 && peak <= 29200, true, String(peak));
});

test('exercise search keeps muscle equipment and archive filters', () => {
  const gluteMachine = searchIds('abductor', { muscle: 'glutes', equipment: 'machine' });
  assert.equal(gluteMachine.includes('abd'), true);
  assert.equal(gluteMachine.includes('alpha-a'), false);
  assert.equal(searchIds('abductor').includes('hidden'), false);
  assert.equal(searchIds('abductor', { includeArchived: true }).includes('hidden'), true);
  const empty = model.filterExercises(searchCatalog(), { query: '', lang: 'en' }).map((row) => row.name_en);
  assert.deepEqual(empty, [...empty].sort((a, b) => a.localeCompare(b)));
  const started = Date.now();
  const many = Array.from({ length: 300 }, (_, index) => ({
    id: `n${index}`,
    slug: `sample-move-${index}`,
    name_en: `Sample move ${index}`,
    name_pt: `Movimento ${index}`,
    muscle_group: 'core',
    equipment: 'bodyweight'
  }));
  many.push(searchCatalog()[0]);
  assert.equal(model.filterExercises(many, { query: 'abductor', lang: 'en' })[0].id, 'abd');
  assert.equal(Date.now() - started < 250, true);
});

