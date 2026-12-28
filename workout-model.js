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
  const MPH_TO_KPH = 1.609344;
  const TRACKING_TYPES = ['cardio_incline', 'cardio_stairs', 'timed_hold', 'bodyweight_reps', 'assisted_reps', 'weighted_reps'];
  const STALE_SESSION_SECONDS = 4 * 3600;
  const STALE_FINISH_BUFFER_SECONDS = 5 * 60;
  const STALE_IDLE_AFTER_SET_SECONDS = 90 * 60;
  const BODYWEIGHT_SLUGS = new Set([
    'push-up', 'dip', 'pull-up', 'ab-wheel', 'bicycle-crunch', 'dead-bug',
    'hanging-knee-raise', 'reverse-crunch', 'glute-bridge', 'back-extension'
  ]);
  const TIMED_HOLD_SLUGS = new Set(['plank', 'side-plank']);
  const ASSISTED_SLUGS = new Set(['assisted-dip', 'assisted-pull-up']);
  const STORAGE_OUTBOX = 'family-os-workout-outbox';
  const STORAGE_MIRROR = 'family-os-workout-mirror';
  const MUSCLE_ORDER = ['chest', 'upper_back', 'lower_back', 'shoulders', 'biceps', 'triceps', 'quads', 'hamstrings', 'glutes', 'calves', 'core', 'cardio'];
  const EQUIPMENT = ['barbell', 'dumbbell', 'cable', 'machine', 'bodyweight', 'other'];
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

  const REST_DEFAULT_SECONDS = 90;
  const REST_MIN_SECONDS = 15;
  const REST_MAX_SECONDS = 600;
  const REST_PRESETS = [45, 60, 90, 120, 150, 180];

  function clampRestSeconds(value) {
    const parsed = num(value);
    const seconds = parsed == null ? REST_DEFAULT_SECONDS : Math.round(parsed);
    if (!Number.isFinite(seconds)) return REST_DEFAULT_SECONDS;
    return Math.min(REST_MAX_SECONDS, Math.max(REST_MIN_SECONDS, seconds));
  }

  function restModeOf(value) {
    return value === 'exercise' ? 'exercise' : 'user';
  }

  function restSecondsForLoggedSet(options) {
    const exercise = options?.exercise || null;
    const type = trackingTypeOf(exercise);
    if (isCardioType(type)) return 0;
    if (restModeOf(options?.mode) === 'exercise') {
      return Math.max(0, num(options?.entry?.rest_seconds) || 0);
    }
    return clampRestSeconds(options?.userSeconds == null ? REST_DEFAULT_SECONDS : options.userSeconds);
  }

  function formatDuration(seconds) {
    const total = Math.max(0, Math.floor(num(seconds) || 0));
    const hours = Math.floor(total / 3600);
    const minutes = Math.floor((total % 3600) / 60);
    const remain = total % 60;
    const clock = `${String(minutes).padStart(2, '0')}:${String(remain).padStart(2, '0')}`;
    if (hours > 0) return `${hours}:${clock}`;
    return clock;
  }

  function clockMs(value) {
    if (value instanceof Date) return value.getTime();
    const parsed = Date.parse(value || '');
    return Number.isFinite(parsed) ? parsed : NaN;
  }

  function durationSeconds(startedAt, endedAt, now, pause) {
    const start = Date.parse(startedAt || '');
    if (!Number.isFinite(start)) return 0;
    const end = endedAt ? Date.parse(endedAt) : clockMs(now || new Date());
    if (!Number.isFinite(end) || end < start) return 0;
    const info = pause || {};
    let pausedMs = Math.max(0, Math.floor(num(info.pausedSeconds ?? info.paused_seconds) || 0)) * 1000;
    const pausedAt = info.pausedAt || info.paused_at;
    if (pausedAt) {
      const from = Date.parse(pausedAt);
      if (Number.isFinite(from) && end > from) pausedMs += end - from;
    }
    return Math.max(0, Math.floor((end - start - pausedMs) / 1000));
  }

  function pauseSession(session, now) {
    const at = new Date(clockMs(now || new Date())).toISOString();
    const pausedSeconds = Math.max(0, Math.floor(num(session?.paused_seconds) || 0));
    if (session?.paused_at) return { ...session, paused_seconds: pausedSeconds, updated_at: at };
    return { ...session, paused_at: at, paused_seconds: pausedSeconds, updated_at: at };
  }

  function resumeSession(session, now) {
    const atDate = new Date(clockMs(now || new Date()));
    const at = atDate.toISOString();
    const pausedSeconds = Math.max(0, Math.floor(num(session?.paused_seconds) || 0));
    if (!session?.paused_at) return { ...session, paused_at: null, paused_seconds: pausedSeconds, updated_at: at };
    const added = durationSeconds(session.paused_at, at, atDate);
    return { ...session, paused_at: null, paused_seconds: pausedSeconds + added, updated_at: at };
  }

  function lastCompletedSetAt(bundle, sessionId) {
    let latest = 0;
    for (const set of loggedSets(bundle, sessionId)) {
      const stamp = Date.parse(set.completed_at || '');
      if (Number.isFinite(stamp) && stamp > latest) latest = stamp;
    }
    return latest || null;
  }

  function sessionDay(session) {
    if (session?.performed_on) return String(session.performed_on).slice(0, 10);
    if (session?.started_at) return denverDate(session.started_at);
    return '';
  }

  function sessionIsStale(session, now, today) {
    if (!session || session.status !== 'active') return false;
    const at = new Date(clockMs(now || new Date()));
    const dayToday = today || denverDate(at);
    const day = sessionDay(session);
    if (day && day < dayToday) return true;
    return durationSeconds(session.started_at, null, at, session) > STALE_SESSION_SECONDS;
  }

  function needsSmartDuration(bundle, session, now) {
    if (!session || session.status === 'completed') return false;
    const at = new Date(clockMs(now || new Date()));
    if (sessionIsStale(session, at, denverDate(at))) return true;
    const last = lastCompletedSetAt(bundle, session.id);
    if (!last) return false;
    const start = Date.parse(session.started_at || '');
    if (!Number.isFinite(start)) return false;
    const idle = Math.floor((at.getTime() - last) / 1000);
    const wall = Math.floor((at.getTime() - start) / 1000);
    const worked = Math.max(0, Math.floor((last - start) / 1000));
    return idle > STALE_IDLE_AFTER_SET_SECONDS && wall > worked + STALE_IDLE_AFTER_SET_SECONDS;
  }

  function finishInstant(bundle, session, now) {
    const at = new Date(clockMs(now || new Date()));
    if (!needsSmartDuration(bundle, session, at)) return at;
    const start = Date.parse(session?.started_at || '');
    if (!Number.isFinite(start)) return at;
    const last = lastCompletedSetAt(bundle, session.id);
    let endMs = 0;
    if (last && last >= start) {
      endMs = last + STALE_FINISH_BUFFER_SECONDS * 1000;
    } else {
      const updated = Date.parse(session?.updated_at || '');
      if (Number.isFinite(updated) && updated > start && at.getTime() - updated > STALE_FINISH_BUFFER_SECONDS * 1000) {
        endMs = updated + STALE_FINISH_BUFFER_SECONDS * 1000;
      } else {
        endMs = start + STALE_SESSION_SECONDS * 1000;
      }
    }
    if (endMs < start) endMs = start;
    if (endMs > at.getTime()) endMs = at.getTime();
    return new Date(endMs);
  }

  function sessionDurationSeconds(bundle, session, now) {
    if (!session) return 0;
    const at = new Date(clockMs(now || new Date()));
    if (session.status === 'completed' || session.ended_at) {
      return durationSeconds(session.started_at, session.ended_at, at, session);
    }
    if (needsSmartDuration(bundle, session, at)) {
      const ended = finishInstant(bundle, session, at);
      return durationSeconds(session.started_at, ended.toISOString(), at, session);
    }
    return durationSeconds(session.started_at, null, at, session);
  }

  function startConflictsWithActive(session, targetRoutineId, today, now) {
    if (!session || session.status !== 'active') return false;
    const at = now || new Date();
    const day = sessionDay(session);
    if (today && day && day < today) return true;
    if (sessionIsStale(session, at, today)) return true;
    return (session.routine_id || null) !== (targetRoutineId || null);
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

  function inferTrackingType(exercise) {
    const slug = String(exercise?.slug || '').toLowerCase();
    const name = `${exercise?.name_en || ''} ${exercise?.name_pt || ''}`.toLowerCase();
    const muscle = String(exercise?.muscle_group || '');
    const equipment = String(exercise?.equipment || '');
    if (slug === 'incline-walk' || /incline.?walk|treadmill|caminhada inclinada/.test(`${slug} ${name}`)) return 'cardio_incline';
    if (slug === 'stair-climber' || /stair|escada/.test(`${slug} ${name}`)) return 'cardio_stairs';
    if (muscle === 'cardio' && /walk|tread|caminh/.test(`${slug} ${name}`)) return 'cardio_incline';
    if (muscle === 'cardio') return 'cardio_stairs';
    if (TIMED_HOLD_SLUGS.has(slug) || /\bplank\b|prancha/.test(name)) return 'timed_hold';
    if (ASSISTED_SLUGS.has(slug) || /^assisted[- ]/.test(slug) || /^assisted /.test(name) || /assistid/.test(name)) return 'assisted_reps';
    if (BODYWEIGHT_SLUGS.has(slug) || equipment === 'bodyweight') return 'bodyweight_reps';
    return 'weighted_reps';
  }

  function trackingTypeOf(exercise) {
    const inferred = inferTrackingType(exercise);
    if (inferred !== 'weighted_reps') return inferred;
    const stored = String(exercise?.tracking_type || '');
    if (TRACKING_TYPES.includes(stored)) return stored;
    return inferred;
  }

  function isCardioType(type) {
    return type === 'cardio_incline' || type === 'cardio_stairs';
  }

  function countUnitForTracking(type) {
    if (isCardioType(type)) return 'minutes';
    if (type === 'timed_hold') return 'seconds';
    return 'reps';
  }

  function defaultSetCount(type, planned) {
    if (isCardioType(type)) return 1;
    const count = num(planned);
    if (count != null && count >= 1) return Math.min(10, Math.round(count));
    return 3;
  }

  function defaultTargets(type) {
    if (isCardioType(type)) return { target_sets: 1, rep_min: 20, rep_max: 30, rest_seconds: 0, count_unit: 'minutes' };
    if (type === 'timed_hold') return { target_sets: 3, rep_min: 30, rep_max: 45, rest_seconds: 45, count_unit: 'seconds' };
    return { target_sets: 3, rep_min: 8, rep_max: 12, rest_seconds: 90, count_unit: 'reps' };
  }

  function speedToKph(value, lang) {
    const entered = num(value);
    if (entered == null) return null;
    const kph = lang === 'en' ? entered * MPH_TO_KPH : entered;
    return round2(kph);
  }

  function displaySpeed(kph, lang) {
    const value = num(kph);
    if (value == null) return null;
    const shown = lang === 'en' ? value / MPH_TO_KPH : value;
    return Math.round(shown * 10) / 10;
  }

  function formatSpeed(kph, lang) {
    const shown = displaySpeed(kph, lang);
    if (shown == null) return '';
    return `${formatNumber(shown)} ${lang === 'en' ? 'mph' : 'km/h'}`;
  }

  function formatIncline(pct) {
    const value = num(pct);
    if (value == null) return '';
    return `${formatNumber(value)}%`;
  }

  function durationSecondsOf(set, type, countUnit) {
    const stored = num(set?.duration_seconds);
    if (stored != null && stored >= 0) return Math.round(stored);
    const reps = num(set?.reps);
    if (reps == null) return null;
    if (type === 'timed_hold' || countUnit === 'seconds') return Math.round(reps);
    if (isCardioType(type) || countUnit === 'minutes') {
      if (reps > 0 && reps <= 180) return Math.round(reps * 60);
      return Math.round(reps);
    }
    return null;
  }

  function durationMinutesOf(set, type, countUnit) {
    const seconds = durationSecondsOf(set, type, countUnit);
    if (seconds == null) return null;
    return Math.round((seconds / 60) * 10) / 10;
  }

  function formatClock(seconds) {
    const total = Math.max(0, Math.floor(num(seconds) || 0));
    const minutes = Math.floor(total / 60);
    const remain = total % 60;
    return `${minutes}:${String(remain).padStart(2, '0')}`;
  }

  function formatTrackedSet(set, lang, exercise, countUnit) {
    const type = trackingTypeOf(exercise);
    const warm = set?.is_warmup ? (lang === 'pt' ? ' aquecimento' : ' warmup') : '';
    if (type === 'cardio_incline') {
      const minutes = durationMinutesOf(set, type, countUnit);
      const parts = [];
      if (minutes != null) parts.push(`${formatNumber(minutes)} min`);
      if (num(set?.speed_kph) != null) parts.push(formatSpeed(set.speed_kph, lang));
      if (num(set?.incline_pct) != null) parts.push(`${formatIncline(set.incline_pct)} ${lang === 'pt' ? 'inclinação' : 'incline'}`);
      return `${parts.join(' · ') || (lang === 'pt' ? 'Cardio' : 'Cardio')}${warm}`;
    }
    if (type === 'cardio_stairs') {
      const minutes = durationMinutesOf(set, type, countUnit);
      const parts = [];
      if (minutes != null) parts.push(`${formatNumber(minutes)} min`);
      if (num(set?.level) != null) parts.push(`${lang === 'pt' ? 'nível' : 'level'} ${formatNumber(set.level)}`);
      if (num(set?.incline_pct) != null) parts.push(`${formatIncline(set.incline_pct)} ${lang === 'pt' ? 'inclinação' : 'incline'}`);
      return `${parts.join(' · ') || (lang === 'pt' ? 'Cardio' : 'Cardio')}${warm}`;
    }
    if (type === 'timed_hold') {
      const seconds = durationSecondsOf(set, type, countUnit);
      const hold = seconds == null ? '' : `${formatNumber(seconds)} ${lang === 'pt' ? 's' : 'sec'}`;
      const load = num(set?.weight_kg) > 0 ? ` + ${formatWeight(set.weight_kg, lang)}` : '';
      return `${hold}${load}${warm}`.trim();
    }
    const reps = num(set?.reps);
    const unit = lang === 'pt' ? 'reps' : 'reps';
    if (type === 'bodyweight_reps') {
      const load = num(set?.weight_kg) > 0 ? ` + ${formatWeight(set.weight_kg, lang)}` : '';
      return `${formatNumber(reps)} ${unit}${load}${warm}`;
    }
    if (type === 'assisted_reps') {
      const assist = num(set?.weight_kg) > 0
        ? `${formatWeight(set.weight_kg, lang)} ${lang === 'pt' ? 'assistência' : 'assist'}`
        : (lang === 'pt' ? 'assistência' : 'assist');
      return `${assist} x ${formatNumber(reps)}${warm}`;
    }
    const load = num(set?.weight_kg) > 0 ? formatWeight(set.weight_kg, lang) : '';
    if (load) return `${load} x ${formatNumber(reps)}${warm}`;
    return `${formatNumber(reps)} ${unit}${warm}`;
  }

  function starterSet(exercise, suggestion, previous) {
    const type = trackingTypeOf(exercise);
    const last = previous || null;
    if (isCardioType(type)) {
      return {
        weight_kg: null,
        reps: last ? (durationMinutesOf(last, type, 'minutes') ?? last.reps ?? null) : null,
        duration_seconds: last ? durationSecondsOf(last, type, 'minutes') : null,
        speed_kph: last?.speed_kph ?? null,
        incline_pct: last?.incline_pct ?? null,
        level: last?.level ?? null
      };
    }
    if (type === 'timed_hold') {
      const seconds = last ? durationSecondsOf(last, type, 'seconds') : (suggestion?.reps ?? 30);
      return {
        weight_kg: last?.weight_kg ?? null,
        reps: seconds,
        duration_seconds: seconds,
        speed_kph: null,
        incline_pct: null,
        level: null
      };
    }
    return {
      weight_kg: last ? last.weight_kg : (suggestion?.weightKg ?? null),
      reps: last ? last.reps : (suggestion?.reps ?? null),
      duration_seconds: null,
      speed_kph: null,
      incline_pct: null,
      level: null
    };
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

  function normalizeSet(row) {
    return {
      ...row,
      set_index: num(row.set_index) || 0,
      weight_kg: row.weight_kg == null || row.weight_kg === '' ? null : num(row.weight_kg),
      reps: row.reps == null || row.reps === '' ? null : num(row.reps),
      rpe: row.rpe == null || row.rpe === '' ? null : num(row.rpe),
      is_warmup: flag(row.is_warmup),
      is_done: flag(row.is_done),
      duration_seconds: row.duration_seconds == null || row.duration_seconds === '' ? null : num(row.duration_seconds),
      speed_kph: row.speed_kph == null || row.speed_kph === '' ? null : num(row.speed_kph),
      incline_pct: row.incline_pct == null || row.incline_pct === '' ? null : num(row.incline_pct),
      level: row.level == null || row.level === '' ? null : num(row.level)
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
        photo_path: row.photo_path || null,
        cue_en: row.cue_en || null,
        cue_pt: row.cue_pt || null,
        setup_note: row.setup_note || null,
        bar_kg: row.bar_kg == null || row.bar_kg === '' ? null : num(row.bar_kg),
        tracking_type: TRACKING_TYPES.includes(row.tracking_type) ? row.tracking_type : inferTrackingType(row)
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
        count_unit: row.count_unit === 'seconds' ? 'seconds' : row.count_unit === 'minutes' ? 'minutes' : 'reps',
        superset_key: row.superset_key || null
      })),
      sessions: (source.sessions || []).map((row) => ({
        ...row,
        did_cardio: flag(row.did_cardio),
        status: row.status === 'active' ? 'active' : 'completed',
        paused_at: row.paused_at || null,
        paused_seconds: Math.max(0, Math.floor(num(row.paused_seconds) || 0))
      })),
      sessionExercises: (source.sessionExercises || []).map((row) => ({
        ...row,
        sort_order: num(row.sort_order) || 0,
        rest_seconds: num(row.rest_seconds) || 0,
        count_unit: row.count_unit === 'seconds' ? 'seconds' : row.count_unit === 'minutes' ? 'minutes' : 'reps',
        superset_key: row.superset_key || null
      })),
      sets: (source.sets || []).map(normalizeSet),
      absChecks: (source.absChecks || []).map((row) => ({ ...row, done: flag(row.done) })),
      weighins: [...(source.weighins || [])]
    };
  }

  function isMissingRelation(error) {
    if (!error) return false;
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
      .filter((row) => isRecordedSession(row) && row.routine_id)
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

  function isRecordedSession(session) {
    return Boolean(session && session.status === 'completed');
  }

  function historySessions(sessions) {
    return [...(sessions || [])]
      .filter((row) => isRecordedSession(row))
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
    return (sets || []).filter((row) => {
      if (!row.is_done || row.is_warmup) return false;
      if (num(row.duration_seconds) != null && num(row.duration_seconds) > 0) return true;
      return num(row.reps) != null && num(row.reps) > 0;
    });
  }

  function lastWorkingSets(bundle, exerciseId, excludeSessionId) {
    const sessions = new Map((bundle.sessions || [])
      .filter((row) => isRecordedSession(row) && row.id !== excludeSessionId)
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

  function dropLoad(weightKg, equipment, lang) {
    const weight = num(weightKg);
    if (weight == null || weight <= 0) return 0;
    if (lang === 'en') {
      const step = LB_STEP[equipment] ?? 5;
      const shown = Math.round(weight * KG_TO_LB * 10) / 10;
      const next = Math.max(0, Math.round((shown - step) * 10) / 10);
      return round2(next * LB_TO_KG);
    }
    const step = KG_STEP[equipment] ?? 2.5;
    const shown = Math.round(weight * 10) / 10;
    return round2(Math.max(0, shown - step));
  }

  function gymStepLabel(equipment, lang) {
    return `${formatNumber(loadStep(equipment, lang))} ${lang === 'en' ? 'lb' : 'kg'}`;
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

  function suggestionLine(suggestion, lang, countUnit, exercise) {
    const type = trackingTypeOf(exercise);
    if (isCardioType(type)) {
      return lang === 'pt'
        ? 'Registre o tempo, a velocidade e a inclinação ou o nível.'
        : 'Log the time, speed, and incline or level.';
    }
    if (type === 'timed_hold') {
      const seconds = suggestion?.reps || 30;
      return lang === 'pt' ? `Hoje: ${seconds} s.` : `Today: ${seconds} sec.`;
    }
    const reason = coachText(suggestion, lang);
    if (!suggestion || (suggestion.reason === 'first' && suggestion.weightKg == null)) return reason;
    const load = suggestion.weightKg ? formatWeight(suggestion.weightKg, lang) : '';
    const unit = countUnit === 'seconds' ? (lang === 'pt' ? 's' : 'sec') : (lang === 'pt' ? 'reps' : 'reps');
    const target = load ? `${load} x ${suggestion.reps}` : `${suggestion.reps} ${unit}`;
    const prefix = lang === 'pt' ? 'Hoje' : 'Today';
    return `${prefix}: ${target}. ${reason}`;
  }

  function rangeCopy(min, max, unit) {
    if (min == null && max == null) return '';
    if (min != null && max != null && min !== max) return `${formatNumber(min)}-${formatNumber(max)} ${unit}`.trim();
    return `${formatNumber(min ?? max)} ${unit}`.trim();
  }

  function displayWeightField(kg, lang) {
    if (kg == null) return '';
    return formatNumber(displayWeight(kg, lang));
  }

  function nextSetFields(target, lang, exercise, countUnit) {
    const type = trackingTypeOf(exercise);
    const fields = {
      weight: '',
      reps: '',
      seconds: '',
      minutes: '',
      speed: '',
      incline: '',
      level: ''
    };
    if (isCardioType(type)) {
      if (target.durationSeconds != null) fields.minutes = formatNumber(Math.round((target.durationSeconds / 60) * 10) / 10);
      if (target.speedKph != null) fields.speed = formatNumber(displaySpeed(target.speedKph, lang));
      if (target.inclinePct != null) fields.incline = formatNumber(target.inclinePct);
      if (target.level != null) fields.level = formatNumber(target.level);
      return fields;
    }
    if (type === 'timed_hold') {
      if (target.durationSeconds != null) fields.seconds = String(Math.round(target.durationSeconds));
      if (target.weightKg != null && target.weightKg > 0) fields.weight = displayWeightField(target.weightKg, lang);
      return fields;
    }
    if (target.weightKg != null && (type !== 'bodyweight_reps' || target.weightKg > 0)) {
      fields.weight = displayWeightField(target.weightKg, lang);
    }
    if (target.reps != null) fields.reps = String(target.reps);
    if (countUnit === 'seconds' && target.reps != null) fields.seconds = String(target.reps);
    return fields;
  }

  function nextSetLabel(target, lang, exercise, countUnit) {
    const type = trackingTypeOf(exercise);
    if (target?.reason === 'first') {
      if (isCardioType(type) || countUnit === 'minutes') return rangeCopy(target.repMin, target.repMax, 'min');
      if (type === 'timed_hold' || countUnit === 'seconds') {
        return rangeCopy(target.repMin, target.repMax, lang === 'pt' ? 's' : 'sec');
      }
      return rangeCopy(target.repMin, target.repMax, 'reps');
    }
    return formatTrackedSet({
      weight_kg: target.weightKg,
      reps: target.reps,
      duration_seconds: target.durationSeconds,
      speed_kph: target.speedKph,
      incline_pct: target.inclinePct,
      level: target.level
    }, lang, exercise, countUnit);
  }

  function finishNextSetTarget(partial, lang, exercise, countUnit) {
    const target = {
      reason: partial.reason || 'first',
      badge: partial.badge || '',
      weightKg: partial.weightKg ?? null,
      reps: partial.reps ?? null,
      durationSeconds: partial.durationSeconds ?? null,
      speedKph: partial.speedKph ?? null,
      inclinePct: partial.inclinePct ?? null,
      level: partial.level ?? null,
      repMin: partial.repMin ?? null,
      repMax: partial.repMax ?? null
    };
    target.label = nextSetLabel(target, lang, exercise, countUnit);
    target.fields = nextSetFields(target, lang, exercise, countUnit);
    return target;
  }

  function liveWorkingSets(sets) {
    return workingSets(sets).slice().sort((a, b) => (a.set_index || 0) - (b.set_index || 0));
  }

  function sourceSetForIndex(sets, setIndex) {
    const rows = liveWorkingSets(sets);
    if (!rows.length) return null;
    const index = Math.max(0, num(setIndex) || 0);
    return rows[Math.min(index, rows.length - 1)] || null;
  }

  function nextSetTarget({
    lastSets,
    todaySets,
    setIndex,
    repMin,
    repMax,
    equipment,
    lang,
    exercise,
    countUnit
  } = {}) {
    const locale = lang === 'pt' ? 'pt' : 'en';
    const type = trackingTypeOf(exercise);
    const gear = equipment || exercise?.equipment || 'other';
    const minRep = num(repMin);
    const maxRep = num(repMax) ?? minRep;
    const last = liveWorkingSets(lastSets);
    const today = liveWorkingSets(todaySets);
    const live = today.length ? today[today.length - 1] : null;
    const lastMatch = sourceSetForIndex(last, setIndex);
    const step = gymStepLabel(gear, locale);
    const fromSet = today.length;

    if (isCardioType(type)) {
      const source = live || lastMatch || last[last.length - 1] || null;
      if (!source) {
        return finishNextSetTarget({
          reason: 'first',
          badge: locale === 'pt' ? 'Faixa' : 'Range',
          durationSeconds: minRep != null ? Math.round(minRep * 60) : null,
          repMin: minRep,
          repMax: maxRep
        }, locale, exercise, countUnit);
      }
      return finishNextSetTarget({
        reason: live ? 'match_cardio' : 'last_time',
        badge: live
          ? (locale === 'pt' ? `Série ${fromSet}` : `Set ${fromSet}`)
          : (locale === 'pt' ? 'Última vez' : 'Last time'),
        durationSeconds: durationSecondsOf(source, type, countUnit || 'minutes'),
        speedKph: num(source.speed_kph),
        inclinePct: num(source.incline_pct),
        level: num(source.level),
        reps: durationMinutesOf(source, type, countUnit || 'minutes'),
        repMin: minRep,
        repMax: maxRep
      }, locale, exercise, countUnit);
    }

    if (type === 'timed_hold') {
      const source = live || lastMatch || last[last.length - 1] || null;
      if (!source) {
        return finishNextSetTarget({
          reason: 'first',
          badge: locale === 'pt' ? 'Faixa' : 'Range',
          durationSeconds: minRep,
          reps: minRep,
          repMin: minRep,
          repMax: maxRep
        }, locale, exercise, countUnit);
      }
      const held = durationSecondsOf(source, type, countUnit || 'seconds') || minRep || 30;
      const nextHold = held + 5;
      return finishNextSetTarget({
        reason: 'add_hold',
        badge: live
          ? (locale === 'pt' ? `+5 s da série ${fromSet}` : `+5 sec from Set ${fromSet}`)
          : (locale === 'pt' ? '+5 s' : '+5 sec'),
        durationSeconds: nextHold,
        reps: nextHold,
        weightKg: num(source.weight_kg) > 0 ? source.weight_kg : null,
        repMin: minRep,
        repMax: maxRep
      }, locale, exercise, countUnit);
    }

    if (type === 'bodyweight_reps') {
      const source = live || lastMatch;
      if (!source && !last.length) {
        return finishNextSetTarget({
          reason: 'first',
          badge: locale === 'pt' ? 'Faixa' : 'Range',
          reps: minRep,
          repMin: minRep,
          repMax: maxRep
        }, locale, exercise, countUnit);
      }
      const row = source || last[last.length - 1];
      const reps = num(row.reps) || minRep || 0;
      const nextReps = reps + 1;
      return finishNextSetTarget({
        reason: 'add_rep',
        badge: live
          ? (locale === 'pt' ? `+1 rep da série ${fromSet}` : `+1 rep from Set ${fromSet}`)
          : (locale === 'pt' ? '+1 rep' : '+1 rep'),
        weightKg: num(row.weight_kg) > 0 ? row.weight_kg : null,
        reps: nextReps,
        repMin: minRep,
        repMax: maxRep
      }, locale, exercise, countUnit);
    }

    if (type === 'assisted_reps') {
      if (!live && !last.length) {
        return finishNextSetTarget({
          reason: 'first',
          badge: locale === 'pt' ? 'Faixa' : 'Range',
          reps: minRep,
          repMin: minRep,
          repMax: maxRep
        }, locale, exercise, countUnit);
      }
      if (live) {
        const reps = num(live.reps) || 0;
        const assist = num(live.weight_kg) || 0;
        if (maxRep != null && reps >= maxRep) {
          const nextAssist = assist > 0 ? dropLoad(assist, gear, locale) : 0;
          return finishNextSetTarget({
            reason: 'reduce_assist',
            badge: locale === 'pt' ? `-${step} da série ${fromSet}` : `-${step} from Set ${fromSet}`,
            weightKg: nextAssist,
            reps: minRep ?? reps,
            repMin: minRep,
            repMax: maxRep
          }, locale, exercise, countUnit);
        }
        if (minRep != null && reps < minRep) {
          const nextAssist = addLoad(assist > 0 ? assist : weightToKg(loadStep(gear, locale), locale), gear, locale);
          return finishNextSetTarget({
            reason: 'add_assist',
            badge: locale === 'pt' ? `+${step} da série ${fromSet}` : `+${step} from Set ${fromSet}`,
            weightKg: nextAssist,
            reps: minRep,
            repMin: minRep,
            repMax: maxRep
          }, locale, exercise, countUnit);
        }
        const nextReps = maxRep != null ? Math.min(maxRep, reps + 1) : reps + 1;
        return finishNextSetTarget({
          reason: nextReps > reps ? 'add_rep' : 'last_time',
          badge: locale === 'pt' ? `Série ${fromSet}` : `Set ${fromSet}`,
          weightKg: assist,
          reps: nextReps,
          repMin: minRep,
          repMax: maxRep
        }, locale, exercise, countUnit);
      }
      const source = lastMatch || last[last.length - 1];
      const sourceReps = num(source.reps) || 0;
      const sourceAssist = num(source.weight_kg) || 0;
      const allTop = maxRep != null && last.every((set) => (num(set.reps) || 0) >= maxRep);
      if (minRep != null && sourceReps < minRep) {
        const nextAssist = addLoad(sourceAssist > 0 ? sourceAssist : weightToKg(loadStep(gear, locale), locale), gear, locale);
        return finishNextSetTarget({
          reason: 'add_assist',
          badge: locale === 'pt' ? `+${step}` : `+${step}`,
          weightKg: nextAssist,
          reps: minRep,
          repMin: minRep,
          repMax: maxRep
        }, locale, exercise, countUnit);
      }
      if (allTop) {
        const nextAssist = sourceAssist > 0 ? dropLoad(sourceAssist, gear, locale) : 0;
        return finishNextSetTarget({
          reason: 'reduce_assist',
          badge: locale === 'pt' ? `-${step}` : `-${step}`,
          weightKg: nextAssist,
          reps: minRep ?? sourceReps,
          repMin: minRep,
          repMax: maxRep
        }, locale, exercise, countUnit);
      }
      const nextReps = maxRep != null ? Math.min(maxRep, sourceReps + 1) : sourceReps + 1;
      return finishNextSetTarget({
        reason: nextReps > sourceReps ? 'add_rep' : 'last_time',
        badge: locale === 'pt' ? 'Última vez' : 'Last time',
        weightKg: sourceAssist,
        reps: nextReps > sourceReps ? nextReps : sourceReps,
        repMin: minRep,
        repMax: maxRep
      }, locale, exercise, countUnit);
    }

    if (!live && !last.length) {
      return finishNextSetTarget({
        reason: 'first',
        badge: locale === 'pt' ? 'Faixa' : 'Range',
        reps: minRep,
        repMin: minRep,
        repMax: maxRep
      }, locale, exercise, countUnit);
    }

    if (live) {
      const reps = num(live.reps) || 0;
      const weight = num(live.weight_kg);
      if (maxRep != null && reps >= maxRep && weight != null && weight > 0) {
        return finishNextSetTarget({
          reason: 'add_weight',
          badge: locale === 'pt' ? `+${step} da série ${fromSet}` : `+${step} from Set ${fromSet}`,
          weightKg: addLoad(weight, gear, locale),
          reps: minRep ?? reps,
          repMin: minRep,
          repMax: maxRep
        }, locale, exercise, countUnit);
      }
      if (minRep != null && reps < minRep) {
        const canDrop = weight != null && weight > 0;
        const nextKg = canDrop ? dropLoad(weight, gear, locale) : weight;
        const stepped = canDrop && nextKg != null && nextKg + 0.001 < weight;
        return finishNextSetTarget({
          reason: stepped ? 'step_down' : 'hold',
          badge: stepped
            ? (locale === 'pt' ? `-${step} da série ${fromSet}` : `-${step} from Set ${fromSet}`)
            : (locale === 'pt' ? 'Manter carga' : 'Hold weight'),
          weightKg: nextKg,
          reps: minRep,
          repMin: minRep,
          repMax: maxRep
        }, locale, exercise, countUnit);
      }
      const nextReps = maxRep != null ? Math.min(maxRep, reps + 1) : reps + 1;
      return finishNextSetTarget({
        reason: nextReps > reps ? 'add_rep' : 'last_time',
        badge: locale === 'pt' ? `Série ${fromSet}` : `Set ${fromSet}`,
        weightKg: weight,
        reps: nextReps,
        repMin: minRep,
        repMax: maxRep
      }, locale, exercise, countUnit);
    }

    const source = lastMatch || last[last.length - 1];
    const sourceReps = num(source.reps) || 0;
    const sourceKg = num(source.weight_kg);
    const allTop = maxRep != null && last.every((set) => (num(set.reps) || 0) >= maxRep);
    if (minRep != null && sourceReps < minRep) {
      const canDrop = sourceKg != null && sourceKg > 0;
      const nextKg = canDrop ? dropLoad(sourceKg, gear, locale) : sourceKg;
      const stepped = canDrop && nextKg != null && nextKg + 0.001 < sourceKg;
      return finishNextSetTarget({
        reason: stepped ? 'step_down' : 'hold',
        badge: stepped
          ? (locale === 'pt' ? `-${step}` : `-${step}`)
          : (locale === 'pt' ? 'Manter carga' : 'Hold weight'),
        weightKg: nextKg,
        reps: minRep,
        repMin: minRep,
        repMax: maxRep
      }, locale, exercise, countUnit);
    }
    if (allTop && sourceKg != null && sourceKg > 0) {
      return finishNextSetTarget({
        reason: 'add_weight',
        badge: locale === 'pt' ? `+${step}` : `+${step}`,
        weightKg: addLoad(sourceKg, gear, locale),
        reps: minRep ?? sourceReps,
        repMin: minRep,
        repMax: maxRep
      }, locale, exercise, countUnit);
    }
    const nextReps = maxRep != null ? Math.min(maxRep, sourceReps + 1) : sourceReps + 1;
    return finishNextSetTarget({
      reason: nextReps > sourceReps ? 'add_rep' : 'last_time',
      badge: locale === 'pt' ? 'Última vez' : 'Last time',
      weightKg: sourceKg,
      reps: nextReps > sourceReps ? nextReps : sourceReps,
      repMin: minRep,
      repMax: maxRep
    }, locale, exercise, countUnit);
  }

  function applyNextSetTarget(set, target, typedFields) {
    const typed = typedFields || {};
    const next = { ...(set || {}) };
    if (!target) return next;
    if (!typed.weight && target.weightKg != null) next.weight_kg = target.weightKg;
    if (!typed.reps && target.reps != null) next.reps = target.reps;
    if (!typed.seconds && !typed.minutes && target.durationSeconds != null) {
      next.duration_seconds = target.durationSeconds;
      if (target.reps != null && next.reps == null) next.reps = target.reps;
    }
    if (!typed.speed && target.speedKph != null) next.speed_kph = target.speedKph;
    if (!typed.incline && target.inclinePct != null) next.incline_pct = target.inclinePct;
    if (!typed.level && target.level != null) next.level = target.level;
    return next;
  }

  function plannedForEntry(bundle, session, entry) {
    const routine = (bundle?.routines || []).find((row) => row.id === session?.routine_id);
    if (!routine || !entry) return null;
    return itemsFor(bundle, routine.id).find((item) => item.exercise_id === entry.exercise_id) || null;
  }

  function nextSetTargetForEntry(bundle, session, entry, lang) {
    if (!entry) return null;
    const exercise = exerciseMap(bundle).get(entry.exercise_id);
    const planned = plannedForEntry(bundle, session, entry);
    const defaults = defaultTargets(trackingTypeOf(exercise));
    const sets = setsFor(bundle, entry.id);
    const open = sets.find((set) => !set.is_done && !set.is_warmup) || sets.find((set) => !set.is_done) || null;
    const working = sets.filter((set) => !set.is_warmup);
    const setIndex = open ? Math.max(0, working.findIndex((set) => set.id === open.id)) : working.length;
    return nextSetTarget({
      lastSets: lastWorkingSets(bundle, entry.exercise_id, session?.id),
      todaySets: sets,
      setIndex,
      repMin: planned?.rep_min ?? defaults.rep_min,
      repMax: planned?.rep_max ?? defaults.rep_max,
      equipment: exercise?.equipment || 'other',
      lang,
      exercise,
      countUnit: planned?.count_unit || entry.count_unit
    });
  }

  function restDoneCue(bundle, session, lang, focusEntryId) {
    if (!session) return null;
    const entries = sessionExercisesFor(bundle, session.id);
    if (!entries.length) return null;
    const unfinished = (entry) => setsFor(bundle, entry.id).some((set) => !set.is_done);
    const ordered = [...entries].sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
    let entry = focusEntryId ? ordered.find((row) => row.id === focusEntryId) || null : null;
    if (!entry || !unfinished(entry)) {
      entry = entry
        ? (nextUncompletedEntry(bundle, ordered, entry.id) || ordered.find(unfinished) || entry)
        : (ordered.find(unfinished) || ordered[0]);
    }
    if (!entry) return null;
    const exercise = exerciseMap(bundle).get(entry.exercise_id);
    const target = nextSetTargetForEntry(bundle, session, entry, lang);
    return {
      exerciseName: exercise ? nameOf(exercise, lang) : '',
      targetLabel: target?.label || '',
      target
    };
  }

  function restDoneNoticeBody(cue, lang) {
    const locale = lang === 'pt' ? 'pt' : 'en';
    if (!cue?.exerciseName) {
      return locale === 'pt' ? 'Hora da próxima série' : 'Time for your next set';
    }
    if (cue.targetLabel) {
      return locale === 'pt'
        ? `${cue.exerciseName}. Meta: ${cue.targetLabel}`
        : `${cue.exerciseName}. Target: ${cue.targetLabel}`;
    }
    return cue.exerciseName;
  }

  function formatPerformance(sets, lang, countUnit, exercise) {
    if (exercise) {
      return (sets || []).map((set) => formatTrackedSet(set, lang, exercise, countUnit)).join(', ');
    }
    return (sets || []).map((set) => {
      const reps = num(set.reps);
      const load = num(set.weight_kg) > 0 ? formatWeight(set.weight_kg, lang) : '';
      const warm = set.is_warmup ? (lang === 'pt' ? ' aquecimento' : ' warmup') : '';
      if (load) return `${load} x ${formatNumber(reps)}${warm}`;
      const unit = countUnit === 'seconds' ? (lang === 'pt' ? 's' : 'sec')
        : countUnit === 'minutes' ? 'min'
        : (lang === 'pt' ? 'reps' : 'reps');
      return `${formatNumber(reps)} ${unit}${warm}`;
    }).join(', ');
  }

  function previousLine(sets, lang, countUnit, exercise) {
    if (!sets || !sets.length) return lang === 'pt' ? 'Ainda sem histórico.' : 'No history yet.';
    const prefix = lang === 'pt' ? 'Última vez' : 'Last time';
    return `${prefix}: ${formatPerformance(sets, lang, countUnit, exercise)}`;
  }

  function formatPrescription(item, lang, exercise) {
    const type = trackingTypeOf(exercise);
    const min = num(item.rep_min);
    const max = num(item.rep_max);
    const joiner = lang === 'pt' ? 'a' : 'to';
    const range = min != null && max != null && min !== max ? `${formatNumber(min)} ${joiner} ${formatNumber(max)}` : formatNumber(min ?? max);
    if (isCardioType(type) || item.count_unit === 'minutes') {
      if (lang === 'pt') return `${range} min`;
      return `${range} min`;
    }
    const unit = item.count_unit === 'seconds' || type === 'timed_hold' ? (lang === 'pt' ? 's' : 'sec') : (lang === 'pt' ? 'reps' : 'reps');
    const rest = formatRest(item.rest_seconds);
    if (type === 'timed_hold' || item.count_unit === 'seconds') {
      if (lang === 'pt') return `${item.target_sets} séries de ${range} ${unit}, descanso ${rest}`;
      const setWord = item.target_sets === 1 ? 'set' : 'sets';
      return `${item.target_sets} ${setWord} of ${range} ${unit}, rest ${rest}`;
    }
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
      .filter((row) => isRecordedSession(row) && row.performed_on >= from && row.performed_on <= to)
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
      .filter((row) => isRecordedSession(row))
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
      if (!entry || !session || !isRecordedSession(session)) continue;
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
      duration: sessionDurationSeconds(bundle, session, now)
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

  function sessionsOnDate(bundle, iso) {
    return [...(bundle?.sessions || [])]
      .filter((row) => isRecordedSession(row) && row.performed_on === iso)
      .sort((a, b) => String(a.started_at || '').localeCompare(String(b.started_at || ''))
        || String(a.id || '').localeCompare(String(b.id || '')));
  }

  function sessionHasMuscle(bundle, session, muscle) {
    if (!session) return false;
    const map = exerciseMap(bundle);
    return sessionExercisesFor(bundle, session.id).some((entry) => map.get(entry.exercise_id)?.muscle_group === muscle);
  }

  function sessionHasCore(bundle, session) {
    return sessionHasMuscle(bundle, session, 'core');
  }

  function sessionHasCardio(bundle, session) {
    return Boolean(session?.did_cardio) || sessionHasMuscle(bundle, session, 'cardio');
  }

  function firstWord(value) {
    const text = String(value || '').trim();
    if (!text) return '';
    const tail = text.includes(':') ? text.split(':').pop().trim() : text;
    return (tail.split(/[\s,/]+/).filter(Boolean)[0] || '').replace(/[^A-Za-zÀ-ÿ]/g, '');
  }

  function shortDayTag(bundle, sessions, lang) {
    const rows = sessions || [];
    if (!rows.length) return '';
    const planned = rows.find((row) => row.routine_id);
    if (planned) {
      const routine = (bundle.routines || []).find((row) => row.id === planned.routine_id);
      return firstWord(nameOf(routine, lang) || planned.title);
    }
    if (rows.some((row) => sessionHasCardio(bundle, row))) return 'Cardio';
    if (rows.some((row) => sessionHasCore(bundle, row))) return 'Core';
    return firstWord(rows[0].title);
  }

  function weekDots(sessions, today) {
    const { start } = weekRange(today);
    return Array.from({ length: 7 }, (_, index) => {
      const day = addDays(start, index);
      return {
        day,
        hit: (sessions || []).some((row) => isRecordedSession(row) && row.performed_on === day),
        active: (sessions || []).some((row) => row.status === 'active' && row.performed_on === day),
        isToday: day === today
      };
    });
  }

  function weekStrip(bundle, today, selected, lang) {
    const pick = selected || today;
    return weekDots(bundle?.sessions, today).map((dot) => {
      const sessions = sessionsOnDate(bundle, dot.day);
      return {
        ...dot,
        hit: sessions.length > 0,
        isFuture: dot.day > today,
        isSelected: dot.day === pick,
        tag: shortDayTag(bundle, sessions, lang)
      };
    });
  }

  function sessionCardLines(bundle, session, lang) {
    const map = exerciseMap(bundle);
    return sessionExercisesFor(bundle, session.id).map((entry) => {
      const exercise = map.get(entry.exercise_id) || null;
      const sets = workingSets(setsFor(bundle, entry.id));
      const note = String(entry.notes || '').trim();
      return {
        exercise,
        name: exercise ? nameOf(exercise, lang) : '',
        sets: formatPerformance(sets, lang, entry.count_unit, exercise),
        note,
        cardio: isCardioType(trackingTypeOf(exercise)) || exercise?.muscle_group === 'cardio'
      };
    });
  }

  function cycleDayLabel(index, lang) {
    const day = (Number(index) || 0) + 1;
    return lang === 'pt' ? `Dia ${day}` : `Day ${day}`;
  }

  function completedPlanSessions(bundle) {
    const ids = new Set(planDays(bundle).map((row) => row.id));
    return [...(bundle?.sessions || [])]
      .filter((row) => isRecordedSession(row) && ids.has(row.routine_id))
      .sort((a, b) => String(a.started_at || a.performed_on).localeCompare(String(b.started_at || b.performed_on)));
  }

  function currentCycleSessions(bundle) {
    const days = planDays(bundle);
    if (!days.length) return [];
    const lastDayId = days[days.length - 1].id;
    const sessions = completedPlanSessions(bundle);
    let start = 0;
    for (let index = 0; index < sessions.length; index += 1) {
      if (sessions[index].routine_id === lastDayId) start = index + 1;
    }
    return sessions.slice(start);
  }

  function cycleCompletedRoutineIds(bundle) {
    return [...new Set(currentCycleSessions(bundle).map((row) => row.routine_id))];
  }

  function estimatedWorkoutMinutes(items) {
    let seconds = 90;
    for (const item of items || []) {
      const sets = Math.max(1, num(item.target_sets) || 1);
      const rest = Math.max(0, num(item.rest_seconds) || 60);
      let work = 45;
      if (item.count_unit === 'seconds') {
        const min = num(item.rep_min) || 30;
        const max = num(item.rep_max) || min;
        work = (min + max) / 2;
      } else if (item.count_unit === 'minutes') {
        const min = num(item.rep_min) || 20;
        const max = num(item.rep_max) || min;
        work = ((min + max) / 2) * 60;
      }
      seconds += sets * work + Math.max(0, sets - 1) * rest;
    }
    return Math.max(1, Math.round(seconds / 60));
  }

  function routinePlanStats(bundle, routine) {
    const items = routine ? itemsFor(bundle, routine.id) : [];
    return {
      exerciseCount: items.length,
      setCount: items.reduce((sum, item) => sum + (num(item.target_sets) || 0), 0),
      minutes: estimatedWorkoutMinutes(items)
    };
  }

  function completedTodayForRoutine(bundle, routineId, today) {
    if (!routineId || !today) return null;
    return historySessions(bundle?.sessions).find((row) => row.routine_id === routineId && row.performed_on === today) || null;
  }

  function formatCycleLine(item, lastKg, lang, exercise) {
    const target = formatFocusTarget(item, null, lang, exercise);
    const type = trackingTypeOf(exercise);
    if (isCardioType(type) || type === 'timed_hold' || type === 'bodyweight_reps') return target;
    const weight = num(lastKg);
    if (weight == null || weight <= 0) return target;
    if (type === 'assisted_reps') {
      return `${target} · ${formatWeight(weight, lang)} ${lang === 'pt' ? 'assistência' : 'assist'}`;
    }
    return `${target} x ${formatWeight(weight, lang)}`;
  }

  function selectedPlanRoutine(bundle, selectedId) {
    const days = planDays(bundle);
    if (!days.length) return null;
    return days.find((row) => row.id === selectedId) || nextPlanRoutine(bundle) || days[0];
  }

  function planCycleView(bundle, selectedId, today, lang) {
    const days = planDays(bundle);
    const next = nextPlanRoutine(bundle);
    const selected = selectedPlanRoutine(bundle, selectedId);
    const completed = new Set(cycleCompletedRoutineIds(bundle));
    const program = activeProgram(bundle?.programs);
    const items = selected ? itemsFor(bundle, selected.id) : [];
    const map = exerciseMap(bundle);
    return {
      days: days.map((routine, index) => ({
        id: routine.id,
        index,
        label: cycleDayLabel(index, lang),
        name: nameOf(routine, lang),
        completed: completed.has(routine.id),
        selected: Boolean(selected && routine.id === selected.id),
        isNext: Boolean(next && routine.id === next.id)
      })),
      selected,
      next,
      program,
      programName: program ? nameOf(program, lang) : '',
      workoutName: selected ? nameOf(selected, lang) : '',
      stats: routinePlanStats(bundle, selected),
      items: items.map((item) => {
        const exercise = map.get(item.exercise_id) || null;
        const lastKg = exercise ? peakWeight(lastWorkingSets(bundle, exercise.id)) : null;
        return {
          item,
          exercise,
          lastKg,
          line: formatCycleLine(item, lastKg, lang, exercise)
        };
      }),
      completedToday: selected ? completedTodayForRoutine(bundle, selected.id, today) : null,
      canStart: Boolean(selected)
    };
  }

  function trainDayView(bundle, today, selected, lang) {
    const range = weekRange(today);
    const day = selected && selected >= range.start && selected <= range.end ? selected : today;
    const sessions = sessionsOnDate(bundle, day);
    const next = nextPlanRoutine(bundle);
    const isToday = day === today;
    const isFuture = day > today;
    const done = sessions.length > 0;
    let kind = 'past-rest';
    if (isFuture) kind = 'future';
    else if (isToday && done) kind = 'today-done';
    else if (isToday) kind = 'today-open';
    else if (done) kind = 'past-done';
    return {
      day,
      today,
      kind,
      sessions,
      next,
      showFinisher: kind === 'today-open',
      canStart: kind === 'today-open',
      canLog: kind === 'today-open' || kind === 'today-done' || kind === 'past-rest',
      previewOnly: kind === 'future',
      hasCore: sessions.some((row) => sessionHasCore(bundle, row)),
      tag: shortDayTag(bundle, sessions, lang),
      cards: sessions.map((session) => ({
        session,
        summary: sessionSummary(bundle, session, new Date()),
        lines: sessionCardLines(bundle, session, lang),
        note: String(session.notes || '').trim()
      }))
    };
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
    const sessions = (bundle.sessions || []).filter((row) => isRecordedSession(row) && row.performed_on >= from && row.performed_on <= to);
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

  const SEARCH_ALIAS_GROUPS = [
    ['abductor', 'abduction', 'abduct', 'abductors', 'outer thigh', 'hip abduction', 'abdutor', 'abdutora', 'abducao'],
    ['adductor', 'adduction', 'adduct', 'adductors', 'inner thigh', 'hip adduction', 'adutor', 'adutora', 'aducao'],
    ['rdl', 'romanian deadlift', 'romanian'],
    ['db', 'dumbbell', 'dumbbells', 'halter', 'halteres'],
    ['bb', 'barbell', 'barbells', 'barra'],
    ['skull crusher', 'skullcrusher', 'lying triceps extension', 'lying tricep extension'],
    ['pulldown', 'pulldowns', 'pull down', 'pull downs'],
    ['pushdown', 'pushdowns', 'push down', 'push downs'],
    ['ham curl', 'hamstring curl', 'leg curl', 'lying leg curl', 'seated leg curl'],
    ['calf', 'calves', 'panturrilha', 'panturrilhas'],
    ['delt', 'delts', 'deltoid', 'deltoids', 'shoulder', 'shoulders', 'ombro', 'ombros'],
    ['lat', 'lats', 'latissimus', 'upper back', 'costas'],
    ['pec', 'pecs', 'chest', 'peito'],
    ['hack', 'hack squat'],
    ['smith', 'smith machine'],
    ['hyperextension', 'hyper extension', 'hiperextensao', 'back extension', 'back raise'],
    ['lateral raise machine', 'matrix lateral', 'matrix lateral raise', 'machine lateral raise', 'seated lateral raise'],
    ['back extension machine', 'machine back extension', 'matrix back extension'],
    ['freemotion', 'free motion', 'free-motion', 'genesis ds', 'genesis'],
    ['wide lat pulldown', 'wide pulldown', 'puxada aberta', 'freemotion lat pulldown', 'freemotion pulldown'],
    ['inner high row', 'high row', 'seated high row', 'remada alta', 'freemotion high row']
  ];
  const SEARCH_JOIN_PAIRS = [
    ['pull', 'down', 'pulldown'],
    ['push', 'down', 'pushdown'],
    ['skull', 'crusher', 'skullcrusher']
  ];
  const SEARCH_IRREGULAR = {
    calves: 'calf',
    calf: 'calf',
    flies: 'fly'
  };

  function foldSearchText(value) {
    return String(value || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .trim()
      .replace(/\s+/g, ' ');
  }

  function searchTokens(value) {
    const folded = foldSearchText(value);
    return folded ? folded.split(' ') : [];
  }

  function stemSearchToken(token) {
    let word = String(token || '');
    if (!word) return '';
    if (SEARCH_IRREGULAR[word]) return SEARCH_IRREGULAR[word];
    if (word.length <= 3) return word;
    const suffixes = ['ations', 'ation', 'tions', 'tion', 'ions', 'ion', 'ings', 'ing', 'ors', 'ora', 'or', 'ers', 'er', 'ies', 'es', 's'];
    let changed = true;
    while (changed && word.length > 3) {
      changed = false;
      if (SEARCH_IRREGULAR[word]) return SEARCH_IRREGULAR[word];
      for (const suffix of suffixes) {
        if (!word.endsWith(suffix)) continue;
        const next = word.slice(0, -suffix.length);
        if (next.length < 3) continue;
        word = next;
        changed = true;
        break;
      }
    }
    return word;
  }

  function searchEditDistance(left, right) {
    const a = String(left || '');
    const b = String(right || '');
    if (a === b) return 0;
    if (!a.length) return b.length;
    if (!b.length) return a.length;
    const rows = a.length + 1;
    const cols = b.length + 1;
    const grid = Array.from({ length: rows }, () => new Array(cols).fill(0));
    for (let i = 0; i < rows; i += 1) grid[i][0] = i;
    for (let j = 0; j < cols; j += 1) grid[0][j] = j;
    for (let i = 1; i < rows; i += 1) {
      for (let j = 1; j < cols; j += 1) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        grid[i][j] = Math.min(
          grid[i - 1][j] + 1,
          grid[i][j - 1] + 1,
          grid[i - 1][j - 1] + cost
        );
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
          grid[i][j] = Math.min(grid[i][j], grid[i - 2][j - 2] + 1);
        }
      }
    }
    return grid[a.length][b.length];
  }

  function fuzzySearchLimit(token) {
    const size = String(token || '').length;
    if (size < 4) return 0;
    if (size >= 8) return 2;
    return 1;
  }

  function tokensMatch(queryToken, docToken, allowFuzzy) {
    if (!queryToken || !docToken) return 0;
    if (queryToken === docToken) return 4;
    const queryStem = stemSearchToken(queryToken);
    const docStem = stemSearchToken(docToken);
    if (queryStem && queryStem === docStem) return 3;
    if (queryToken.length >= 3 && docToken.startsWith(queryToken)) return 3;
    if (queryStem.length >= 3 && docStem.startsWith(queryStem)) return 3;
    if (docToken.length >= 3 && queryToken.startsWith(docToken) && queryToken.length - docToken.length <= 3) return 3;
    if (!allowFuzzy) return 0;
    const limit = Math.min(fuzzySearchLimit(queryToken), fuzzySearchLimit(docToken) || fuzzySearchLimit(queryToken));
    if (!limit) return 0;
    if (Math.abs(queryToken.length - docToken.length) > limit) return 0;
    if (searchEditDistance(queryToken, docToken) <= limit) return 1;
    if (queryStem.length >= 4 && docStem.length >= 4 && searchEditDistance(queryStem, docStem) <= limit) return 1;
    return 0;
  }

  function addJoinedSearchTokens(tokens) {
    const next = new Set(tokens);
    const list = [...tokens];
    for (let i = 0; i < list.length - 1; i += 1) {
      for (const [left, right, joined] of SEARCH_JOIN_PAIRS) {
        if (list[i] === left && list[i + 1] === right) next.add(joined);
        if (list[i] === joined) {
          next.add(left);
          next.add(right);
        }
      }
    }
    if (list.includes('pulldown') || list.includes('pulldowns')) {
      next.add('pull');
      next.add('down');
      next.add('pulldown');
    }
    if (list.includes('pushdown') || list.includes('pushdowns')) {
      next.add('push');
      next.add('down');
      next.add('pushdown');
    }
    return next;
  }

  function aliasGroupHits(foldedText, tokens, group) {
    const padded = ` ${foldedText} `;
    return group.some((alias) => {
      const folded = foldSearchText(alias);
      if (!folded) return false;
      if (folded.includes(' ')) return padded.includes(` ${folded} `);
      if (tokens.has(folded)) return true;
      const aliasStem = stemSearchToken(folded);
      for (const token of tokens) {
        if (token === folded || stemSearchToken(token) === aliasStem) return true;
      }
      return false;
    });
  }

  function expandSearchTokens(foldedText, tokens) {
    const next = addJoinedSearchTokens(tokens);
    for (const group of SEARCH_ALIAS_GROUPS) {
      if (!aliasGroupHits(foldedText, next, group)) continue;
      for (const alias of group) {
        for (const token of searchTokens(alias)) next.add(token);
      }
    }
    return next;
  }

  function muscleSearchBits(key) {
    const row = MUSCLE_LABELS[key];
    if (!row) return key ? [key, String(key).replace(/_/g, ' ')] : [];
    return [key, String(key).replace(/_/g, ' '), row.en, row.pt];
  }

  function equipmentSearchBits(key) {
    const row = EQUIPMENT_LABELS[key];
    if (!row) return key ? [key] : [];
    return [key, row.en, row.pt];
  }

  function exerciseSearchDoc(row) {
    const nameBits = [row?.name_en, row?.name_pt];
    const fieldBits = [
      row?.slug,
      ...muscleSearchBits(row?.muscle_group),
      ...muscleSearchBits(row?.secondary_muscle),
      ...equipmentSearchBits(row?.equipment),
      row?.setup_note
    ];
    const nameFold = foldSearchText(nameBits.filter(Boolean).join(' '));
    const fieldFold = foldSearchText(fieldBits.filter(Boolean).join(' '));
    const nameTokens = new Set(searchTokens(nameFold));
    const fieldTokens = expandSearchTokens(`${nameFold} ${fieldFold}`.trim(), new Set([
      ...nameTokens,
      ...searchTokens(fieldFold)
    ]));
    return {
      nameFolds: nameBits.map((bit) => foldSearchText(bit)).filter(Boolean),
      nameTokens,
      fieldTokens
    };
  }

  function bestTokenScore(queryToken, tokens, allowFuzzy) {
    let best = 0;
    for (const token of tokens) {
      const score = tokensMatch(queryToken, token, allowFuzzy);
      if (score > best) best = score;
      if (best === 4) return best;
    }
    return best;
  }

  function queryMatchers(queryFold) {
    const tokens = searchTokens(queryFold);
    const used = new Array(tokens.length).fill(false);
    const matchers = [];
    const padded = ` ${queryFold} `;
    const phrases = [];
    for (const group of SEARCH_ALIAS_GROUPS) {
      for (const alias of group) {
        const folded = foldSearchText(alias);
        if (folded.includes(' ')) phrases.push({ folded, group, parts: folded.split(' ') });
      }
    }
    phrases.sort((a, b) => b.parts.length - a.parts.length || b.folded.length - a.folded.length);
    for (const phrase of phrases) {
      if (!padded.includes(` ${phrase.folded} `)) continue;
      for (let i = 0; i <= tokens.length - phrase.parts.length; i += 1) {
        if (phrase.parts.every((part, offset) => tokens[i + offset] === part && !used[i + offset])) {
          for (let offset = 0; offset < phrase.parts.length; offset += 1) used[i + offset] = true;
          matchers.push({
            kind: 'alias',
            original: phrase.parts,
            tokens: [...new Set(phrase.group.flatMap((alias) => searchTokens(alias)))]
          });
        }
      }
    }
    tokens.forEach((token, index) => {
      if (used[index]) return;
      const group = SEARCH_ALIAS_GROUPS.find((entry) => entry.some((alias) => foldSearchText(alias) === token));
      if (group) {
        matchers.push({
          kind: 'alias',
          original: [token],
          tokens: [...new Set(group.flatMap((alias) => searchTokens(alias)))]
        });
      } else matchers.push({ kind: 'token', original: [token], tokens: [token] });
    });
    return matchers;
  }

  function matcherScore(matcher, tokens, allowFuzzy) {
    const originals = matcher.original || matcher.tokens;
    let worst = 4;
    let matchedAll = originals.length > 0;
    for (const token of originals) {
      const score = bestTokenScore(token, tokens, allowFuzzy);
      if (!score) matchedAll = false;
      if (score < worst) worst = score;
    }
    if (matchedAll) return worst;
    if (matcher.kind !== 'alias') return 0;
    let aliasBest = 0;
    for (const token of matcher.tokens) {
      const score = bestTokenScore(token, tokens, allowFuzzy);
      if (score > aliasBest) aliasBest = score;
      if (aliasBest === 4) break;
    }
    return aliasBest ? Math.min(aliasBest, 2) : 0;
  }

  function exerciseSearchRank(row, queryFold, lang) {
    const doc = exerciseSearchDoc(row);
    const display = foldSearchText(nameOf(row, lang));
    if (doc.nameFolds.includes(queryFold) || display === queryFold) return 6;
    if (doc.nameFolds.some((name) => name.startsWith(queryFold)) || display.startsWith(queryFold)) return 5;
    const matchers = queryMatchers(queryFold);
    if (!matchers.length) return 6;
    const nameScores = matchers.map((matcher) => matcherScore(matcher, doc.nameTokens, false));
    if (nameScores.every((score) => score >= 4)) return 4;
    if (nameScores.every((score) => score >= 3)) return 3;
    const fieldScores = matchers.map((matcher) => matcherScore(matcher, doc.fieldTokens, false));
    if (fieldScores.every((score) => score >= 2)) return 2;
    const fuzzyScores = matchers.map((matcher) => matcherScore(matcher, doc.fieldTokens, true));
    if (fuzzyScores.every((score) => score >= 1)) return 1;
    return 0;
  }

  function filterExercises(exercises, options) {
    const queryFold = foldSearchText(options?.query || '');
    const lang = options?.lang === 'pt' ? 'pt' : 'en';
    const ranked = [];
    for (const row of exercises || []) {
      if (row.is_archived && !options?.includeArchived) continue;
      if (options?.muscle && row.muscle_group !== options.muscle) continue;
      if (options?.equipment && row.equipment !== options.equipment) continue;
      const rank = queryFold ? exerciseSearchRank(row, queryFold, lang) : 6;
      if (!rank) continue;
      ranked.push({ row, rank });
    }
    ranked.sort((a, b) => b.rank - a.rank || nameOf(a.row, lang).localeCompare(nameOf(b.row, lang)));
    return ranked.map((item) => item.row);
  }

  function customExerciseDraft(input) {
    const name = String(input?.name || '').trim();
    const other = String(input?.nameOther || '').trim();
    const errors = [];
    if (name.length < 2 || name.length > 80) errors.push('name');
    if (!MUSCLE_ORDER.includes(input?.muscle)) errors.push('muscle');
    if (!EQUIPMENT.includes(input?.equipment)) errors.push('equipment');
    const nameEn = input?.lang === 'en' ? name : (other || name);
    const namePt = input?.lang === 'pt' ? name : (other || name);
    const cue = String(input?.cue || '').trim().slice(0, 500);
    const cueOther = String(input?.cueOther || '').trim().slice(0, 500);
    const setup = String(input?.setup || '').trim().slice(0, 200);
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
        cue_en: (input?.lang === 'en' ? cue : cueOther) || null,
        cue_pt: (input?.lang === 'pt' ? cue : cueOther) || null,
        setup_note: setup || null,
        photo_path: input?.photoPath || null,
        tracking_type: inferTrackingType({
          slug: null,
          name_en: nameEn,
          name_pt: namePt,
          muscle_group: input.muscle,
          equipment: input.equipment
        })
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

  function parseTrackedDraft(input, lang, exercise) {
    const type = trackingTypeOf(exercise);
    const errors = [];
    const rpeBlank = input?.rpe == null || String(input.rpe).trim() === '';
    const rpe = rpeBlank ? null : num(input.rpe);
    if (!rpeBlank && (rpe == null || rpe < 1 || rpe > 10)) errors.push('rpe');
    const weightBlank = input?.weight == null || String(input.weight).trim() === '';
    const weight = weightBlank ? null : weightToKg(input.weight, lang);
    if (!weightBlank && weight == null) errors.push('weight');
    if (weight != null && (weight < 0 || weight > 500)) errors.push('weight-range');

    if (isCardioType(type)) {
      const minutesBlank = input?.minutes == null || String(input.minutes).trim() === '';
      const minutes = minutesBlank ? null : num(input.minutes);
      if (!minutesBlank && (minutes == null || minutes < 0 || minutes > 240)) errors.push('minutes');
      const speedBlank = input?.speed == null || String(input.speed).trim() === '';
      const speed = speedBlank ? null : speedToKph(input.speed, lang);
      if (!speedBlank && (speed == null || speed < 0 || speed > 40)) errors.push('speed');
      const inclineBlank = input?.incline == null || String(input.incline).trim() === '';
      const incline = inclineBlank ? null : num(input.incline);
      if (!inclineBlank && (incline == null || incline < 0 || incline > 40)) errors.push('incline');
      const levelBlank = input?.level == null || String(input.level).trim() === '';
      const level = levelBlank ? null : num(input.level);
      if (!levelBlank && (level == null || level < 0 || level > 40)) errors.push('level');
      const duration = minutes == null ? null : Math.round(minutes * 60);
      return {
        errors,
        weight_kg: null,
        reps: minutes == null ? null : Math.round(minutes),
        duration_seconds: duration,
        speed_kph: errors.includes('speed') ? null : speed,
        incline_pct: errors.includes('incline') || incline == null ? null : Math.round(incline * 10) / 10,
        level: errors.includes('level') || level == null ? null : Math.round(level * 10) / 10,
        rpe: errors.includes('rpe') || rpe == null ? null : Math.round(rpe * 10) / 10
      };
    }

    if (type === 'timed_hold') {
      const secondsBlank = input?.seconds == null || String(input.seconds).trim() === '';
      const seconds = secondsBlank ? null : num(input.seconds);
      if (!secondsBlank && (seconds == null || seconds < 0 || seconds > 3600)) errors.push('seconds');
      const hold = seconds == null ? null : Math.round(seconds);
      return {
        errors,
        weight_kg: errors.some((item) => item.startsWith('weight')) ? null : weight,
        reps: hold,
        duration_seconds: hold,
        speed_kph: null,
        incline_pct: null,
        level: null,
        rpe: errors.includes('rpe') || rpe == null ? null : Math.round(rpe * 10) / 10
      };
    }

    const parsed = parseSetDraft(input, lang);
    return {
      ...parsed,
      duration_seconds: null,
      speed_kph: null,
      incline_pct: null,
      level: null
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

  function loggedSets(bundle, sessionId) {
    const ids = new Set(sessionExercisesFor(bundle, sessionId).map((row) => row.id));
    return (bundle.sets || []).filter((row) => ids.has(row.session_exercise_id) && flag(row.is_done));
  }

  function finishSessionOps(bundle, session, now) {
    const nowDate = new Date(clockMs(now || new Date()));
    const endDate = finishInstant(bundle, session, nowDate);
    const at = nowDate.toISOString();
    const endedAt = endDate.toISOString();
    const settled = resumeSession(session, endDate);
    const entries = sessionExercisesFor(bundle, session.id);
    const entryIds = new Set(entries.map((row) => row.id));
    const sets = (bundle.sets || []).filter((row) => entryIds.has(row.session_exercise_id));
    const kept = new Set(sets.filter((row) => flag(row.is_done)).map((row) => row.session_exercise_id));
    if (!kept.size) {
      return [{ kind: 'delete', table: 'workout_sessions', rowId: session.id, row: null, at }];
    }
    const ops = [{
      kind: 'upsert',
      table: 'workout_sessions',
      rowId: session.id,
      row: { ...settled, status: 'completed', ended_at: endedAt, paused_at: null, updated_at: at },
      at
    }];
    for (const set of sets) {
      if (!flag(set.is_done)) ops.push({ kind: 'delete', table: 'workout_sets', rowId: set.id, row: null, at });
    }
    for (const entry of entries) {
      if (!kept.has(entry.id)) ops.push({ kind: 'delete', table: 'workout_session_exercises', rowId: entry.id, row: null, at });
    }
    return ops;
  }

  function mergeSessionPauses(bundle, pauses) {
    const source = pauses || {};
    const sessions = (bundle.sessions || []).map((session) => {
      const extra = source[session.id];
      if (!extra) return session;
      const serverSeconds = Math.max(0, Math.floor(num(session.paused_seconds) || 0));
      const localSeconds = Math.max(0, Math.floor(num(extra.paused_seconds) || 0));
      const localPaused = extra.paused_at || null;
      if (session.paused_at) return session;
      if (serverSeconds > localSeconds) return session;
      if (!localPaused && localSeconds === serverSeconds) return session;
      return { ...session, paused_at: localPaused, paused_seconds: Math.max(serverSeconds, localSeconds) };
    });
    return prepareBundle({ ...bundle, sessions });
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
      paused_at: null,
      paused_seconds: 0,
      updated_at: started
    };
    const sessionExercises = [];
    const sets = [];
    itemsFor(bundle, routine.id).forEach((item, index) => {
      const entryId = idFactory();
      const exercise = exerciseMap(bundle).get(item.exercise_id);
      const type = trackingTypeOf(exercise);
      const countUnit = countUnitForTracking(type) === 'reps' ? (item.count_unit || 'reps') : countUnitForTracking(type);
      sessionExercises.push({
        id: entryId,
        session_id: sessionId,
        exercise_id: item.exercise_id,
        sort_order: index,
        notes: '',
        rest_seconds: isCardioType(type) ? 0 : (item.rest_seconds || 90),
        count_unit: countUnit,
        cue_en: item.cue_en || '',
        cue_pt: item.cue_pt || '',
        superset_key: item.superset_key || null
      });
      const last = lastWorkingSets(bundle, item.exercise_id, sessionId);
      const suggestion = suggestNext({
        lastSets: last,
        repMin: item.rep_min,
        repMax: item.rep_max,
        equipment: exercise?.equipment || 'other',
        lang
      });
      const count = defaultSetCount(type, item.target_sets);
      const previous = (isCardioType(type) || type === 'timed_hold') ? (last[last.length - 1] || null) : null;
      for (let setIndex = 0; setIndex < count; setIndex += 1) {
        const starter = starterSet(exercise, suggestion, previous);
        sets.push({
          id: idFactory(),
          session_exercise_id: entryId,
          set_index: setIndex,
          weight_kg: starter.weight_kg,
          reps: starter.reps,
          duration_seconds: starter.duration_seconds,
          speed_kph: starter.speed_kph,
          incline_pct: starter.incline_pct,
          level: starter.level,
          rpe: null,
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

  function blankSet(sessionExerciseId, existingSets, suggestion, idFactory, exercise) {
    const ordered = [...(existingSets || [])].sort((a, b) => a.set_index - b.set_index);
    const previous = [...ordered].reverse().find((set) => (
      set.weight_kg != null || set.reps != null || set.duration_seconds != null || set.speed_kph != null
    ));
    const starter = starterSet(exercise, suggestion, previous);
    return {
      id: idFactory(),
      session_exercise_id: sessionExerciseId,
      set_index: ordered.length ? ordered[ordered.length - 1].set_index + 1 : 0,
      weight_kg: starter.weight_kg,
      reps: starter.reps,
      duration_seconds: starter.duration_seconds,
      speed_kph: starter.speed_kph,
      incline_pct: starter.incline_pct,
      level: starter.level,
      rpe: null,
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
    const headers = ['date', 'started_at', 'ended_at', 'workout', 'exercise', 'muscle', 'equipment', 'tracking_type', 'set_number', 'weight_kg', 'weight_lb', 'reps', 'duration_seconds', 'speed_kph', 'incline_pct', 'level', 'rpe', 'warmup', 'done', 'count_unit', 'session_notes', 'exercise_notes'];
    const exercises = exerciseMap(bundle);
    const lines = [headers.join(',')];
    const sessions = [...(bundle.sessions || [])].sort((a, b) => String(a.performed_on || '').localeCompare(String(b.performed_on || ''))
      || String(a.started_at || '').localeCompare(String(b.started_at || '')));
    for (const session of sessions) {
      if (!isRecordedSession(session)) continue;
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
            trackingTypeOf(exercise),
            index + 1,
            kg == null ? '' : kg.toFixed(2),
            kg == null ? '' : (Math.round(kg * KG_TO_LB * 10) / 10).toFixed(1),
            set.reps == null ? '' : set.reps,
            set.duration_seconds == null ? '' : set.duration_seconds,
            set.speed_kph == null ? '' : set.speed_kph,
            set.incline_pct == null ? '' : set.incline_pct,
            set.level == null ? '' : set.level,
            set.rpe == null ? '' : set.rpe,
            set.is_warmup ? 'yes' : 'no',
            set.is_done ? 'yes' : 'no',
            entry.count_unit || 'reps',
            session.notes || '',
            entry.notes || ''
          ];
          lines.push(cells.map(csvCell).join(','));
        });
      }
    }
    return `\uFEFF${lines.join('\r\n')}\r\n`;
  }

  const EXTRA_QUICK_SLUGS = ['pull-up', 'push-up', 'incline-walk', 'stair-climber', 'plank'];
  const EXTRA_STRENGTH_WINDOW_SECONDS = 60;

  function isExtraSession(session) {
    return Boolean(isRecordedSession(session) && !session.routine_id);
  }

  function extraSessionsOnDate(bundle, iso) {
    return [...(bundle?.sessions || [])].filter((row) => isExtraSession(row) && row.performed_on === iso);
  }

  function extraWorkTitle(exercise, lang) {
    const name = nameOf(exercise, lang) || nameOf(exercise, 'en') || (lang === 'pt' ? 'Atividade' : 'Work');
    return `Extra: ${name}`;
  }

  function extraQuickExercises(exercises) {
    const rows = exercises || [];
    return EXTRA_QUICK_SLUGS.map((slug) => rows.find((row) => row.slug === slug && !row.is_archived)).filter(Boolean);
  }

  function recentExtraExerciseIds(bundle, limit) {
    const extras = historySessions(bundle?.sessions).filter((row) => isExtraSession(row));
    const ids = [];
    const seen = new Set();
    for (const session of extras) {
      for (const entry of sessionExercisesFor(bundle, session.id)) {
        if (!entry.exercise_id || seen.has(entry.exercise_id)) continue;
        seen.add(entry.exercise_id);
        ids.push(entry.exercise_id);
        if (ids.length >= (limit || 5)) return ids;
      }
    }
    return ids;
  }

  function extraSetIsBlank(draft, type) {
    const fields = isCardioType(type)
      ? ['minutes', 'speed', 'incline', 'level']
      : (type === 'timed_hold' ? ['seconds', 'weight'] : ['weight', 'reps']);
    return fields.every((key) => draft?.[key] == null || String(draft[key]).trim() === '');
  }

  function extraSetIsComplete(parsed, type) {
    if (!parsed || parsed.errors?.length) return false;
    if (isCardioType(type)) return parsed.duration_seconds != null && parsed.duration_seconds > 0;
    if (type === 'timed_hold') return parsed.duration_seconds != null && parsed.duration_seconds > 0;
    return parsed.reps != null && parsed.reps > 0;
  }

  function todayTotals(bundle, today) {
    const sessions = sessionsOnDate(bundle, today);
    const map = exerciseMap(bundle);
    let setCount = 0;
    let reps = 0;
    let volumeKg = 0;
    let cardioSeconds = 0;
    for (const session of sessions) {
      for (const entry of sessionExercisesFor(bundle, session.id)) {
        const exercise = map.get(entry.exercise_id);
        const type = trackingTypeOf(exercise);
        for (const set of workingSets(setsFor(bundle, entry.id))) {
          setCount += 1;
          volumeKg += setVolumeKg(set);
          if (isCardioType(type) || entry.count_unit === 'minutes') {
            cardioSeconds += durationSecondsOf(set, type, entry.count_unit) || 0;
          } else if (type !== 'timed_hold' && entry.count_unit !== 'seconds') {
            reps += Math.max(0, Math.round(num(set.reps) || 0));
          }
        }
      }
    }
    return {
      sessionCount: sessions.length,
      extraCount: sessions.filter((row) => isExtraSession(row)).length,
      setCount,
      reps,
      volumeKg,
      cardioMinutes: Math.round((cardioSeconds / 60) * 10) / 10
    };
  }

  function extraDraftFromLast(exercise, last, lang) {
    const type = trackingTypeOf(exercise);
    const starter = starterSet(exercise, null, last || null);
    if (isCardioType(type)) {
      const minutes = starter.duration_seconds != null ? Math.round((starter.duration_seconds / 60) * 10) / 10 : '';
      return {
        minutes: minutes === '' ? '' : String(minutes),
        speed: starter.speed_kph == null ? '' : formatNumber(displaySpeed(starter.speed_kph, lang)),
        incline: starter.incline_pct == null ? '' : String(starter.incline_pct),
        level: starter.level == null ? '' : String(starter.level),
        weight: '',
        reps: '',
        seconds: ''
      };
    }
    if (type === 'timed_hold') {
      return {
        seconds: starter.duration_seconds == null ? '' : String(starter.duration_seconds),
        weight: starter.weight_kg == null ? '' : formatNumber(displayWeight(starter.weight_kg, lang)),
        minutes: '',
        speed: '',
        incline: '',
        level: '',
        reps: ''
      };
    }
    return {
      weight: starter.weight_kg == null || starter.weight_kg <= 0 ? '' : formatNumber(displayWeight(starter.weight_kg, lang)),
      reps: starter.reps == null ? '' : String(starter.reps),
      seconds: '',
      minutes: '',
      speed: '',
      incline: '',
      level: ''
    };
  }

  function buildExtraWorkSession({ exercise, sets, note, lang, now, idFactory, performedOn }) {
    const errors = [];
    if (!exercise?.id) errors.push('exercise');
    const type = trackingTypeOf(exercise);
    const parsedSets = [];
    for (const draft of sets || []) {
      if (extraSetIsBlank(draft, type)) continue;
      const parsed = parseTrackedDraft(draft, lang, exercise);
      if (parsed.errors.length || !extraSetIsComplete(parsed, type)) {
        errors.push('set');
        continue;
      }
      parsedSets.push(parsed);
    }
    if (!parsedSets.length) errors.push('sets');
    if (errors.length) return { errors, session: null, sessionExercises: [], sets: [] };

    const atDate = now instanceof Date ? now : new Date(now || Date.now());
    const ended = atDate.toISOString();
    const cardioSeconds = isCardioType(type)
      ? parsedSets.reduce((sum, row) => sum + (row.duration_seconds || 0), 0)
      : 0;
    const startedMs = atDate.getTime() - (cardioSeconds > 0 ? cardioSeconds * 1000 : EXTRA_STRENGTH_WINDOW_SECONDS * 1000);
    const started = new Date(startedMs).toISOString();
    const sessionId = idFactory();
    const entryId = idFactory();
    const session = {
      id: sessionId,
      routine_id: null,
      title: extraWorkTitle(exercise, lang),
      started_at: started,
      ended_at: ended,
      notes: String(note || '').trim(),
      status: 'completed',
      performed_on: performedOn,
      did_cardio: isCardioType(type),
      paused_at: null,
      paused_seconds: 0,
      updated_at: ended
    };
    const sessionExercises = [{
      id: entryId,
      session_id: sessionId,
      exercise_id: exercise.id,
      sort_order: 0,
      notes: String(note || '').trim(),
      rest_seconds: 0,
      count_unit: countUnitForTracking(type),
      cue_en: '',
      cue_pt: '',
      superset_key: null
    }];
    const builtSets = parsedSets.map((parsed, index) => ({
      id: idFactory(),
      session_exercise_id: entryId,
      set_index: index,
      weight_kg: parsed.weight_kg,
      reps: parsed.reps,
      duration_seconds: parsed.duration_seconds,
      speed_kph: parsed.speed_kph,
      incline_pct: parsed.incline_pct,
      level: parsed.level,
      rpe: parsed.rpe,
      is_warmup: false,
      is_done: true,
      completed_at: ended
    }));
    return { errors: [], session, sessionExercises, sets: builtSets };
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
    'dip': 'Bodyweight dip demonstration at the gym',
    'dumbbell-bench-press': 'Dumbbell bench press demonstration at the gym',
    'dumbbell-reverse-lunge': 'Dumbbell reverse lunge demonstration at the gym',
    'ez-bar-curl': 'EZ-bar curl demonstration at the gym',
    'face-pull': 'Face pull demonstration at the gym',
    'freemotion-high-row': 'FreeMotion seated high row demonstration at the gym',
    'freemotion-lat-pulldown': 'FreeMotion wide lat pulldown demonstration at the gym',
    'hammer-chest-supported-row': 'Hammer Strength chest-supported row demonstration at the gym',
    'hammer-curl': 'Dumbbell hammer curl demonstration at the gym',
    'hammer-iso-lateral-high-row': 'Hammer Strength iso-lateral high row demonstration at the gym',
    'hammer-mts-kneeling-leg-curl': 'Hammer Strength kneeling leg curl demonstration at the gym',
    'hammer-shoulder-press': 'Hammer Strength shoulder press demonstration at the gym',
    'hanging-knee-raise': 'Hanging knee raise demonstration at the gym',
    'hack-squat': 'Cybex hack squat demonstration at the gym',
    'hip-abductor-machine': 'Hip abductor machine demonstration at the gym',
    'hip-thrust': 'Barbell hip thrust demonstration at the gym',
    'incline-dumbbell-curl': 'Incline dumbbell curl demonstration at the gym',
    'incline-dumbbell-press': 'Incline dumbbell press demonstration at the gym',
    'incline-machine-press': 'Incline machine chest press demonstration at the gym',
    'incline-walk': 'Matrix treadmill demonstration at the gym',
    'lateral-raise': 'Dumbbell lateral raise demonstration at the gym',
    'leg-extension': 'Leg extension demonstration at the gym',
    'matrix-abdominal-crunch': 'Matrix abdominal crunch demonstration at the gym',
    'matrix-rotary-torso': 'Matrix rotary torso demonstration at the gym',
    'leg-press': 'Selectorized leg press demonstration at the gym',
    'leg-press-45': '45-degree plate-loaded leg press demonstration at the gym',
    'leg-press-calf-raise': 'Leg press calf raise demonstration at the gym',
    'lying-leg-curl': 'Plate-loaded lying leg curl demonstration at the gym',
    'machine-back-extension': 'Matrix seated back extension demonstration at the gym',
    'machine-chest-press': 'Machine chest press demonstration at the gym',
    'machine-hip-thrust': 'Matrix Glute Trainer hip thrust demonstration at the gym',
    'machine-lateral-raise': 'Matrix seated lateral raise demonstration at the gym',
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
    'skull-crusher': 'EZ-bar skull crusher demonstration at the gym',
    'smith-machine-squat': 'Smith machine squat demonstration at the gym',
    'standing-calf-raise': 'Standing calf raise demonstration at the gym',
    'straight-arm-pulldown': 'Straight-arm pulldown demonstration at the gym',
    'trap-bar-deadlift': 'Trap bar deadlift demonstration at the gym',
    'triceps-pushdown': 'Triceps pushdown demonstration at the gym'
  };

  const BANNED_SWAPS = new Set(['back-squat', 'front-squat', 'goblet-squat']);
  const EQUIPMENT_RANK = { machine: 50, cable: 40, dumbbell: 30, barbell: 20, bodyweight: 10, other: 0 };
  const SWAP_ALTERNATES = {
    'assisted-dip': ['dip', 'machine-dip', 'triceps-pushdown', 'rope-overhead-extension', 'machine-pushdown', 'overhead-cable-extension'],
    'assisted-pull-up': ['freemotion-lat-pulldown', 'lat-pulldown', 'neutral-lat-pulldown', 'straight-arm-pulldown', 'seated-cable-row'],
    'back-extension': ['machine-back-extension', 'romanian-deadlift', 'dumbbell-rdl', 'booty-builder-hip-thrust', 'hip-thrust'],
    'barbell-bench-press': ['machine-chest-press', 'dumbbell-bench-press', 'incline-machine-press', 'pec-deck', 'cable-fly'],
    'barbell-overhead-press': ['hammer-shoulder-press', 'machine-shoulder-press', 'dumbbell-shoulder-press', 'cable-lateral-raise', 'lateral-raise'],
    'barbell-row': ['hammer-chest-supported-row', 'machine-row', 'seated-cable-row', 'chest-supported-row', 'single-arm-cable-row'],
    'bicycle-crunch': ['reverse-crunch', 'cable-crunch', 'hanging-knee-raise', 'dead-bug', 'plank'],
    'booty-builder-hip-thrust': ['hip-thrust', 'glute-bridge', 'cable-pull-through', 'back-extension', 'romanian-deadlift'],
    'bulgarian-split-squat': ['leg-press-45', 'leg-press', 'leg-extension', 'walking-lunge', 'smith-machine-squat'],
    'cable-fly': ['pec-deck', 'machine-chest-press', 'dumbbell-bench-press', 'incline-machine-press', 'push-up'],
    'cable-lateral-raise': ['machine-lateral-raise', 'lateral-raise', 'reverse-pec-deck', 'face-pull', 'machine-shoulder-press'],
    'cable-woodchop': ['pallof-press', 'side-plank', 'bicycle-crunch', 'cable-crunch', 'dead-bug'],
    'dead-bug': ['plank', 'pallof-press', 'reverse-crunch', 'bicycle-crunch', 'side-plank'],
    'dip': ['assisted-dip', 'machine-dip', 'triceps-pushdown', 'machine-pushdown', 'push-up'],
    'dumbbell-bench-press': ['machine-chest-press', 'incline-machine-press', 'pec-deck', 'cable-fly', 'barbell-bench-press'],
    'ez-bar-curl': ['cable-curl', 'dumbbell-curl', 'hammer-curl', 'incline-dumbbell-curl', 'barbell-curl'],
    'face-pull': ['reverse-pec-deck', 'cable-lateral-raise', 'rear-delt-row', 'lateral-raise', 'machine-shoulder-press'],
    'hammer-chest-supported-row': ['freemotion-high-row', 'machine-row', 'seated-cable-row', 'chest-supported-row', 'single-arm-cable-row'],
    'hammer-curl': ['cable-curl', 'dumbbell-curl', 'ez-bar-curl', 'incline-dumbbell-curl', 'barbell-curl'],
    'hammer-shoulder-press': ['machine-shoulder-press', 'dumbbell-shoulder-press', 'barbell-overhead-press', 'cable-lateral-raise', 'lateral-raise'],
    'hanging-knee-raise': ['reverse-crunch', 'cable-crunch', 'bicycle-crunch', 'dead-bug', 'plank'],
    'incline-dumbbell-curl': ['dumbbell-curl', 'hammer-curl', 'cable-curl', 'ez-bar-curl', 'barbell-curl'],
    'incline-dumbbell-press': ['incline-machine-press', 'incline-barbell-press', 'machine-chest-press', 'dumbbell-bench-press', 'cable-fly'],
    'incline-machine-press': ['incline-dumbbell-press', 'machine-chest-press', 'dumbbell-bench-press', 'pec-deck', 'incline-barbell-press'],
    'hack-squat': ['leg-press-45', 'leg-press', 'smith-machine-squat', 'leg-extension', 'bulgarian-split-squat'],
    'freemotion-high-row': ['hammer-iso-lateral-high-row', 'seated-cable-row', 'machine-row', 'hammer-chest-supported-row', 'single-arm-cable-row'],
    'freemotion-lat-pulldown': ['lat-pulldown', 'neutral-lat-pulldown', 'assisted-pull-up', 'straight-arm-pulldown', 'pull-up'],
    'hammer-iso-lateral-high-row': ['freemotion-high-row', 'seated-cable-row', 'machine-row', 'hammer-chest-supported-row', 'single-arm-cable-row'],
    'lat-pulldown': ['freemotion-lat-pulldown', 'neutral-lat-pulldown', 'assisted-pull-up', 'straight-arm-pulldown', 'pull-up'],
    'lateral-raise': ['machine-lateral-raise', 'cable-lateral-raise', 'reverse-pec-deck', 'face-pull', 'machine-shoulder-press'],
    'leg-press': ['leg-press-45', 'hack-squat', 'smith-machine-squat', 'leg-extension', 'bulgarian-split-squat'],
    'leg-press-45': ['leg-press', 'hack-squat', 'smith-machine-squat', 'leg-extension', 'bulgarian-split-squat'],
    'lying-leg-curl': ['seated-leg-curl', 'dumbbell-rdl', 'romanian-deadlift', 'cable-pull-through', 'trap-bar-deadlift'],
    'machine-back-extension': ['back-extension', 'romanian-deadlift', 'dumbbell-rdl', 'booty-builder-hip-thrust', 'good-morning'],
    'machine-lateral-raise': ['cable-lateral-raise', 'lateral-raise', 'reverse-pec-deck', 'face-pull', 'machine-shoulder-press'],
    'machine-row': ['freemotion-high-row', 'seated-cable-row', 'hammer-chest-supported-row', 'single-arm-cable-row', 'hammer-iso-lateral-high-row'],
    'neutral-lat-pulldown': ['freemotion-lat-pulldown', 'lat-pulldown', 'assisted-pull-up', 'straight-arm-pulldown', 'seated-cable-row'],
    'overhead-cable-extension': ['rope-overhead-extension', 'triceps-pushdown', 'machine-pushdown', 'overhead-dumbbell-extension', 'assisted-dip'],
    'pallof-press': ['cable-woodchop', 'dead-bug', 'plank', 'side-plank', 'cable-crunch'],
    'pec-deck': ['cable-fly', 'machine-chest-press', 'dumbbell-bench-press', 'incline-machine-press', 'push-up'],
    'plank': ['side-plank', 'dead-bug', 'pallof-press', 'bicycle-crunch', 'reverse-crunch'],
    'reverse-crunch': ['hanging-knee-raise', 'bicycle-crunch', 'cable-crunch', 'dead-bug', 'plank'],
    'reverse-pec-deck': ['face-pull', 'rear-delt-row', 'cable-lateral-raise', 'lateral-raise', 'dumbbell-shoulder-press'],
    'romanian-deadlift': ['dumbbell-rdl', 'trap-bar-deadlift', 'conventional-deadlift', 'lying-leg-curl', 'seated-leg-curl'],
    'rope-overhead-extension': ['overhead-cable-extension', 'triceps-pushdown', 'machine-pushdown', 'overhead-dumbbell-extension', 'assisted-dip'],
    'seated-cable-row': ['freemotion-high-row', 'machine-row', 'single-arm-cable-row', 'hammer-chest-supported-row', 'hammer-iso-lateral-high-row'],
    'seated-calf-raise': ['standing-calf-raise', 'leg-press-calf-raise', 'leg-press', 'leg-press-45'],
    'seated-leg-curl': ['lying-leg-curl', 'dumbbell-rdl', 'romanian-deadlift', 'cable-pull-through', 'trap-bar-deadlift'],
    'side-plank': ['plank', 'cable-woodchop', 'bicycle-crunch', 'pallof-press', 'dead-bug'],
    'single-arm-cable-row': ['freemotion-high-row', 'seated-cable-row', 'machine-row', 'hammer-chest-supported-row', 'hammer-iso-lateral-high-row'],
    'smith-machine-squat': ['leg-press-45', 'hack-squat', 'leg-press', 'leg-extension', 'bulgarian-split-squat'],
    'standing-calf-raise': ['seated-calf-raise', 'leg-press-calf-raise', 'leg-press-45', 'leg-press'],
    'straight-arm-pulldown': ['freemotion-lat-pulldown', 'lat-pulldown', 'neutral-lat-pulldown', 'assisted-pull-up', 'dumbbell-pullover'],
    'trap-bar-deadlift': ['conventional-deadlift', 'romanian-deadlift', 'dumbbell-rdl', 'leg-press-45', 'back-extension'],
    'triceps-pushdown': ['rope-overhead-extension', 'overhead-cable-extension', 'machine-pushdown', 'overhead-dumbbell-extension', 'assisted-dip']
  };

  function swapPlanItemOps({ item, nextExercise, now }) {
    if (!item || !nextExercise || nextExercise.id === item.exercise_id) return [];
    const atDate = now instanceof Date ? now : new Date(now || Date.now());
    const at = atDate.toISOString();
    return [{
      kind: 'upsert',
      table: 'workout_routine_items',
      rowId: item.id,
      row: {
        ...item,
        exercise_id: nextExercise.id,
        cue_en: nextExercise.cue_en || '',
        cue_pt: nextExercise.cue_pt || '',
        count_unit: defaultTargets(trackingTypeOf(nextExercise)).count_unit,
        target_sets: isCardioType(trackingTypeOf(nextExercise)) ? 1 : item.target_sets,
        rep_min: isCardioType(trackingTypeOf(nextExercise)) || trackingTypeOf(nextExercise) === 'timed_hold'
          ? defaultTargets(trackingTypeOf(nextExercise)).rep_min
          : item.rep_min,
        rep_max: isCardioType(trackingTypeOf(nextExercise)) || trackingTypeOf(nextExercise) === 'timed_hold'
          ? defaultTargets(trackingTypeOf(nextExercise)).rep_max
          : item.rep_max,
        rest_seconds: isCardioType(trackingTypeOf(nextExercise)) ? 0 : item.rest_seconds
      },
      at
    }];
  }

  function swapAllowed(exercise) {
    if (!exercise || exercise.is_archived) return false;
    return !BANNED_SWAPS.has(exercise.slug);
  }

  function swapAlternates(exercises, exercise, limit) {
    const cap = limit || 6;
    const pool = (exercises || []).filter((row) => swapAllowed(row) && row.id !== exercise?.id);
    const bySlug = new Map(pool.filter((row) => row.slug).map((row) => [row.slug, row]));
    const chosen = [];
    const seen = new Set();
    function add(row) {
      if (!row || seen.has(row.id) || chosen.length >= cap) return;
      seen.add(row.id);
      chosen.push(row);
    }
    for (const slug of SWAP_ALTERNATES[exercise?.slug] || []) add(bySlug.get(slug));
    const sameMuscle = pool
      .filter((row) => row.muscle_group && row.muscle_group === exercise?.muscle_group)
      .sort((a, b) => {
        const custom = Number(Boolean(b.is_custom)) - Number(Boolean(a.is_custom));
        if (custom) return custom;
        const rank = (EQUIPMENT_RANK[b.equipment] || 0) - (EQUIPMENT_RANK[a.equipment] || 0);
        if (rank) return rank;
        return String(a.name_en || '').localeCompare(String(b.name_en || ''));
      });
    for (const row of sameMuscle) add(row);
    return chosen;
  }

  function swapSessionOps({ bundle, entry, nextExercise, makeDefault, now, idFactory, lang }) {
    const atDate = now instanceof Date ? now : new Date(now || Date.now());
    const at = atDate.toISOString();
    const sets = setsFor(bundle, entry.id);
    const logged = sets.filter((row) => flag(row.is_done));
    const undone = sets.filter((row) => !flag(row.is_done));
    const session = (bundle.sessions || []).find((row) => row.id === entry.session_id);
    const nextType = trackingTypeOf(nextExercise);
    const defaults = defaultTargets(nextType);
    const count = isCardioType(nextType) ? 1 : Math.max(undone.length || logged.length || defaults.target_sets, 1);
    const last = lastWorkingSets(bundle, nextExercise.id, entry.session_id);
    const suggestion = suggestNext({
      lastSets: last,
      repMin: defaults.rep_min,
      repMax: defaults.rep_max,
      equipment: nextExercise.equipment,
      lang
    });
    const previous = last[last.length - 1] || null;
    const ops = [];
    function blankTracked(entryId, index) {
      const starter = starterSet(nextExercise, suggestion, previous);
      return {
        id: idFactory(),
        session_exercise_id: entryId,
        set_index: index,
        weight_kg: starter.weight_kg,
        reps: starter.reps,
        duration_seconds: starter.duration_seconds,
        speed_kph: starter.speed_kph,
        incline_pct: starter.incline_pct,
        level: starter.level,
        rpe: null,
        is_warmup: false,
        is_done: false,
        completed_at: null
      };
    }
    function addSets(entryId) {
      for (let index = 0; index < count; index += 1) {
        const set = blankTracked(entryId, index);
        ops.push({ kind: 'upsert', table: 'workout_sets', rowId: set.id, row: set, at });
      }
    }
    if (!logged.length) {
      ops.push({
        kind: 'upsert',
        table: 'workout_session_exercises',
        rowId: entry.id,
        row: {
          ...entry,
          exercise_id: nextExercise.id,
          count_unit: defaults.count_unit,
          rest_seconds: isCardioType(nextType) ? 0 : (entry.rest_seconds || defaults.rest_seconds),
          cue_en: nextExercise.cue_en || '',
          cue_pt: nextExercise.cue_pt || ''
        },
        at
      });
      const ordered = [...sets].sort((a, b) => a.set_index - b.set_index);
      for (let index = 0; index < count; index += 1) {
        const current = ordered[index];
        const starter = starterSet(nextExercise, suggestion, previous);
        if (current) {
          ops.push({
            kind: 'upsert',
            table: 'workout_sets',
            rowId: current.id,
            row: {
              ...current,
              weight_kg: starter.weight_kg,
              reps: starter.reps,
              duration_seconds: starter.duration_seconds,
              speed_kph: starter.speed_kph,
              incline_pct: starter.incline_pct,
              level: starter.level,
              rpe: null,
              is_warmup: false,
              is_done: false,
              completed_at: null
            },
            at
          });
        } else {
          const set = blankTracked(entry.id, index);
          ops.push({ kind: 'upsert', table: 'workout_sets', rowId: set.id, row: set, at });
        }
      }
      for (const extra of ordered.slice(count)) ops.push({ kind: 'delete', table: 'workout_sets', rowId: extra.id, row: null, at });
    } else {
      for (const set of undone) ops.push({ kind: 'delete', table: 'workout_sets', rowId: set.id, row: null, at });
      const later = sessionExercisesFor(bundle, entry.session_id).filter((row) => row.sort_order > entry.sort_order);
      for (const row of later) {
        ops.push({
          kind: 'upsert',
          table: 'workout_session_exercises',
          rowId: row.id,
          row: { ...row, sort_order: row.sort_order + 1 },
          at
        });
      }
      const created = {
        id: idFactory(),
        session_id: entry.session_id,
        exercise_id: nextExercise.id,
        sort_order: entry.sort_order + 1,
        notes: '',
        rest_seconds: isCardioType(nextType) ? 0 : (entry.rest_seconds || defaults.rest_seconds),
        count_unit: defaults.count_unit,
        cue_en: nextExercise.cue_en || '',
        cue_pt: nextExercise.cue_pt || '',
        superset_key: entry.superset_key || null
      };
      ops.push({ kind: 'upsert', table: 'workout_session_exercises', rowId: created.id, row: created, at });
      addSets(created.id);
    }
    if (makeDefault && session?.routine_id) {
      for (const item of itemsFor(bundle, session.routine_id)) {
        if (item.exercise_id !== entry.exercise_id) continue;
        ops.push({
          kind: 'upsert',
          table: 'workout_routine_items',
          rowId: item.id,
          row: {
            ...item,
            exercise_id: nextExercise.id,
            count_unit: defaults.count_unit,
            target_sets: isCardioType(nextType) ? 1 : item.target_sets,
            rep_min: isCardioType(nextType) || nextType === 'timed_hold' ? defaults.rep_min : item.rep_min,
            rep_max: isCardioType(nextType) || nextType === 'timed_hold' ? defaults.rep_max : item.rep_max,
            rest_seconds: isCardioType(nextType) ? 0 : item.rest_seconds
          },
          at
        });
      }
    }
    return ops;
  }

  /* Verified form demos. oEmbed returned 200 for each id. Native durationSec is the player length. */
  const MAX_FORM_VIDEO_SEC = 12;
  const FORM_VIDEOS = {
    'assisted-pull-up': { youtubeId: '8ygapPMYK1I', title: 'Assisted Normal Grip Pullup', channel: 'Renaissance Periodization', durationSec: 11 },
    'hammer-chest-supported-row': { youtubeId: '_FrrYQxA6kc', title: 'Machine Chest Supported Row', channel: 'Renaissance Periodization', durationSec: 14, startSec: 0, endSec: 12 },
    'neutral-lat-pulldown': { youtubeId: '--utaPT7XYQ', title: 'Parallel Pulldown', channel: 'Renaissance Periodization', durationSec: 14, startSec: 0, endSec: 12 },
    'seated-cable-row': { youtubeId: 'UCXxvVItLoM', title: 'Seated Cable Row', channel: 'Renaissance Periodization', durationSec: 18, startSec: 0, endSec: 12 },
    'straight-arm-pulldown': { youtubeId: 'G9uNaXGTJ4w', title: 'Straight Arm Pulldown', channel: 'Renaissance Periodization', durationSec: 12 },
    'smith-machine-squat': { youtubeId: 'QcmonZUuumg', title: 'Smith Machine Back Squat', channel: 'OPEX Fitness', durationSec: 11 },
    'leg-press-45': { youtubeId: 'q4W4_VJbKW0', title: 'How To Do A 45 Degree Leg Press', channel: 'PureGym', durationSec: 11 },
    'bulgarian-split-squat': { youtubeId: 'RQVd4Jzwfxw', title: 'Dumbbell Front Rack Rear Foot Elevated Split Squat', channel: 'OPEX Fitness', durationSec: 14, startSec: 0, endSec: 12 },
    'leg-extension': { youtubeId: 'm0FOpMEgero', title: 'Leg Extension', channel: 'Renaissance Periodization', durationSec: 11 },
    'standing-calf-raise': { youtubeId: 'hh5516HCu4k', title: 'Smith Machine Calves', channel: 'Renaissance Periodization', durationSec: 12 },
    'hammer-shoulder-press': { youtubeId: 'WvLMauqrnK8', title: 'Machine Shoulder Press', channel: 'Renaissance Periodization', durationSec: 13, startSec: 0, endSec: 12 },
    'lateral-raise': { youtubeId: 'OuG1smZTsQQ', title: 'Lateral Raise', channel: 'Renaissance Periodization', durationSec: 11 },
    'cable-lateral-raise': { youtubeId: 'lq7eLC30b9w', title: 'Leaning Cable Lateral Raise', channel: 'Renaissance Periodization', durationSec: 10 },
    'reverse-pec-deck': { youtubeId: '5YK4bgzXDp0', title: 'Machine Reverse Flye', channel: 'Renaissance Periodization', durationSec: 14, startSec: 0, endSec: 12 },
    'face-pull': { youtubeId: '-MODnZdnmAQ', title: 'Cable Rope Facepull', channel: 'Renaissance Periodization', durationSec: 12 },
    'hanging-knee-raise': { youtubeId: 'RD_A-Z15ER4', title: 'Hanging Knee Raise', channel: 'Renaissance Periodization', durationSec: 9 },
    'ez-bar-curl': { youtubeId: '-gSM-kqNlUw', title: 'EZ Bar Curl - OPEX Exercise Library', channel: 'OPEX Fitness', durationSec: 13, startSec: 0, endSec: 12 },
    'skull-crusher': { youtubeId: 'eluOhtYkm-0', title: 'EZ Bar Skull Crusher - OPEX Exercise Library', channel: 'OPEX Fitness', durationSec: 12 },
    'incline-dumbbell-curl': { youtubeId: 'aTYlqC_JacQ', title: 'Incline Dumbbell Curl', channel: 'Renaissance Periodization', durationSec: 17, startSec: 0, endSec: 12 },
    'overhead-cable-extension': { youtubeId: '1u18yJELsh0', title: 'Cable Overhead Triceps Extension', channel: 'Renaissance Periodization', durationSec: 12 },
    'hammer-curl': { youtubeId: 'RIEMoYL_h1Y', title: 'Dumbbell Hammer Curl - OPEX Exercise Library', channel: 'OPEX Fitness', durationSec: 14, startSec: 0, endSec: 12 },
    'triceps-pushdown': { youtubeId: '6Fzep104f0s', title: 'Cable Triceps Pushdown', channel: 'Renaissance Periodization', durationSec: 13, startSec: 0, endSec: 12 },
    'romanian-deadlift': { youtubeId: 'xgusDooVfKU', title: 'How to do a Romanian Deadlift (Barbell) | Proper Form & Technique | NASM', channel: 'National Academy of Sports Medicine (NASM)', durationSec: 20, startSec: 0, endSec: 12 },
    'seated-leg-curl': { youtubeId: 'Orxowest56U', title: 'Seated Leg Curl', channel: 'Renaissance Periodization', durationSec: 11 },
    'hip-thrust': { youtubeId: 'EF7jXP17DPE', title: 'Barbell Hip Thrust', channel: 'Renaissance Periodization', durationSec: 11 },
    'lying-leg-curl': { youtubeId: 'n5WDXD_mpVY', title: 'Lying Leg Curl', channel: 'Renaissance Periodization', durationSec: 13, startSec: 0, endSec: 12 },
    'back-extension': { youtubeId: '5_ejbGfdAQE', title: '45 Degree Back Raise', channel: 'Renaissance Periodization', durationSec: 12 },
    'seated-calf-raise': { youtubeId: 'N3awlEyTY98', title: 'Calf Machine', channel: 'Renaissance Periodization', durationSec: 12 },
    'incline-dumbbell-press': { youtubeId: '5CECBjd7HLQ', title: 'Incline Dumbbell Press', channel: 'Renaissance Periodization', durationSec: 12 },
    'machine-chest-press': { youtubeId: 'NwzUje3z0qY', title: 'Machine Chest Press', channel: 'Renaissance Periodization', durationSec: 11 },
    'assisted-dip': { youtubeId: 'yZ83t4mrPrI', title: 'Assisted Dip', channel: 'Renaissance Periodization', durationSec: 12 },
    'dip': { youtubeId: '4LA1kF7yCGo', title: 'Dip', channel: 'Renaissance Periodization', durationSec: 11 },
    'pec-deck': { youtubeId: 'FDay9wFe5uE', title: 'Machine Flye', channel: 'Renaissance Periodization', durationSec: 17, startSec: 0, endSec: 12 },
    'cable-fly': { youtubeId: '4mfLHnFL0Uw', title: 'Cable Flye', channel: 'Renaissance Periodization', durationSec: 12 },
    'cable-crunch': { youtubeId: '6GMKPQVERzw', title: 'Rope Crunch', channel: 'Renaissance Periodization', durationSec: 10 },
    'pallof-press': { youtubeId: 'HXrLaqNIkTs', title: 'How To Do A Pallof Press', channel: 'PureGym', durationSec: 11 },
    'dead-bug': { youtubeId: 'xtTIb6dC-vI', title: 'How to Do a Dead Bug Exercise | 30 Seconds | Physical Therapy | MedBridge', channel: 'Medbridge', durationSec: 37, startSec: 5, endSec: 17 },
    'plank': { youtubeId: 'ao5nY7lb088', title: 'Forearm Plank - OPEX Exercise Library', channel: 'OPEX Fitness', durationSec: 9 },
    'cable-woodchop': { youtubeId: 'Gwcf4TOj1hc', title: 'Cable Woodchop | Proper Form Tutorial for Core Rotation', channel: 'FIT.nl', durationSec: 20, startSec: 2, endSec: 14 },
    'side-plank': { youtubeId: 'tbWPBOgju9g', title: 'Side Plank', channel: 'OPEX Fitness', durationSec: 10 },
    'bicycle-crunch': { youtubeId: 'wnuLak2onoA', title: 'AB EXERCISE - How to do a bicycle crunch', channel: 'PureGym', durationSec: 21, startSec: 3, endSec: 15 },
    'reverse-crunch': { youtubeId: 'QYNZwyDKmhk', title: 'Exercise Library: Reverse Crunches', channel: 'DAREBEE', durationSec: 10 },
    'dumbbell-reverse-lunge': { youtubeId: 'Q2k3kYbtOcI', title: 'Dumbbell Reverse Lunge', channel: 'OPEX Fitness', durationSec: 12 },
    'hammer-iso-lateral-high-row': { youtubeId: 'TZhDpyPJ0HM', title: 'Hammer Strength High Row Machine', channel: 'Matthew Skelly', durationSec: 12 },
    'leg-press-calf-raise': { youtubeId: 'Oj-eQ4UGOAI', title: 'Leg Press Machine Calf Raises', channel: 'OPEX Fitness', durationSec: 12 }
  };

  function formVideo(slug) {
    const row = slug ? FORM_VIDEOS[slug] : null;
    if (!row || !/^[-A-Za-z0-9_]{11}$/.test(row.youtubeId)) return null;
    const native = Number(row.durationSec);
    if (!Number.isInteger(native) || native <= 0) return null;
    const startSec = Number.isInteger(row.startSec) ? row.startSec : 0;
    let endSec = Number.isInteger(row.endSec) ? row.endSec : native;
    if (endSec > native) endSec = native;
    if (startSec < 0 || endSec <= startSec) return null;
    if (endSec - startSec > MAX_FORM_VIDEO_SEC) endSec = startSec + MAX_FORM_VIDEO_SEC;
    const durationSec = endSec - startSec;
    if (durationSec <= 0 || durationSec > MAX_FORM_VIDEO_SEC) return null;
    const clipped = startSec > 0 || endSec < native;
    return {
      youtubeId: row.youtubeId,
      title: row.title,
      channel: row.channel,
      durationSec,
      startSec,
      endSec,
      clipped
    };
  }

  function formVideoSlugs() {
    return Object.keys(FORM_VIDEOS);
  }

  const IMAGE_VERSION = '20261228b';
  const HERO_ONLY = new Set(['matrix-abdominal-crunch', 'matrix-rotary-torso', 'dumbbell-reverse-lunge', 'hammer-iso-lateral-high-row', 'hammer-mts-kneeling-leg-curl', 'hip-abductor-machine', 'machine-back-extension', 'machine-lateral-raise', 'freemotion-lat-pulldown', 'freemotion-high-row']);

  function photoSlug(exercise) {
    if (exercise?.slug) return exercise.slug;
    const name = `${exercise?.name_en || ''} ${exercise?.name_pt || ''}`.toLowerCase();
    if (/matrix.*abdominal|abdominal crunch/.test(name)) return 'matrix-abdominal-crunch';
    if (/matrix.*rotary|rotary torso/.test(name)) return 'matrix-rotary-torso';
    if (/treadmill/.test(name)) return 'incline-walk';
    return '';
  }

  function exerciseImage(exercise) {
    const muscle = MUSCLE_ORDER.includes(exercise?.muscle_group) ? exercise.muscle_group : 'other';
    const fallback = `assets/exercises/fallback/${muscle}.svg`;
    if (exercise?.photo_path) {
      const alt = exercise.name_en ? `${exercise.name_en} photo` : 'Exercise photo';
      return { kind: 'custom', path: exercise.photo_path, primary: fallback, alt, steps: null, frames: [fallback], fallback };
    }
    const slug = photoSlug(exercise);
    if (!slug) {
      return { kind: 'fallback', primary: fallback, alt: '', steps: null, frames: [fallback], fallback: 'assets/exercises/fallback/other.svg' };
    }
    const base = `assets/exercises/${slug}`;
    const steps = HERO_ONLY.has(slug) ? null : [`${base}/0.webp`, `${base}/1.webp`];
    const alt = EOS_ALT[slug] || '';
    if (alt) {
      // Version query forces phones to fetch the replaced hero photo.
      return { kind: 'photo', primary: `${base}/eos.webp?v=${IMAGE_VERSION}`, alt, steps, frames: steps || [`${base}/eos.webp?v=${IMAGE_VERSION}`], fallback };
    }
    return { kind: 'photo', primary: steps[0], alt: '', steps, frames: steps, fallback };
  }

  const PLATE_LB = [45, 35, 25, 10, 5, 2.5];
  const PLATE_KG = [25, 20, 15, 10, 5, 2.5, 1.25];
  const PLATE_SLUGS = new Set([
    'leg-press-45',
    'hammer-chest-supported-row',
    'hammer-iso-lateral-high-row',
    'hammer-shoulder-press',
    'smith-machine-squat',
    'booty-builder-hip-thrust'
  ]);

  function isPlateLoaded(exercise) {
    if (!exercise) return false;
    if (exercise.equipment === 'barbell') return true;
    return PLATE_SLUGS.has(exercise.slug);
  }

  function defaultBarKg(exercise) {
    const slug = exercise?.slug;
    if (slug === 'smith-machine-squat') return round2(25 * LB_TO_KG);
    if (slug === 'leg-press-45' || slug === 'hammer-chest-supported-row' || slug === 'hammer-iso-lateral-high-row' || slug === 'hammer-shoulder-press' || slug === 'booty-builder-hip-thrust') return 0;
    if (exercise?.equipment === 'barbell') return round2(45 * LB_TO_KG);
    return 0;
  }

  function barKgFor(exercise) {
    const saved = num(exercise?.bar_kg);
    if (saved != null) return saved;
    return defaultBarKg(exercise);
  }

  function platesForWeight(targetKg, barKg, lang) {
    const metric = lang === 'pt';
    const plates = metric ? PLATE_KG : PLATE_LB;
    const target = displayWeight(targetKg, lang);
    const bar = displayWeight(barKg, lang) || 0;
    if (target == null) return { unit: metric ? 'kg' : 'lb', bar, target: null, perSide: null, plates: [], remainder: 0, short: false };
    const perSide = (target - bar) / 2;
    if (perSide < -0.05) return { unit: metric ? 'kg' : 'lb', bar, target, perSide, plates: [], remainder: 0, short: true };
    let left = Math.max(0, perSide);
    const used = [];
    for (const plate of plates) {
      let count = 0;
      while (left + 0.049 >= plate) {
        count += 1;
        left -= plate;
      }
      if (count) used.push({ plate, count });
    }
    const remainder = Math.round(Math.max(0, left) * 100) / 100;
    return {
      unit: metric ? 'kg' : 'lb',
      bar,
      target,
      perSide: Math.round(perSide * 100) / 100,
      plates: used,
      remainder: remainder > 0.049 ? remainder : 0,
      short: false
    };
  }

  function supersetKey(row) {
    const key = String(row?.superset_key || '').trim();
    return key || null;
  }

  function linkSuperset(rows, ids) {
    const unique = [...new Set(ids || [])].filter(Boolean);
    if (unique.length < 2 || unique.length > 3) return { error: 'size', rows: rows || [], key: null };
    const byId = new Map((rows || []).map((row) => [row.id, row]));
    if (unique.some((id) => !byId.has(id))) return { error: 'missing', rows: rows || [], key: null };
    const existing = unique.map((id) => supersetKey(byId.get(id))).find(Boolean) || null;
    const key = existing || `ss-${String(unique[0]).slice(0, 8)}`;
    const members = new Set(unique);
    for (const row of rows || []) {
      if (supersetKey(row) === key) members.add(row.id);
    }
    if (members.size > 3) return { error: 'size', rows: rows || [], key: null };
    return {
      error: null,
      key,
      rows: (rows || []).map((row) => (members.has(row.id) ? { ...row, superset_key: key } : row))
    };
  }

  function clearSuperset(rows, id) {
    const current = (rows || []).find((row) => row.id === id);
    const key = supersetKey(current);
    if (!key) return rows || [];
    return (rows || []).map((row) => (supersetKey(row) === key ? { ...row, superset_key: null } : row));
  }

  function restAfterSet(entries, entryId) {
    const list = [...(entries || [])].sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
    const entry = list.find((row) => row.id === entryId);
    if (!entry) return { rest: false, nextId: null, position: 0, size: 0 };
    const key = supersetKey(entry);
    if (!key) return { rest: true, nextId: null, position: 1, size: 1 };
    const group = list.filter((row) => supersetKey(row) === key);
    const index = group.findIndex((row) => row.id === entryId);
    return { rest: true, nextId: null, position: Math.max(index + 1, 1), size: group.length };
  }

  function formatSessionClock(seconds) {
    const total = Math.max(0, Math.floor(num(seconds) || 0));
    const hours = Math.floor(total / 3600);
    const minutes = Math.floor((total % 3600) / 60);
    const remain = total % 60;
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(remain).padStart(2, '0')}`;
  }

  function sessionLiveStats(bundle, session, now) {
    if (!session) return { duration: 0, volumeKg: 0, reps: 0, sets: 0 };
    const summary = sessionSummary(bundle, session, now);
    const ids = new Set(sessionExercisesFor(bundle, session.id).map((row) => row.id));
    let reps = 0;
    for (const set of bundle.sets || []) {
      if (!ids.has(set.session_exercise_id) || !flag(set.is_done) || flag(set.is_warmup)) continue;
      const count = num(set.reps);
      if (count != null && count > 0) reps += count;
    }
    return {
      duration: summary.duration,
      volumeKg: summary.volumeKg,
      reps,
      sets: summary.setCount
    };
  }

  function formatFocusTarget(item, entry, lang, exercise) {
    const type = trackingTypeOf(exercise);
    const sets = num(item?.target_sets);
    const min = num(item?.rep_min);
    const max = num(item?.rep_max);
    const countUnit = item?.count_unit || entry?.count_unit;
    const range = min != null && max != null && min !== max
      ? `${formatNumber(min)}-${formatNumber(max)}`
      : formatNumber(min ?? max);
    if (isCardioType(type) || countUnit === 'minutes') {
      if (range) return `${range} min`;
      return lang === 'pt' ? 'Cardio livre' : 'Open cardio';
    }
    const unit = countUnit === 'seconds' || type === 'timed_hold'
      ? (lang === 'pt' ? 's' : 'sec')
      : (lang === 'pt' ? 'reps' : 'reps');
    if (sets && range) {
      if (type === 'timed_hold' || countUnit === 'seconds') {
        if (lang === 'pt') return `${sets} x ${range} ${unit}`;
        return `${sets} x ${range} ${unit}`;
      }
      if (lang === 'pt') return `${sets} séries x ${range} ${unit}`;
      const setWord = sets === 1 ? 'set' : 'sets';
      return `${sets} ${setWord} x ${range} ${unit}`;
    }
    if (range) return lang === 'pt' ? `${range} ${unit}` : `${range} ${unit}`;
    return lang === 'pt' ? 'Séries livres' : 'Open sets';
  }

  function sessionExerciseGroups(entries) {
    const list = [...(entries || [])].sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
    const groups = [];
    for (const entry of list) {
      const key = supersetKey(entry);
      const last = groups[groups.length - 1];
      if (key && last && last.key === key) last.entries.push(entry);
      else groups.push({ key: key || null, entries: [entry] });
    }
    return groups;
  }

  function neighborEntry(entries, entryId, direction) {
    const list = [...(entries || [])].sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
    const index = list.findIndex((row) => row.id === entryId);
    if (index < 0) return list[0] || null;
    return list[index + (direction < 0 ? -1 : 1)] || null;
  }

  function entryIsComplete(bundle, entryId) {
    const sets = setsFor(bundle, entryId);
    return sets.length > 0 && sets.every((row) => flag(row.is_done));
  }

  function nextUncompletedEntry(bundle, entries, fromId) {
    const list = [...(entries || [])].sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
    if (!list.length) return null;
    const start = Math.max(0, list.findIndex((row) => row.id === fromId));
    for (let step = 1; step <= list.length; step += 1) {
      const entry = list[(start + step) % list.length];
      if (entry.id === fromId) continue;
      if (!entryIsComplete(bundle, entry.id)) return entry;
    }
    return null;
  }

  function sessionExerciseProgress(bundle, sessionId) {
    const entries = sessionExercisesFor(bundle, sessionId);
    const completed = entries.filter((entry) => entryIsComplete(bundle, entry.id)).length;
    return { total: entries.length, completed, remaining: Math.max(0, entries.length - completed) };
  }

  function entryDisplayName(bundle, entry, lang) {
    const exercise = exerciseMap(bundle).get(entry?.exercise_id);
    return exercise ? nameOf(exercise, lang) : '';
  }

  function entrySetCursor(bundle, entryId) {
    const sets = setsFor(bundle, entryId);
    const working = sets.filter((row) => !flag(row.is_warmup));
    const pool = working.length ? working : sets;
    const done = pool.filter((row) => flag(row.is_done)).length;
    const openIndex = pool.findIndex((row) => !flag(row.is_done));
    return {
      done,
      total: pool.length,
      current: openIndex >= 0 ? openIndex + 1 : Math.max(pool.length, 1),
      complete: pool.length > 0 && openIndex < 0
    };
  }

  function supersetMembers(entries, entry) {
    const key = supersetKey(entry);
    if (!key) return [];
    return sessionExerciseGroups(entries).find((group) => group.key === key)?.entries || [];
  }

  function openSupersetPartner(bundle, entries, entry) {
    const group = supersetMembers(entries, entry);
    if (group.length < 2) return null;
    return group.find((row) => row.id !== entry.id && !entryIsComplete(bundle, row.id)) || null;
  }

  function focusContext(bundle, session, focusEntryId, lang) {
    const locale = lang === 'pt' ? 'pt' : 'en';
    const entries = session ? sessionExercisesFor(bundle, session.id) : [];
    const entry = entries.find((row) => row.id === focusEntryId) || entries[0] || null;
    if (!entry) return null;
    const cursor = entrySetCursor(bundle, entry.id);
    const group = supersetMembers(entries, entry);
    const place = group.findIndex((row) => row.id === entry.id) + 1;
    const next = nextUncompletedEntry(bundle, entries, entry.id);
    const setLine = locale === 'pt'
      ? `Série ${cursor.current} de ${cursor.total}`
      : `Set ${cursor.current} of ${cursor.total}`;
    return {
      name: entryDisplayName(bundle, entry, locale),
      setLine,
      supersetLine: group.length > 1 ? `${locale === 'pt' ? 'Supersérie' : 'Superset'} ${place}/${group.length}` : '',
      upNext: next ? entryDisplayName(bundle, next, locale) : (locale === 'pt' ? 'Último exercício' : 'Last exercise'),
      last: !next,
      complete: cursor.complete
    };
  }

  function stickyNextAction(bundle, session, focusEntryId, lang) {
    const locale = lang === 'pt' ? 'pt' : 'en';
    const entries = session ? sessionExercisesFor(bundle, session.id) : [];
    const entry = entries.find((row) => row.id === focusEntryId) || null;
    if (!entry || !entryIsComplete(bundle, entry.id)) return null;
    const progress = sessionExerciseProgress(bundle, session.id);
    if (progress.remaining === 0) {
      return {
        kind: 'finish',
        label: locale === 'pt' ? 'Encerrar treino' : 'Finish workout',
        targetId: null
      };
    }
    const partner = openSupersetPartner(bundle, entries, entry);
    if (partner) {
      const name = entryDisplayName(bundle, partner, locale);
      return {
        kind: 'partner',
        label: locale === 'pt' ? `Ir para ${name}` : `Go to ${name}`,
        targetId: partner.id,
        name
      };
    }
    const next = nextUncompletedEntry(bundle, entries, entry.id);
    if (!next) {
      return {
        kind: 'finish',
        label: locale === 'pt' ? 'Encerrar treino' : 'Finish workout',
        targetId: null
      };
    }
    const name = entryDisplayName(bundle, next, locale);
    return {
      kind: 'next',
      label: locale === 'pt' ? `Próximo: ${name}` : `Next: ${name}`,
      targetId: next.id,
      name
    };
  }

  function restNextCue(bundle, session, focusEntryId, lang) {
    const locale = lang === 'pt' ? 'pt' : 'en';
    const entries = session ? sessionExercisesFor(bundle, session.id) : [];
    const entry = entries.find((row) => row.id === focusEntryId) || entries[0] || null;
    if (!session || !entry) {
      return { kind: 'done', label: locale === 'pt' ? 'Todas as séries concluídas' : 'All sets complete' };
    }
    const cursor = entrySetCursor(bundle, entry.id);
    if (!cursor.complete) {
      const setLine = locale === 'pt'
        ? `Série ${cursor.current} de ${cursor.total}`
        : `Set ${cursor.current} of ${cursor.total}`;
      return {
        kind: 'set',
        label: locale === 'pt' ? `Próxima: ${setLine}` : `Next: ${setLine}`
      };
    }
    const partner = openSupersetPartner(bundle, entries, entry);
    if (partner) {
      const name = entryDisplayName(bundle, partner, locale);
      return {
        kind: 'partner',
        label: locale === 'pt' ? `Próxima: ${name} (Supersérie)` : `Next: ${name} (Superset)`,
        targetId: partner.id,
        name
      };
    }
    if (sessionExerciseProgress(bundle, session.id).remaining === 0) {
      return { kind: 'done', label: locale === 'pt' ? 'Todas as séries concluídas' : 'All sets complete' };
    }
    const next = nextUncompletedEntry(bundle, entries, entry.id);
    const name = next ? entryDisplayName(bundle, next, locale) : '';
    return {
      kind: 'exercise',
      label: locale === 'pt' ? `Próxima: ${name}` : `Next: ${name}`,
      targetId: next?.id || null,
      name
    };
  }

  function restEndAction(bundle, session, focusEntryId, lang) {
    const locale = lang === 'pt' ? 'pt' : 'en';
    const entries = session ? sessionExercisesFor(bundle, session.id) : [];
    const entry = entries.find((row) => row.id === focusEntryId) || null;
    if (!entry || !entryIsComplete(bundle, entry.id)) {
      return {
        kind: 'same',
        label: locale === 'pt' ? 'Próxima série' : 'Next set',
        targetId: entry?.id || null,
        landAtTop: false,
        focusSet: true
      };
    }
    const next = stickyNextAction(bundle, session, entry.id, locale);
    if (!next || next.kind === 'finish') {
      return {
        kind: 'finish',
        label: locale === 'pt' ? 'Encerrar treino' : 'Finish workout',
        targetId: null,
        landAtTop: false,
        focusSet: false
      };
    }
    return {
      kind: next.kind,
      label: locale === 'pt' ? `Próximo: ${next.name}` : `Next: ${next.name}`,
      targetId: next.targetId,
      landAtTop: true,
      focusSet: false
    };
  }

  function muscleBadge(muscle) {
    const key = String(muscle || '');
    if (key === 'upper_back' || key === 'lower_back') return { view: 'back', region: 'back', muscle: key };
    if (key === 'hamstrings' || key === 'glutes') return { view: 'back', region: 'hamstrings', muscle: key };
    if (key === 'triceps') return { view: 'back', region: 'triceps', muscle: key };
    if (key === 'calves') return { view: 'back', region: 'calves', muscle: key };
    if (key === 'chest') return { view: 'front', region: 'chest', muscle: key };
    if (key === 'shoulders') return { view: 'front', region: 'shoulders', muscle: key };
    if (key === 'biceps') return { view: 'front', region: 'biceps', muscle: key };
    if (key === 'quads') return { view: 'front', region: 'quads', muscle: key };
    if (key === 'core') return { view: 'front', region: 'core', muscle: key };
    if (key === 'cardio') return { view: 'front', region: 'cardio', muscle: key };
    return { view: 'front', region: 'other', muscle: key || 'other' };
  }

  function isWarmupExercise(exercise) {
    if (!exercise) return false;
    const muscle = exercise.muscle_group;
    if (muscle === 'cardio' || muscle === 'core' || muscle === 'biceps' || muscle === 'triceps' || muscle === 'calves') return false;
    const slug = String(exercise.slug || '');
    if (/curl|raise|fly|crunch|plank|kickback|pushdown|shrug|extension/.test(slug) && !/leg-press|bench|press|row|squat|deadlift|pulldown|pull-up|dip|hip-thrust/.test(slug)) {
      return false;
    }
    if (exercise.equipment === 'barbell') return true;
    return /squat|press|row|deadlift|pulldown|pull-up|dip|leg-press|hip-thrust|bench|overhead/.test(slug);
  }

  function warmupSteps(exercise, lang) {
    const pt = lang === 'pt';
    if (exercise?.equipment === 'barbell') {
      return pt
        ? ['10 reps - Barra vazia', '5 reps - Carga leve', '3 reps - Carga média', '1 rep - Carga média a pesada']
        : ['10 reps - Empty bar', '5 reps - Light weight', '3 reps - Medium weight', '1 rep - Medium to heavy weight'];
    }
    return pt
      ? ['10 reps - Carga leve', '5 reps - Carga média', '3 reps - Carga de trabalho']
      : ['10 reps - Light weight', '5 reps - Medium weight', '3 reps - Working weight'];
  }

  function priorSetAt(lastSets, index) {
    const sets = lastSets || [];
    if (!sets.length) return null;
    return sets[Math.min(index, sets.length - 1)] || null;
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
    REST_DEFAULT_SECONDS,
    REST_MIN_SECONDS,
    REST_MAX_SECONDS,
    REST_PRESETS,
    clampRestSeconds,
    restModeOf,
    restSecondsForLoggedSet,
    formatDuration,
    durationSeconds,
    weightToKg,
    displayWeight,
    formatNumber,
    formatWeight,
    formatVolume,
    inferTrackingType,
    trackingTypeOf,
    isCardioType,
    countUnitForTracking,
    defaultSetCount,
    defaultTargets,
    speedToKph,
    displaySpeed,
    formatSpeed,
    formatIncline,
    durationSecondsOf,
    durationMinutesOf,
    formatClock,
    formatTrackedSet,
    starterSet,
    loadStep,
    stepWeight,
    emptyBundle,
    prepareBundle,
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
    isRecordedSession,
    historySessions,
    setsFor,
    sessionExercisesFor,
    workingSets,
    lastWorkingSets,
    addLoad,
    dropLoad,
    gymStepLabel,
    suggestNext,
    coachText,
    suggestionLine,
    nextSetTarget,
    applyNextSetTarget,
    nextSetTargetForEntry,
    restDoneCue,
    restDoneNoticeBody,
    formatPerformance,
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
    weekStrip,
    sessionsOnDate,
    sessionHasCore,
    sessionHasCardio,
    shortDayTag,
    sessionCardLines,
    cycleDayLabel,
    currentCycleSessions,
    cycleCompletedRoutineIds,
    estimatedWorkoutMinutes,
    routinePlanStats,
    completedTodayForRoutine,
    formatCycleLine,
    selectedPlanRoutine,
    planCycleView,
    trainDayView,
    recentWeeks,
    latestWeighin,
    weekSnapshot,
    bodyweightSeries,
    filterExercises,
    customExerciseDraft,
    parseSetDraft,
    parseTrackedDraft,
    routineDraftRow,
    applyOp,
    applyOps,
    orderedOps,
    queueWrite,
    queueOps,
    sortOpsForFlush,
    loggedSets,
    finishSessionOps,
    pauseSession,
    resumeSession,
    lastCompletedSetAt,
    sessionIsStale,
    needsSmartDuration,
    finishInstant,
    sessionDurationSeconds,
    startConflictsWithActive,
    STALE_SESSION_SECONDS,
    STALE_FINISH_BUFFER_SECONDS,
    mergeSessionPauses,
    queueSessionDelete,
    buildSessionFromRoutine,
    sessionToOps,
    blankSet,
    csvCell,
    workoutsCsv,
    copyHasDash,
    isExtraSession,
    extraSessionsOnDate,
    extraWorkTitle,
    extraQuickExercises,
    recentExtraExerciseIds,
    extraDraftFromLast,
    todayTotals,
    buildExtraWorkSession,
    EXTRA_QUICK_SLUGS,
    exerciseImage,
    formVideo,
    formVideoSlugs,
    MAX_FORM_VIDEO_SEC,
    swapAlternates,
    swapPlanItemOps,
    swapSessionOps,
    isPlateLoaded,
    defaultBarKg,
    barKgFor,
    platesForWeight,
    linkSuperset,
    clearSuperset,
    restAfterSet,
    supersetKey,
    formatSessionClock,
    sessionLiveStats,
    formatFocusTarget,
    sessionExerciseGroups,
    neighborEntry,
    entryIsComplete,
    nextUncompletedEntry,
    sessionExerciseProgress,
    entrySetCursor,
    focusContext,
    stickyNextAction,
    restNextCue,
    restEndAction,
    muscleBadge,
    isWarmupExercise,
    warmupSteps,
    priorSetAt,
    TRACKING_TYPES
  };
});
