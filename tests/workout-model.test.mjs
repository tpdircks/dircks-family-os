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
  assert.match(smith.primary, /smith-machine-squat\/eos\.webp$/);
  assert.equal(smith.steps.length, 2);
  const cases = {
    'back-extension': '45-degree back extension demonstration at the gym',
    'hammer-chest-supported-row': 'Hammer Strength chest-supported row demonstration at the gym',
    'booty-builder-hip-thrust': 'Barbell hip thrust on a flat bench demonstration at the gym',
    'lying-leg-curl': 'Plate-loaded lying leg curl demonstration at the gym'
  };
  for (const [slug, alt] of Object.entries(cases)) {
    const visual = model.exerciseImage({ slug, muscle_group: 'glutes' });
    assert.match(visual.primary, new RegExp(`${slug}/eos\\.webp$`));
    assert.equal(visual.alt, alt);
    assert.equal(visual.steps.length, 2);
    const file = new URL(`../${visual.primary}`, import.meta.url);
    assert.equal(existsSync(file), true, slug);
    assert.equal(model.copyHasDash(alt), false);
  }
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

test('a missing column is not treated as a missing workout table', () => {
  assert.equal(model.isUnknownColumn({
    code: 'PGRST204',
    message: "Could not find the 'set_kind' column of 'workout_sets' in the schema cache"
  }), true);
  assert.equal(model.isMissingRelation({
    code: 'PGRST204',
    message: "Could not find the 'set_kind' column of 'workout_sets' in the schema cache"
  }), false);
  assert.equal(model.isMissingRelation({
    code: 'PGRST205',
    message: "Could not find the table 'family_api.workout_sets' in the schema cache"
  }), true);
});

test('rest is remembered per exercise and the countdown uses a deadline', () => {
  const bundle = demoBundle();
  bundle.exercises[0].default_rest_seconds = 75;
  assert.equal(model.restForExercise(bundle, 'bench', 180), 75);
  const plain = demoBundle();
  plain.sessions.push({ id: 'old', status: 'completed', performed_on: '2026-12-10', started_at: '2026-12-10T16:00:00Z' });
  plain.sessionExercises.push({ id: 'old-e', session_id: 'old', exercise_id: 'bench', sort_order: 0, rest_seconds: 45 });
  assert.equal(model.restForExercise(model.prepareBundle(plain), 'bench', 180), 45);
  const deadline = 1_700_000_000_000;
  assert.equal(model.restRemainingSeconds(deadline, deadline - 15_100), 16);
  assert.equal(model.restRemainingSeconds(deadline, deadline), 0);
  assert.equal(model.restRemainingSeconds(deadline + 15_000, deadline) - model.restRemainingSeconds(deadline, deadline), 15);
});

test('previous sets line up by index and drop sets still count', () => {
  const bundle = demoBundle();
  bundle.sessions.push(
    { id: 's1', status: 'completed', performed_on: '2026-12-01', started_at: '2026-12-01T16:00:00Z', title: 'Demo' },
    { id: 's2', status: 'active', performed_on: '2026-12-08', started_at: '2026-12-08T16:00:00Z', title: 'Today' }
  );
  bundle.sessionExercises.push(
    { id: 'e1', session_id: 's1', exercise_id: 'bench', sort_order: 0 },
    { id: 'e2', session_id: 's2', exercise_id: 'bench', sort_order: 0 }
  );
  bundle.sets.push(
    { id: 'prev-1', session_exercise_id: 'e1', set_index: 0, weight_kg: 100, reps: 8, is_done: true, is_warmup: false },
    { id: 'prev-2', session_exercise_id: 'e1', set_index: 1, weight_kg: 100, reps: 6, is_done: true, set_kind: 'drop' },
    { id: 'now-1', session_exercise_id: 'e2', set_index: 0, weight_kg: 40, reps: 10, is_done: true, set_kind: 'warmup' },
    { id: 'now-2', session_exercise_id: 'e2', set_index: 1, weight_kg: 80, reps: 5, is_done: true, set_kind: 'failure' }
  );
  const prepared = model.prepareBundle(bundle);
  const previous = model.lastSessionSets(prepared, 'bench', 's2');
  assert.equal(previous.length, 2);
  assert.equal(previous[1].reps, 6);
  assert.equal(model.previousSetLine(previous[0], 'en', 'reps'), 'Previous: 220.5 lb x 8');
  assert.equal(model.setVolumeKg(prepared.sets.find((set) => set.id === 'now-1')), 0);
  assert.equal(model.setVolumeKg(prepared.sets.find((set) => set.id === 'now-2')), 400);
  assert.equal(model.setKindOf(prepared.sets.find((set) => set.id === 'prev-2')), 'drop');
  const summary = model.sessionSummary(prepared, prepared.sessions.find((row) => row.id === 's2'), new Date('2026-12-08T17:00:00Z'));
  assert.equal(summary.setCount, 1);
  assert.equal(summary.volumeKg, 400);
});

