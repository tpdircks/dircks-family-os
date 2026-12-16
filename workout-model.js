/* Pure helpers for the Workouts tab.
 * No network, no DOM, no personal data. Weights stay kilograms here. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.FamilyOSWorkoutModel = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  const KG_TO_LB = 2.2046226218;
  const LB_TO_KG = 0.45359237;
  const STORAGE_OUTBOX = 'family-os-workout-outbox';
  const STORAGE_MIRROR = 'family-os-workout-mirror';
  const MUSCLE_ORDER = ['chest', 'upper_back', 'lower_back', 'shoulders', 'biceps', 'triceps', 'quads', 'hamstrings', 'glutes', 'calves', 'core', 'cardio'];
  const EQUIPMENT = ['barbell', 'dumbbell', 'cable', 'machine', 'bodyweight', 'other'];
  const SET_KINDS = ['normal', 'warmup', 'drop', 'failure'];
  const TABLES = ['workout_exercises', 'workout_routines', 'workout_routine_items', 'workout_sessions', 'workout_session_exercises', 'workout_sets', 'workout_abs_checks'];
  const LB_STEP = { barbell: 5, machine: 5, cable: 5, dumbbell: 5, other: 5, bodyweight: 5 };
  const KG_STEP = { barbell: 2.5, machine: 2.5, cable: 2.5, dumbbell: 2, other: 2.5, bodyweight: 2.5 };
  const MUSCLE_LABELS = {
    chest: { en: 'Chest', pt: 'Peito' },
    upper_back: { en: 'Upper back', pt: 'Costas' },
    lower_back: { en: 'Lower back', pt: 'Lombar' },
    shoulders: { en: 'Shoulders', pt: 'Ombros' },
    biceps: { en: 'Biceps', pt: 'Bíceps' },
    triceps: { en: 'Triceps', pt: 'Tríceps' },
    quads: { en: 'Quads', pt: 'Quadríceps' },
    hamstrings: { en: 'Hamstrings', pt: 'Posteriores' },
    glutes: { en: 'Glutes', pt: 'Glúteos' },
    calves: { en: 'Calves', pt: 'Panturrilhas' },
    core: { en: 'Core', pt: 'Core' },
    cardio: { en: 'Cardio', pt: 'Cardio' }
  };
  const EQUIPMENT_LABELS = {
    barbell: { en: 'Barbell', pt: 'Barra' },
    dumbbell: { en: 'Dumbbell', pt: 'Halteres' },
    cable: { en: 'Cable', pt: 'Cabo' },
    machine: { en: 'Machine', pt: 'Máquina' },
    bodyweight: { en: 'Bodyweight', pt: 'Peso do corpo' },
    other: { en: 'Other', pt: 'Outro' }
  };
  const COACH = {
    en: {
      first: 'First time on this plan. Start at the low end of the range.',
      add_weight: 'Add weight. Every working set hit the top of the range.',
      add_rep: 'Same weight. Add one rep on the short set.',
      add_load: 'You hit the top of the range. Add a little load, or keep the reps and slow them down.'
    },
    pt: {
      first: 'Primeira vez neste plano. Comece no limite baixo da faixa.',
      add_weight: 'Aumente a carga. Todas as séries úteis chegaram ao topo da faixa.',
      add_rep: 'Mesma carga. Some uma repetição na série mais curta.',
      add_load: 'Você chegou ao topo da faixa. Ponha um pouco de carga ou deixe as repetições mais lentas.'
    }
  };

  function num(value) {
    if (value == null || value === '') return null;
    if (typeof value === 'number') return Number.isFinite(value) ? value : null;
    const parsed = Number(String(value).trim().replace(',', '.'));
    return Number.isFinite(parsed) ? parsed : null;
  }

  function flag(value) {
    return value === true || value === 'true' || value === 't' || value === 1;
  }

  function round2(value) {
    return Math.round((value + Number.EPSILON) * 100) / 100;
  }

  function label(map, key, lang) {
    const row = map[key];
    if (!row) return key || '';
    return lang === 'pt' ? row.pt : row.en;
  }

  function textOf(row, lang, enKey, ptKey) {
    if (!row) return '';
    const preferred = lang === 'pt' ? row[ptKey] : row[enKey];
    const other = lang === 'pt' ? row[enKey] : row[ptKey];
    if (preferred != null && String(preferred).trim() !== '') return String(preferred);
    if (other != null && String(other).trim() !== '') return String(other);
    return '';
  }

  function nameOf(row, lang) {
    return textOf(row, lang, 'name_en', 'name_pt');
  }

  function denverDate(now) {
    const moment = now instanceof Date ? now : new Date(now || Date.now());
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Denver', year: 'numeric', month: '2-digit', day: '2-digit'
    }).format(moment);
  }

  function addDays(iso, days) {
    const [year, month, day] = String(iso).split('-').map(Number);
    const date = new Date(Date.UTC(year, month - 1, day + days));
    const mm = String(date.getUTCMonth() + 1).padStart(2, '0');
    const dd = String(date.getUTCDate()).padStart(2, '0');
    return `${date.getUTCFullYear()}-${mm}-${dd}`;
  }

  function dayNumber(iso) {
    const [year, month, day] = String(iso).split('-').map(Number);
    return Math.floor(Date.UTC(year, month - 1, day) / 86400000);
  }

  function dayDiff(from, to) {
    return dayNumber(to) - dayNumber(from);
  }

  function weekdayMonday(iso) {
    const [year, month, day] = String(iso).split('-').map(Number);
    const dow = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
    return (dow + 6) % 7;
  }

  function weekRange(iso) {
    const start = addDays(iso, -weekdayMonday(iso));
    return { start, end: addDays(start, 6) };
  }

  function dayOfYear(iso) {
    const year = Number(String(iso).slice(0, 4));
    return dayDiff(`${year}-01-01`, iso) + 1;
  }

  function friendlyDay(iso, lang) {
    if (!iso) return '';
    const [year, month, day] = String(iso).slice(0, 10).split('-').map(Number);
    const date = new Date(Date.UTC(year, month - 1, day, 18));
    return new Intl.DateTimeFormat(lang === 'pt' ? 'pt-BR' : 'en-US', {
      timeZone: 'America/Denver', weekday: 'short', month: 'short', day: 'numeric'
    }).format(date);
  }

  function formatRest(seconds) {
    const total = Math.max(0, Math.round(num(seconds) || 0));
    const minutes = Math.floor(total / 60);
    const remain = total % 60;
    return `${minutes}:${String(remain).padStart(2, '0')}`;
  }

  function formatDuration(seconds) {
    const total = Math.max(0, Math.floor(num(seconds) || 0));
    const hours = Math.floor(total / 3600);
    const minutes = Math.floor((total % 3600) / 60);
    const remain = total % 60;
    if (hours > 0) return `${hours}:${String(minutes).padStart(2, '0')}:${String(remain).padStart(2, '0')}`;
    return `${minutes}:${String(remain).padStart(2, '0')}`;
  }

  function durationSeconds(startedAt, endedAt, now) {
    const start = Date.parse(startedAt || '');
    if (!Number.isFinite(start)) return 0;
    const end = endedAt ? Date.parse(endedAt) : (now instanceof Date ? now.getTime() : Date.parse(now || new Date().toISOString()));
    if (!Number.isFinite(end) || end < start) return 0;
    return Math.floor((end - start) / 1000);
  }

  function weightToKg(value, lang) {
    const entered = num(value);
    if (entered == null) return null;
    const kg = lang === 'en' ? entered * LB_TO_KG : entered;
    return round2(kg);
  }

  function displayWeight(kg, lang) {
    const value = num(kg);
    if (value == null) return null;
    const shown = lang === 'en' ? value * KG_TO_LB : value;
    return Math.round(shown * 10) / 10;
  }

  function formatNumber(value) {
    const number = num(value);
    if (number == null) return '';
    const rounded = Math.round(number * 10) / 10;
    return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
  }

  function formatWeight(kg, lang) {
    const shown = displayWeight(kg, lang);
    if (shown == null) return '';
    return `${formatNumber(shown)} ${lang === 'en' ? 'lb' : 'kg'}`;
  }

  function formatVolume(kg, lang) {
    const value = num(kg) || 0;
    const shown = lang === 'en' ? value * KG_TO_LB : value;
    const rounded = Math.round(shown);
    return `${rounded.toLocaleString('en-US')} ${lang === 'en' ? 'lb' : 'kg'}`;
  }

  function loadStep(equipment, lang) {
    if (lang === 'en') return LB_STEP[equipment] ?? 5;
    return KG_STEP[equipment] ?? 2.5;
  }

  function stepWeight(currentKg, equipment, lang, direction) {
    const step = loadStep(equipment, lang);
    if (currentKg == null && direction > 0) return weightToKg(step, lang);
    const shown = currentKg == null ? 0 : displayWeight(currentKg, lang);
    const next = Math.max(0, Math.round((shown + direction * step) * 10) / 10);
    return weightToKg(next, lang);
  }

  function emptyBundle() {
    return {
      programs: [],
      exercises: [],
      routines: [],
      routineItems: [],
      sessions: [],
      sessionExercises: [],
      sets: [],
      absChecks: [],
      weighins: []
    };
  }

  function setKindOf(row) {
    if (SET_KINDS.includes(row?.set_kind)) return row.set_kind;
    return flag(row?.is_warmup) ? 'warmup' : 'normal';
  }

  function normalizeSet(row) {
    const setKind = setKindOf(row);
    return {
      ...row,
      set_index: num(row.set_index) || 0,
      weight_kg: row.weight_kg == null || row.weight_kg === '' ? null : num(row.weight_kg),
      reps: row.reps == null || row.reps === '' ? null : num(row.reps),
      rpe: row.rpe == null || row.rpe === '' ? null : num(row.rpe),
      set_kind: setKind,
      is_warmup: setKind === 'warmup',
      is_done: flag(row.is_done)
    };
  }

  function prepareBundle(raw) {
    const source = raw || {};
    return {
      programs: [...(source.programs || [])],
      exercises: (source.exercises || []).map((row) => ({
        ...row,
        is_custom: flag(row.is_custom),
        is_archived: flag(row.is_archived),
        default_rest_seconds: row.default_rest_seconds == null || row.default_rest_seconds === ''
          ? null
          : num(row.default_rest_seconds)
      })),
      routines: (source.routines || []).map((row) => ({
        ...row,
        day_index: row.day_index == null || row.day_index === '' ? null : num(row.day_index),
        rotation_index: row.rotation_index == null || row.rotation_index === '' ? null : num(row.rotation_index),
        sort_order: num(row.sort_order) || 0,
        is_archived: flag(row.is_archived)
      })),
      routineItems: (source.routineItems || []).map((row) => ({
        ...row,
        sort_order: num(row.sort_order) || 0,
        target_sets: num(row.target_sets) || 0,
        rep_min: num(row.rep_min),
        rep_max: num(row.rep_max),
        rest_seconds: num(row.rest_seconds) || 0,
        count_unit: row.count_unit === 'seconds' ? 'seconds' : 'reps'
      })),
      sessions: (source.sessions || []).map((row) => ({
        ...row,
        did_cardio: flag(row.did_cardio),
        status: row.status === 'active' ? 'active' : 'completed'
      })),
      sessionExercises: (source.sessionExercises || []).map((row) => ({
        ...row,
        sort_order: num(row.sort_order) || 0,
        rest_seconds: num(row.rest_seconds) || 0,
        count_unit: row.count_unit === 'seconds' ? 'seconds' : 'reps',
        superset_group: row.superset_group == null || row.superset_group === '' ? null : num(row.superset_group)
      })),
      sets: (source.sets || []).map(normalizeSet),
      absChecks: (source.absChecks || []).map((row) => ({ ...row, done: flag(row.done) })),
      weighins: [...(source.weighins || [])]
    };
  }

  function isUnknownColumn(error) {
    if (!error) return false;
    const code = String(error.code || '');
    const message = String(error.message || error.details || error.hint || '');
    if (code === '42703' || code === 'PGRST204') return true;
    return /could not find the ['"]?[a-z0-9_]+['"]? column|column ['"]?[a-z0-9_]+['"]? (of .+ )?does not exist/i.test(message);
  }

  function isMissingRelation(error) {
    if (!error) return false;
    if (isUnknownColumn(error)) return false;
    const code = String(error.code || '');
    const message = String(error.message || error.details || '');
    const status = Number(error.status);
    return code === 'PGRST205' || code === '42P01' || code === 'PGRST116'
      || status === 404
      || /does not exist|schema cache|could not find the (table|relation)|not found/i.test(message);
  }

  function viewState(error) {
    if (!error) return 'ok';
    return isMissingRelation(error) ? 'missing' : 'error';
  }

  function activeProgram(programs) {
    const rows = [...(programs || [])];
    return rows.find((row) => flag(row.is_active)) || rows[0] || null;
  }

  function daysPerWeek(bundle) {
    const program = activeProgram(bundle?.programs);
    const count = program ? num(program.days_per_week) : null;
    return count != null && count >= 1 && count <= 7 ? count : 6;
  }

  function planDays(bundle) {
    const program = activeProgram(bundle.programs);
    return [...(bundle.routines || [])]
      .filter((row) => row.kind === 'plan' && !row.is_archived && (!program || row.program_id === program.id))
      .sort((a, b) => (a.day_index ?? 0) - (b.day_index ?? 0) || a.sort_order - b.sort_order);
  }

  function finisherRoutines(bundle) {
    const program = activeProgram(bundle.programs);
    return [...(bundle.routines || [])]
      .filter((row) => row.kind === 'finisher' && !row.is_archived && (!program || row.program_id === program.id))
      .sort((a, b) => (a.rotation_index ?? 0) - (b.rotation_index ?? 0) || a.sort_order - b.sort_order);
  }

  function customRoutines(bundle) {
    return [...(bundle.routines || [])]
      .filter((row) => row.kind === 'custom' && !row.is_archived)
      .sort((a, b) => nameOf(a, 'en').localeCompare(nameOf(b, 'en')));
  }

  function itemsFor(bundle, routineId) {
    return [...(bundle.routineItems || [])]
      .filter((row) => row.routine_id === routineId)
      .sort((a, b) => a.sort_order - b.sort_order);
  }

  function exerciseMap(bundle) {
    return new Map((bundle.exercises || []).map((row) => [row.id, row]));
  }

  function finisherForDate(bundle, iso) {
    const list = finisherRoutines(bundle);
    if (!list.length || !iso) return null;
    return list[dayOfYear(iso) % list.length];
  }

  function nextPlanRoutine(bundle) {
    const days = planDays(bundle);
    if (!days.length) return null;
    const completed = [...(bundle.sessions || [])]
      .filter((row) => row.status === 'completed' && row.routine_id)
      .sort((a, b) => String(b.started_at || b.performed_on).localeCompare(String(a.started_at || a.performed_on)));
    const last = completed.find((row) => days.some((day) => day.id === row.routine_id));
    if (!last) return days[0];
    const current = days.find((day) => day.id === last.routine_id);
    if (!current) return days[0];
    const index = days.findIndex((day) => day.id === current.id);
    return days[(index + 1) % days.length];
  }

  function activeSessions(sessions) {
    return [...(sessions || [])]
      .filter((row) => row.status === 'active')
      .sort((a, b) => String(b.started_at || '').localeCompare(String(a.started_at || '')));
  }

  function historySessions(sessions) {
    return [...(sessions || [])]
      .filter((row) => row.status === 'completed')
      .sort((a, b) => String(b.performed_on || '').localeCompare(String(a.performed_on || ''))
        || String(b.started_at || '').localeCompare(String(a.started_at || '')));
  }

  function setsFor(bundle, sessionExerciseId) {
    return [...(bundle.sets || [])]
      .filter((row) => row.session_exercise_id === sessionExerciseId)
      .sort((a, b) => a.set_index - b.set_index || String(a.id).localeCompare(String(b.id)));
  }

  function sessionExercisesFor(bundle, sessionId) {
    return [...(bundle.sessionExercises || [])]
      .filter((row) => row.session_id === sessionId)
      .sort((a, b) => a.sort_order - b.sort_order);
  }

  function workingSets(sets) {
    return (sets || []).filter((row) => row.is_done && !row.is_warmup && num(row.reps) != null && num(row.reps) > 0);
  }

  function lastWorkingSets(bundle, exerciseId, excludeSessionId) {
    const sessions = new Map((bundle.sessions || [])
      .filter((row) => row.status === 'completed' && row.id !== excludeSessionId)
      .map((row) => [row.id, row]));
    let best = null;
    for (const entry of bundle.sessionExercises || []) {
      if (entry.exercise_id !== exerciseId || entry.session_id === excludeSessionId) continue;
      const session = sessions.get(entry.session_id);
      if (!session) continue;
      const sets = workingSets(setsFor(bundle, entry.id));
      if (!sets.length) continue;
      const stamp = `${session.performed_on || ''}T${session.started_at || ''}`;
      if (!best || stamp > best.stamp) best = { stamp, sets };
      else if (stamp === best.stamp) best.sets = best.sets.concat(sets);
    }
    return best ? best.sets.sort((a, b) => a.set_index - b.set_index) : [];
  }

  function lastSessionSets(bundle, exerciseId, excludeSessionId) {
    const sessions = new Map((bundle.sessions || [])
      .filter((row) => row.status === 'completed' && row.id !== excludeSessionId)
      .map((row) => [row.id, row]));
    let best = null;
    for (const entry of bundle.sessionExercises || []) {
      if (entry.exercise_id !== exerciseId || entry.session_id === excludeSessionId) continue;
      const session = sessions.get(entry.session_id);
      if (!session) continue;
      const sets = setsFor(bundle, entry.id).filter((set) => set.is_done);
      if (!sets.length) continue;
      const stamp = `${session.performed_on || ''}T${session.started_at || ''}`;
      if (!best || stamp > best.stamp) best = { stamp, sets };
    }
    return best ? best.sets.sort((a, b) => a.set_index - b.set_index) : [];
  }

  function restForExercise(bundle, exerciseId, fallback) {
    const exercise = exerciseMap(bundle).get(exerciseId);
    const preferred = num(exercise?.default_rest_seconds);
    if (preferred != null && preferred >= 0) return Math.min(600, Math.round(preferred));
    let best = null;
    const sessions = new Map((bundle.sessions || []).map((row) => [row.id, row]));
    for (const entry of bundle.sessionExercises || []) {
      if (entry.exercise_id !== exerciseId) continue;
      const session = sessions.get(entry.session_id);
      if (!session) continue;
      const rest = num(entry.rest_seconds);
      if (rest == null || rest <= 0) continue;
      const stamp = `${session.performed_on || ''}T${session.started_at || ''}`;
      if (!best || stamp > best.stamp) best = { stamp, rest };
    }
    if (best) return Math.min(600, Math.round(best.rest));
    const routineRest = num(fallback);
    if (routineRest == null) return 90;
    return Math.max(0, Math.min(600, Math.round(routineRest)));
  }

  function restRemainingSeconds(deadline, now) {
    const end = Number(deadline);
    const start = now instanceof Date ? now.getTime() : Number(now);
    if (!Number.isFinite(end) || !Number.isFinite(start)) return 0;
    return Math.max(0, Math.ceil((end - start) / 1000));
  }

  function overlayWorkoutPrefs(serverBundle, localBundle, support) {
    const next = prepareBundle(serverBundle);
    const local = localBundle || emptyBundle();
    const flags = support || {};
    if (!flags.setKind) {
      const previous = new Map((local.sets || []).map((row) => [row.id, row]));
      next.sets = next.sets.map((set) => {
        const saved = previous.get(set.id);
        if (!saved || !saved.set_kind || saved.set_kind === 'normal' || saved.set_kind === set.set_kind) return set;
        return normalizeSet({ ...set, set_kind: saved.set_kind });
      });
    }
    if (!flags.defaultRest) {
      const previous = new Map((local.exercises || []).map((row) => [row.id, row]));
      next.exercises = next.exercises.map((row) => {
        const saved = previous.get(row.id);
        if (!saved || saved.default_rest_seconds == null || row.default_rest_seconds != null) return row;
        return { ...row, default_rest_seconds: num(saved.default_rest_seconds) };
      });
    }
    if (!flags.superset) {
      const previous = new Map((local.sessionExercises || []).map((row) => [row.id, row]));
      next.sessionExercises = next.sessionExercises.map((row) => {
        const saved = previous.get(row.id);
        if (!saved || saved.superset_group == null || row.superset_group != null) return row;
        return { ...row, superset_group: num(saved.superset_group) };
      });
    }
    return prepareBundle(next);
  }

  function sessionPrs(bundle, sessionId) {
    const ids = prSetIds(bundle);
    const entries = new Map((bundle.sessionExercises || []).map((row) => [row.id, row]));
    return (bundle.sets || [])
      .filter((set) => ids.has(set.id) && entries.get(set.session_exercise_id)?.session_id === sessionId)
      .sort((a, b) => a.set_index - b.set_index)
      .map((set) => ({
        set,
        exerciseId: entries.get(set.session_exercise_id).exercise_id
      }));
  }

  function peakWeight(sets) {
    let best = null;
    for (const set of sets || []) {
      const weight = num(set.weight_kg);
      if (weight == null || weight <= 0) continue;
      if (best == null || weight > best) best = weight;
    }
    return best;
  }

  function sameWeight(left, right) {
    if (left == null || right == null) return false;
    return Number(left).toFixed(2) === Number(right).toFixed(2);
  }

  function addLoad(weightKg, equipment, lang) {
    const weight = num(weightKg);
    if (weight == null || weight <= 0) return weight;
    if (lang === 'en') {
      const step = LB_STEP[equipment] ?? 5;
      const shown = Math.round(weight * KG_TO_LB * 10) / 10;
      return round2((Math.round((shown + step) * 10) / 10) * LB_TO_KG);
    }
    const step = KG_STEP[equipment] ?? 2.5;
    const shown = Math.round(weight * 10) / 10;
    return round2(shown + step);
  }

  function suggestNext({ lastSets, repMin, repMax, equipment, lang }) {
    const minRep = num(repMin) || 8;
    const maxRep = num(repMax) || minRep;
    const working = workingSets(lastSets);
    if (!working.length) {
      return { weightKg: null, reps: minRep, reason: 'first', addedKg: 0 };
    }
    const peak = peakWeight(working);
    const peakSets = peak == null ? working : working.filter((set) => sameWeight(set.weight_kg, peak));
    const low = Math.min(...peakSets.map((set) => num(set.reps)));
    const allTop = peakSets.every((set) => num(set.reps) >= maxRep);
    if (allTop && peak != null) {
      const next = addLoad(peak, equipment || 'other', lang);
      return { weightKg: next, reps: minRep, reason: 'add_weight', addedKg: round2(next - peak) };
    }
    if (allTop) {
      return { weightKg: null, reps: minRep, reason: 'add_load', addedKg: 0 };
    }
    return {
      weightKg: peak,
      reps: Math.min(maxRep, low + 1),
      reason: 'add_rep',
      addedKg: 0
    };
  }

  function coachText(suggestion, lang) {
    const table = COACH[lang === 'pt' ? 'pt' : 'en'];
    return table[suggestion?.reason] || table.first;
  }

  function suggestionLine(suggestion, lang, countUnit) {
    const reason = coachText(suggestion, lang);
    if (!suggestion || (suggestion.reason === 'first' && suggestion.weightKg == null)) return reason;
    const load = suggestion.weightKg ? formatWeight(suggestion.weightKg, lang) : '';
    const unit = countUnit === 'seconds' ? (lang === 'pt' ? 's' : 'sec') : (lang === 'pt' ? 'reps' : 'reps');
    const target = load ? `${load} x ${suggestion.reps}` : `${suggestion.reps} ${unit}`;
    const prefix = lang === 'pt' ? 'Hoje' : 'Today';
    return `${prefix}: ${target}. ${reason}`;
  }

  function setKindTag(set, lang) {
    const kind = setKindOf(set);
    if (kind === 'warmup') return lang === 'pt' ? ' aquecimento' : ' warmup';
    if (kind === 'drop') return lang === 'pt' ? ' drop' : ' drop';
    if (kind === 'failure') return lang === 'pt' ? ' falha' : ' failure';
    return '';
  }

  function formatPerformance(sets, lang, countUnit) {
    return (sets || []).map((set) => {
      const reps = num(set.reps);
      const load = num(set.weight_kg) > 0 ? formatWeight(set.weight_kg, lang) : '';
      const tag = setKindTag(set, lang);
      if (load) return `${load} x ${formatNumber(reps)}${tag}`;
      const unit = countUnit === 'seconds' ? (lang === 'pt' ? 's' : 'sec') : (lang === 'pt' ? 'reps' : 'reps');
      return `${formatNumber(reps)} ${unit}${tag}`;
    }).join(', ');
  }

  function previousSetLine(set, lang, countUnit) {
    if (!set) return lang === 'pt' ? 'Sem série anterior.' : 'No previous set.';
    const prefix = lang === 'pt' ? 'Anterior' : 'Previous';
    return `${prefix}: ${formatPerformance([set], lang, countUnit)}`;
  }

  function previousLine(sets, lang, countUnit) {
    if (!sets || !sets.length) return lang === 'pt' ? 'Ainda sem histórico.' : 'No history yet.';
    const prefix = lang === 'pt' ? 'Última vez' : 'Last time';
    return `${prefix}: ${formatPerformance(sets, lang, countUnit)}`;
  }

  function formatPrescription(item, lang) {
    const min = num(item.rep_min);
    const max = num(item.rep_max);
    const joiner = lang === 'pt' ? 'a' : 'to';
    const range = min != null && max != null && min !== max ? `${formatNumber(min)} ${joiner} ${formatNumber(max)}` : formatNumber(min ?? max);
    const unit = item.count_unit === 'seconds' ? (lang === 'pt' ? 's' : 'sec') : (lang === 'pt' ? 'reps' : 'reps');
    const rest = formatRest(item.rest_seconds);
    if (lang === 'pt') return `${item.target_sets} séries de ${range} ${unit}, descanso ${rest}`;
    const setWord = item.target_sets === 1 ? 'set' : 'sets';
    return `${item.target_sets} ${setWord} of ${range} ${unit}, rest ${rest}`;
  }

  function estimated1RmKg(weightKg, reps) {
    const weight = num(weightKg);
    const count = num(reps);
    if (weight == null || weight <= 0 || count == null || count <= 0 || count > 30) return null;
    if (count === 1) return round2(weight);
    return round2(weight * (1 + count / 30));
  }

  function setVolumeKg(set) {
    if (!set || !set.is_done || set.is_warmup) return 0;
    const weight = num(set.weight_kg);
    const reps = num(set.reps);
    if (weight == null || weight <= 0 || reps == null || reps <= 0) return 0;
    return weight * reps;
  }

  function prSetIds(bundle) {
    const sessions = new Map((bundle.sessions || []).map((row) => [row.id, row]));
    const entries = new Map((bundle.sessionExercises || []).map((row) => [row.id, row]));
    const exercises = exerciseMap(bundle);
    const rows = [];
    for (const set of bundle.sets || []) {
      if (!set.is_done || set.is_warmup) continue;
      const entry = entries.get(set.session_exercise_id);
      const session = entry ? sessions.get(entry.session_id) : null;
      if (!entry || !session) continue;
      rows.push({ set, entry, session, exercise: exercises.get(entry.exercise_id) });
    }
    rows.sort((a, b) => {
      const left = a.set.completed_at || a.session.started_at || a.session.performed_on || '';
      const right = b.set.completed_at || b.session.started_at || b.session.performed_on || '';
      if (left !== right) return String(left).localeCompare(String(right));
      return a.set.set_index - b.set.set_index;
    });
    const bestLoad = new Map();
    const bestReps = new Map();
    const ids = new Set();
    for (const row of rows) {
      const exerciseId = row.entry.exercise_id;
      const estimate = estimated1RmKg(row.set.weight_kg, row.set.reps);
      const bodyweight = estimate == null && (row.exercise?.equipment === 'bodyweight' || !(num(row.set.weight_kg) > 0));
      if (estimate != null) {
        const previous = bestLoad.get(exerciseId) || 0;
        if (estimate > previous + 0.009) {
          ids.add(row.set.id);
          bestLoad.set(exerciseId, estimate);
        }
      } else if (bodyweight && num(row.set.reps) != null) {
        const previous = bestReps.get(exerciseId) || 0;
        if (num(row.set.reps) > previous) {
          ids.add(row.set.id);
          bestReps.set(exerciseId, num(row.set.reps));
        }
      }
    }
    return ids;
  }

  function volumeByMuscle(bundle, from, to) {
    const sessions = new Set((bundle.sessions || [])
      .filter((row) => row.status === 'completed' && row.performed_on >= from && row.performed_on <= to)
      .map((row) => row.id));
    const entries = (bundle.sessionExercises || []).filter((row) => sessions.has(row.session_id));
    const entryById = new Map(entries.map((row) => [row.id, row]));
    const exercises = exerciseMap(bundle);
    const totals = new Map();
    const add = (muscle, amount) => {
      if (!muscle || amount <= 0) return;
      totals.set(muscle, (totals.get(muscle) || 0) + amount);
    };
    for (const set of bundle.sets || []) {
      const entry = entryById.get(set.session_exercise_id);
      if (!entry) continue;
      const volume = setVolumeKg(set);
      const exercise = exercises.get(entry.exercise_id);
      if (!exercise) continue;
      add(exercise.muscle_group, volume);
      if (exercise.secondary_muscle) add(exercise.secondary_muscle, volume * 0.5);
    }
    return [...totals.entries()]
      .map(([muscle, kg]) => ({ muscle, kg: Math.round(kg) }))
      .sort((a, b) => b.kg - a.kg || MUSCLE_ORDER.indexOf(a.muscle) - MUSCLE_ORDER.indexOf(b.muscle));
  }

  function exerciseSeries(bundle, exerciseId) {
    const sessions = [...(bundle.sessions || [])]
      .filter((row) => row.status === 'completed')
      .sort((a, b) => String(a.performed_on || '').localeCompare(String(b.performed_on || ''))
        || String(a.started_at || '').localeCompare(String(b.started_at || '')));
    const points = [];
    for (const session of sessions) {
      const entries = (bundle.sessionExercises || []).filter((row) => row.session_id === session.id && row.exercise_id === exerciseId);
      const sets = (bundle.sets || []).filter((set) => entries.some((row) => row.id === set.session_exercise_id) && set.is_done && !set.is_warmup);
      if (!sets.length) continue;
      let best = null;
      let bestSet = null;
      let volume = 0;
      for (const set of sets) {
        volume += setVolumeKg(set);
        const estimate = estimated1RmKg(set.weight_kg, set.reps);
        if (estimate != null && (best == null || estimate > best)) {
          best = estimate;
          bestSet = set;
        }
      }
      points.push({
        sessionId: session.id,
        day: session.performed_on,
        volumeKg: Math.round(volume * 10) / 10,
        e1rmKg: best,
        bestSet
      });
    }
    return points;
  }

  function exerciseBests(bundle, exerciseId) {
    const series = exerciseSeries(bundle, exerciseId);
    let e1rmKg = null;
    let bestPoint = null;
    let bestVolumeKg = null;
    for (const point of series) {
      if (point.e1rmKg != null && (e1rmKg == null || point.e1rmKg > e1rmKg)) {
        e1rmKg = point.e1rmKg;
        bestPoint = point;
      }
      if (bestVolumeKg == null || point.volumeKg > bestVolumeKg) bestVolumeKg = point.volumeKg;
    }
    return { e1rmKg, bestPoint, bestVolumeKg, sessions: series.length, series };
  }

  function recentPrs(bundle, limit) {
    const ids = prSetIds(bundle);
    const sessions = new Map((bundle.sessions || []).map((row) => [row.id, row]));
    const entries = new Map((bundle.sessionExercises || []).map((row) => [row.id, row]));
    const rows = [];
    for (const set of bundle.sets || []) {
      if (!ids.has(set.id)) continue;
      const entry = entries.get(set.session_exercise_id);
      const session = entry ? sessions.get(entry.session_id) : null;
      if (!entry || !session) continue;
      rows.push({
        set,
        exerciseId: entry.exercise_id,
        day: session.performed_on,
        at: set.completed_at || session.started_at || session.performed_on
      });
    }
    rows.sort((a, b) => String(b.at).localeCompare(String(a.at)));
    return rows.slice(0, limit || 8);
  }

  function sessionSummary(bundle, session, now) {
    const entries = sessionExercisesFor(bundle, session.id);
    const ids = new Set(entries.map((row) => row.id));
    const sets = (bundle.sets || []).filter((row) => ids.has(row.session_exercise_id));
    let volume = 0;
    let done = 0;
    for (const set of sets) {
      volume += setVolumeKg(set);
      if (set.is_done && !set.is_warmup) done += 1;
    }
    return {
      exerciseCount: new Set(entries.map((row) => row.exercise_id)).size,
      setCount: done,
      volumeKg: volume,
      duration: durationSeconds(session.started_at, session.ended_at, now)
    };
  }

  function trainingStreak(dates, today) {
    const unique = [...new Set((dates || []).filter((day) => day && day <= today))].sort();
    if (!unique.length) return { sessions: 0, alive: false, last: null };
    const last = unique[unique.length - 1];
    if (dayDiff(last, today) > 2) return { sessions: 0, alive: false, last };
    let sessions = 1;
    for (let index = unique.length - 1; index > 0; index -= 1) {
      const gap = dayDiff(unique[index - 1], unique[index]);
      if (gap > 2) break;
      if (gap > 0) sessions += 1;
    }
    return { sessions, alive: true, last };
  }

  function absStreak(checks, today) {
    const done = new Set((checks || []).filter((row) => flag(row.done)).map((row) => row.checked_on));
    let cursor = done.has(today) ? today : addDays(today, -1);
    if (!done.has(cursor)) return 0;
    let count = 0;
    while (done.has(cursor)) {
      count += 1;
      cursor = addDays(cursor, -1);
    }
    return count;
  }

  function weekDots(sessions, today) {
    const { start } = weekRange(today);
    return Array.from({ length: 7 }, (_, index) => {
      const day = addDays(start, index);
      return {
        day,
        hit: (sessions || []).some((row) => row.status === 'completed' && row.performed_on === day),
        active: (sessions || []).some((row) => row.status === 'active' && row.performed_on === day),
        isToday: day === today
      };
    });
  }

  function recentWeeks(today, count) {
    const { start } = weekRange(today);
    const weeks = [];
    for (let index = count - 1; index >= 0; index -= 1) {
      const weekStart = addDays(start, -7 * index);
      weeks.push({ start: weekStart, end: addDays(weekStart, 6) });
    }
    return weeks;
  }

  function latestWeighin(weighins, from, to) {
    const rows = (weighins || []).filter((row) => {
      const day = String(row.measured_on || '').slice(0, 10);
      return day && (!from || day >= from) && (!to || day <= to) && num(row.weight_kg) != null;
    });
    rows.sort((a, b) => String(a.measured_on).localeCompare(String(b.measured_on))
      || String(a.created_at || '').localeCompare(String(b.created_at || '')));
    return rows.length ? rows[rows.length - 1] : null;
  }

  function weekSnapshot(bundle, from, to) {
    const sessions = (bundle.sessions || []).filter((row) => row.status === 'completed' && row.performed_on >= from && row.performed_on <= to);
    const inProgress = (bundle.sessions || []).filter((row) => row.status === 'active' && row.performed_on >= from && row.performed_on <= to);
    const ids = new Set(sessions.map((row) => row.id));
    const entryIds = new Set((bundle.sessionExercises || []).filter((row) => ids.has(row.session_id)).map((row) => row.id));
    let volume = 0;
    for (const set of bundle.sets || []) {
      if (entryIds.has(set.session_exercise_id)) volume += setVolumeKg(set);
    }
    const weight = latestWeighin(bundle.weighins, from, to);
    const absDays = (bundle.absChecks || []).filter((row) => row.done && row.checked_on >= from && row.checked_on <= to).length;
    return {
      start: from,
      end: to,
      sessions: sessions.length,
      planned: daysPerWeek(bundle),
      inProgress: inProgress.length,
      volumeKg: Math.round(volume),
      weightKg: weight ? num(weight.weight_kg) : null,
      weightDay: weight ? String(weight.measured_on).slice(0, 10) : null,
      absDays,
      muscles: volumeByMuscle(bundle, from, to)
    };
  }

  function bodyweightSeries(weighins) {
    return [...(weighins || [])]
      .filter((row) => num(row.weight_kg) != null && row.measured_on)
      .sort((a, b) => String(a.measured_on).localeCompare(String(b.measured_on))
        || String(a.created_at || '').localeCompare(String(b.created_at || '')))
      .map((row) => ({
        day: String(row.measured_on).slice(0, 10),
        kg: num(row.weight_kg),
        timeOfDay: row.time_of_day || 'other'
      }));
  }

  function httpsUrl(value) {
    const raw = String(value || '').trim();
    if (!raw) return null;
    if (!/^https:\/\/\S+$/i.test(raw) || raw.length > 400) return null;
    return raw;
  }

  const EQUIPMENT_RANK = { machine: 0, dumbbell: 1, cable: 2, barbell: 3, other: 4, bodyweight: 5 };

  function exerciseUse(bundle) {
    const recent = [];
    const seen = new Set();
    const counts = new Map();
    const sessions = [...(bundle?.sessions || [])].sort((a, b) => String(b.performed_on || '').localeCompare(String(a.performed_on || ''))
      || String(b.started_at || '').localeCompare(String(a.started_at || '')));
    const byId = new Map(sessions.map((row) => [row.id, row]));
    const entries = [...(bundle?.sessionExercises || [])].sort((a, b) => {
      const left = byId.get(a.session_id);
      const right = byId.get(b.session_id);
      const stampA = `${left?.performed_on || ''}T${left?.started_at || ''}`;
      const stampB = `${right?.performed_on || ''}T${right?.started_at || ''}`;
      return stampB.localeCompare(stampA);
    });
    for (const entry of entries) {
      if (!byId.has(entry.session_id)) continue;
      counts.set(entry.exercise_id, (counts.get(entry.exercise_id) || 0) + 1);
      if (!seen.has(entry.exercise_id)) {
        seen.add(entry.exercise_id);
        recent.push(entry.exercise_id);
      }
    }
    return { recent, counts };
  }

  function filterExercises(exercises, options) {
    const query = String(options?.query || '').trim().toLowerCase();
    const lang = options?.lang === 'pt' ? 'pt' : 'en';
    const recentRank = new Map((options?.recent || []).map((id, index) => [id, index]));
    const counts = options?.counts || new Map();
    return [...(exercises || [])].filter((row) => {
      if (row.is_archived && !options?.includeArchived) return false;
      if (options?.muscle && row.muscle_group !== options.muscle) return false;
      if (options?.equipment && row.equipment !== options.equipment) return false;
      if (!query) return true;
      return `${row.name_en || ''} ${row.name_pt || ''} ${row.instructions_en || ''}`.toLowerCase().includes(query);
    }).sort((a, b) => {
      const rank = (row) => {
        const recent = recentRank.has(row.id) ? recentRank.get(row.id) : 1000;
        const times = counts.get(row.id) || 0;
        const equip = (EQUIPMENT_RANK[row.equipment] ?? 6) + (/smith/i.test(`${row.name_en || ''} ${row.slug || ''}`) ? -0.5 : 0);
        return [recent, -times, equip, nameOf(row, lang)];
      };
      const left = rank(a);
      const right = rank(b);
      for (let index = 0; index < left.length; index += 1) {
        if (left[index] < right[index]) return -1;
        if (left[index] > right[index]) return 1;
      }
      return 0;
    });
  }

  function mergeCatalog(bundle, catalog) {
    const next = prepareBundle(bundle);
    const list = Array.isArray(catalog) ? catalog : (catalog?.exercises || []);
    const bySlug = new Map(next.exercises.filter((row) => row.slug).map((row) => [row.slug, row]));
    for (const item of list) {
      if (!item?.slug || !item.name_en) continue;
      const existing = bySlug.get(item.slug);
      if (existing) {
        if (!existing.instructions_en && item.instructions_en) existing.instructions_en = item.instructions_en;
        if (!existing.video_url && item.video_url) existing.video_url = httpsUrl(item.video_url);
        if (item.hidden) existing.is_archived = true;
        if (!existing.credit && item.credit) existing.credit = item.credit;
        if (Array.isArray(item.demo) && item.demo.length) existing.demo_images = item.demo;
        continue;
      }
      const row = {
        id: `catalog:${item.slug}`,
        slug: item.slug,
        name_en: item.name_en,
        name_pt: item.name_pt || item.name_en,
        muscle_group: MUSCLE_ORDER.includes(item.muscle_group) ? item.muscle_group : 'core',
        secondary_muscle: MUSCLE_ORDER.includes(item.secondary_muscle) ? item.secondary_muscle : null,
        equipment: EQUIPMENT.includes(item.equipment) ? item.equipment : 'other',
        is_custom: false,
        is_archived: Boolean(item.hidden),
        instructions_en: item.instructions_en || '',
        video_url: httpsUrl(item.video_url),
        image_url: null,
        demo_images: Array.isArray(item.demo) && item.demo.length ? item.demo : null,
        no_local_photo: !(Array.isArray(item.demo) && item.demo.length),
        credit: item.credit || '',
        from_catalog: true
      };
      // Existing slug folders already supply the demo. Catalog files are for new rows.
      if (row.demo_images && row.demo_images.some((frame) => String(frame).includes(`/exercises/${row.slug}/`))) {
        row.demo_images = null;
      }
      next.exercises.push(row);
      bySlug.set(row.slug, row);
    }
    return next;
  }

  function catalogExerciseRow(exercise) {
    return {
      slug: exercise.slug || null,
      name_en: exercise.name_en,
      name_pt: exercise.name_pt || exercise.name_en,
      muscle_group: exercise.muscle_group,
      secondary_muscle: exercise.secondary_muscle || null,
      equipment: exercise.equipment,
      is_custom: false,
      is_archived: Boolean(exercise.is_archived),
      instructions_en: exercise.instructions_en || null,
      instructions_pt: exercise.instructions_pt || null,
      video_url: httpsUrl(exercise.video_url),
      image_url: httpsUrl(exercise.image_url),
      default_rest_seconds: exercise.default_rest_seconds == null ? null : num(exercise.default_rest_seconds)
    };
  }

  function customExerciseDraft(input) {
    const name = String(input?.name || '').trim();
    const other = String(input?.nameOther || '').trim();
    const errors = [];
    if (name.length < 2 || name.length > 80) errors.push('name');
    if (!MUSCLE_ORDER.includes(input?.muscle)) errors.push('muscle');
    if (!EQUIPMENT.includes(input?.equipment)) errors.push('equipment');
    const video = String(input?.video || '').trim();
    const image = String(input?.image || '').trim();
    if (video && !httpsUrl(video)) errors.push('video');
    if (image && !httpsUrl(image)) errors.push('image');
    const restRaw = String(input?.rest ?? '').trim();
    const rest = restRaw === '' ? 90 : num(restRaw);
    if (rest == null || rest < 0 || rest > 600) errors.push('rest');
    const nameEn = input?.lang === 'en' ? name : (other || name);
    const namePt = input?.lang === 'pt' ? name : (other || name);
    const notes = String(input?.notes || '').trim().slice(0, 2000);
    return {
      errors,
      row: errors.length ? null : {
        name_en: nameEn,
        name_pt: namePt,
        muscle_group: input.muscle,
        secondary_muscle: null,
        equipment: input.equipment,
        is_custom: true,
        is_archived: false,
        slug: null,
        instructions_en: notes || null,
        instructions_pt: null,
        video_url: httpsUrl(video),
        image_url: httpsUrl(image),
        default_rest_seconds: rest,
        demo_images: httpsUrl(image) ? [httpsUrl(image)] : null
      }
    };
  }

  function parseSetDraft(input, lang) {
    const errors = [];
    const weightBlank = input?.weight == null || String(input.weight).trim() === '';
    const repsBlank = input?.reps == null || String(input.reps).trim() === '';
    const rpeBlank = input?.rpe == null || String(input.rpe).trim() === '';
    const weight = weightBlank ? null : weightToKg(input.weight, lang);
    const reps = repsBlank ? null : num(input.reps);
    const rpe = rpeBlank ? null : num(input.rpe);
    if (!weightBlank && weight == null) errors.push('weight');
    if (weight != null && (weight < 0 || weight > 500)) errors.push('weight-range');
    if (!repsBlank && (reps == null || reps < 0 || reps > 300)) errors.push('reps');
    if (!rpeBlank && (rpe == null || rpe < 1 || rpe > 10)) errors.push('rpe');
    return {
      errors,
      weight_kg: errors.some((item) => item.startsWith('weight')) ? null : weight,
      reps: errors.includes('reps') ? null : (reps == null ? null : Math.round(reps)),
      rpe: errors.includes('rpe') || rpe == null ? null : Math.round(rpe * 10) / 10
    };
  }

  function routineDraftRow(input) {
    const name = String(input?.name || '').trim();
    const errors = [];
    if (name.length < 2 || name.length > 80) errors.push('name');
    if (!input?.exerciseIds?.length) errors.push('exercises');
    const nameEn = input?.lang === 'en' ? name : (String(input?.nameOther || '').trim() || name);
    const namePt = input?.lang === 'pt' ? name : (String(input?.nameOther || '').trim() || name);
    return { errors, name_en: nameEn, name_pt: namePt };
  }

  const TABLE_KEY = {
    workout_exercises: 'exercises',
    workout_routines: 'routines',
    workout_routine_items: 'routineItems',
    workout_sessions: 'sessions',
    workout_session_exercises: 'sessionExercises',
    workout_sets: 'sets',
    workout_abs_checks: 'absChecks',
    workout_programs: 'programs'
  };

  function applyOp(bundle, op) {
    const next = {
      ...bundle,
      programs: bundle.programs.slice(),
      exercises: bundle.exercises.slice(),
      routines: bundle.routines.slice(),
      routineItems: bundle.routineItems.slice(),
      sessions: bundle.sessions.slice(),
      sessionExercises: bundle.sessionExercises.slice(),
      sets: bundle.sets.slice(),
      absChecks: bundle.absChecks.slice(),
      weighins: bundle.weighins.slice()
    };
    const key = TABLE_KEY[op.table];
    if (!key) return next;
    if (op.kind === 'delete') {
      next[key] = next[key].filter((row) => row.id !== op.rowId);
      if (op.table === 'workout_sessions') {
        const entryIds = new Set(next.sessionExercises.filter((row) => row.session_id === op.rowId).map((row) => row.id));
        next.sessionExercises = next.sessionExercises.filter((row) => row.session_id !== op.rowId);
        next.sets = next.sets.filter((row) => !entryIds.has(row.session_exercise_id));
      } else if (op.table === 'workout_session_exercises') {
        next.sets = next.sets.filter((row) => row.session_exercise_id !== op.rowId);
      } else if (op.table === 'workout_routines') {
        next.routineItems = next.routineItems.filter((row) => row.routine_id !== op.rowId);
      }
      return prepareBundle(next);
    }
    const rows = next[key].slice();
    const index = rows.findIndex((row) => row.id === op.rowId);
    if (index >= 0) rows[index] = { ...rows[index], ...op.row, id: op.rowId };
    else rows.push({ ...op.row, id: op.rowId });
    next[key] = rows;
    return prepareBundle(next);
  }

  function orderedOps(ops) {
    return (ops || []).map((op, index) => ({ op, index })).sort((a, b) => {
      const time = String(a.op.at || '').localeCompare(String(b.op.at || ''));
      return time || a.index - b.index;
    }).map((item) => item.op);
  }

  function queueWrite(queue, op) {
    const cleaned = (queue || []).filter((item) => !(item.table === op.table && item.rowId === op.rowId));
    cleaned.push(op);
    return cleaned;
  }

  function queueOps(queue, ops) {
    return (ops || []).reduce((next, op) => queueWrite(next, op), queue || []);
  }

  function applyOps(bundle, ops) {
    return orderedOps(ops).reduce((next, op) => applyOp(next, op), prepareBundle(bundle));
  }

  function sortOpsForFlush(ops) {
    const rank = Object.fromEntries(TABLES.map((table, index) => [table, index]));
    const upserts = [];
    const deletes = [];
    for (const op of orderedOps(ops)) {
      if (op.kind === 'delete') deletes.push(op);
      else upserts.push(op);
    }
    upserts.sort((a, b) => (rank[a.table] ?? 0) - (rank[b.table] ?? 0));
    deletes.sort((a, b) => (rank[b.table] ?? 0) - (rank[a.table] ?? 0));
    return upserts.concat(deletes);
  }

  function queueSessionDelete(queue, bundle, sessionId, at) {
    const entries = (bundle.sessionExercises || []).filter((row) => row.session_id === sessionId);
    const entryIds = new Set(entries.map((row) => row.id));
    const cleaned = (queue || []).filter((op) => {
      if (op.table === 'workout_sessions' && op.rowId === sessionId) return false;
      if (op.table === 'workout_session_exercises' && (op.rowId && entryIds.has(op.rowId) || op.row?.session_id === sessionId)) return false;
      if (op.table === 'workout_sets' && (entryIds.has(op.row?.session_exercise_id) || (bundle.sets || []).some((set) => set.id === op.rowId && entryIds.has(set.session_exercise_id)))) return false;
      return true;
    });
    cleaned.push({ kind: 'delete', table: 'workout_sessions', rowId: sessionId, row: null, at });
    return cleaned;
  }

  function buildSessionFromRoutine({ routine, bundle, lang, now, idFactory, performedOn }) {
    const sessionId = idFactory();
    const started = (now instanceof Date ? now : new Date(now || Date.now())).toISOString();
    const session = {
      id: sessionId,
      routine_id: routine.id,
      title: nameOf(routine, lang) || nameOf(routine, 'en'),
      started_at: started,
      ended_at: null,
      notes: '',
      status: 'active',
      performed_on: performedOn,
      did_cardio: false,
      updated_at: started
    };
    const sessionExercises = [];
    const sets = [];
    itemsFor(bundle, routine.id).forEach((item, index) => {
      const entryId = idFactory();
      const exercise = exerciseMap(bundle).get(item.exercise_id);
      sessionExercises.push({
        id: entryId,
        session_id: sessionId,
        exercise_id: item.exercise_id,
        sort_order: index,
        notes: '',
        rest_seconds: restForExercise(bundle, item.exercise_id, item.rest_seconds || 90),
        count_unit: item.count_unit || 'reps',
        cue_en: item.cue_en || '',
        cue_pt: item.cue_pt || '',
        superset_group: null
      });
      const suggestion = suggestNext({
        lastSets: lastWorkingSets(bundle, item.exercise_id, sessionId),
        repMin: item.rep_min,
        repMax: item.rep_max,
        equipment: exercise?.equipment || 'other',
        lang
      });
      const count = item.target_sets || 3;
      for (let setIndex = 0; setIndex < count; setIndex += 1) {
        sets.push({
          id: idFactory(),
          session_exercise_id: entryId,
          set_index: setIndex,
          weight_kg: suggestion.weightKg,
          reps: suggestion.reps,
          rpe: null,
          set_kind: 'normal',
          is_warmup: false,
          is_done: false,
          completed_at: null
        });
      }
    });
    return { session, sessionExercises, sets };
  }

  function rowsToOps(table, rows, at) {
    return rows.map((row) => ({ kind: 'upsert', table, rowId: row.id, row, at }));
  }

  function sessionToOps(built, at) {
    return rowsToOps('workout_sessions', [built.session], at)
      .concat(rowsToOps('workout_session_exercises', built.sessionExercises, at))
      .concat(rowsToOps('workout_sets', built.sets, at));
  }

  function blankSet(sessionExerciseId, existingSets, suggestion, idFactory) {
    const ordered = [...(existingSets || [])].sort((a, b) => a.set_index - b.set_index);
    const previous = [...ordered].reverse().find((set) => set.weight_kg != null || set.reps != null);
    return {
      id: idFactory(),
      session_exercise_id: sessionExerciseId,
      set_index: ordered.length ? ordered[ordered.length - 1].set_index + 1 : 0,
      weight_kg: previous ? previous.weight_kg : (suggestion?.weightKg ?? null),
      reps: previous ? previous.reps : (suggestion?.reps ?? null),
      rpe: null,
      set_kind: 'normal',
      is_warmup: false,
      is_done: false,
      completed_at: null
    };
  }

  function csvCell(value) {
    const raw = value == null ? '' : String(value);
    const safe = /^[=+@\t\r]/.test(raw) || /^-(?!\d)/.test(raw) ? `'${raw}` : raw;
    if (/[",\n\r]/.test(safe)) return `"${safe.replace(/"/g, '""')}"`;
    return safe;
  }

  function workoutsCsv(bundle, lang) {
    const headers = ['date', 'started_at', 'ended_at', 'workout', 'exercise', 'muscle', 'equipment', 'set_number', 'weight_kg', 'weight_lb', 'reps', 'rpe', 'warmup', 'done', 'count_unit', 'session_notes', 'exercise_notes', 'set_kind'];
    const exercises = exerciseMap(bundle);
    const lines = [headers.join(',')];
    const sessions = [...(bundle.sessions || [])].sort((a, b) => String(a.performed_on || '').localeCompare(String(b.performed_on || ''))
      || String(a.started_at || '').localeCompare(String(b.started_at || '')));
    for (const session of sessions) {
      for (const entry of sessionExercisesFor(bundle, session.id)) {
        const exercise = exercises.get(entry.exercise_id);
        setsFor(bundle, entry.id).forEach((set, index) => {
          const kg = num(set.weight_kg);
          const cells = [
            session.performed_on || '',
            session.started_at || '',
            session.ended_at || '',
            session.title || '',
            exercise ? nameOf(exercise, lang) : '',
            exercise?.muscle_group || '',
            exercise?.equipment || '',
            index + 1,
            kg == null ? '' : kg.toFixed(2),
            kg == null ? '' : (Math.round(kg * KG_TO_LB * 10) / 10).toFixed(1),
            set.reps == null ? '' : set.reps,
            set.rpe == null ? '' : set.rpe,
            set.is_warmup ? 'yes' : 'no',
            set.is_done ? 'yes' : 'no',
            entry.count_unit || 'reps',
            session.notes || '',
            entry.notes || '',
            setKindOf(set)
          ];
          lines.push(cells.map(csvCell).join(','));
        });
      }
    }
    return `\uFEFF${lines.join('\r\n')}\r\n`;
  }

  function copyHasDash(value) {
    return String(value).includes('\u2014') || String(value).includes('\u2013');
  }

  const EOS_ALT = {
    'assisted-dip': 'Assisted dip demonstration at the gym',
    'assisted-pull-up': 'Assisted pull-up demonstration at the gym',
    'back-extension': '45-degree back extension demonstration at the gym',
    'barbell-bench-press': 'Barbell bench press demonstration at the gym',
    'barbell-overhead-press': 'Standing barbell overhead press demonstration at the gym',
    'barbell-row': 'Barbell row demonstration at the gym',
    'bicycle-crunch': 'Bicycle crunch demonstration at the gym',
    'booty-builder-hip-thrust': 'Barbell hip thrust on a flat bench demonstration at the gym',
    'bulgarian-split-squat': 'Dumbbell Bulgarian split squat demonstration at the gym',
    'cable-fly': 'Cable fly demonstration at the gym',
    'cable-lateral-raise': 'Cable lateral raise demonstration at the gym',
    'cable-woodchop': 'Cable woodchop demonstration at the gym',
    'dead-bug': 'Dead bug demonstration at the gym',
    'dumbbell-bench-press': 'Dumbbell bench press demonstration at the gym',
    'ez-bar-curl': 'EZ-bar curl demonstration at the gym',
    'face-pull': 'Face pull demonstration at the gym',
    'hammer-chest-supported-row': 'Hammer Strength chest-supported row demonstration at the gym',
    'hammer-curl': 'Dumbbell hammer curl demonstration at the gym',
    'hammer-shoulder-press': 'Hammer Strength shoulder press demonstration at the gym',
    'hanging-knee-raise': 'Hanging knee raise demonstration at the gym',
    'incline-dumbbell-curl': 'Incline dumbbell curl demonstration at the gym',
    'incline-dumbbell-press': 'Incline dumbbell press demonstration at the gym',
    'incline-machine-press': 'Incline machine chest press demonstration at the gym',
    'incline-walk': 'Incline treadmill walk demonstration at the gym',
    'leg-press': 'Selectorized leg press demonstration at the gym',
    'leg-press-45': '45-degree plate-loaded leg press demonstration at the gym',
    'lying-leg-curl': 'Plate-loaded lying leg curl demonstration at the gym',
    'neutral-lat-pulldown': 'Neutral-grip lat pulldown demonstration at the gym',
    'overhead-cable-extension': 'Overhead cable triceps extension demonstration at the gym',
    'pallof-press': 'Pallof press demonstration at the gym',
    'pec-deck': 'Pec deck fly demonstration at the gym',
    'plank': 'Forearm plank demonstration at the gym',
    'reverse-crunch': 'Reverse crunch demonstration at the gym',
    'reverse-pec-deck': 'Reverse pec deck demonstration at the gym',
    'romanian-deadlift': 'Romanian deadlift demonstration at the gym',
    'rope-overhead-extension': 'Rope overhead triceps extension demonstration at the gym',
    'seated-cable-row': 'Seated cable row demonstration at the gym',
    'seated-calf-raise': 'Seated calf raise demonstration at the gym',
    'seated-leg-curl': 'Seated leg curl demonstration at the gym',
    'side-plank': 'Side plank demonstration at the gym',
    'single-arm-cable-row': 'Single-arm cable row demonstration at the gym',
    'smith-machine-squat': 'Smith machine squat demonstration at the gym',
    'standing-calf-raise': 'Standing calf raise demonstration at the gym',
    'straight-arm-pulldown': 'Straight-arm pulldown demonstration at the gym',
    'trap-bar-deadlift': 'Trap bar deadlift demonstration at the gym',
    'triceps-pushdown': 'Triceps pushdown demonstration at the gym'
  };

  function exerciseImage(exercise) {
    const muscle = MUSCLE_ORDER.includes(exercise?.muscle_group) ? exercise.muscle_group : 'other';
    const fallback = `assets/exercises/fallback/${muscle}.svg`;
    const provided = Array.isArray(exercise?.demo_images) ? exercise.demo_images.filter(Boolean) : [];
    if (exercise?.no_local_photo && !provided.length) {
      return { kind: 'fallback', primary: fallback, alt: '', steps: null, frames: [fallback], fallback: 'assets/exercises/fallback/other.svg' };
    }
    if (provided.length) {
      return {
        kind: 'photo',
        primary: provided[0],
        alt: exercise.credit || '',
        steps: provided.length > 1 ? provided.slice(0, 2) : null,
        frames: provided.slice(0, 2),
        fallback
      };
    }
    if (!exercise?.slug) {
      return { kind: 'fallback', primary: fallback, alt: '', steps: null, frames: [fallback], fallback: 'assets/exercises/fallback/other.svg' };
    }
    const base = `assets/exercises/${exercise.slug}`;
    const steps = [`${base}/0.webp`, `${base}/1.webp`];
    const alt = EOS_ALT[exercise.slug] || '';
    if (alt) {
      return { kind: 'photo', primary: `${base}/eos.webp`, alt, steps, frames: steps, fallback };
    }
    return { kind: 'photo', primary: steps[0], alt: '', steps, frames: steps, fallback };
  }

  return {
    KG_TO_LB,
    LB_TO_KG,
    STORAGE_OUTBOX,
    STORAGE_MIRROR,
    MUSCLE_ORDER,
    EQUIPMENT,
    TABLES,
    COACH,
    num,
    flag,
    label,
    muscleLabel: (key, lang) => label(MUSCLE_LABELS, key, lang),
    equipmentLabel: (key, lang) => label(EQUIPMENT_LABELS, key, lang),
    textOf,
    nameOf,
    denverDate,
    addDays,
    dayDiff,
    weekRange,
    dayOfYear,
    friendlyDay,
    formatRest,
    formatDuration,
    durationSeconds,
    weightToKg,
    displayWeight,
    formatNumber,
    formatWeight,
    formatVolume,
    loadStep,
    stepWeight,
    emptyBundle,
    prepareBundle,
    SET_KINDS,
    isUnknownColumn,
    isMissingRelation,
    viewState,
    activeProgram,
    daysPerWeek,
    planDays,
    finisherRoutines,
    customRoutines,
    itemsFor,
    exerciseMap,
    finisherForDate,
    nextPlanRoutine,
    activeSessions,
    historySessions,
    setsFor,
    sessionExercisesFor,
    workingSets,
    lastWorkingSets,
    lastSessionSets,
    restForExercise,
    restRemainingSeconds,
    overlayWorkoutPrefs,
    sessionPrs,
    setKindOf,
    addLoad,
    suggestNext,
    coachText,
    suggestionLine,
    formatPerformance,
    previousSetLine,
    previousLine,
    formatPrescription,
    estimated1RmKg,
    setVolumeKg,
    prSetIds,
    volumeByMuscle,
    exerciseSeries,
    exerciseBests,
    recentPrs,
    sessionSummary,
    trainingStreak,
    absStreak,
    weekDots,
    recentWeeks,
    latestWeighin,
    weekSnapshot,
    bodyweightSeries,
    httpsUrl,
    exerciseUse,
    filterExercises,
    mergeCatalog,
    catalogExerciseRow,
    customExerciseDraft,
    parseSetDraft,
    routineDraftRow,
    applyOp,
    applyOps,
    orderedOps,
    queueWrite,
    queueOps,
    sortOpsForFlush,
    queueSessionDelete,
    buildSessionFromRoutine,
    sessionToOps,
    blankSet,
    csvCell,
    workoutsCsv,
    copyHasDash,
    exerciseImage
  };
});
