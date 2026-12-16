/* Workouts tab. Reads and writes family_api only. Personal logs stay out of the repo
 * and are removed from this phone on sign-out. */
(function () {
  'use strict';

  const model = () => window.FamilyOSWorkoutModel;
  const LANG_KEY = 'family-os-plan-lang';
  const UI = {
    title: { en: 'Workouts.', pt: 'Treinos.' },
    lead: { en: 'Tap an exercise, log one set, then rest. The timer and the last session stay on this phone.', pt: 'Toque num exercício, registre uma série e descanse. O timer e a última sessão ficam neste telefone.' },
    train: { en: 'Train', pt: 'Treino' },
    plan: { en: 'Plan', pt: 'Plano' },
    week: { en: 'Week', pt: 'Semana' },
    history: { en: 'History', pt: 'Histórico' },
    progress: { en: 'Progress', pt: 'Progresso' },
    finish: { en: 'Finish', pt: 'Concluir' },
    inProgress: { en: 'In progress', pt: 'Em andamento' },
    rest: { en: 'Rest', pt: 'Descanso' },
    restDone: { en: 'Rest done', pt: 'Descanso feito' },
    skip: { en: 'Skip', pt: 'Pular' },
    addExercise: { en: 'Add exercise', pt: 'Adicionar exercício' },
    addSelected: { en: 'Add selected', pt: 'Adicionar escolhidos' },
    createCustom: { en: 'Create custom exercise', pt: 'Criar exercício' },
    howTo: { en: 'How to do it', pt: 'Como fazer' },
    watch: { en: 'Watch the clip', pt: 'Ver o movimento' },
    logSets: { en: 'Log', pt: 'Registro' },
    thisExercise: { en: 'This exercise', pt: 'Este exercício' },
    noExerciseHistory: { en: 'No finished sets for this exercise yet.', pt: 'Ainda não há séries concluídas deste exercício.' },
    replaceExercise: { en: 'Replace exercise', pt: 'Trocar exercício' },
    moveUp: { en: 'Move up', pt: 'Subir' },
    moveDown: { en: 'Move down', pt: 'Descer' },
    equipmentFilter: { en: 'Equipment', pt: 'Equipamento' },
    recent: { en: 'Recent', pt: 'Recentes' },
    videoLink: { en: 'Video link (https)', pt: 'Link do vídeo (https)' },
    photoLink: { en: 'Photo link (https)', pt: 'Link da foto (https)' },
    restSeconds: { en: 'Rest seconds', pt: 'Descanso em segundos' },
    swipeHint: { en: 'Swipe a set left to remove it.', pt: 'Deslize uma série para a esquerda para remover.' },
    addSet: { en: 'Add set', pt: 'Adicionar série' },
    addFinisher: { en: 'Add today\'s core', pt: 'Adicionar o core de hoje' },
    start: { en: 'Start this workout', pt: 'Começar este treino' },
    startEmpty: { en: 'Start an empty workout', pt: 'Começar um treino vazio' },
    emptyTitle: { en: 'Workout', pt: 'Treino' },
    warmup: { en: 'Warmup', pt: 'Aquecimento' },
    workSet: { en: 'Work', pt: 'Trabalho' },
    dropSet: { en: 'Drop', pt: 'Drop' },
    failureSet: { en: 'Failure', pt: 'Falha' },
    openExercise: { en: 'Open exercise', pt: 'Abrir exercício' },
    restEach: { en: 'Rest between sets', pt: 'Descanso entre séries' },
    restRemembered: { en: 'Saved for this exercise.', pt: 'Salvo neste exercício.' },
    supersetOn: { en: 'Superset with the next exercise', pt: 'Superset com o próximo' },
    supersetOff: { en: 'Remove superset', pt: 'Tirar superset' },
    superset: { en: 'Superset', pt: 'Superset' },
    removeExercise: { en: 'Remove exercise', pt: 'Remover exercício' },
    setsProgress: { en: 'sets', pt: 'séries' },
    summaryTitle: { en: 'Workout complete', pt: 'Treino concluído' },
    summaryVolume: { en: 'Volume', pt: 'Volume' },
    summaryDuration: { en: 'Duration', pt: 'Duração' },
    summarySets: { en: 'Working sets', pt: 'Séries úteis' },
    summaryPrs: { en: 'Personal records', pt: 'Recordes' },
    noPrs: { en: 'No new records this time.', pt: 'Sem recorde novo desta vez.' },
    summaryDone: { en: 'Done', pt: 'Pronto' },
    absOn: { en: 'Abs done today', pt: 'Abdômen feito hoje' },
    absOff: { en: 'Mark abs done', pt: 'Marcar abdômen' },
    notes: { en: 'Notes', pt: 'Notas' },
    cardio: { en: 'Easy cardio done (20 to 30 min)', pt: 'Cardio leve feito (20 a 30 min)' },
    export: { en: 'Export CSV', pt: 'Exportar CSV' },
    synced: { en: 'Synced', pt: 'Sincronizado' },
    saving: { en: 'Saving...', pt: 'Salvando...' },
    offline: { en: 'No signal. Saved on this phone. It will sync when you are back online.', pt: 'Sem sinal. Salvo neste telefone. Sincroniza quando a rede voltar.' },
    phone: { en: 'Saved on this phone', pt: 'Salvo neste telefone' },
    missing: { en: 'Workouts are not in the database yet. Apply supabase/016_workouts.sql in the Supabase SQL editor, then refresh. Your other tabs still work.', pt: 'Os treinos ainda não estão no banco. Aplique supabase/016_workouts.sql no editor SQL do Supabase e atualize. As outras abas continuam funcionando.' },
    loadError: { en: 'Workouts could not be loaded. What is already on this phone is still here.', pt: 'Não foi possível carregar os treinos. O que já está neste telefone continua aqui.' },
    partial: { en: 'Part of workouts could not be loaded. Everything that loaded is shown below.', pt: 'Parte dos treinos não carregou. O que carregou aparece abaixo.' },
    newPr: { en: 'New record.', pt: 'Novo recorde.' },
    checkSet: { en: 'Check the weight, reps, and RPE.', pt: 'Confira a carga, as repetições e o RPE.' },
    nextUp: { en: 'Next up', pt: 'Próximo' },
    ofPlan: { en: 'of 6 planned', pt: 'de 6 previstos' },
    streak: { en: 'Session streak', pt: 'Sequência de treinos' },
    streakNote: { en: 'One rest day does not break it.', pt: 'Um dia de descanso não quebra a sequência.' },
    absWeek: { en: 'Abs days this week', pt: 'Dias de abdômen nesta semana' },
    muscle: { en: 'Volume by muscle', pt: 'Volume por músculo' },
    body: { en: 'Body weight and lifting volume', pt: 'Peso corporal e volume de treino' },
    openHealth: { en: 'Open Physical Progress', pt: 'Abrir Progresso físico' },
    noWeighin: { en: 'No weigh-in in this window yet.', pt: 'Ainda não há pesagem neste período.' },
    changeExercise: { en: 'Change exercise', pt: 'Trocar exercício' },
    est: { en: 'Est. 1RM', pt: '1RM est.' },
    bestSet: { en: 'Best set', pt: 'Melhor série' },
    times: { en: 'Sessions', pt: 'Sessões' },
    bestVolume: { en: 'Best volume', pt: 'Melhor volume' },
    volumeChart: { en: 'Volume', pt: 'Volume' },
    loadChart: { en: 'Estimated 1RM', pt: '1RM estimado' },
    recentPr: { en: 'Recent records', pt: 'Recordes recentes' },
    noChart: { en: 'Log a few working sets to see this chart.', pt: 'Registre algumas séries úteis para ver o gráfico.' },
    noHistory: { en: 'No finished workouts yet.', pt: 'Ainda não há treinos concluídos.' },
    noPlan: { en: 'The training plan will show here after the workouts migration is applied.', pt: 'O plano aparece aqui depois que a migração de treinos for aplicada.' },
    search: { en: 'Search exercises', pt: 'Buscar exercícios' },
    custom: { en: 'New exercise', pt: 'Novo exercício' },
    saveExercise: { en: 'Save exercise', pt: 'Salvar exercício' },
    name: { en: 'Name', pt: 'Nome' },
    otherName: { en: 'Name in the other language', pt: 'Nome no outro idioma' },
    archive: { en: 'Hide', pt: 'Ocultar' },
    all: { en: 'All', pt: 'Todos' },
    deleteSet: { en: 'Remove set', pt: 'Remover série' },
    deleteWorkout: { en: 'Delete workout', pt: 'Apagar treino' },
    confirmDelete: { en: 'Delete', pt: 'Apagar' },
    cancel: { en: 'Cancel', pt: 'Cancelar' },
    discard: { en: 'Discard workout', pt: 'Descartar treino' },
    newRoutine: { en: 'New routine', pt: 'Nova rotina' },
    saveRoutine: { en: 'Save routine', pt: 'Salvar rotina' },
    routineNeeds: { en: 'Add a name and at least one exercise.', pt: 'Coloque um nome e pelo menos um exercício.' },
    yourRoutines: { en: 'Your routines', pt: 'Suas rotinas' },
    coreToday: { en: 'Core today', pt: 'Core de hoje' },
    back: { en: 'Back', pt: 'Voltar' },
    reps: { en: 'Reps', pt: 'Reps' },
    sec: { en: 'Sec', pt: 'Seg' },
    rpe: { en: 'RPE', pt: 'RPE' },
    added: { en: 'Added', pt: 'Carga' },
    library: { en: 'Exercise library', pt: 'Biblioteca' },
    refresh: { en: 'Refresh', pt: 'Atualizar' },
    weekVolume: { en: 'Lifting volume', pt: 'Volume de treino' },
    latestWeight: { en: 'Latest weigh-in', pt: 'Última pesagem' },
    doneSets: { en: 'sets done', pt: 'séries feitas' },
    exercises: { en: 'exercises', pt: 'exercícios' },
    markDone: { en: 'Mark set done', pt: 'Marcar série feita' },
    markUndone: { en: 'Mark set not done', pt: 'Desmarcar série' },
    syncFail: { en: 'A change is still waiting on this phone.', pt: 'Uma alteração ainda está esperando neste telefone.' },
    emptySession: { en: 'Add an exercise to start logging.', pt: 'Adicione um exercício para começar.' },
    resume: { en: 'Resume', pt: 'Continuar' },
    otherDays: { en: 'The rest of the split', pt: 'O resto da divisão' },
    optionalCardio: { en: 'After lifting', pt: 'Depois dos pesos' },
    prBadge: { en: 'PR', pt: 'PR' },
    poseStart: { en: 'Start', pt: 'Início' },
    poseEnd: { en: 'End', pt: 'Fim' },
    poseBoth: { en: 'Both', pt: 'As duas' },
    formSteps: { en: 'Form steps', pt: 'Passos' },
    thisWeek: { en: 'This week', pt: 'Esta semana' },
    eightWeeks: { en: 'Last 8 weeks', pt: 'Últimas 8 semanas' }
  };

  let client = null;
  let bundle = null;
  let outbox = [];
  let lang = 'en';
  let viewName = 'train';
  let historyId = null;
  let progressId = null;
  let focusEntryId = null;
  let summaryId = null;
  let picker = null;
  let pickerQuery = '';
  let pickerMuscle = '';
  let pickerEquipment = '';
  let pickerPicks = [];
  let showCustom = false;
  let detailTab = 'log';
  let catalog = null;
  let composer = null;
  let pendingDelete = null;
  let rest = null;
  let wired = false;
  let token = 0;
  let missing = false;
  let syncLabel = '';
  let flushTimer = null;
  let tickTimer = null;
  let flushing = null;
  let audioCtx = null;
  let prFlash = '';
  let columnSupport = { setKind: true, defaultRest: true, superset: true, library: true };

  function $(id) { return document.getElementById(id); }
  function text(value) { return String(value == null ? '' : value); }
  function t(key) {
    const row = UI[key];
    if (!row) return key;
    return row[lang] || row.en;
  }
  function el(tag, className, content) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (content !== undefined) node.textContent = text(content);
    return node;
  }
  function savedLang() {
    try {
      const value = localStorage.getItem(LANG_KEY);
      return value === 'pt' ? 'pt' : 'en';
    } catch (error) {
      return 'en';
    }
  }
  function readJson(key) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (error) {
      return null;
    }
  }
  function newId() {
    if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
    const bytes = globalThis.crypto.getRandomValues(new Uint8Array(16));
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('');
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  }
  function nowIso() { return new Date().toISOString(); }
  function today() { return model().denverDate(new Date()); }
  function upsertOp(table, row) {
    return { kind: 'upsert', table, rowId: row.id, row, at: nowIso() };
  }
  function setSync(message) {
    syncLabel = message || '';
    const node = $('workout-sync');
    if (node) node.textContent = prFlash || syncLabel;
  }
  function showError(message) {
    const node = $('workout-error');
    if (!node) return;
    if (!message) {
      node.classList.add('is-hidden');
      node.textContent = '';
      return;
    }
    node.textContent = message;
    node.classList.remove('is-hidden');
  }
  function active() {
    return model().activeSessions(bundle?.sessions || [])[0] || null;
  }
  function weightField(kg) {
    if (kg == null) return '';
    return model().formatNumber(model().displayWeight(kg, lang));
  }
  function escapeXml(value) {
    return text(value).replace(/[<>&'"]/g, (char) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' }[char]));
  }

  function persist() {
    try {
      localStorage.setItem(model().STORAGE_OUTBOX, JSON.stringify(outbox));
      localStorage.setItem(model().STORAGE_MIRROR, JSON.stringify({
        version: 1,
        savedAt: nowIso(),
        bundle,
        ui: {
          view: viewName,
          historyId,
          progressId,
          focusEntryId,
          summaryId,
          rest: rest ? { deadline: rest.deadline, total: rest.total, label: rest.label, fired: Boolean(rest.fired) } : null
        }
      }));
    } catch (error) {
      setSync(t('phone'));
    }
  }

  function restoreLocal() {
    const stored = readJson(model().STORAGE_OUTBOX);
    outbox = Array.isArray(stored) ? stored : [];
    const mirror = readJson(model().STORAGE_MIRROR);
    if (mirror?.bundle) {
      bundle = model().prepareBundle(mirror.bundle);
      viewName = mirror.ui?.view || 'train';
      historyId = mirror.ui?.historyId || null;
      progressId = mirror.ui?.progressId || null;
      focusEntryId = mirror.ui?.focusEntryId || null;
      summaryId = mirror.ui?.summaryId || null;
      const savedRest = mirror.ui?.rest;
      if (savedRest?.deadline && savedRest.deadline > Date.now() - 4000) {
        rest = {
          deadline: savedRest.deadline,
          total: savedRest.total || 0,
          label: savedRest.label || '',
          fired: savedRest.deadline <= Date.now() ? true : Boolean(savedRest.fired)
        };
      }
    } else {
      bundle = model().emptyBundle();
    }
  }

  function scheduleFlush() {
    clearTimeout(flushTimer);
    flushTimer = setTimeout(() => { flush(); }, 450);
  }

  function isNetwork(error) {
    const message = String(error?.message || error || '');
    return !navigator.onLine || /failed to fetch|network|offline|load failed|timeout/i.test(message);
  }

  function stripNewColumns(row) {
    if (columnSupport.setKind === false) delete row.set_kind;
    if (columnSupport.defaultRest === false) delete row.default_rest_seconds;
    if (columnSupport.superset === false) delete row.superset_group;
    if (columnSupport.library === false) {
      delete row.instructions_en;
      delete row.instructions_pt;
      delete row.video_url;
      delete row.image_url;
    }
    delete row.demo_images;
    delete row.credit;
    delete row.from_catalog;
    delete row.no_local_photo;
  }

  function noteUnknownColumn(error) {
    const message = String(error?.message || error?.details || '');
    if (/set_kind/i.test(message)) columnSupport.setKind = false;
    if (/default_rest_seconds/i.test(message)) columnSupport.defaultRest = false;
    if (/superset_group/i.test(message)) columnSupport.superset = false;
    if (/instructions_en|instructions_pt|video_url|image_url/i.test(message)) columnSupport.library = false;
  }

  async function pushOp(api, op) {
    if (op.kind === 'delete') {
      const { error } = await api.from(op.table).delete().eq('id', op.rowId);
      return error;
    }
    const row = { ...op.row };
    delete row.created_at;
    stripNewColumns(row);
    let { error } = await api.from(op.table).upsert(row, { onConflict: 'id' });
    if (error && model().isUnknownColumn(error)) {
      noteUnknownColumn(error);
    delete row.set_kind;
    delete row.default_rest_seconds;
    delete row.superset_group;
    delete row.instructions_en;
    delete row.instructions_pt;
    delete row.video_url;
    delete row.image_url;
    delete row.demo_images;
    delete row.credit;
    delete row.from_catalog;
    delete row.no_local_photo;
      const retry = await api.from(op.table).upsert(row, { onConflict: 'id' });
      error = retry.error;
    }
    return error;
  }

  async function flush() {
    if (flushing) return flushing;
    if (!client || !outbox.length) {
      if (!outbox.length && !missing) setSync(t('synced'));
      return;
    }
    if (navigator.onLine === false) {
      setSync(t('offline'));
      return;
    }
    const run = (async () => {
      setSync(t('saving'));
      const api = client.schema('family_api');
      const pending = model().sortOpsForFlush(outbox);
      const failed = [];
      let blocked = false;
      for (const op of pending) {
        if (blocked) {
          failed.push(op);
          continue;
        }
        let error = null;
        try {
          error = await pushOp(api, op);
        } catch (caught) {
          error = caught;
        }
        if (!error) continue;
        failed.push(op);
        blocked = true;
        console.error('Workout sync did not finish.', op.table, error);
        if (model().isMissingRelation(error)) {
          missing = true;
          showError(t('missing'));
        } else if (isNetwork(error)) setSync(t('offline'));
        else setSync(t('syncFail'));
      }
      const keyOf = (op) => `${op.kind}:${op.table}:${op.rowId}:${op.at}`;
      const failedKeys = new Set(failed.map(keyOf));
      const successKeys = new Set(pending.filter((op) => !failedKeys.has(keyOf(op))).map(keyOf));
      outbox = outbox.filter((op) => !successKeys.has(keyOf(op)));
      persist();
      if (!failed.length) setSync(t('synced'));
    })();
    flushing = run;
    try { await run; } finally { flushing = null; }
  }

  function mutate(ops, { paintNow = true } = {}) {
    bundle = model().applyOps(bundle, ops);
    outbox = model().queueOps(outbox, ops);
    persist();
    setSync(navigator.onLine === false ? t('offline') : t('saving'));
    scheduleFlush();
    if (paintNow) paint();
  }

  function commitSet(id, patch, element) {
    const set = (bundle.sets || []).find((row) => row.id === id);
    if (!set) return;
    const parsed = model().parseSetDraft({
      weight: patch.weight != null ? patch.weight : weightField(set.weight_kg),
      reps: patch.reps != null ? patch.reps : (set.reps == null ? '' : String(set.reps)),
      rpe: patch.rpe != null ? patch.rpe : (set.rpe == null ? '' : String(set.rpe))
    }, lang);
    if (parsed.errors.length) {
      if (element) setSync(t('checkSet'));
      return;
    }
    const next = { ...set, weight_kg: parsed.weight_kg, reps: parsed.reps, rpe: parsed.rpe };
    mutate([upsertOp('workout_sets', next)], { paintNow: false });
    if (!element) return;
    if (patch.weight != null) element.value = weightField(next.weight_kg);
    if (patch.reps != null) element.value = next.reps == null ? '' : String(next.reps);
    if (patch.rpe != null) element.value = next.rpe == null ? '' : String(next.rpe);
  }

  function captureActiveField() {
    const node = document.activeElement;
    if (!node?.dataset?.field) return;
    const field = node.dataset.field;
    if (field === 'weight' || field === 'reps' || field === 'rpe') commitSet(node.dataset.id, { [field]: node.value });
    if (field === 'session-note') commitNote('workout_sessions', node.dataset.id, node.value);
    if (field === 'entry-note') commitNote('workout_session_exercises', node.dataset.id, node.value);
  }

  function commitNote(table, id, value) {
    const key = table === 'workout_sessions' ? 'sessions' : 'sessionExercises';
    const row = (bundle[key] || []).find((item) => item.id === id);
    if (!row) return;
    const notes = String(value || '').slice(0, 2000);
    if ((row.notes || '') === notes) return;
    const next = { ...row, notes };
    if (table === 'workout_sessions') next.updated_at = nowIso();
    mutate([upsertOp(table, next)], { paintNow: false });
  }

  function ensureTicks() {
    if (tickTimer) return;
    tickTimer = setInterval(() => {
      const session = active();
      const clock = $('workout-elapsed');
      if (clock && session) clock.textContent = model().formatDuration(model().durationSeconds(session.started_at, null, new Date()));
      paintRest();
    }, 250);
  }

  function stopTimers() {
    clearInterval(tickTimer);
    clearTimeout(flushTimer);
    tickTimer = null;
    flushTimer = null;
  }

  function primeAudio() {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === 'suspended') audioCtx.resume();
  }

  function beep() {
    primeAudio();
    if (navigator.vibrate) navigator.vibrate([200, 90, 200]);
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.18, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.48);
  }

  function paintRest() {
    const box = $('workout-rest');
    if (!box) return;
    if (!rest) {
      box.classList.add('is-hidden');
      return;
    }
    box.classList.remove('is-hidden');
    const remain = model().restRemainingSeconds(rest.deadline, Date.now());
    const clock = $('workout-rest-clock');
    const label = $('workout-rest-label');
    if (remain <= 0) {
      if (clock) clock.textContent = '0:00';
      if (label) label.textContent = t('restDone');
      if (!rest.fired) {
        rest.fired = true;
        beep();
      }
    } else {
      if (clock) clock.textContent = model().formatRest(remain);
      if (label) label.textContent = rest.label ? `${t('rest')} · ${rest.label}` : t('rest');
    }
  }

  function shiftRest(delta) {
    if (!rest) return;
    rest.deadline = Math.max(Date.now(), rest.deadline + delta * 1000);
    rest.fired = false;
    persist();
    paintRest();
  }

  function armRest(entry) {
    const seconds = Number(entry?.rest_seconds) || 0;
    if (!seconds) return;
    const exercise = model().exerciseMap(bundle).get(entry.exercise_id);
    rest = {
      deadline: Date.now() + seconds * 1000,
      total: seconds,
      label: model().nameOf(exercise, lang),
      fired: false
    };
    primeAudio();
    persist();
    paintRest();
  }

  function chartSvg(points, read, format, aria) {
    const usable = points.filter((point) => read(point) != null);
    if (usable.length < 1) return el('p', 'small muted', t('noChart'));
    const width = 700;
    const height = 220;
    const left = 86;
    const right = 16;
    const top = 16;
    const bottom = 32;
    const values = usable.map(read);
    let min = Math.min(...values);
    let max = Math.max(...values);
    if (min === max) {
      min -= 1;
      max += 1;
    }
    const pad = (max - min) * 0.12;
    min -= pad;
    max += pad;
    const x = (index) => left + (usable.length === 1 ? (width - left - right) / 2 : (index / (usable.length - 1)) * (width - left - right));
    const y = (value) => top + ((max - value) / (max - min || 1)) * (height - top - bottom);
    let grid = '';
    for (let step = 0; step <= 3; step += 1) {
      const value = min + ((max - min) * step / 3);
      const yy = y(value);
      grid += `<line x1="${left}" x2="${width - right}" y1="${yy.toFixed(1)}" y2="${yy.toFixed(1)}" stroke="#e4eae1" stroke-width="1" />`;
      grid += `<text x="${left - 8}" y="${(yy + 4).toFixed(1)}" text-anchor="end">${escapeXml(format(value))}</text>`;
    }
    const coords = usable.map((point, index) => `${x(index).toFixed(1)},${y(read(point)).toFixed(1)}`);
    const line = usable.length > 1 ? `<polyline class="chart-line" points="${coords.join(' ')}" />` : '';
    const markers = usable.map((point, index) => {
      const tip = `${model().friendlyDay(point.day, lang)}: ${format(read(point))}`;
      return `<circle class="chart-point" cx="${x(index).toFixed(1)}" cy="${y(read(point)).toFixed(1)}" r="5"><title>${escapeXml(tip)}</title></circle>`;
    }).join('');
    const first = model().friendlyDay(usable[0].day, lang);
    const last = model().friendlyDay(usable[usable.length - 1].day, lang);
    const wrap = el('div', 'history-chart wo-chart');
    wrap.innerHTML = `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeXml(aria)}">${grid}${line}${markers}<text x="${left}" y="${height - 8}">${escapeXml(first)}</text><text x="${width - right}" y="${height - 8}" text-anchor="end">${escapeXml(last)}</text></svg>`;
    return wrap;
  }

  function weekDots() {
    const row = el('div', 'wo-dots');
    row.setAttribute('aria-label', t('thisWeek'));
    for (const dot of model().weekDots(bundle.sessions, today())) {
      const cell = el('div', `wo-dot${dot.hit ? ' is-hit' : ''}${dot.active ? ' is-active' : ''}${dot.isToday ? ' is-today' : ''}`);
      const mark = new Date(`${dot.day}T18:00:00Z`);
      cell.append(
        el('span', '', new Intl.DateTimeFormat(lang === 'pt' ? 'pt-BR' : 'en-US', { weekday: 'narrow', timeZone: 'UTC' }).format(mark)),
        el('strong', '', dot.day.slice(8))
      );
      row.append(cell);
    }
    return row;
  }

  function focusedEntry(session) {
    if (!focusEntryId || !session) return null;
    const entry = (bundle.sessionExercises || []).find((row) => row.id === focusEntryId && row.session_id === session.id);
    if (!entry) return null;
    return entry;
  }

  function exerciseList(session, live) {
    const entries = model().sessionExercisesFor(bundle, session.id);
    const wrap = el('div', 'wo-blocks');
    if (live) wrap.append(actionButton('button primary wo-go', t('addExercise'), 'open-picker', { mode: 'add' }));
    if (!entries.length) wrap.append(el('p', 'small muted', t('emptySession')));
    entries.forEach((entry, index) => {
      const next = entries[index + 1];
      const grouped = entry.superset_group != null && next && next.superset_group === entry.superset_group;
      wrap.append(exerciseRow(session, entry, grouped, live, index > 0, index < entries.length - 1));
    });
    return wrap;
  }

  function exerciseRow(session, entry, grouped, live, canUp, canDown) {
    const exercise = model().exerciseMap(bundle).get(entry.exercise_id);
    const sets = model().setsFor(bundle, entry.id);
    const done = sets.filter((set) => set.is_done).length;
    const row = el('div', `wo-ex${grouped || entry.superset_group != null ? ' is-super' : ''}`);
    const button = actionButton('wo-open', '', 'open-exercise', { id: entry.id });
    button.setAttribute('aria-label', `${t('openExercise')}: ${exercise ? model().nameOf(exercise, lang) : t('name')}`);
    if (exercise) button.append(photoBlock(exercise, 'thumb'));
    const copy = el('div', 'wo-open-copy');
    copy.append(el('strong', '', exercise ? model().nameOf(exercise, lang) : t('name')));
    const muscle = exercise ? `${model().muscleLabel(exercise.muscle_group, lang)} · ${model().equipmentLabel(exercise.equipment, lang)}` : '';
    copy.append(el('span', '', muscle));
    const last = model().lastSessionSets(bundle, entry.exercise_id, session.id);
    copy.append(el('em', '', model().previousLine(last, lang, entry.count_unit)));
    button.append(copy);
    const count = el('b', 'wo-count', `${done}/${sets.length || 0}`);
    count.setAttribute('aria-label', `${done}/${sets.length || 0} ${t('setsProgress')}`);
    button.append(count);
    row.append(button);
    if (live) {
      const moves = el('div', 'wo-moves');
      if (canUp) moves.append(actionButton('wo-step', '↑', 'move-exercise', { id: entry.id, dir: '-1' }));
      if (canDown) moves.append(actionButton('wo-step', '↓', 'move-exercise', { id: entry.id, dir: '1' }));
      if (moves.childElementCount) row.append(moves);
    }
    if (entry.superset_group != null) row.append(el('p', 'wo-super-label', t('superset')));
    return row;
  }

  function exerciseDetail(session, entry, live) {
    const exercise = model().exerciseMap(bundle).get(entry.exercise_id);
    const sets = model().setsFor(bundle, entry.id);
    const previousSets = model().lastSessionSets(bundle, entry.exercise_id, session.id);
    const prs = model().prSetIds(bundle);
    const routine = (bundle.routines || []).find((row) => row.id === session.routine_id);
    const planned = routine ? model().itemsFor(bundle, routine.id).find((item) => item.exercise_id === entry.exercise_id) : null;
    const suggestion = model().suggestNext({
      lastSets: model().lastWorkingSets(bundle, entry.exercise_id, session.id),
      repMin: planned?.rep_min ?? (entry.count_unit === 'seconds' ? 30 : 8),
      repMax: planned?.rep_max ?? (entry.count_unit === 'seconds' ? 45 : 12),
      equipment: exercise?.equipment || 'other',
      lang
    });
    const card = el('article', 'card wo-card wo-detail');
    card.append(actionButton('text-button', t('back'), 'exercise-back'));
    if (exercise) card.append(photoBlock(exercise, 'hero'));
    if (exercise?.video_url) {
      const clip = el('details', 'wo-how');
      clip.append(el('summary', '', t('watch')));
      const video = document.createElement('video');
      video.className = 'wo-clip';
      video.controls = true;
      video.playsInline = true;
      video.preload = 'none';
      video.src = exercise.video_url;
      clip.append(video);
      card.append(clip);
    }
    if (exercise?.credit) card.append(el('p', 'wo-credit', exercise.credit));
    const head = el('div', 'wo-card-head');
    const titles = el('div', 'wo-card-titles');
    titles.append(el('p', 'eyebrow', exercise ? model().muscleLabel(exercise.muscle_group, lang) : ''));
    titles.append(el('h3', '', exercise ? model().nameOf(exercise, lang) : t('name')));
    head.append(titles);
    card.append(head);
    const switcher = el('div', 'wo-tabs');
    for (const [key, label] of [['log', t('logSets')], ['history', t('thisExercise')]]) {
      const tab = actionButton(`wo-chip${detailTab === key ? ' is-on' : ''}`, label, 'detail-tab', { tab: key });
      tab.setAttribute('aria-pressed', detailTab === key ? 'true' : 'false');
      switcher.append(tab);
    }
    card.append(switcher);
    if (detailTab === 'history') {
      card.append(exerciseHistory(exercise, session.id));
      return card;
    }
    if (exercise?.instructions_en) {
      const how = el('details', 'wo-how');
      const summary = el('summary', '', t('howTo'));
      how.append(summary, el('p', '', exercise.instructions_en));
      card.append(how);
    }
    const cue = model().textOf(entry, lang, 'cue_en', 'cue_pt');
    if (cue) card.append(el('p', 'small muted', cue));
    card.append(restEditor(entry));
    card.append(el('p', 'small muted', t('restRemembered')));
    if (live) card.append(el('p', 'wo-coach', model().suggestionLine(suggestion, lang, entry.count_unit)));
    sets.forEach((set, index) => {
      card.append(setRow(set, entry, exercise, index, prs.has(set.id), previousSets[index] || null));
    });
    if (!sets.length) card.append(el('p', 'small muted', t('emptySession')));
    if (live) {
      card.append(el('p', 'wo-credit', t('swipeHint')));
      card.append(actionButton('button secondary wo-add', t('addSet'), 'add-set', { id: entry.id }));
      card.append(actionButton('button secondary wo-go', t('replaceExercise'), 'open-picker', { mode: 'replace', entry: entry.id }));
    }
    const note = el('textarea', 'wo-note');
    note.rows = 2;
    note.placeholder = t('notes');
    note.value = entry.notes || '';
    note.dataset.field = 'entry-note';
    note.dataset.id = entry.id;
    card.append(note);
    const entries = model().sessionExercisesFor(bundle, session.id);
    const index = entries.findIndex((row) => row.id === entry.id);
    const next = entries[index + 1];
    if (live && next) {
      const paired = entry.superset_group != null && entry.superset_group === next.superset_group;
      card.append(actionButton('button secondary wo-go', paired ? t('supersetOff') : t('supersetOn'), 'superset', { id: entry.id }));
    }
    if (live) card.append(actionButton('text-button wo-danger', t('removeExercise'), 'remove-exercise', { id: entry.id }));
    return card;
  }

  function exerciseHistory(exercise, currentSessionId) {
    const wrap = el('div', 'wo-stack');
    if (!exercise) return wrap;
    const best = model().exerciseBests(bundle, exercise.id);
    wrap.append(chartSvg(best.series, (point) => point.e1rmKg, (value) => model().formatWeight(value, lang), t('loadChart')));
    const sessions = model().historySessions(bundle.sessions);
    let shown = 0;
    for (const session of sessions) {
      if (session.id === currentSessionId) continue;
      const entries = model().sessionExercisesFor(bundle, session.id).filter((row) => row.exercise_id === exercise.id);
      for (const entry of entries) {
        const sets = model().setsFor(bundle, entry.id).filter((set) => set.is_done);
        if (!sets.length) continue;
        const block = el('div', 'wo-past');
        block.append(el('strong', '', model().friendlyDay(session.performed_on, lang)));
        block.append(el('p', '', model().formatPerformance(sets, lang, entry.count_unit)));
        wrap.append(block);
        shown += 1;
      }
      if (shown >= 8) break;
    }
    if (!shown) wrap.append(el('p', 'small muted', t('noExerciseHistory')));
    return wrap;
  }

  function restEditor(entry) {
    const row = el('div', 'wo-rest-edit');
    row.append(actionButton('wo-step', '-15', 'rest-edit', { id: entry.id, dir: '-15' }));
    const label = el('div', 'wo-rest-edit-label');
    label.append(el('span', '', t('restEach')));
    label.append(el('strong', '', model().formatRest(entry.rest_seconds || 0)));
    row.append(label);
    row.append(actionButton('wo-step', '+15', 'rest-edit', { id: entry.id, dir: '15' }));
    return row;
  }

  function paintSummary(session) {
    const root = el('div', 'wo-stack');
    const summary = model().sessionSummary(bundle, session, new Date());
    const card = el('section', 'card wo-summary');
    card.append(el('p', 'eyebrow', t('summaryTitle').toUpperCase()));
    card.append(el('h2', '', session.title || t('emptyTitle')));
    card.append(el('p', 'small muted', model().friendlyDay(session.performed_on, lang)));
    const tiles = el('div', 'wo-tiles');
    tiles.append(tile(t('summaryDuration'), model().formatDuration(summary.duration)));
    tiles.append(tile(t('summaryVolume'), model().formatVolume(summary.volumeKg, lang)));
    tiles.append(tile(t('summarySets'), String(summary.setCount)));
    tiles.append(tile(t('exercises'), String(summary.exerciseCount)));
    card.append(tiles);
    card.append(el('h3', '', t('summaryPrs')));
    const records = model().sessionPrs(bundle, session.id);
    if (!records.length) card.append(el('p', 'small muted', t('noPrs')));
    else {
      const list = el('ul', 'wo-plan-list');
      for (const record of records) {
        const exercise = model().exerciseMap(bundle).get(record.exerciseId);
        list.append(planLine(exercise, model().formatPerformance([record.set], lang, 'reps')));
      }
      card.append(list);
    }
    card.append(actionButton('button primary wo-go', t('summaryDone'), 'close-summary'));
    root.append(card);
    return root;
  }

  function photoBlock(exercise, mode) {
    const visual = model().exerciseImage(exercise);
    const lazy = mode !== 'hero';
    if (mode !== 'hero') {
      const box = el('span', 'wo-thumb');
      box.append(exerciseImg(visual.primary, visual.fallback, visual.alt, lazy));
      return box;
    }
    const eos = Boolean(visual.alt);
    const steps = visual.steps && visual.steps.length > 1 ? visual.steps : null;
    if (!eos) {
      if (!steps) {
        const box = el('div', 'wo-photo');
        box.append(exerciseImg(visual.primary, visual.fallback, visual.alt, false));
        return box;
      }
      return stepPlayer(visual, visual.steps);
    }
    const wrap = el('div', 'wo-photo-wrap');
    const main = el('div', 'wo-photo wo-main');
    main.append(exerciseImg(visual.primary, visual.fallback, visual.alt, false));
    wrap.append(main);
    if (steps) {
      const player = stepPlayer(visual, steps);
      player.classList.add('is-hidden');
      player.dataset.formSteps = '1';
      wrap.append(player);
      const form = actionButton('wo-pose wo-form', t('formSteps'), 'form-steps');
      form.setAttribute('aria-pressed', 'false');
      wrap.append(form);
    }
    return wrap;
  }

  function stepPlayer(visual, steps) {
    const wrap = el('div', 'wo-photo-wrap wo-steps-wrap');
    const photo = el('div', 'wo-photo wo-steps is-playing');
    photo.append(
      exerciseImg(steps[0], visual.fallback, lang === 'pt' ? 'Posição inicial' : 'Start position', false),
      exerciseImg(steps[1], visual.fallback, lang === 'pt' ? 'Posição final' : 'End position', false)
    );
    const controls = el('div', 'wo-photo-controls');
    for (const [frame, label] of [['0', t('poseStart')], ['1', t('poseEnd')], ['both', t('poseBoth')]]) {
      const button = actionButton('wo-pose', label, 'pose', { frame });
      button.setAttribute('aria-pressed', frame === 'both' ? 'true' : 'false');
      controls.append(button);
    }
    wrap.append(photo, controls);
    return wrap;
  }

  function exerciseImg(src, fallback, alt, lazy) {
    const img = document.createElement('img');
    img.alt = alt || '';
    img.decoding = 'async';
    if (lazy) img.loading = 'lazy';
    img.src = src;
    img.addEventListener('error', () => {
      if (img.dataset.fallback === '1') return;
      img.dataset.fallback = '1';
      img.src = fallback;
    });
    return img;
  }

  function planLine(exercise, detail) {
    const line = el('li');
    if (exercise) line.append(photoBlock(exercise, 'thumb'));
    const copy = el('div', 'wo-plan-copy');
    copy.append(el('strong', '', exercise ? model().nameOf(exercise, lang) : ''));
    if (detail) copy.append(el('span', '', detail));
    line.append(copy);
    return line;
  }

  function actionButton(className, label, act, data) {
    const node = el('button', className, label);
    node.type = 'button';
    node.dataset.act = act;
    if (data) {
      for (const [key, value] of Object.entries(data)) node.dataset[key] = value;
    }
    return node;
  }

  function setRow(set, entry, exercise, index, isPr, previous) {
    const kind = model().setKindOf(set);
    const row = el('div', `wo-set${set.is_done ? ' is-done' : ''}${kind === 'warmup' ? ' is-warm' : ''}${kind === 'drop' ? ' is-drop' : ''}${kind === 'failure' ? ' is-fail' : ''}`);
    row.dataset.setId = set.id;
    const done = actionButton('wo-done', set.is_done ? '✓' : String(index + 1), 'set-done', { id: set.id });
    done.setAttribute('aria-pressed', set.is_done ? 'true' : 'false');
    done.setAttribute('aria-label', set.is_done ? t('markUndone') : t('markDone'));
    const unit = lang === 'en' ? 'lb' : 'kg';
    const weightLabel = exercise?.equipment === 'bodyweight' ? t('added') : unit;
    const weight = el('input');
    weight.inputMode = 'decimal';
    weight.enterKeyHint = 'done';
    weight.autocomplete = 'off';
    weight.value = weightField(set.weight_kg);
    weight.dataset.field = 'weight';
    weight.dataset.id = set.id;
    weight.setAttribute('aria-label', weightLabel);
    const reps = el('input');
    reps.inputMode = 'numeric';
    reps.enterKeyHint = 'done';
    reps.autocomplete = 'off';
    reps.value = set.reps == null ? '' : String(set.reps);
    reps.dataset.field = 'reps';
    reps.dataset.id = set.id;
    reps.setAttribute('aria-label', entry.count_unit === 'seconds' ? t('sec') : t('reps'));
    const grid = el('div', 'wo-set-grid');
    grid.append(
      done,
      spin(weightLabel, weight, 'weight-step', set.id, exercise?.equipment || 'other'),
      spin(entry.count_unit === 'seconds' ? t('sec') : t('reps'), reps, 'reps-step', set.id)
    );
    row.append(grid);
    row.append(el('p', 'wo-prev', model().previousSetLine(previous, lang, entry.count_unit)));
    const meta = el('div', 'wo-set-meta');
    const kinds = el('div', 'wo-kinds');
    for (const [key, label] of [['normal', t('workSet')], ['warmup', t('warmup')], ['drop', t('dropSet')], ['failure', t('failureSet')]]) {
      const chip = actionButton(`wo-chip wo-kind${kind === key ? ' is-on' : ''}`, label, 'set-kind', { id: set.id, kind: key });
      chip.setAttribute('aria-pressed', kind === key ? 'true' : 'false');
      kinds.append(chip);
    }
    const rpe = el('input', 'wo-rpe');
    rpe.inputMode = 'decimal';
    rpe.placeholder = t('rpe');
    rpe.autocomplete = 'off';
    rpe.value = set.rpe == null ? '' : String(set.rpe);
    rpe.dataset.field = 'rpe';
    rpe.dataset.id = set.id;
    rpe.setAttribute('aria-label', t('rpe'));
    meta.append(rpe, kinds, actionButton('text-button wo-remove', t('deleteSet'), 'set-drop', { id: set.id }));
    if (isPr) meta.append(el('span', 'wo-pr', t('prBadge')));
    row.append(meta);
    return row;
  }

  function spin(label, input, act, id) {
    const wrap = el('div', 'wo-spin');
    wrap.append(el('span', '', label));
    const controls = el('div', 'wo-spin-controls');
    controls.append(
      actionButton('wo-step', '-', act, { id, dir: '-1' }),
      input,
      actionButton('wo-step', '+', act, { id, dir: '1' })
    );
    wrap.append(controls);
    return wrap;
  }

  function paintTrain() {
    if (summaryId) {
      const finished = (bundle.sessions || []).find((row) => row.id === summaryId);
      if (finished) return paintSummary(finished);
      summaryId = null;
    }
    const root = el('div', 'wo-stack');
    const session = active();
    if (!session) {
      root.append(weekDots());
      root.append(absCard(null));
      const next = model().nextPlanRoutine(bundle);
      if (next) root.append(planCard(next, true));
      else root.append(el('p', 'small muted', t('noPlan')));
      root.append(actionButton('button secondary wo-go', t('startEmpty'), 'start-empty'));
      const customs = model().customRoutines(bundle);
      if (customs.length) {
        root.append(el('h2', 'wo-section', t('yourRoutines')));
        for (const routine of customs) root.append(routineStart(routine));
      }
      return root;
    }
    const open = focusedEntry(session);
    if (open) {
      root.append(exerciseDetail(session, open, true));
      return root;
    }
    const day = today();
    const check = (bundle.absChecks || []).find((row) => row.checked_on === day);
    root.append(actionButton(`wo-abs-button${check?.done ? ' is-on' : ''}`, check?.done ? t('absOn') : t('absOff'), 'abs'));
    root.append(exerciseList(session, true));
    if (model().finisherForDate(bundle, today())) root.append(actionButton('button secondary wo-go', t('addFinisher'), 'add-finisher'));
    root.append(checkRow(t('cardio'), session.did_cardio, 'cardio', session.id));
    const note = el('textarea', 'wo-note');
    note.rows = 2;
    note.placeholder = t('notes');
    note.value = session.notes || '';
    note.dataset.field = 'session-note';
    note.dataset.id = session.id;
    root.append(note);
    root.append(weekDots());
    root.append(actionButton('text-button wo-danger', t('discard'), 'ask-delete', { id: session.id, kind: 'session' }));
    if (pendingDelete?.id === session.id) root.append(confirmRow(session.id, 'session'));
    return root;
  }

  function absCard(session) {
    const card = el('section', 'card wo-abs');
    const day = today();
    const check = (bundle.absChecks || []).find((row) => row.checked_on === day);
    const on = Boolean(check?.done);
    card.append(actionButton(`wo-abs-button${on ? ' is-on' : ''}`, on ? t('absOn') : t('absOff'), 'abs'));
    const finisher = model().finisherForDate(bundle, day);
    if (finisher) {
      card.append(el('p', 'eyebrow', t('coreToday')));
      card.append(el('h3', '', model().nameOf(finisher, lang)));
      card.append(el('p', 'small muted', model().textOf(finisher, lang, 'notes_en', 'notes_pt')));
      const list = el('ul', 'wo-plan-list');
      for (const item of model().itemsFor(bundle, finisher.id)) {
        const exercise = model().exerciseMap(bundle).get(item.exercise_id);
        list.append(planLine(exercise, model().formatPrescription(item, lang)));
      }
      card.append(list);
      if (session) card.append(actionButton('button secondary wo-go', t('addFinisher'), 'add-finisher'));
    }
    return card;
  }

  function checkRow(label, on, act, id) {
    const button = actionButton(`wo-check${on ? ' is-on' : ''}`, label, act, id ? { id } : null);
    button.setAttribute('aria-pressed', on ? 'true' : 'false');
    return button;
  }

  function planCard(routine, featured) {
    const card = el('article', `card wo-day${featured ? ' is-next' : ''}`);
    if (featured) card.append(el('p', 'eyebrow', t('nextUp')));
    card.append(el('h2', '', model().nameOf(routine, lang)));
    const notes = model().textOf(routine, lang, 'notes_en', 'notes_pt');
    if (notes) card.append(el('p', 'muted wo-copy', notes));
    const list = el('ol', 'wo-plan-list');
    for (const item of model().itemsFor(bundle, routine.id)) {
      const exercise = model().exerciseMap(bundle).get(item.exercise_id);
      const detail = model().formatPrescription(item, lang);
      const cue = model().textOf(item, lang, 'cue_en', 'cue_pt');
      list.append(planLine(exercise, cue ? `${detail}. ${cue}` : detail));
    }
    card.append(list);
    card.append(actionButton('button primary wo-go', t('start'), 'start', { id: routine.id }));
    return card;
  }

  function routineStart(routine) {
    const row = el('div', 'wo-routine');
    row.append(el('strong', '', model().nameOf(routine, lang)));
    row.append(actionButton('button primary', t('start'), 'start', { id: routine.id }));
    if (routine.kind === 'custom') row.append(actionButton('text-button', t('deleteWorkout'), 'ask-delete', { id: routine.id, kind: 'routine' }));
    if (pendingDelete?.id === routine.id) row.append(confirmRow(routine.id, 'routine'));
    return row;
  }

  function confirmRow(id, kind) {
    const row = el('div', 'confirm-delete');
    row.append(el('span', '', t('confirmDelete')));
    row.append(actionButton('button primary', t('confirmDelete'), 'confirm-delete', { id, kind }));
    row.append(actionButton('button secondary', t('cancel'), 'cancel-delete'));
    return row;
  }

  function paintPlan() {
    const root = el('div', 'wo-stack');
    const program = model().activeProgram(bundle.programs);
    if (!program) {
      root.append(el('p', 'small muted', t('noPlan')));
      return root;
    }
    const intro = el('section', 'card');
    intro.append(el('p', 'eyebrow', 'PLAN'));
    intro.append(el('h2', '', model().nameOf(program, lang)));
    intro.append(el('p', 'wo-copy', model().textOf(program, lang, 'summary_en', 'summary_pt')));
    const cardio = el('div', 'hydration-callout');
    cardio.append(el('span', '', t('optionalCardio')), el('strong', '', model().textOf(program, lang, 'cardio_en', 'cardio_pt')));
    intro.append(cardio);
    root.append(intro);
    const next = model().nextPlanRoutine(bundle);
    for (const routine of model().planDays(bundle)) root.append(planCard(routine, next && routine.id === next.id));
    root.append(el('h2', 'wo-section', t('coreToday')));
    const finisher = model().finisherForDate(bundle, today());
    for (const routine of model().finisherRoutines(bundle)) root.append(planCard(routine, finisher && routine.id === finisher.id));
    root.append(el('h2', 'wo-section', t('yourRoutines')));
    if (composer) root.append(composerCard());
    else root.append(actionButton('button secondary wo-go', t('newRoutine'), 'new-routine'));
    for (const routine of model().customRoutines(bundle)) root.append(routineStart(routine));
    return root;
  }

  function composerCard() {
    const card = el('section', 'card');
    const name = el('input');
    name.value = composer.name || '';
    name.placeholder = t('name');
    name.dataset.field = 'routine-name';
    name.autocomplete = 'off';
    card.append(el('label', 'wo-block-label', t('name')), name);
    const list = el('ul', 'wo-plan-list');
    for (const id of composer.exerciseIds) {
      const exercise = model().exerciseMap(bundle).get(id);
      list.append(planLine(exercise, ''));
    }
    card.append(list);
    card.append(actionButton('button secondary wo-go', t('addExercise'), 'open-picker', { mode: 'routine' }));
    card.append(actionButton('button primary wo-go', t('saveRoutine'), 'save-routine'));
    return card;
  }

  function paintWeek() {
    const root = el('div', 'wo-stack');
    const range = model().weekRange(today());
    const week = model().weekSnapshot(bundle, range.start, range.end);
    const streak = model().trainingStreak(
      (bundle.sessions || []).filter((row) => row.status === 'completed').map((row) => row.performed_on),
      today()
    );
    const hero = el('section', 'net-worth-card wo-hero');
    hero.append(el('div', 'hero-topline', ''));
    hero.querySelector('.hero-topline').append(el('span', '', t('thisWeek').toUpperCase()));
    hero.append(el('div', 'hero-number', String(week.sessions)));
    const planned = lang === 'pt' ? `de ${week.planned} previstos` : `of ${week.planned} planned`;
    hero.append(el('p', 'hero-note', `${planned}${week.inProgress ? ` · ${t('inProgress')}` : ''}`));
    const split = el('div', 'hero-split');
    split.append(metric(t('streak'), String(streak.sessions), t('streakNote')));
    split.append(metric(t('absWeek'), `${week.absDays}/7`, ''));
    hero.append(split);
    root.append(hero);
    root.append(weekDots());
    root.append(absCard(active()));
    const muscles = el('section', 'card');
    muscles.append(el('h2', '', t('muscle')));
    muscles.append(bars(week.muscles, (row) => model().formatVolume(row.kg, lang), (row) => model().muscleLabel(row.muscle, lang)));
    root.append(muscles);
    const trend = el('section', 'card');
    trend.append(el('h2', '', t('body')));
    const latest = model().latestWeighin(bundle.weighins);
    trend.append(el('p', 'wo-copy', latest
      ? `${t('latestWeight')}: ${model().formatWeight(latest.weight_kg, lang)} · ${model().friendlyDay(String(latest.measured_on).slice(0, 10), lang)}`
      : t('noWeighin')));
    const series = model().bodyweightSeries(bundle.weighins).slice(-12).map((point) => ({ day: point.day, kg: point.kg }));
    if (series.length) {
      trend.append(el('p', 'eyebrow', t('latestWeight')));
      trend.append(chartSvg(series, (point) => point.kg, (value) => model().formatWeight(value, lang), t('latestWeight')));
    }
    const weeks = model().recentWeeks(today(), 8).map((item) => model().weekSnapshot(bundle, item.start, item.end));
    trend.append(el('p', 'eyebrow', t('eightWeeks')));
    trend.append(bars(weeks, (row) => model().formatVolume(row.volumeKg, lang), (row) => row.start.slice(5)));
    trend.append(actionButton('button secondary wo-go', t('openHealth'), 'open-health'));
    root.append(trend);
    return root;
  }

  function metric(label, value, note) {
    const node = el('div');
    node.append(el('span', '', label), el('strong', '', value));
    if (note) node.append(el('small', '', note));
    return node;
  }

  function bars(rows, valueText, labelText) {
    const list = el('div', 'wo-bars');
    const max = Math.max(1, ...rows.map((row) => row.kg || row.volumeKg || 0));
    if (!rows.length) {
      list.append(el('p', 'small muted', t('noChart')));
      return list;
    }
    for (const row of rows) {
      const amount = row.kg || row.volumeKg || 0;
      const item = el('div', 'wo-bar');
      item.append(el('span', '', labelText(row)), el('strong', '', valueText(row)));
      const track = el('div', 'wo-bar-track');
      const fill = el('i');
      fill.style.width = `${Math.max(4, (amount / max) * 100)}%`;
      track.append(fill);
      item.append(track);
      list.append(item);
    }
    return list;
  }

  function paintHistory() {
    const root = el('div', 'wo-stack');
    root.append(actionButton('button secondary wo-go', t('export'), 'export'));
    if (historyId) {
      const session = (bundle.sessions || []).find((row) => row.id === historyId);
      if (!session) {
        historyId = null;
      } else {
        root.append(actionButton('text-button', t('back'), 'history-back'));
        root.append(el('h2', '', session.title || t('emptyTitle')));
        root.append(el('p', 'small muted', `${model().friendlyDay(session.performed_on, lang)} · ${model().formatDuration(model().durationSeconds(session.started_at, session.ended_at, new Date()))}`));
        if (focusedEntry(session)) root.append(exerciseDetail(session, focusedEntry(session), true));
        else root.append(exerciseList(session, true));
        root.append(checkRow(t('cardio'), session.did_cardio, 'cardio', session.id));
        const note = el('textarea', 'wo-note');
        note.rows = 2;
        note.value = session.notes || '';
        note.dataset.field = 'session-note';
        note.dataset.id = session.id;
        root.append(note);
        root.append(actionButton('text-button wo-danger', t('deleteWorkout'), 'ask-delete', { id: session.id, kind: 'session' }));
        if (pendingDelete?.id === session.id) root.append(confirmRow(session.id, 'session'));
        return root;
      }
    }
    const sessions = model().historySessions(bundle.sessions);
    if (!sessions.length) root.append(el('p', 'small muted', t('noHistory')));
    for (const session of sessions) {
      const summary = model().sessionSummary(bundle, session, new Date());
      const card = actionButton('wo-history', '', 'open-history', { id: session.id });
      card.append(el('strong', '', session.title || t('emptyTitle')));
      card.append(el('span', '', `${model().friendlyDay(session.performed_on, lang)} · ${model().formatDuration(summary.duration)}`));
      card.append(el('em', '', `${summary.exerciseCount} ${t('exercises')} · ${summary.setCount} ${t('doneSets')} · ${model().formatVolume(summary.volumeKg, lang)}`));
      root.append(card);
    }
    return root;
  }

  function paintProgress() {
    const root = el('div', 'wo-stack');
    const trained = new Set((bundle.sessionExercises || []).map((row) => row.exercise_id));
    const options = model().filterExercises(bundle.exercises, { lang, includeArchived: true })
      .filter((row) => trained.has(row.id));
    if (!progressId || !options.some((row) => row.id === progressId)) {
      progressId = options[0]?.id || model().filterExercises(bundle.exercises, { lang })[0]?.id || null;
    }
    root.append(actionButton('button secondary wo-go', t('changeExercise'), 'open-picker', { mode: 'select' }));
    const exercise = progressId ? model().exerciseMap(bundle).get(progressId) : null;
    if (!exercise) {
      root.append(el('p', 'small muted', t('noChart')));
      return root;
    }
    const best = model().exerciseBests(bundle, exercise.id);
    root.append(photoBlock(exercise, 'hero'));
    root.append(el('h2', '', model().nameOf(exercise, lang)));
    root.append(el('p', 'small muted', `${model().muscleLabel(exercise.muscle_group, lang)} · ${model().equipmentLabel(exercise.equipment, lang)}`));
    const tiles = el('div', 'wo-tiles');
    tiles.append(tile(t('est'), best.e1rmKg ? model().formatWeight(best.e1rmKg, lang) : '-'));
    const bestLabel = best.bestPoint?.bestSet
      ? model().formatPerformance([best.bestPoint.bestSet], lang, 'reps')
      : '-';
    tiles.append(tile(t('bestSet'), bestLabel || '-'));
    tiles.append(tile(t('times'), String(best.sessions)));
    tiles.append(tile(t('bestVolume'), best.bestVolumeKg ? model().formatVolume(best.bestVolumeKg, lang) : '-'));
    root.append(tiles);
    const load = el('section', 'card');
    load.append(el('h2', '', t('loadChart')));
    load.append(chartSvg(best.series, (point) => point.e1rmKg, (value) => model().formatWeight(value, lang), t('loadChart')));
    root.append(load);
    const volume = el('section', 'card');
    volume.append(el('h2', '', t('volumeChart')));
    volume.append(chartSvg(best.series, (point) => point.volumeKg, (value) => model().formatVolume(value, lang), t('volumeChart')));
    root.append(volume);
    const records = el('section', 'card');
    records.append(el('h2', '', t('recentPr')));
    const list = el('ul', 'wo-plan-list');
    for (const record of model().recentPrs(bundle, 8)) {
      const name = model().exerciseMap(bundle).get(record.exerciseId);
      list.append(planLine(name, `${model().friendlyDay(record.day, lang)} · ${model().formatPerformance([record.set], lang, 'reps')}`));
    }
    if (!list.childElementCount) list.append(el('li', '', t('noChart')));
    records.append(list);
    root.append(records);
    root.append(actionButton('button secondary wo-go', t('library'), 'open-picker', { mode: 'library' }));
    return root;
  }

  function tile(label, value) {
    const node = el('div', 'metric-tile');
    node.append(el('span', '', label), el('strong', '', value));
    return node;
  }

  function paintPicker() {
    const root = el('div', 'wo-stack');
    root.append(actionButton('text-button', t('back'), 'close-picker'));
    const title = picker.mode === 'library' ? t('library') : picker.mode === 'replace' ? t('replaceExercise') : t('addExercise');
    root.append(el('h2', '', title));
    if (picker.mode === 'add' || picker.mode === 'library' || picker.mode === 'routine') {
      root.append(actionButton('button secondary wo-go', t('createCustom'), 'toggle-custom'));
      if (showCustom) root.append(customForm());
    }
    const search = el('input');
    search.id = 'workout-search';
    search.placeholder = t('search');
    search.value = pickerQuery;
    search.dataset.field = 'search';
    search.autocomplete = 'off';
    search.enterKeyHint = 'search';
    root.append(search);
    const muscles = el('div', 'wo-chips');
    muscles.append(chip(t('all'), 'muscle', '', pickerMuscle === ''));
    for (const muscle of model().MUSCLE_ORDER) muscles.append(chip(model().muscleLabel(muscle, lang), 'muscle', muscle, pickerMuscle === muscle));
    root.append(muscles);
    const gear = el('div', 'wo-chips');
    gear.append(chip(t('all'), 'equipment', '', pickerEquipment === ''));
    for (const key of ['machine', 'dumbbell', 'cable', 'barbell', 'bodyweight', 'other']) {
      gear.append(chip(model().equipmentLabel(key, lang), 'equipment', key, pickerEquipment === key));
    }
    root.append(gear);
    if ((picker.mode === 'add' || picker.mode === 'routine') && pickerPicks.length) {
      root.append(actionButton('button primary wo-go wo-addbar', `${t('addSelected')} (${pickerPicks.length})`, 'add-selected'));
    }
    const list = el('div', 'wo-picker');
    list.id = 'workout-picker-list';
    for (const node of pickerRows()) list.append(node);
    root.append(list);
    return root;
  }

  function chip(label, kind, value, on) {
    const node = actionButton(`wo-chip${on ? ' is-on' : ''}`, label, kind, kind === 'muscle' ? { muscle: value } : { equipment: value });
    node.setAttribute('aria-pressed', on ? 'true' : 'false');
    return node;
  }

  function pickerRows() {
    const usage = model().exerciseUse(bundle);
    const rows = model().filterExercises(bundle.exercises, {
      query: pickerQuery,
      muscle: pickerMuscle,
      equipment: pickerEquipment,
      lang,
      includeArchived: false,
      recent: usage.recent,
      counts: usage.counts
    });
    if (!rows.length) return [el('p', 'small muted', t('noChart'))];
    const recentIds = new Set(usage.recent.slice(0, 8));
    let markedRecent = false;
    const nodes = [];
    for (const exercise of rows) {
      if (!pickerQuery && !markedRecent && recentIds.has(exercise.id)) {
        nodes.push(el('p', 'eyebrow', t('recent')));
        markedRecent = true;
      }
      if (markedRecent && !recentIds.has(exercise.id) && !pickerQuery) {
        nodes.push(el('p', 'eyebrow', t('library')));
        markedRecent = false;
        recentIds.clear();
      }
      const row = el('div', 'wo-pick-row');
      const picked = pickerPicks.includes(exercise.id);
      const button = actionButton(`wo-pick${picked ? ' is-picked' : ''}`, '', 'pick', { id: exercise.id });
      button.append(photoBlock(exercise, 'thumb'));
      const copy = el('div', 'wo-pick-copy');
      copy.append(el('strong', '', model().nameOf(exercise, lang)));
      copy.append(el('span', '', `${model().muscleLabel(exercise.muscle_group, lang)} · ${model().equipmentLabel(exercise.equipment, lang)}`));
      button.append(copy);
      row.append(button);
      if (exercise.is_custom && picker.mode === 'library') {
        row.append(actionButton('text-button', t('archive'), 'archive', { id: exercise.id }));
      }
      nodes.push(row);
    }
    return nodes;
  }

  function customForm() {
    const form = el('form', 'card wo-custom');
    form.dataset.act = 'custom';
    const name = el('input');
    name.name = 'name';
    name.required = true;
    name.maxLength = 80;
    name.autocomplete = 'off';
    name.placeholder = t('name');
    const other = el('input');
    other.name = 'other';
    other.maxLength = 80;
    other.autocomplete = 'off';
    other.placeholder = t('otherName');
    const notes = el('textarea', 'wo-note');
    notes.name = 'notes';
    notes.rows = 2;
    notes.maxLength = 2000;
    notes.placeholder = t('notes');
    const muscle = el('select');
    muscle.name = 'muscle';
    for (const key of model().MUSCLE_ORDER) {
      const option = el('option', '', model().muscleLabel(key, lang));
      option.value = key;
      muscle.append(option);
    }
    const equipment = el('select');
    equipment.name = 'equipment';
    for (const key of ['machine', 'dumbbell', 'cable', 'barbell', 'bodyweight', 'other']) {
      const option = el('option', '', model().equipmentLabel(key, lang));
      option.value = key;
      equipment.append(option);
    }
    equipment.value = 'machine';
    const rest = el('input');
    rest.name = 'rest';
    rest.inputMode = 'numeric';
    rest.value = '90';
    rest.placeholder = t('restSeconds');
    rest.setAttribute('aria-label', t('restSeconds'));
    const image = el('input');
    image.name = 'image';
    image.placeholder = t('photoLink');
    image.autocomplete = 'off';
    const video = el('input');
    video.name = 'video';
    video.placeholder = t('videoLink');
    video.autocomplete = 'off';
    form.append(el('h3', '', t('custom')), name, other, muscle, equipment, rest, notes, image, video);
    const save = el('button', 'button primary wo-go', t('saveExercise'));
    save.type = 'submit';
    form.append(save);
    return form;
  }

  function paintChrome() {
    const todayNode = $('workout-today');
    if (todayNode) {
      todayNode.textContent = new Intl.DateTimeFormat(lang === 'pt' ? 'pt-BR' : 'en-US', {
        timeZone: 'America/Denver', weekday: 'long', month: 'long', day: 'numeric', year: 'numeric'
      }).format(new Date()).toUpperCase();
    }
    if ($('workout-title')) $('workout-title').textContent = t('title');
    if ($('workout-lead')) $('workout-lead').textContent = t('lead');
    if ($('workout-refresh')) $('workout-refresh').textContent = t('refresh');
    if ($('workout-finish')) $('workout-finish').textContent = t('finish');
    if ($('workout-rest-skip')) $('workout-rest-skip').textContent = t('skip');
    if ($('workout-rest-minus')) $('workout-rest-minus').textContent = '-15s';
    if ($('workout-rest-plus')) $('workout-rest-plus').textContent = '+15s';
    for (const [id, value] of [['workout-lang-pt', 'pt'], ['workout-lang-en', 'en']]) {
      const button = $(id);
      if (!button) continue;
      const on = lang === value;
      button.setAttribute('aria-pressed', on ? 'true' : 'false');
      button.classList.toggle('selected', on);
    }
    const session = active();
    document.querySelector('[data-tab-panel="workouts"]')?.classList.toggle('is-logging', Boolean(session && viewName === 'train' && !picker && !summaryId));
    const bar = $('workout-livebar');
    if (bar) {
      const showBar = Boolean(session) && !picker;
      bar.classList.toggle('is-hidden', !showBar);
      if ($('workout-live-kicker')) $('workout-live-kicker').textContent = t('inProgress');
      if ($('workout-live-title')) $('workout-live-title').textContent = session ? (session.title || t('emptyTitle')) : '';
      if ($('workout-elapsed') && session) $('workout-elapsed').textContent = model().formatDuration(model().durationSeconds(session.started_at, null, new Date()));
    }
    document.querySelectorAll('[data-workout-view]').forEach((button) => {
      const on = button.dataset.workoutView === viewName && !picker;
      button.setAttribute('aria-selected', on ? 'true' : 'false');
      button.textContent = t(button.dataset.workoutView);
    });
    paintRest();
    const sync = $('workout-sync');
    if (sync && !sync.textContent) sync.textContent = syncLabel;
  }

  function paint() {
    if (!bundle) bundle = model().emptyBundle();
    const y = window.scrollY;
    paintChrome();
    const root = $('workout-view');
    if (!root) return;
    const focused = document.activeElement?.dataset?.field;
    root.replaceChildren(picker ? paintPicker() : {
      plan: paintPlan,
      week: paintWeek,
      history: paintHistory,
      progress: paintProgress,
      train: paintTrain
    }[viewName]());
    if (!focused) window.scrollTo(0, y);
    ensureTicks();
  }

  function showView(name) {
    viewName = name;
    picker = null;
    focusEntryId = null;
    if (name !== 'history') historyId = null;
    if (name !== 'train') summaryId = null;
    pendingDelete = null;
    persist();
    paint();
    window.scrollTo(0, 0);
  }

  function closeOtherActives() {
    const ops = [];
    const now = nowIso();
    for (const session of model().activeSessions(bundle.sessions)) {
      const summary = model().sessionSummary(bundle, session, new Date());
      if (summary.setCount > 0) {
        ops.push(upsertOp('workout_sessions', { ...session, status: 'completed', ended_at: session.ended_at || now, updated_at: now }));
      } else {
        outbox = model().queueSessionDelete(outbox, bundle, session.id, now);
        bundle = model().applyOp(bundle, { kind: 'delete', table: 'workout_sessions', rowId: session.id, at: now });
      }
    }
    if (ops.length) {
      bundle = model().applyOps(bundle, ops);
      outbox = model().queueOps(outbox, ops);
    }
  }

  function startRoutine(routineId) {
    const routine = (bundle.routines || []).find((row) => row.id === routineId);
    if (!routine) return;
    closeOtherActives();
    const built = model().buildSessionFromRoutine({
      routine,
      bundle,
      lang,
      now: new Date(),
      idFactory: newId,
      performedOn: today()
    });
    viewName = 'train';
    picker = null;
    mutate(model().sessionToOps(built, nowIso()));
    window.scrollTo(0, 0);
  }

  function startEmpty() {
    closeOtherActives();
    const now = nowIso();
    const session = {
      id: newId(),
      routine_id: null,
      title: t('emptyTitle'),
      started_at: now,
      ended_at: null,
      notes: '',
      status: 'active',
      performed_on: today(),
      did_cardio: false,
      updated_at: now
    };
    viewName = 'train';
    mutate([upsertOp('workout_sessions', session)]);
  }

  function materializeExercise(exercise) {
    if (!exercise || !String(exercise.id || '').startsWith('catalog:')) return exercise;
    const id = newId();
    const demo = exercise.demo_images;
    const credit = exercise.credit;
    const noLocal = exercise.no_local_photo;
    bundle = {
      ...bundle,
      exercises: (bundle.exercises || []).filter((row) => row.id !== exercise.id)
    };
    const row = { id, ...model().catalogExerciseRow(exercise) };
    mutate([upsertOp('workout_exercises', row)], { paintNow: false });
    const saved = (bundle.exercises || []).find((item) => item.id === id);
    if (saved) {
      saved.demo_images = demo || null;
      saved.credit = credit || '';
      saved.no_local_photo = Boolean(noLocal);
    }
    return saved || { ...exercise, ...row };
  }

  function addExercise(exerciseId, options = {}) {
    const session = active();
    let exercise = materializeExercise(model().exerciseMap(bundle).get(exerciseId));
    exerciseId = exercise?.id;
    if (!session || !exercise) return;
    const entries = model().sessionExercisesFor(bundle, session.id);
    const suggestion = model().suggestNext({
      lastSets: model().lastWorkingSets(bundle, exerciseId, session.id),
      repMin: 8,
      repMax: 12,
      equipment: exercise.equipment,
      lang
    });
    const at = nowIso();
    const entry = {
      id: newId(),
      session_id: session.id,
      exercise_id: exerciseId,
      sort_order: entries.length ? entries[entries.length - 1].sort_order + 1 : 0,
      notes: '',
      rest_seconds: model().restForExercise(bundle, exerciseId, exercise.equipment === 'barbell' ? 150 : 90),
      count_unit: 'reps',
      cue_en: '',
      cue_pt: '',
      superset_group: null
    };
    const ops = [{ kind: 'upsert', table: 'workout_session_exercises', rowId: entry.id, row: entry, at }];
    const set = {
      id: newId(),
      session_exercise_id: entry.id,
      set_index: 0,
      weight_kg: suggestion.weightKg,
      reps: suggestion.reps,
      rpe: null,
      set_kind: 'normal',
      is_warmup: false,
      is_done: false,
      completed_at: null
    };
    ops.push({ kind: 'upsert', table: 'workout_sets', rowId: set.id, row: set, at });
    if (options.focus !== false) {
      picker = null;
      focusEntryId = entry.id;
    }
    mutate(ops, { paintNow: options.paintNow !== false });
  }

  function addSelected() {
    const ids = pickerPicks.slice();
    if (picker?.mode === 'routine' && composer) {
      ids.forEach((id) => {
        const exercise = materializeExercise((bundle.exercises || []).find((row) => row.id === id));
        if (exercise && !composer.exerciseIds.includes(exercise.id)) composer.exerciseIds.push(exercise.id);
      });
      picker = null;
      pickerPicks = [];
      paint();
      return;
    }
    ids.forEach((id, index) => addExercise(id, { paintNow: false, focus: index === ids.length - 1 }));
    picker = null;
    pickerPicks = [];
    showCustom = false;
    paint();
  }

  function replaceExercise(entryId, exerciseId) {
    const exercise = materializeExercise(model().exerciseMap(bundle).get(exerciseId));
    const entry = (bundle.sessionExercises || []).find((row) => row.id === entryId);
    if (!entry || !exercise) return;
    picker = null;
    focusEntryId = entry.id;
    detailTab = 'log';
    mutate([upsertOp('workout_session_exercises', {
      ...entry,
      exercise_id: exercise.id,
      rest_seconds: model().restForExercise(bundle, exercise.id, entry.rest_seconds || 90)
    })]);
  }

  function moveExercise(entryId, dir) {
    const entry = (bundle.sessionExercises || []).find((row) => row.id === entryId);
    if (!entry) return;
    const entries = model().sessionExercisesFor(bundle, entry.session_id);
    const index = entries.findIndex((row) => row.id === entryId);
    const other = entries[index + dir];
    if (!other) return;
    const left = entry.sort_order;
    const right = other.sort_order;
    mutate([
      upsertOp('workout_session_exercises', { ...entry, sort_order: left === right ? left + dir : right }),
      upsertOp('workout_session_exercises', { ...other, sort_order: left === right ? left : left })
    ]);
  }

  function addFinisher() {
    const session = active();
    const finisher = model().finisherForDate(bundle, today());
    if (!session || !finisher) return;
    const existing = new Set(model().sessionExercisesFor(bundle, session.id).map((row) => row.exercise_id));
    const at = nowIso();
    const ops = [];
    let order = model().sessionExercisesFor(bundle, session.id).reduce((max, row) => Math.max(max, row.sort_order), -1) + 1;
    for (const item of model().itemsFor(bundle, finisher.id)) {
      if (existing.has(item.exercise_id)) continue;
      const exercise = model().exerciseMap(bundle).get(item.exercise_id);
      const suggestion = model().suggestNext({
        lastSets: model().lastWorkingSets(bundle, item.exercise_id, session.id),
        repMin: item.rep_min,
        repMax: item.rep_max,
        equipment: exercise?.equipment,
        lang
      });
      const entryId = newId();
      ops.push({
        kind: 'upsert',
        table: 'workout_session_exercises',
        rowId: entryId,
        at,
        row: {
          id: entryId,
          session_id: session.id,
          exercise_id: item.exercise_id,
          sort_order: order,
          notes: '',
          rest_seconds: model().restForExercise(bundle, item.exercise_id, item.rest_seconds || 45),
          count_unit: item.count_unit || 'reps',
          cue_en: item.cue_en || '',
          cue_pt: item.cue_pt || '',
          superset_group: null
        }
      });
      order += 1;
      for (let index = 0; index < (item.target_sets || 3); index += 1) {
        const set = {
          id: newId(),
          session_exercise_id: entryId,
          set_index: index,
          weight_kg: suggestion.weightKg,
          reps: suggestion.reps,
          rpe: null,
          set_kind: 'normal',
          is_warmup: false,
          is_done: false,
          completed_at: null
        };
        ops.push({ kind: 'upsert', table: 'workout_sets', rowId: set.id, row: set, at });
      }
    }
    if (ops.length) mutate(ops);
  }

  function stepSet(id, act, dir) {
    const set = (bundle.sets || []).find((row) => row.id === id);
    if (!set) return;
    const entry = (bundle.sessionExercises || []).find((row) => row.id === set.session_exercise_id);
    const exercise = entry ? model().exerciseMap(bundle).get(entry.exercise_id) : null;
    if (act === 'weight-step') {
      const weight = model().stepWeight(set.weight_kg, exercise?.equipment || 'other', lang, dir);
      mutate([upsertOp('workout_sets', { ...set, weight_kg: weight })]);
      return;
    }
    const size = entry?.count_unit === 'seconds' ? 5 : 1;
    const fallback = entry?.count_unit === 'seconds' ? 30 : 8;
    const reps = set.reps == null ? (dir < 0 ? 0 : fallback) : Math.max(0, set.reps + dir * size);
    mutate([upsertOp('workout_sets', { ...set, reps })]);
  }

  function toggleDone(id) {
    const set = (bundle.sets || []).find((row) => row.id === id);
    if (!set) return;
    const entry = (bundle.sessionExercises || []).find((row) => row.id === set.session_exercise_id);
    const session = entry ? (bundle.sessions || []).find((row) => row.id === entry.session_id) : null;
    const done = !set.is_done;
    if (done && session?.status === 'active') armRest(entry);
    if (done && navigator.vibrate) navigator.vibrate(20);
    mutate([upsertOp('workout_sets', { ...set, is_done: done, completed_at: done ? nowIso() : null })]);
    if (done && model().prSetIds(bundle).has(id)) {
      prFlash = t('newPr');
      setSync(syncLabel);
      setTimeout(() => {
        prFlash = '';
        setSync(syncLabel);
      }, 3200);
    }
  }

  function saveCustom(form) {
    const draft = model().customExerciseDraft({
      name: form.name.value,
      nameOther: form.other.value,
      muscle: form.muscle.value,
      equipment: form.equipment.value,
      notes: form.notes.value,
      image: form.image.value,
      video: form.video.value,
      rest: form.rest.value,
      lang
    });
    if (draft.errors.length) {
      setSync(t('checkSet'));
      return;
    }
    const demo = draft.row.demo_images;
    const row = { ...draft.row, id: newId() };
    delete row.demo_images;
    mutate([upsertOp('workout_exercises', row)], { paintNow: false });
    const saved = (bundle.exercises || []).find((item) => item.id === row.id);
    if (saved && demo) saved.demo_images = demo;
    if (picker?.mode === 'add') addExercise(row.id);
    else if (picker?.mode === 'routine' && composer) {
      composer.exerciseIds.push(row.id);
      picker = null;
      paint();
    }
  }

  function saveRoutine() {
    const nameInput = document.querySelector('[data-field="routine-name"]');
    if (nameInput && composer) composer.name = nameInput.value;
    const draft = model().routineDraftRow({ name: composer?.name || '', exerciseIds: composer?.exerciseIds || [], lang });
    if (draft.errors.length) {
      setSync(t('routineNeeds'));
      return;
    }
    const at = nowIso();
    const routine = {
      id: newId(),
      program_id: null,
      slug: null,
      kind: 'custom',
      day_index: null,
      rotation_index: null,
      name_en: draft.name_en,
      name_pt: draft.name_pt,
      notes_en: '',
      notes_pt: '',
      sort_order: 0,
      is_archived: false
    };
    const ops = [{ kind: 'upsert', table: 'workout_routines', rowId: routine.id, row: routine, at }];
    composer.exerciseIds.forEach((exerciseId, index) => {
      const item = {
        id: newId(),
        routine_id: routine.id,
        exercise_id: exerciseId,
        sort_order: index,
        target_sets: 3,
        rep_min: 8,
        rep_max: 12,
        rest_seconds: 90,
        count_unit: 'reps',
        cue_en: '',
        cue_pt: ''
      };
      ops.push({ kind: 'upsert', table: 'workout_routine_items', rowId: item.id, row: item, at });
    });
    composer = null;
    mutate(ops);
  }

  function removeRow(kind, id) {
    const at = nowIso();
    if (kind === 'session') {
      outbox = model().queueSessionDelete(outbox, bundle, id, at);
      bundle = model().applyOp(bundle, { kind: 'delete', table: 'workout_sessions', rowId: id, at });
      if (historyId === id) historyId = null;
    } else if (kind === 'routine') {
      outbox = model().queueWrite(outbox, { kind: 'delete', table: 'workout_routines', rowId: id, row: null, at });
      bundle = model().applyOp(bundle, { kind: 'delete', table: 'workout_routines', rowId: id, at });
    } else if (kind === 'set') {
      const set = (bundle.sets || []).find((row) => row.id === id);
      if (!set) return;
      mutate([{ kind: 'delete', table: 'workout_sets', rowId: id, row: null, at }]);
      return;
    }
    pendingDelete = null;
    persist();
    scheduleFlush();
    paint();
  }

  function exportCsv() {
    const csv = model().workoutsCsv(bundle, lang);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `workouts-${today()}.csv`;
    document.body.append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  function setExerciseRest(entryId, delta) {
    const entry = (bundle.sessionExercises || []).find((row) => row.id === entryId);
    if (!entry) return;
    const nextRest = Math.max(0, Math.min(600, (Number(entry.rest_seconds) || 0) + delta));
    const ops = [upsertOp('workout_session_exercises', { ...entry, rest_seconds: nextRest })];
    const exercise = model().exerciseMap(bundle).get(entry.exercise_id);
    if (exercise) ops.push(upsertOp('workout_exercises', { ...exercise, default_rest_seconds: nextRest }));
    mutate(ops);
  }

  function toggleSuperset(entryId) {
    const entry = (bundle.sessionExercises || []).find((row) => row.id === entryId);
    if (!entry) return;
    const entries = model().sessionExercisesFor(bundle, entry.session_id);
    const index = entries.findIndex((row) => row.id === entryId);
    const next = entries[index + 1];
    if (!next) return;
    const paired = entry.superset_group != null && entry.superset_group === next.superset_group;
    if (paired) {
      const group = entry.superset_group;
      mutate(entries
        .filter((row) => row.superset_group === group)
        .map((row) => upsertOp('workout_session_exercises', { ...row, superset_group: null })));
      return;
    }
    const group = entries.reduce((max, row) => Math.max(max, Number(row.superset_group) || 0), 0) + 1;
    mutate([
      upsertOp('workout_session_exercises', { ...entry, superset_group: group }),
      upsertOp('workout_session_exercises', { ...next, superset_group: group })
    ]);
  }

  function removeExercise(entryId) {
    const at = nowIso();
    const setIds = new Set((bundle.sets || []).filter((row) => row.session_exercise_id === entryId).map((row) => row.id));
    outbox = outbox.filter((op) => {
      if (op.table === 'workout_sets' && (setIds.has(op.rowId) || op.row?.session_exercise_id === entryId)) return false;
      if (op.table === 'workout_session_exercises' && op.rowId === entryId) return false;
      return true;
    });
    if (focusEntryId === entryId) focusEntryId = null;
    bundle = model().applyOp(bundle, { kind: 'delete', table: 'workout_session_exercises', rowId: entryId, at });
    outbox = model().queueOps(outbox, [{ kind: 'delete', table: 'workout_session_exercises', rowId: entryId, row: null, at }]);
    persist();
    scheduleFlush();
    setSync(navigator.onLine === false ? t('offline') : t('saving'));
    paint();
  }

  function onClick(event) {
    const button = event.target.closest('[data-act]');
    if (!button || !button.closest('#workout-view')) return;
    primeAudio();
    const act = button.dataset.act;
    const id = button.dataset.id;
    if (act === 'form-steps') {
      const wrap = button.closest('.wo-photo-wrap');
      const steps = wrap?.querySelector('[data-form-steps]');
      const main = wrap?.querySelector('.wo-main');
      if (!steps || !main) return;
      const on = button.getAttribute('aria-pressed') !== 'true';
      button.setAttribute('aria-pressed', on ? 'true' : 'false');
      main.classList.toggle('is-hidden', on);
      steps.classList.toggle('is-hidden', !on);
      return;
    }
    if (act === 'pose') {
      const wrap = button.closest('.wo-steps-wrap') || button.closest('.wo-photo-wrap');
      const photo = wrap?.querySelector('.wo-steps');
      if (!photo) return;
      const frame = button.dataset.frame;
      photo.classList.toggle('is-playing', frame === 'both');
      photo.classList.toggle('show-end', frame === '1');
      wrap.querySelectorAll('[data-act="pose"]').forEach((item) => {
        item.setAttribute('aria-pressed', item === button ? 'true' : 'false');
      });
      return;
    }
    if (act === 'set-done') toggleDone(id);
    else if (act === 'set-kind') {
      const set = bundle.sets.find((row) => row.id === id);
      const kind = model().SET_KINDS.includes(button.dataset.kind) ? button.dataset.kind : 'normal';
      if (set) mutate([upsertOp('workout_sets', { ...set, set_kind: kind, is_warmup: kind === 'warmup' })]);
    } else if (act === 'set-drop') removeRow('set', id);
    else if (act === 'weight-step' || act === 'reps-step') stepSet(id, act, Number(button.dataset.dir));
    else if (act === 'rest-edit') setExerciseRest(id, Number(button.dataset.dir));
    else if (act === 'open-exercise') {
      focusEntryId = id;
      detailTab = 'log';
      summaryId = null;
      persist();
      paint();
      window.scrollTo(0, 0);
    } else if (act === 'exercise-back') {
      focusEntryId = null;
      persist();
      paint();
      window.scrollTo(0, 0);
    } else if (act === 'superset') toggleSuperset(id);
    else if (act === 'remove-exercise') removeExercise(id);
    else if (act === 'close-summary') {
      summaryId = null;
      persist();
      paint();
    } else if (act === 'add-set') {
      const entry = bundle.sessionExercises.find((row) => row.id === id);
      const exercise = entry ? model().exerciseMap(bundle).get(entry.exercise_id) : null;
      const suggestion = model().suggestNext({
        lastSets: entry ? model().lastWorkingSets(bundle, entry.exercise_id, entry.session_id) : [],
        repMin: 8,
        repMax: 12,
        equipment: exercise?.equipment,
        lang
      });
      const set = model().blankSet(id, model().setsFor(bundle, id), suggestion, newId);
      mutate([upsertOp('workout_sets', set)]);
    } else if (act === 'open-picker') {
      picker = { mode: button.dataset.mode || 'add', entry: button.dataset.entry || null };
      pickerQuery = '';
      pickerMuscle = '';
      pickerEquipment = '';
      pickerPicks = [];
      showCustom = button.dataset.mode === 'custom';
      paint();
    } else if (act === 'close-picker') {
      picker = null;
      pickerPicks = [];
      showCustom = false;
      paint();
    } else if (act === 'muscle') {
      pickerMuscle = button.dataset.muscle || '';
      paint();
    } else if (act === 'equipment') {
      pickerEquipment = button.dataset.equipment || '';
      paint();
    } else if (act === 'toggle-custom') {
      showCustom = !showCustom;
      paint();
    } else if (act === 'add-selected') addSelected();
    else if (act === 'detail-tab') {
      detailTab = button.dataset.tab === 'history' ? 'history' : 'log';
      paint();
    } else if (act === 'move-exercise') moveExercise(id, Number(button.dataset.dir));
    else if (act === 'pick') {
      if (picker?.mode === 'replace') replaceExercise(picker.entry, id);
      else if (picker?.mode === 'add' || picker?.mode === 'routine') {
        pickerPicks = pickerPicks.includes(id) ? pickerPicks.filter((item) => item !== id) : pickerPicks.concat(id);
        paint();
      } else if (picker?.mode === 'select' || picker?.mode === 'library') {
        const chosen = materializeExercise((bundle.exercises || []).find((row) => row.id === id));
        progressId = chosen?.id || id;
        picker = null;
        viewName = 'progress';
        paint();
      }
    } else if (act === 'archive') {
      const exercise = bundle.exercises.find((row) => row.id === id);
      if (exercise?.is_custom) mutate([upsertOp('workout_exercises', { ...exercise, is_archived: true })]);
    } else if (act === 'start') startRoutine(id);
    else if (act === 'start-empty') startEmpty();
    else if (act === 'add-finisher') addFinisher();
    else if (act === 'abs') {
      const day = today();
      const existing = (bundle.absChecks || []).find((row) => row.checked_on === day);
      const row = existing
        ? { ...existing, done: !existing.done, updated_at: nowIso() }
        : { id: newId(), checked_on: day, done: true, note: '', updated_at: nowIso() };
      mutate([upsertOp('workout_abs_checks', row)]);
    } else if (act === 'cardio') {
      const session = bundle.sessions.find((row) => row.id === id) || active();
      if (session) mutate([upsertOp('workout_sessions', { ...session, did_cardio: !session.did_cardio, updated_at: nowIso() })]);
    } else if (act === 'ask-delete') pendingDelete = { id, kind: button.dataset.kind };
    else if (act === 'cancel-delete') pendingDelete = null;
    else if (act === 'confirm-delete') removeRow(button.dataset.kind, id);
    else if (act === 'open-history') {
      historyId = id;
      viewName = 'history';
      paint();
    }     else if (act === 'history-back') {
      historyId = null;
      focusEntryId = null;
      paint();
    } else if (act === 'export') exportCsv();
    else if (act === 'open-health') document.getElementById('tab-physical')?.click();
    else if (act === 'new-routine') {
      composer = { name: '', exerciseIds: [] };
      paint();
    } else if (act === 'save-routine') saveRoutine();
    else return;
    if (act === 'ask-delete' || act === 'cancel-delete') paint();
  }

  function onInput(event) {
    const field = event.target.dataset?.field;
    if (!field) return;
    if (field === 'search') {
      pickerQuery = event.target.value;
      const list = $('workout-picker-list');
      if (list) list.replaceChildren(...pickerRows());
      return;
    }
    if (field === 'routine-name' && composer) {
      composer.name = event.target.value;
      return;
    }
    if (field === 'weight' || field === 'reps' || field === 'rpe') commitSet(event.target.dataset.id, { [field]: event.target.value });
    if (field === 'session-note' || field === 'entry-note') {
      const table = field === 'session-note' ? 'workout_sessions' : 'workout_session_exercises';
      commitNote(table, event.target.dataset.id, event.target.value);
    }
  }

  function onSubmit(event) {
    const form = event.target.closest?.('form.wo-custom') || (event.target.classList?.contains('wo-custom') ? event.target : null);
    if (!form) return;
    event.preventDefault();
    saveCustom(form);
  }

  function chooseLang(next) {
    lang = next === 'pt' ? 'pt' : 'en';
    try { localStorage.setItem(LANG_KEY, lang); } catch (error) { /* storage off */ }
    window.dispatchEvent(new CustomEvent('family-os-lang', { detail: lang }));
    paint();
  }

  function wire() {
    if (wired) return;
    wired = true;
    $('workout-view')?.addEventListener('click', onClick);
    let swipe = null;
    $('workout-view')?.addEventListener('pointerdown', (event) => {
      const row = event.target.closest?.('.wo-set');
      if (!row || event.target.closest('input, button, textarea, select')) return;
      swipe = { id: row.dataset.setId, x: event.clientX, y: event.clientY };
    });
    $('workout-view')?.addEventListener('pointerup', (event) => {
      if (!swipe?.id) return;
      const dx = event.clientX - swipe.x;
      const dy = event.clientY - swipe.y;
      const id = swipe.id;
      swipe = null;
      if (dx < -64 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        if (navigator.vibrate) navigator.vibrate(12);
        removeRow('set', id);
      }
    });
    $('workout-view')?.addEventListener('input', onInput);
    $('workout-view')?.addEventListener('change', onInput);
    $('workout-view')?.addEventListener('submit', onSubmit);
    $('workout-view')?.addEventListener('focusin', (event) => {
      if (event.target.matches('input, textarea, select')) document.body.classList.add('wo-typing');
    });
    $('workout-view')?.addEventListener('focusout', () => {
      setTimeout(() => {
        const activeNode = document.activeElement;
        if (!activeNode || !activeNode.matches?.('input, textarea, select')) document.body.classList.remove('wo-typing');
      }, 80);
    });
    document.querySelector('[data-tab-panel="workouts"]')?.addEventListener('pointerdown', primeAudio);
    $('workout-subnav')?.addEventListener('click', (event) => {
      const button = event.target.closest('[data-workout-view]');
      if (!button) return;
      showView(button.dataset.workoutView);
    });
    $('workout-lang-pt')?.addEventListener('click', () => chooseLang('pt'));
    $('workout-lang-en')?.addEventListener('click', () => chooseLang('en'));
    $('workout-refresh')?.addEventListener('click', () => load({ client }));
    $('workout-finish')?.addEventListener('click', () => {
      const session = active();
      if (!session) return;
      rest = null;
      focusEntryId = null;
      summaryId = session.id;
      viewName = 'train';
      picker = null;
      mutate([upsertOp('workout_sessions', { ...session, status: 'completed', ended_at: nowIso(), updated_at: nowIso() })]);
      window.scrollTo(0, 0);
    });
    $('workout-rest-minus')?.addEventListener('click', () => shiftRest(-15));
    $('workout-rest-plus')?.addEventListener('click', () => shiftRest(15));
    $('workout-rest-skip')?.addEventListener('click', () => { rest = null; persist(); paintRest(); });
    window.addEventListener('online', () => flush());
    window.addEventListener('family-os-lang', (event) => {
      const next = event.detail === 'pt' ? 'pt' : 'en';
      if (next === lang) return;
      lang = next;
      paint();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        captureActiveField();
        persist();
        flush();
        return;
      }
      const session = active();
      const clock = $('workout-elapsed');
      if (clock && session) clock.textContent = model().formatDuration(model().durationSeconds(session.started_at, null, new Date()));
      paintRest();
    });
    window.addEventListener('pagehide', () => {
      captureActiveField();
      persist();
      flush();
    });
  }

  async function loadCatalog() {
    if (catalog) return catalog;
    try {
      const response = await fetch('assets/exercises/catalog.json');
      if (!response.ok) return null;
      catalog = await response.json();
      return catalog;
    } catch (error) {
      return null;
    }
  }

  async function readOptionalColumns(activeClient) {
    const api = activeClient.schema('family_api');
    const [sets, exercises, entries] = await Promise.all([
      api.from('workout_sets').select('id,set_kind'),
      api.from('workout_exercises').select('id,default_rest_seconds'),
      api.from('workout_session_exercises').select('id,superset_group')
    ]);
    if (sets.error && model().isUnknownColumn(sets.error)) columnSupport.setKind = false;
    if (exercises.error && model().isUnknownColumn(exercises.error)) columnSupport.defaultRest = false;
    if (entries.error && model().isUnknownColumn(entries.error)) columnSupport.superset = false;
    return {
      setKind: !sets.error,
      setKindRows: sets.data || [],
      defaultRest: !exercises.error,
      restRows: exercises.data || [],
      superset: !entries.error,
      supersetRows: entries.data || []
    };
  }

  async function readView(api, name, columns) {
    const { data, error } = await api.from(name).select(columns);
    if (error) return { rows: [], state: model().viewState(error), error };
    return { rows: data || [], state: 'ok', error: null };
  }

  async function fetchAll(activeClient) {
    const api = activeClient.schema('family_api');
    const specs = {
      programs: ['workout_programs', 'id,slug,name_en,name_pt,summary_en,summary_pt,days_per_week,cardio_en,cardio_pt,is_active,created_at'],
      exercises: ['workout_exercises', 'id,slug,name_en,name_pt,muscle_group,secondary_muscle,equipment,is_custom,is_archived,created_at'],
      routines: ['workout_routines', 'id,program_id,slug,kind,day_index,rotation_index,name_en,name_pt,notes_en,notes_pt,sort_order,is_archived,created_at'],
      routineItems: ['workout_routine_items', 'id,routine_id,exercise_id,sort_order,target_sets,rep_min,rep_max,rest_seconds,count_unit,cue_en,cue_pt'],
      sessions: ['workout_sessions', 'id,routine_id,title,started_at,ended_at,notes,status,performed_on,did_cardio,created_at,updated_at'],
      sessionExercises: ['workout_session_exercises', 'id,session_id,exercise_id,sort_order,notes,rest_seconds,count_unit,cue_en,cue_pt'],
      sets: ['workout_sets', 'id,session_exercise_id,set_index,weight_kg,reps,rpe,is_warmup,is_done,completed_at'],
      absChecks: ['workout_abs_checks', 'id,checked_on,done,note,updated_at'],
      weighins: ['health_weighins', 'id,measured_on,time_of_day,weight_kg,source,note,created_at']
    };
    const entries = await Promise.all(Object.entries(specs).map(async ([key, spec]) => {
      const result = await readView(api, spec[0], spec[1]);
      return [key, result];
    }));
    const mapped = Object.fromEntries(entries);
    return mapped;
  }

  async function load(context) {
    const current = ++token;
    client = context?.client || client;
    if (!model()) throw new Error('Workout helpers did not load.');
    wire();
    lang = savedLang();
    restoreLocal();
    const cachedCatalog = await loadCatalog();
    if (current !== token) return;
    if (cachedCatalog && bundle) bundle = model().mergeCatalog(bundle, cachedCatalog);
    showError('');
    paint();
    if (!client) {
      showError(t('loadError'));
      return;
    }
    setSync(t('saving'));
    let fetched;
    try {
      fetched = await fetchAll(client);
    } catch (error) {
      if (current !== token) return;
      console.error('Workout request failed.', error);
      setSync(t('offline'));
      showError(t('loadError'));
      return;
    }
    if (current !== token) return;
    const workoutKeys = ['programs', 'exercises', 'routines', 'routineItems', 'sessions', 'sessionExercises', 'sets', 'absChecks'];
    const missingCount = workoutKeys.filter((key) => fetched[key].state === 'missing').length;
    if (missingCount === workoutKeys.length) {
      missing = true;
      showError(t('missing'));
      setSync('');
      paint();
      return;
    }
    missing = false;
    const failed = workoutKeys.filter((key) => fetched[key].state === 'error');
    showError(failed.length ? t('partial') : '');
    const keep = (key, result) => (result.state === 'ok' ? result.rows : (bundle[key] || []));
    const server = model().prepareBundle({
      programs: keep('programs', fetched.programs),
      exercises: keep('exercises', fetched.exercises),
      routines: keep('routines', fetched.routines),
      routineItems: keep('routineItems', fetched.routineItems),
      sessions: keep('sessions', fetched.sessions),
      sessionExercises: keep('sessionExercises', fetched.sessionExercises),
      sets: keep('sets', fetched.sets),
      absChecks: keep('absChecks', fetched.absChecks),
      weighins: keep('weighins', fetched.weighins)
    });
    const extras = await readOptionalColumns(client);
    if (current !== token) return;
    if (extras.setKind) {
      columnSupport.setKind = true;
      const kinds = new Map(extras.setKindRows.map((row) => [row.id, row.set_kind]));
      server.sets = server.sets.map((set) => (kinds.has(set.id) ? { ...set, set_kind: kinds.get(set.id) } : set));
    } else columnSupport.setKind = false;
    if (extras.defaultRest) {
      columnSupport.defaultRest = true;
      const rests = new Map(extras.restRows.map((row) => [row.id, row.default_rest_seconds]));
      server.exercises = server.exercises.map((row) => (rests.has(row.id) ? { ...row, default_rest_seconds: rests.get(row.id) } : row));
    } else columnSupport.defaultRest = false;
    if (extras.superset) {
      columnSupport.superset = true;
      const groups = new Map(extras.supersetRows.map((row) => [row.id, row.superset_group]));
      server.sessionExercises = server.sessionExercises.map((row) => (groups.has(row.id) ? { ...row, superset_group: groups.get(row.id) } : row));
    } else columnSupport.superset = false;
    const localBefore = bundle;
    bundle = model().overlayWorkoutPrefs(model().applyOps(server, outbox), localBefore, columnSupport);
    bundle.weighins = server.weighins;
    bundle.programs = server.programs;
    const file = await loadCatalog();
    if (current !== token) return;
    if (file) bundle = model().mergeCatalog(bundle, file);
    persist();
    paint();
    await flush();
  }

  function clear() {
    token += 1;
    stopTimers();
    rest = null;
    bundle = model() ? model().emptyBundle() : null;
    outbox = [];
    historyId = null;
    progressId = null;
    focusEntryId = null;
    summaryId = null;
    detailTab = 'log';
    pickerPicks = [];
    showCustom = false;
    picker = null;
    composer = null;
    pendingDelete = null;
    prFlash = '';
    try {
      localStorage.removeItem(model().STORAGE_OUTBOX);
      localStorage.removeItem(model().STORAGE_MIRROR);
    } catch (error) { /* storage off */ }
    const root = $('workout-view');
    if (root) root.replaceChildren();
    showError('');
    setSync('');
    $('workout-livebar')?.classList.add('is-hidden');
    $('workout-rest')?.classList.add('is-hidden');
    document.body.classList.remove('wo-typing');
    document.querySelector('[data-tab-panel="workouts"]')?.classList.remove('is-logging');
  }

  function preview(options) {
    bundle = model().prepareBundle(options?.bundle || {});
    lang = options?.lang === 'pt' ? 'pt' : 'en';
    viewName = options?.view || 'train';
    historyId = options?.historyId || null;
    progressId = options?.progressId || null;
    focusEntryId = options?.focusEntryId || null;
    summaryId = options?.summaryId || null;
    rest = options?.rest || null;
    if (options?.catalog) bundle = model().mergeCatalog(bundle, options.catalog);
    picker = options?.picker || null;
    showCustom = Boolean(options?.showCustom);
    outbox = [];
    missing = false;
    const panel = document.querySelector('[data-tab-panel="workouts"]');
    if (panel) {
      panel.hidden = false;
      panel.classList.remove('is-hidden');
    }
    wire();
    showError('');
    setSync(t('synced'));
    paint();
  }

  window.FamilyOSWorkout = { load, clear, flush, preview };
})();