test('local set kinds survive until the new columns exist', () => {
  const server = demoBundle();
  server.sets = [];
  server.sessions.push({ id: 's1', status: 'active', performed_on: '2026-12-08', started_at: '2026-12-08T16:00:00Z' });
  server.sessionExercises.push({ id: 'e1', session_id: 's1', exercise_id: 'bench', sort_order: 0 });
  server.sets.push({ id: 'set-a', session_exercise_id: 'e1', set_index: 0, weight_kg: 50, reps: 8, is_done: true, is_warmup: false });
  const local = model.prepareBundle(server);
  local.sets[0].set_kind = 'failure';
  local.exercises[0].default_rest_seconds = 60;
  local.sessionExercises[0].superset_group = 2;
  const merged = model.overlayWorkoutPrefs(server, local, { setKind: false, defaultRest: false, superset: false });
  assert.equal(merged.sets[0].set_kind, 'failure');
  assert.equal(merged.sets[0].is_warmup, false);
  assert.equal(merged.exercises[0].default_rest_seconds, 60);
  assert.equal(merged.sessionExercises[0].superset_group, 2);
  const trusted = model.overlayWorkoutPrefs(server, local, { setKind: true, defaultRest: true, superset: true });
  assert.equal(trusted.sets[0].set_kind, 'normal');
});

test('the logger migration keeps old rows and leaves out the barbell back squat', () => {
  const sql = readFileSync(new URL('../supabase/018_workout_logger.sql', import.meta.url), 'utf8');
  assert.equal(model.copyHasDash(sql), false);
  assert.equal(/delete\s+from\s+family_private\.workout_(sessions|sets|session_exercises|exercises)/i.test(sql), false);
  assert.match(sql, /default_rest_seconds/);
  assert.match(sql, /set_kind in \('normal', 'warmup', 'drop', 'failure'\)/);
  assert.match(sql, /superset_group/);
  assert.match(sql, /security_invoker = true/);
  assert.match(sql, /private\.family_is_owner\(\)/);
  assert.match(sql, /create policy owner_read/);
  assert.match(sql, /where slug = 'back-squat'/);
  assert.match(sql, /is_archived = true/);
  assert.match(sql, /where slug = 'hack-squat'/);
  assert.match(sql, /is_archived = false/);
  for (const slug of ['smith-bench-press', 'smith-rdl', 'dumbbell-row', 'dumbbell-fly', 'cable-pullover', 'cable-kickback', 'machine-hip-abduction']) {
    assert.match(sql, new RegExp(`'${slug}'`));
  }
  assert.equal(/'back-squat',/.test(sql), false);
});

test('catalog merge hides barbell back squat and keeps a demo on a new row', () => {
  const bundle = demoBundle();
  const merged = model.mergeCatalog(bundle, {
    exercises: [
      { slug: 'back-squat', name_en: 'Barbell back squat', muscle_group: 'quads', equipment: 'barbell', hidden: true, instructions_en: 'Hide this.' },
      { slug: 'smith-machine-bench-press', name_en: 'Smith machine bench press', muscle_group: 'chest', equipment: 'machine', instructions_en: 'Lie down and press.', demo: ['assets/exercises/catalog/smith-machine-bench-press/0.webp'], credit: 'Images: CC-BY-SA 4.0, wger.de' }
    ]
  });
  const hidden = merged.exercises.find((row) => row.slug === 'back-squat');
  const smith = merged.exercises.find((row) => row.slug === 'smith-machine-bench-press');
  assert.equal(hidden.is_archived, true);
  assert.equal(smith.equipment, 'machine');
  assert.equal(smith.demo_images[0].endsWith('0.webp'), true);
  assert.equal(model.httpsUrl('http://example.com/a.jpg'), null);
  assert.equal(model.httpsUrl('https://wger.de/media/clip.mp4'), 'https://wger.de/media/clip.mp4');
  const ranked = model.filterExercises(merged.exercises, {
    lang: 'en',
    recent: ['bench'],
    counts: new Map([['bench', 4]])
  });
  assert.equal(ranked[0].id, 'bench');
  assert.equal(ranked.some((row) => row.slug === 'back-squat'), false);
});

test('the open catalog is large, licensed, and leaves the back squat hidden', () => {
  const catalog = JSON.parse(readFileSync(new URL('../assets/exercises/catalog.json', import.meta.url), 'utf8'));
  const rows = catalog.exercises;
  assert.ok(rows.length >= 400);
  const hidden = rows.filter((row) => row.hidden).map((row) => row.name_en);
  assert.ok(hidden.some((name) => /barbell (full |back )?squat/i.test(name)));
  let demos = 0;
  for (const row of rows) {
    assert.ok(model.MUSCLE_ORDER.includes(row.muscle_group) || row.muscle_group === 'cardio');
    assert.ok(model.EQUIPMENT.includes(row.equipment));
    for (const frame of row.demo || []) {
      assert.equal(frame.includes('free-exercise-db'), false);
      assert.equal(existsSync(new URL(`../${frame}`, import.meta.url)), true, frame);
      demos += 1;
    }
    if (row.video_url) assert.match(row.video_url, /^https:\/\//);
  }
  assert.ok(demos >= 100);
  const sql = readFileSync(new URL('../supabase/019_exercise_library.sql', import.meta.url), 'utf8');
  assert.equal(model.copyHasDash(sql), false);
  assert.equal(/delete\s+from\s+family_private\.workout_(sessions|sets|session_exercises)/i.test(sql), false);
  assert.match(sql, /instructions_en/);
  assert.match(sql, /video_url/);
  assert.match(sql, /private\.family_is_owner\(\)/);
  assert.match(sql, /where slug = 'back-squat'/);
});
