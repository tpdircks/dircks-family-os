/* Read-only workout summary for the Life OS. Logging lives in /workouts/. */
(function () {
  'use strict';

  const LANG_KEY = 'family-os-plan-lang';
  const COPY = {
    inProgress: { en: 'In progress', pt: 'Em andamento' },
    latest: { en: 'Latest session', pt: 'Última sessão' },
    none: { en: 'No workouts yet. Open the app to start today\'s plan.', pt: 'Ainda não há treinos. Abra o app para começar o plano de hoje.' },
    streak: { en: 'Session streak', pt: 'Sequência' },
    week: { en: 'This week', pt: 'Esta semana' },
    volume: { en: 'Lifting volume', pt: 'Volume' },
    records: { en: 'Recent records', pt: 'Recordes recentes' },
    noRecords: { en: 'No records yet.', pt: 'Ainda não há recordes.' },
    set: { en: 'set', pt: 'série' },
    sets: { en: 'sets', pt: 'séries' },
    error: { en: 'The workout summary could not be loaded. The Workouts app is still available.', pt: 'O resumo não carregou. O app de treinos continua disponível.' },
    open: { en: 'Open workouts', pt: 'Abrir treinos' }
  };

  let lang = 'en';

  function model() { return window.FamilyOSWorkoutModel; }
  function t(key) { return COPY[key][lang] || COPY[key].en; }
  function $(id) { return document.getElementById(id); }

  function savedLang() {
    try { return localStorage.getItem(LANG_KEY) === 'pt' ? 'pt' : 'en'; } catch (error) { return 'en'; }
  }

  function showError(message) {
    const node = $('workout-summary-error');
    if (!node) return;
    node.textContent = message || '';
    node.classList.toggle('is-hidden', !message);
  }

  function render(bundle) {
    const root = $('workout-summary');
    if (!root || !model()) return;
    const today = model().denverDate(new Date());
    const range = model().weekRange(today);
    const week = model().weekSnapshot(bundle, range.start, range.end);
    const active = model().activeSessions(bundle.sessions)[0];
    const latest = model().historySessions(bundle.sessions)[0];
    const streak = model().trainingStreak((bundle.sessions || []).filter((row) => row.status === 'completed').map((row) => row.performed_on), today);
    const records = model().recentPrs(bundle, 3);
    const names = model().exerciseMap(bundle);
    root.replaceChildren();
    const lead = document.createElement('section');
    lead.className = 'card wo-summary-lead';
    if (active) {
      const summary = model().sessionSummary(bundle, active, new Date());
      lead.append(el('p', 'eyebrow', t('inProgress')));
      lead.append(el('h2', '', active.title || 'Workout'));
      lead.append(el('p', 'muted', `${model().formatDuration(summary.duration)} · ${summary.setCount} ${summary.setCount === 1 ? t('set') : t('sets')}`));
    } else if (latest) {
      const summary = model().sessionSummary(bundle, latest, new Date());
      lead.append(el('p', 'eyebrow', t('latest')));
      lead.append(el('h2', '', latest.title || 'Workout'));
      lead.append(el('p', 'muted', `${model().friendlyDay(latest.performed_on, lang)} · ${summary.setCount} ${summary.setCount === 1 ? t('set') : t('sets')} · ${model().formatVolume(summary.volumeKg, lang)}`));
    } else {
      lead.append(el('p', 'muted', t('none')));
    }
    root.append(lead);
    const tiles = document.createElement('div');
    tiles.className = 'wo-tiles';
    tiles.append(tile(t('streak'), String(streak.sessions), Number(streak.sessions) > 0 ? ' is-streak' : ''));
    tiles.append(tile(t('week'), `${week.sessions}`));
    tiles.append(tile(t('volume'), model().formatVolume(week.volumeKg, lang)));
    root.append(tiles);
    const prs = document.createElement('section');
    prs.className = 'card';
    prs.append(el('h2', '', t('records')));
    if (!records.length) prs.append(el('p', 'small muted', t('noRecords')));
    else {
      const list = document.createElement('ul');
      list.className = 'wo-plan-list';
      for (const record of records) {
        const exercise = names.get(record.exerciseId);
        const line = document.createElement('li');
        const strong = document.createElement('strong');
        strong.textContent = exercise ? model().nameOf(exercise, lang) : '';
        const span = document.createElement('span');
        span.textContent = `${model().friendlyDay(record.day, lang)} · ${model().formatPerformance([record.set], lang, 'reps')}`;
        line.append(strong, span);
        list.append(line);
      }
      prs.append(list);
    }
    root.append(prs);
    const link = $('open-workouts');
    if (link) link.textContent = t('open');
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function tile(label, value, extra) {
    const node = document.createElement('div');
    node.className = `metric-tile${extra || ''}`;
    node.append(el('span', '', label), el('strong', '', value));
    return node;
  }

  async function readRows(api, name, columns) {
    let { data, error } = await api.from(name).select(columns);
    if (error && /paused_|schema cache/i.test(`${error.message || ''} ${error.details || ''}`)) {
      const fallback = columns.split(',').filter((column) => !/paused_/.test(column)).join(',');
      ({ data, error } = await api.from(name).select(fallback));
    }
    if (error) throw error;
    return data || [];
  }

  async function load(context) {
    lang = savedLang();
    const api = context.client.schema('family_api');
    try {
      const [exercises, sessions, sessionExercises, sets, absChecks, weighins, programs] = await Promise.all([
        readRows(api, 'workout_exercises', 'id,slug,name_en,name_pt,muscle_group,equipment,is_custom,is_archived'),
        readRows(api, 'workout_sessions', 'id,title,status,performed_on,started_at,ended_at,paused_at,paused_seconds'),
        readRows(api, 'workout_session_exercises', 'id,session_id,exercise_id'),
        readRows(api, 'workout_sets', 'id,session_exercise_id,set_index,weight_kg,reps,is_warmup,is_done,completed_at'),
        readRows(api, 'workout_abs_checks', 'id,checked_on,done'),
        readRows(api, 'health_weighins', 'id,measured_on,weight_kg,created_at'),
        readRows(api, 'workout_programs', 'id,slug,days_per_week,is_active')
      ]);
      showError('');
      render(model().prepareBundle({ exercises, sessions, sessionExercises, sets, absChecks, weighins, programs, routines: [], routineItems: [] }));
    } catch (error) {
      console.error('Workout summary failed.', error);
      showError(t('error'));
    }
  }

  function clear() {
    const root = $('workout-summary');
    if (root) root.replaceChildren();
    showError('');
  }

  function preview(bundle) {
    lang = 'en';
    showError('');
    render(model().prepareBundle(bundle || {}));
  }

  window.FamilyOSWorkoutSummary = { load, clear, preview };
})();
