/* Workouts tab. Reads and writes family_api only. Personal logs stay out of the repo
 * and are removed from this phone on sign-out. */
(function () {
  'use strict';

  const model = () => window.FamilyOSWorkoutModel;
  const LANG_KEY = 'family-os-plan-lang';
  const SOUND_KEY = 'family-os-rest-sound';
  const REST_SECONDS_KEY = 'family-os-rest-seconds';
  const REST_MODE_KEY = 'family-os-rest-mode';
  const UI = {
    title: { en: 'Workouts.', pt: 'Treinos.' },
    lead: { en: '', pt: '' },
    train: { en: 'Train', pt: 'Treino' },
    plan: { en: 'Plan', pt: 'Plano' },
    week: { en: 'Week', pt: 'Semana' },
    history: { en: 'History', pt: 'Histórico' },
    progress: { en: 'Progress', pt: 'Progresso' },
    end: { en: 'End workout', pt: 'Encerrar treino' },
    inProgress: { en: 'In progress', pt: 'Em andamento' },
    rest: { en: 'Rest', pt: 'Descanso' },
    restDone: { en: 'Rest done', pt: 'Descanso feito' },
    restDoneAlert: { en: 'Rest done. Time for your next set.', pt: 'Descanso concluído. Hora da próxima série.' },
    restOverGo: { en: 'Rest over, go!', pt: 'Descanso acabou, vai!' },
    restDoneNoticeTitle: { en: 'Rest done', pt: 'Descanso concluído' },
    restDoneNoticeBody: { en: 'Time for your next set', pt: 'Hora da próxima série' },
    nextSetTarget: { en: 'Next set', pt: 'Próxima série' },
    useTarget: { en: 'Use target', pt: 'Usar meta' },
    nextSet: { en: 'Next set', pt: 'Próxima série' },
    skip: { en: 'Skip', pt: 'Pular' },
    dismiss: { en: 'Dismiss', pt: 'Fechar' },
    mute: { en: 'Mute', pt: 'Silenciar' },
    unmute: { en: 'Sound', pt: 'Som' },
    restTime: { en: 'Rest time', pt: 'Tempo de descanso' },
    restPref: { en: 'Rest {time}', pt: 'Descanso {time}' },
    myRestDefault: { en: 'My default', pt: 'Meu padrão' },
    exerciseRestDefault: { en: 'Exercise default', pt: 'Padrão do exercício' },
    restPrefHint: { en: 'Lifting sets start this rest. Cardio does not.', pt: 'Séries de peso começam este descanso. Cardio não.' },
    restNotifyOn: { en: 'Lock screen rest alerts are on.', pt: 'Alertas de descanso na tela bloqueada estão ativos.' },
    restNotifyEnable: { en: 'Enable rest alerts', pt: 'Ativar alertas de descanso' },
    restNotifyHint: { en: 'Needed to hear rest finish when you leave the app.', pt: 'Necessário para ouvir o fim do descanso ao sair do app.' },
    restNotifyBlocked: { en: 'Notifications are blocked. Allow them in system settings to hear rest alerts when you leave the app.', pt: 'As notificações estão bloqueadas. Permita nas configurações do sistema para ouvir o descanso ao sair do app.' },
    restNotifyUnsupported: { en: 'This browser cannot show rest alerts.', pt: 'Este navegador não mostra alertas de descanso.' },
    restSeconds: { en: 'Seconds', pt: 'Segundos' },
    restShorter: { en: 'Shorter rest', pt: 'Descanso menor' },
    restLonger: { en: 'Longer rest', pt: 'Descanso maior' },
    plates: { en: 'Plates', pt: 'Anilhas' },
    perSide: { en: 'Per side', pt: 'Por lado' },
    tooLight: { en: 'That is under the starting weight.', pt: 'Isso fica abaixo do peso inicial.' },
    noWeight: { en: 'Enter a weight to see the plates.', pt: 'Coloque a carga para ver as anilhas.' },
    leftOver: { en: 'does not match a plate', pt: 'não fecha em uma anilha' },
    closePlates: { en: 'Close', pt: 'Fechar' },
    superset: { en: 'Superset', pt: 'Supersérie' },
    supersetNext: { en: 'Superset with next', pt: 'Supersérie com o próximo' },
    ungroup: { en: 'Ungroup', pt: 'Desfazer grupo' },
    barWord: { en: 'Bar', pt: 'Barra' },
    smithBar: { en: 'Smith bar', pt: 'Barra do Smith' },
    sledWord: { en: 'Sled', pt: 'Carrinho' },
    machineWord: { en: 'Machine', pt: 'Máquina' },
    addExercise: { en: 'Add exercise', pt: 'Adicionar exercício' },
    addSet: { en: 'Add set', pt: 'Adicionar série' },
    addFinisher: { en: 'Add today\'s core', pt: 'Adicionar o core de hoje' },
    start: { en: 'Start', pt: 'Começar' },
    startWorkout: { en: 'Start Workout', pt: 'Começar treino' },
    startEmpty: { en: 'Freestyle / Cardio', pt: 'Livre / Cardio' },
    completedToday: { en: 'Completed today', pt: 'Feito hoje' },
    minutesShort: { en: 'Min', pt: 'Min' },
    plannedSets: { en: 'Sets', pt: 'Séries' },
    cycleDays: { en: 'Workout days', pt: 'Dias de treino' },
    addWorkout: { en: '+ Add workout', pt: '+ Adicionar' },
    logWorkout: { en: '+ Log workout', pt: '+ Registrar' },
    upNext: { en: 'Up Next', pt: 'A seguir' },
    doneDay: { en: 'Done', pt: 'Feito' },
    restDay: { en: 'Rest', pt: 'Descanso' },
    setsLabel: { en: 'Sets', pt: 'Séries' },
    volumeLabel: { en: 'Volume', pt: 'Volume' },
    emptyTitle: { en: 'Workout', pt: 'Treino' },
    warmup: { en: 'Warmup', pt: 'Aquecimento' },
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
    pauseColumn: { en: 'Pause stays on this phone until supabase/018_workout_pause.sql is applied.', pt: 'A pausa fica neste telefone até aplicar supabase/018_workout_pause.sql.' },
    loadError: { en: 'Workouts could not be loaded. What is already on this phone is still here.', pt: 'Não foi possível carregar os treinos. O que já está neste telefone continua aqui.' },
    partial: { en: 'Part of workouts could not be loaded. Everything that loaded is shown below.', pt: 'Parte dos treinos não carregou. O que carregou aparece abaixo.' },
    newPr: { en: 'New record.', pt: 'Novo recorde.' },
    checkSet: { en: 'Check the weight, reps, and RPE.', pt: 'Confira a carga, as repetições e o RPE.' },
    nextUp: { en: 'Up Next', pt: 'A seguir' },
    ofPlan: { en: 'of 6 planned', pt: 'de 6 previstos' },
    streak: { en: 'Session streak', pt: 'Sequência de treinos' },
    streakNote: { en: 'One rest day does not break it.', pt: 'Um dia de descanso não quebra a sequência.' },
    absWeek: { en: 'Abs days this week', pt: 'Dias de abdômen nesta semana' },
    muscle: { en: 'Volume by muscle', pt: 'Volume por músculo' },
    body: { en: 'Body weight and lifting volume', pt: 'Peso corporal e volume de treino' },
    openHealth: { en: 'Open Physical Progress', pt: 'Abrir Progresso físico' },
    noWeighin: { en: 'No weigh-in in this window yet.', pt: 'Ainda não há pesagem neste período.' },
    changeExercise: { en: 'Change exercise', pt: 'Trocar exercício' },
    swap: { en: 'Swap', pt: 'Trocar' },
    swapTitle: { en: 'Swap exercise', pt: 'Trocar exercício' },
    seeAll: { en: 'See all exercises', pt: 'Ver todos os exercícios' },
    justToday: { en: 'Just today', pt: 'Só hoje' },
    todayAndPlan: { en: 'Today and the plan', pt: 'Hoje e no plano' },
    swapHint: { en: 'Logged sets stay on the exercise you already did.', pt: 'As séries feitas ficam no exercício que você já fez.' },
    noAlternates: { en: 'No close swap. See all exercises.', pt: 'Nenhuma troca próxima. Veja todos os exercícios.' },
    editExercise: { en: 'Edit', pt: 'Editar' },
    cue: { en: 'Cue', pt: 'Dica' },
    otherCue: { en: 'Cue in the other language', pt: 'Dica no outro idioma' },
    setup: { en: 'Machine setup', pt: 'Ajuste da máquina' },
    setupHint: { en: 'Seat, pad, or pin', pt: 'Banco, apoio ou pino' },
    takePhoto: { en: 'Take photo', pt: 'Tirar foto' },
    choosePhoto: { en: 'Choose photo', pt: 'Escolher foto' },
    photoReady: { en: 'Photo ready', pt: 'Foto pronta' },
    photoColumn: { en: 'Photos stay on this phone until supabase/019_workout_swap_photos.sql is applied.', pt: 'As fotos ficam neste telefone até aplicar supabase/019_workout_swap_photos.sql.' },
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
    noMatch: { en: 'No exercises match', pt: 'Nenhum exercício corresponde' },
    custom: { en: 'New exercise', pt: 'Novo exercício' },
    saveExercise: { en: 'Save exercise', pt: 'Salvar exercício' },
    name: { en: 'Name', pt: 'Nome' },
    otherName: { en: 'Name in the other language', pt: 'Nome no outro idioma' },
    archive: { en: 'Hide', pt: 'Ocultar' },
    all: { en: 'All', pt: 'Todos' },
    deleteSet: { en: 'Remove set', pt: 'Remover série' },
    removeAsk: { en: 'Remove this set?', pt: 'Remover esta série?' },
    deleteWorkout: { en: 'Delete workout', pt: 'Apagar treino' },
    confirmDelete: { en: 'Delete', pt: 'Apagar' },
    cancel: { en: 'Cancel', pt: 'Cancelar' },
    discard: { en: 'Discard workout', pt: 'Descartar treino' },
    newRoutine: { en: 'New routine', pt: 'Nova rotina' },
    saveRoutine: { en: 'Save routine', pt: 'Salvar rotina' },
    routineNeeds: { en: 'Add a name and at least one exercise.', pt: 'Coloque um nome e pelo menos um exercício.' },
    yourRoutines: { en: 'Your routines', pt: 'Suas rotinas' },
    coreToday: { en: 'Core', pt: 'Core' },
    back: { en: 'Back', pt: 'Voltar' },
    backToToday: { en: 'Back to Today', pt: 'Voltar para Hoje' },
    backToHistory: { en: 'Back to History', pt: 'Voltar ao histórico' },
    backToPlan: { en: 'Back to Plan', pt: 'Voltar ao plano' },
    backToExercise: { en: 'Back to exercise', pt: 'Voltar ao exercício' },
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
    pause: { en: 'Pause', pt: 'Pausar' },
    paused: { en: 'Paused', pt: 'Pausado' },
    leave: { en: 'Leave', pt: 'Sair' },
    backToWorkout: { en: 'Back to Workout', pt: 'Voltar ao treino' },
    elapsed: { en: 'Elapsed', pt: 'Tempo' },
    details: { en: 'Details', pt: 'Detalhes' },
    close: { en: 'Close', pt: 'Fechar' },
    tapExercise: { en: 'Tap an exercise to see the photo, form, and swaps.', pt: 'Toque em um exercício para ver a foto, a execução e as trocas.' },
    swapOptions: { en: 'Swap options', pt: 'Opções de troca' },
    swapPlan: { en: 'Update the plan', pt: 'Atualizar o plano' },
    savedKicker: { en: 'Workout saved', pt: 'Treino salvo' },
    notSavedTitle: { en: 'Workout closed', pt: 'Treino encerrado' },
    notSavedBody: { en: 'No sets were logged, so this workout was not recorded.', pt: 'Nenhuma série foi registrada, então este treino não foi salvo.' },
    done: { en: 'Done', pt: 'Pronto' },
    setDone: { en: 'set done', pt: 'série feita' },
    setsDone: { en: 'sets done', pt: 'séries feitas' },
    endFirst: { en: 'End or discard the workout in progress before starting another.', pt: 'Encerre ou descarte o treino em andamento antes de começar outro.' },
    stillOpenYesterday: { en: 'Still open from yesterday', pt: 'Ainda aberto desde ontem' },
    stillOpen: { en: 'Still open', pt: 'Ainda aberto' },
    unfinishedYesterday: { en: 'Unfinished workout from yesterday', pt: 'Treino inacabado de ontem' },
    openFromYesterday: { en: '{name} from yesterday is still open.', pt: '{name} de ontem ainda está aberto.' },
    openFromDay: { en: '{name} from {day} is still open.', pt: '{name} de {day} ainda está aberto.' },
    openStill: { en: '{name} is still open.', pt: '{name} ainda está aberto.' },
    startedAt: { en: 'Started {time}', pt: 'Começou {time}' },
    finishAndStart: { en: 'Finish {old} and start {next}', pt: 'Encerrar {old} e começar {next}' },
    resumeOld: { en: 'Resume {old}', pt: 'Continuar {old}' },
    discardAndStart: { en: 'Discard {old} and start {next}', pt: 'Descartar {old} e começar {next}' },
    finishStale: { en: 'Finish', pt: 'Encerrar' },
    closeConflict: { en: 'Not now', pt: 'Agora não' },
    target: { en: 'Target', pt: 'Meta' },
    inProgressBanner: { en: 'Workout in progress', pt: 'Treino em andamento' },
    cancelWorkout: { en: 'Cancel workout', pt: 'Cancelar treino' },
    discardAsk: { en: 'Discard this workout and the sets you logged?', pt: 'Descartar este treino e as séries registradas?' },
    discardYes: { en: 'Discard', pt: 'Descartar' },
    keep: { en: 'Keep', pt: 'Manter' },
    otherDays: { en: 'The rest of the split', pt: 'O resto da divisão' },
    optionalCardio: { en: 'After lifting', pt: 'Depois dos pesos' },
    prBadge: { en: 'PR', pt: 'PR' },
    poseStart: { en: 'Start', pt: 'Início' },
    poseEnd: { en: 'End', pt: 'Fim' },
    poseBoth: { en: 'Both', pt: 'As duas' },
    formSteps: { en: 'Form steps', pt: 'Passos' },
    playVideo: { en: 'Play form demo', pt: 'Ver demonstração' },
    closeVideo: { en: 'Close video', pt: 'Fechar vídeo' },
    backToPhoto: { en: 'Back to photo', pt: 'Voltar à foto' },
    thisWeek: { en: 'This week', pt: 'Esta semana' },
    eightWeeks: { en: 'Last 8 weeks', pt: 'Últimas 8 semanas' },
    exit: { en: 'Exit', pt: 'Sair' },
    exerciseOf: { en: 'Exercise', pt: 'Exercício' },
    time: { en: 'Time', pt: 'Tempo' },
    exerciseList: { en: 'Exercise List', pt: 'Lista de exercícios' },
    currentExercise: { en: 'Current Exercise', pt: 'Exercício atual' },
    currentBadge: { en: 'Current', pt: 'Atual' },
    upNextNamed: { en: 'Up next: {name}', pt: 'A seguir: {name}' },
    lastExercise: { en: 'Last exercise', pt: 'Último exercício' },
    goToNamed: { en: 'Go to {name}', pt: 'Ir para {name}' },
    finishWorkoutShort: { en: 'Finish workout', pt: 'Encerrar treino' },
    allSetsComplete: { en: 'All sets complete', pt: 'Todas as séries concluídas' },
    nextExercises: { en: 'Next Exercises', pt: 'Próximos exercícios' },
    earlierExercises: { en: 'Earlier', pt: 'Anteriores' },
    remainingExercises: { en: 'Remaining', pt: 'Restantes' },
    completedExercises: { en: 'Completed', pt: 'Concluídos' },
    doneExercises: { en: 'Done', pt: 'Feito' },
    exerciseComplete: { en: 'Exercise Complete', pt: 'Exercício concluído' },
    nextNamed: { en: 'Next', pt: 'Próximo' },
    didIt: { en: 'Did It', pt: 'Feito' },
    exerciseWarmup: { en: 'Exercise Warmup', pt: 'Aquecimento' },
    nextTarget: { en: 'Next', pt: 'Próximo' },
    previousExercise: { en: 'Previous', pt: 'Anterior' },
    nextExercise: { en: 'Next Exercise', pt: 'Próximo exercício' },
    finishWorkout: { en: 'Finish Workout', pt: 'Encerrar treino' },
    endWorkout: { en: 'End Workout', pt: 'Encerrar treino' },
    finishAsk: { en: '{n} of {total} exercises are still unfinished. End workout anyway?', pt: '{n} de {total} exercícios ainda não foram concluídos. Encerrar o treino mesmo assim?' },
    advanceNotice: { en: '{name} complete. Up next: {next}', pt: '{name} concluído. A seguir: {next}' },
    suggested: { en: 'Suggested', pt: 'Sugerido' },
    sessionTools: { en: 'Session', pt: 'Sessão' },
    hideWarmup: { en: 'Hide warmup', pt: 'Ocultar aquecimento' },
    durationMin: { en: 'Duration (min)', pt: 'Duração (min)' },
    durationSec: { en: 'Duration (sec)', pt: 'Duração (seg)' },
    speed: { en: 'Speed', pt: 'Velocidade' },
    incline: { en: 'Incline', pt: 'Inclinação' },
    level: { en: 'Level', pt: 'Nível' },
    assist: { en: 'Assist', pt: 'Assistência' },
    optionalWeight: { en: 'Weight (optional)', pt: 'Carga (opcional)' },
    bw: { en: 'BW', pt: 'PC' },
    startTimer: { en: 'Start', pt: 'Começar' },
    pauseTimer: { en: 'Pause', pt: 'Pausar' },
    finishTimer: { en: 'Finish', pt: 'Concluir' },
    resetTimer: { en: 'Reset', pt: 'Zerar' },
    addInterval: { en: '+ Add interval', pt: '+ Adicionar intervalo' },
    trackingColumn: { en: 'Cardio fields stay on this phone until supabase/021_workout_tracking_types.sql is applied.', pt: 'Os campos de cardio ficam neste telefone até aplicar supabase/021_workout_tracking_types.sql.' },
    checkCardio: { en: 'Check the duration, speed, incline, and level.', pt: 'Confira a duração, a velocidade, a inclinação e o nível.' },
    logExtra: { en: '+ Log extra work', pt: '+ Registrar atividade extra' },
    extraWork: { en: 'Log extra work', pt: 'Registrar atividade extra' },
    extraToday: { en: 'Extra work today', pt: 'Atividade extra de hoje' },
    todayTotals: { en: "Today's totals", pt: 'Totais de hoje' },
    saveExtra: { en: 'Save extra work', pt: 'Salvar atividade extra' },
    extraNote: { en: 'Note (optional)', pt: 'Nota (opcional)' },
    extraNeedSet: { en: 'Log at least one complete set or cardio block.', pt: 'Registre pelo menos uma série ou um bloco de cardio.' },
    extraHint: { en: 'This stays off the Day 1 to Day 7 split.', pt: 'Isso não mexe na sequência do Dia 1 ao Dia 7.' },
    extraActive: { en: 'Your current workout stays open.', pt: 'Seu treino atual continua aberto.' },
    extraRecent: { en: 'Recent', pt: 'Recentes' },
    extraBrowse: { en: 'All exercises', pt: 'Todos os exercícios' },
    repsTotal: { en: 'Reps', pt: 'Reps' },
    cardioMin: { en: 'Cardio min', pt: 'Min cardio' },
    deleteExtra: { en: 'Delete extra work', pt: 'Apagar atividade extra' },
    deleteExtraAsk: { en: 'Delete this extra work?', pt: 'Apagar esta atividade extra?' },
    extraAddSet: { en: '+ Add set', pt: '+ Adicionar série' }
  };

  let client = null;
  let bundle = null;
  let outbox = [];
  const holdTimers = {};
  const cardioTimers = {};
  let lang = 'en';
  let viewName = 'train';
  let historyId = null;
  let progressId = null;
  let picker = null;
  let pickerQuery = '';
  let pickerMuscle = '';
  let extraLog = null;
  let composer = null;
  let pendingDelete = null;
  let swap = null;
  let editor = null;
  let pendingPhoto = null;
  const photoUrls = new Map();
  let rest = null;
  let wired = false;
  let token = 0;
  let missing = false;
  let syncLabel = '';
  let flushTimer = null;
  let tickTimer = null;
  let restAlarmTimer = null;
  let flushing = null;
  let audioCtx = null;
  let alertAudio = null;
  let audioReleaseTimer = null;
  let wakeLock = null;
  let plateSetId = null;
  let prFlash = '';
  let inspect = null;
  let recap = null;
  let selectedDay = null;
  let selectedRoutineId = null;
  let previewNext = false;
  let historyReturn = 'history';
  let clockToday = null;
  let focusId = null;
  let listOpen = false;
  let exitOpen = false;
  let restPrefOpen = false;
  let toolsOpen = false;
  let warmupHidden = {};
  let loggerOpen = true;
  let navReady = false;
  let poppingNav = false;
  let rewindingNav = false;
  let pendingNavSync = false;
  let pendingFinish = null;
  let startConflict = null;
  let clockAt = null;
  let advanceTimer = null;
  let advanceNotice = '';
  let advanceNextId = null;
  let keepFocus = null;
  let restoringFocus = false;
  let restAlarmDeadline = null;
  let focusVisitId = null;
  let focusVisitWasComplete = false;
  let typedSetFields = {};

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
  function clockNow() { return clockAt ? new Date(clockAt) : new Date(); }
  function today() { return clockToday || model().denverDate(clockNow()); }
  function staleSession(session) {
    return Boolean(session && model().sessionIsStale(session, clockNow(), today()));
  }
  function sessionClockSeconds(session) {
    if (!session) return 0;
    return model().sessionDurationSeconds(bundle, session, clockNow());
  }
  function clearLiveSessionState() {
    rest = null;
    restoreTimers(holdTimers, {});
    restoreTimers(cardioTimers, {});
    pendingFinish = null;
    pendingDelete = null;
    keepFocus = null;
    typedSetFields = {};
    clearAdvance();
    inspect = null;
    swap = null;
    picker = null;
    extraLog = null;
    listOpen = false;
    exitOpen = false;
    restPrefOpen = false;
    focusId = null;
  }
  function formatStartedAt(iso) {
    const stamp = Date.parse(iso || '');
    if (!Number.isFinite(stamp)) return '';
    return new Intl.DateTimeFormat(lang === 'pt' ? 'pt-BR' : 'en-US', {
      timeZone: 'America/Denver',
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit'
    }).format(new Date(stamp));
  }
  function openSessionCopy(session) {
    const name = session?.title || t('emptyTitle');
    const day = session?.performed_on || '';
    if (day && day < today()) {
      if (day === model().addDays(today(), -1)) return fillCopy('openFromYesterday', { name });
      return fillCopy('openFromDay', { name, day: model().friendlyDay(day, lang) });
    }
    return fillCopy('openStill', { name });
  }
  function shortSessionName(session) {
    return session?.title || t('emptyTitle');
  }
  function viewDay() {
    const day = today();
    const range = model().weekRange(day);
    if (selectedDay && selectedDay >= range.start && selectedDay <= range.end) return selectedDay;
    return day;
  }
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

  function pauseMap(source) {
    const map = {};
    for (const session of source?.sessions || []) {
      if (!session.paused_at && !session.paused_seconds) continue;
      map[session.id] = { paused_at: session.paused_at || null, paused_seconds: session.paused_seconds || 0 };
    }
    return map;
  }

  function snapshotRest() {
    if (!rest) return null;
    return {
      deadline: rest.deadline == null ? null : rest.deadline,
      frozen: rest.frozen == null ? null : rest.frozen,
      total: rest.total,
      label: rest.label || '',
      fired: Boolean(rest.fired),
      chimed: Boolean(rest.chimed),
      alertDismissed: Boolean(rest.alertDismissed)
    };
  }

  function snapshotTimers(bag) {
    const out = {};
    for (const [id, state] of Object.entries(bag || {})) {
      if (!state) continue;
      out[id] = {
        elapsed: Math.max(0, Number(state.elapsed) || 0),
        running: Boolean(state.running),
        startedAt: state.running ? Number(state.startedAt) || Date.now() : null,
        held: Boolean(state.held),
        used: Boolean(state.used || state.running || state.held)
      };
    }
    return out;
  }

  function restoreTimers(bag, source) {
    for (const key of Object.keys(bag)) delete bag[key];
    if (!source || typeof source !== 'object') return;
    for (const [id, state] of Object.entries(source)) {
      bag[id] = {
        elapsed: Math.max(0, Number(state?.elapsed) || 0),
        running: Boolean(state?.running),
        startedAt: state?.running ? Number(state.startedAt) || Date.now() : null,
        held: Boolean(state?.held),
        used: Boolean(state?.used || state?.running || state?.held)
      };
    }
  }

  function restoreRest(saved) {
    rest = null;
    if (!saved || typeof saved !== 'object') return;
    if (saved.frozen != null) {
      rest = {
        frozen: Math.max(0, Number(saved.frozen) || 0),
        total: Number(saved.total) || 0,
        label: saved.label || '',
        fired: Boolean(saved.fired),
        chimed: Boolean(saved.chimed),
        alertDismissed: Boolean(saved.alertDismissed)
      };
      return;
    }
    const deadline = Number(saved.deadline);
    if (!Number.isFinite(deadline)) return;
    if (deadline < Date.now() - 10 * 60 * 1000) return;
    rest = {
      deadline,
      total: Number(saved.total) || 0,
      label: saved.label || '',
      fired: Boolean(saved.fired),
      chimed: Boolean(saved.chimed),
      alertDismissed: Boolean(saved.alertDismissed)
    };
  }

  function persistRest() {
    persist();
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
          pauses: pauseMap(bundle),
          focusId,
          warmupHidden,
          loggerOpen,
          rest: snapshotRest(),
          holdTimers: snapshotTimers(holdTimers),
          cardioTimers: snapshotTimers(cardioTimers)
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
      focusId = mirror.ui?.focusId || null;
      warmupHidden = mirror.ui?.warmupHidden && typeof mirror.ui.warmupHidden === 'object' ? mirror.ui.warmupHidden : {};
      loggerOpen = mirror.ui?.loggerOpen !== false;
      restoreRest(mirror.ui?.rest);
      restoreTimers(holdTimers, mirror.ui?.holdTimers);
      restoreTimers(cardioTimers, mirror.ui?.cardioTimers);
      if (staleSession(active())) loggerOpen = false;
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

  async function pushOp(api, op) {
    if (op.kind === 'delete') {
      const { error } = await api.from(op.table).delete().eq('id', op.rowId);
      return error;
    }
    const row = { ...op.row };
    delete row.created_at;
    let { error } = await api.from(op.table).upsert(row, { onConflict: 'id' });
    const message = `${error?.message || ''} ${error?.details || ''}`;
    if (error && op.table === 'workout_sessions' && /paused_at|paused_seconds|schema cache/i.test(message)) {
      delete row.paused_at;
      delete row.paused_seconds;
      ({ error } = await api.from(op.table).upsert(row, { onConflict: 'id' }));
      if (!error) showError(t('pauseColumn'));
    } else if (error && op.table === 'workout_exercises' && /photo_path|cue_en|cue_pt|setup_note|bar_kg|tracking_type|schema cache/i.test(message)) {
      delete row.photo_path;
      delete row.cue_en;
      delete row.cue_pt;
      delete row.setup_note;
      delete row.bar_kg;
      delete row.tracking_type;
      ({ error } = await api.from(op.table).upsert(row, { onConflict: 'id' }));
      if (!error) showError(t('photoColumn'));
    } else if (error && op.table === 'workout_sets' && /duration_seconds|speed_kph|incline_pct|level|schema cache/i.test(message)) {
      delete row.duration_seconds;
      delete row.speed_kph;
      delete row.incline_pct;
      delete row.level;
      ({ error } = await api.from(op.table).upsert(row, { onConflict: 'id' }));
      if (!error) showError(t('trackingColumn'));
    } else if (error && /superset_key|schema cache/i.test(message) && (op.table === 'workout_session_exercises' || op.table === 'workout_routine_items')) {
      delete row.superset_key;
      ({ error } = await api.from(op.table).upsert(row, { onConflict: 'id' }));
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

  function exerciseForSet(set) {
    const entry = (bundle.sessionExercises || []).find((row) => row.id === set?.session_exercise_id);
    return entry ? model().exerciseMap(bundle).get(entry.exercise_id) : null;
  }

  function minutesField(set, exercise, countUnit) {
    const minutes = model().durationMinutesOf(set, model().trackingTypeOf(exercise), countUnit);
    return minutes == null ? '' : model().formatNumber(minutes);
  }

  function secondsField(set, exercise, countUnit) {
    const seconds = model().durationSecondsOf(set, model().trackingTypeOf(exercise), countUnit);
    return seconds == null ? '' : String(seconds);
  }

  function speedField(kph) {
    if (kph == null) return '';
    return model().formatNumber(model().displaySpeed(kph, lang));
  }

  function commitSet(id, patch, element) {
    const set = (bundle.sets || []).find((row) => row.id === id);
    if (!set) return;
    const entry = (bundle.sessionExercises || []).find((row) => row.id === set.session_exercise_id);
    const exercise = exerciseForSet(set);
    const type = model().trackingTypeOf(exercise);
    const parsed = model().parseTrackedDraft({
      weight: patch.weight != null ? patch.weight : weightField(set.weight_kg),
      reps: patch.reps != null ? patch.reps : (set.reps == null ? '' : String(set.reps)),
      seconds: patch.seconds != null ? patch.seconds : secondsField(set, exercise, entry?.count_unit),
      minutes: patch.minutes != null ? patch.minutes : minutesField(set, exercise, entry?.count_unit),
      speed: patch.speed != null ? patch.speed : speedField(set.speed_kph),
      incline: patch.incline != null ? patch.incline : (set.incline_pct == null ? '' : String(set.incline_pct)),
      level: patch.level != null ? patch.level : (set.level == null ? '' : String(set.level)),
      rpe: patch.rpe != null ? patch.rpe : (set.rpe == null ? '' : String(set.rpe))
    }, lang, exercise);
    if (parsed.errors.length) {
      if (element) setSync(model().isCardioType(type) ? t('checkCardio') : t('checkSet'));
      return;
    }
    const next = {
      ...set,
      weight_kg: parsed.weight_kg,
      reps: parsed.reps,
      rpe: parsed.rpe,
      duration_seconds: parsed.duration_seconds,
      speed_kph: parsed.speed_kph,
      incline_pct: parsed.incline_pct,
      level: parsed.level
    };
    mutate([upsertOp('workout_sets', next)], { paintNow: false });
    syncIdleDurationTimer(id);
    if (!element) return;
    if (patch.weight != null) element.value = weightField(next.weight_kg);
    if (patch.reps != null) element.value = next.reps == null ? '' : String(next.reps);
    if (patch.seconds != null) element.value = next.duration_seconds == null ? '' : String(next.duration_seconds);
    if (patch.minutes != null) element.value = minutesField(next, exercise, entry?.count_unit);
    if (patch.speed != null) element.value = speedField(next.speed_kph);
    if (patch.incline != null) element.value = next.incline_pct == null ? '' : String(next.incline_pct);
    if (patch.level != null) element.value = next.level == null ? '' : String(next.level);
    if (patch.rpe != null) element.value = next.rpe == null ? '' : String(next.rpe);
  }

  function visibleSetPatch(id) {
    const patch = {};
    for (const field of ['weight', 'reps', 'rpe', 'seconds', 'minutes', 'speed', 'incline', 'level']) {
      const input = document.querySelector(`[data-field="${CSS.escape(field)}"][data-id="${CSS.escape(id)}"]`);
      if (input) patch[field] = input.value;
    }
    return patch;
  }

  function commitVisibleSetFields(id) {
    if (!id) return;
    const patch = visibleSetPatch(id);
    if (Object.keys(patch).length) commitSet(id, patch);
  }

  function timerWasUsed(state) {
    return Boolean(state && (state.running || state.held || state.used));
  }

  function syncIdleDurationTimer(id) {
    const set = (bundle.sets || []).find((row) => row.id === id);
    if (!set) return;
    const entry = (bundle.sessionExercises || []).find((row) => row.id === set.session_exercise_id);
    const exercise = exerciseForSet(set);
    const type = model().trackingTypeOf(exercise);
    const seconds = model().durationSecondsOf(set, type, entry?.count_unit) || 0;
    if (model().isCardioType(type) && cardioTimers[id] && !cardioTimers[id].running && !timerWasUsed(cardioTimers[id])) {
      cardioTimers[id] = { ...cardioTimers[id], elapsed: seconds };
    }
  }

  function adoptTypedDuration(id) {
    const set = (bundle.sets || []).find((row) => row.id === id);
    if (!set) return;
    const entry = (bundle.sessionExercises || []).find((row) => row.id === set.session_exercise_id);
    const exercise = exerciseForSet(set);
    const type = model().trackingTypeOf(exercise);
    const seconds = model().durationSecondsOf(set, type, entry?.count_unit) || 0;
    if (model().isCardioType(type) && cardioTimers[id] && !cardioTimers[id].running) {
      cardioTimers[id] = { ...cardioTimers[id], elapsed: seconds };
    }
    if (type === 'timed_hold' && holdTimers[id] && !holdTimers[id].running) {
      holdTimers[id] = { ...holdTimers[id], elapsed: seconds };
    }
    paintLiveClocks();
  }

  function captureActiveField() {
    const node = document.activeElement;
    if (!node?.dataset?.field) return;
    const field = node.dataset.field;
    if (['weight', 'reps', 'rpe', 'seconds', 'minutes', 'speed', 'incline', 'level'].includes(field)) {
      markTypedField(node.dataset.id, field);
      commitSet(node.dataset.id, { [field]: node.value });
    }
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

  function paintElapsed(session) {
    const seconds = session ? sessionClockSeconds(session) : 0;
    const label = session ? model().formatDuration(seconds) : '00:00';
    for (const id of ['workout-elapsed', 'workout-elapsed-live']) {
      const node = $(id);
      if (node) node.textContent = label;
    }
    const focusClock = $('workout-focus-time');
    if (focusClock && session) {
      focusClock.textContent = model().formatSessionClock(seconds);
    }
    if (session) paintFocusStats(session);
    paintLiveClocks();
  }

  function timerSeconds(state) {
    if (!state) return 0;
    const extra = state.running && state.startedAt ? Math.max(0, Math.floor((Date.now() - state.startedAt) / 1000)) : 0;
    return Math.max(0, (state.elapsed || 0) + extra);
  }

  function paintLiveClocks() {
    document.querySelectorAll('[data-hold-clock]').forEach((node) => {
      const state = holdTimers[node.dataset.holdClock];
      node.textContent = model().formatClock(timerSeconds(state));
    });
    document.querySelectorAll('[data-cardio-clock]').forEach((node) => {
      const state = cardioTimers[node.dataset.cardioClock];
      node.textContent = model().formatClock(timerSeconds(state));
    });
  }

  function paintFocusStats(session) {
    if (!session) return;
    const stats = model().sessionLiveStats(bundle, session, new Date());
    const volume = $('workout-focus-volume');
    const reps = $('workout-focus-reps');
    if (volume) volume.textContent = model().formatVolume(stats.volumeKg, lang);
    if (reps) reps.textContent = String(stats.reps);
  }

  function ensureTicks() {
    if (tickTimer) return;
    const liveHold = Object.values(holdTimers).some((row) => row.running) || Object.values(cardioTimers).some((row) => row.running);
    if (!active() && !rest && !liveHold) return;
    tickTimer = setInterval(() => {
      const session = active();
      paintElapsed(session);
      paintRest();
      paintLiveClocks();
      const liveHold = Object.values(holdTimers).some((row) => row.running) || Object.values(cardioTimers).some((row) => row.running);
      if (!session && !rest && !liveHold) {
        clearInterval(tickTimer);
        tickTimer = null;
      }
    }, 250);
  }

  function stopTimers() {
    clearInterval(tickTimer);
    clearTimeout(flushTimer);
    clearRestAlarm();
    releaseAudio();
    tickTimer = null;
    flushTimer = null;
  }

  function soundOn() {
    try { return localStorage.getItem(SOUND_KEY) !== 'off'; } catch (error) { return true; }
  }

  function userRestSeconds() {
    try {
      const raw = localStorage.getItem(REST_SECONDS_KEY);
      if (raw == null || raw === '') return model().REST_DEFAULT_SECONDS;
      return model().clampRestSeconds(raw);
    } catch (error) {
      return model().REST_DEFAULT_SECONDS;
    }
  }

  function restMode() {
    try { return model().restModeOf(localStorage.getItem(REST_MODE_KEY)); } catch (error) { return 'user'; }
  }

  function saveRestSeconds(value) {
    const seconds = model().clampRestSeconds(value);
    try { localStorage.setItem(REST_SECONDS_KEY, String(seconds)); } catch (error) { /* storage off */ }
    return seconds;
  }

  function saveRestMode(value) {
    const mode = model().restModeOf(value);
    try { localStorage.setItem(REST_MODE_KEY, mode); } catch (error) { /* storage off */ }
    return mode;
  }

  function restPrefLabel() {
    return fillCopy('restPref', { time: model().formatRest(userRestSeconds()) });
  }

  function restSecondsForEntry(entry) {
    const exercise = entry ? model().exerciseMap(bundle).get(entry.exercise_id) : null;
    return model().restSecondsForLoggedSet({
      mode: restMode(),
      userSeconds: userRestSeconds(),
      entry,
      exercise
    });
  }

  function setAudioSessionType(type) {
    try {
      if (typeof navigator !== 'undefined' && navigator.audioSession) {
        navigator.audioSession.type = type;
        return true;
      }
    } catch (error) { /* older browsers ignore audio session hints */ }
    return false;
  }

  function setAmbientAudioSession() {
    setAudioSessionType('ambient');
  }

  function setTransientAudioSession() {
    if (!setAudioSessionType('transient')) setAmbientAudioSession();
  }

  function releaseAudio() {
    if (audioReleaseTimer) {
      clearTimeout(audioReleaseTimer);
      audioReleaseTimer = null;
    }
    if (audioCtx) {
      try {
        if (audioCtx.state === 'running' && audioCtx.suspend) {
          const suspended = audioCtx.suspend();
          if (suspended && typeof suspended.catch === 'function') suspended.catch(() => {});
        }
      } catch (error) { /* audio can already be closed */ }
    }
    setAmbientAudioSession();
  }

  function releaseAudioSoon() {
    if (audioReleaseTimer) clearTimeout(audioReleaseTimer);
    audioReleaseTimer = setTimeout(() => {
      audioReleaseTimer = null;
      releaseAudio();
    }, 2200);
  }

  function alertAudioSrc() {
    return `${assetUrl('assets/workout-alert.wav')}?v=20261230a`;
  }

  function ensureAlertAudio() {
    if (alertAudio || typeof Audio !== 'function') return alertAudio;
    try {
      alertAudio = new Audio(alertAudioSrc());
      alertAudio.preload = 'auto';
      alertAudio.setAttribute('playsinline', '');
      alertAudio.volume = 1;
    } catch (error) {
      alertAudio = null;
    }
    return alertAudio;
  }

  function unlockAlertAudio() {
    if (!soundOn()) return;
    const node = ensureAlertAudio();
    if (!node) return;
    try {
      node.muted = true;
      const played = node.play();
      const finish = () => {
        try {
          node.pause();
          node.currentTime = 0;
        } catch (error) { /* already stopped */ }
        node.muted = false;
      };
      if (played && typeof played.then === 'function') played.then(finish).catch(() => { node.muted = false; });
      else finish();
    } catch (error) {
      try { node.muted = false; } catch (ignore) { /* audio stays locked until the next tap */ }
    }
  }

  function primeAudio(sessionType) {
    if (!soundOn()) return;
    unlockAlertAudio();
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    try {
      if (sessionType === 'transient') setTransientAudioSession();
      else setAmbientAudioSession();
      if (!audioCtx) audioCtx = new Ctx();
      if (audioCtx.state === 'suspended' && audioCtx.resume) {
        const resumed = audioCtx.resume();
        if (resumed && typeof resumed.catch === 'function') resumed.catch(() => {});
      }
      const buffer = audioCtx.createBuffer(1, 1, 22050);
      const source = audioCtx.createBufferSource();
      source.buffer = buffer;
      source.connect(audioCtx.destination);
      source.start(0);
    } catch (error) { /* audio stays locked until the next tap */ }
  }

  function tone(when, frequency, length, peak, type) {
    if (!audioCtx) return;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    const level = peak == null ? 0.18 : peak;
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(frequency, when);
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(level, when + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + length);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(when);
    osc.stop(when + length + 0.02);
  }

  function restAlertHidden() {
    return document.hidden || document.visibilityState === 'hidden';
  }

  function softAlertNote(when, frequency, duration, decay, dest) {
    if (!audioCtx) return;
    const mix = audioCtx.createGain();
    mix.gain.setValueAtTime(0.0001, when);
    mix.gain.exponentialRampToValueAtTime(0.89, when + 0.004);
    mix.gain.exponentialRampToValueAtTime(Math.max(0.0001, 0.89 * Math.exp(-duration / decay)), when + duration);
    mix.connect(dest);
    for (const [mult, level] of [[1, 1], [3, 0.2]]) {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(frequency * mult, when);
      gain.gain.setValueAtTime(level, when);
      osc.connect(gain);
      gain.connect(mix);
      osc.start(when);
      osc.stop(when + duration + 0.02);
    }
  }

  function playUrgentWebAudio() {
    if (!soundOn() || !audioCtx || audioCtx.state !== 'running') {
      releaseAudio();
      return false;
    }
    const now = audioCtx.currentTime;
    const compressor = audioCtx.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(-18, now);
    compressor.knee.setValueAtTime(12, now);
    compressor.ratio.setValueAtTime(3, now);
    compressor.attack.setValueAtTime(0.006, now);
    compressor.release.setValueAtTime(0.16, now);
    const master = audioCtx.createGain();
    master.gain.setValueAtTime(0.89, now);
    compressor.connect(master);
    master.connect(audioCtx.destination);
    softAlertNote(now, 1047, 0.09, 0.08, compressor);
    softAlertNote(now + 0.16, 1047, 0.09, 0.08, compressor);
    softAlertNote(now + 0.32, 1568, 0.28, 0.2, compressor);
    releaseAudioSoon();
    return true;
  }

  function playUrgentAlert() {
    if (!soundOn()) return false;
    setAmbientAudioSession();
    const node = ensureAlertAudio();
    if (node) {
      try {
        node.muted = false;
        node.volume = 1;
        node.currentTime = 0;
        const played = node.play();
        if (played && typeof played.then === 'function') {
          played.catch(() => { playUrgentWebAudio(); });
          if (rest) rest.chimed = true;
          return true;
        }
        if (rest) rest.chimed = true;
        return true;
      } catch (error) { /* fall through to Web Audio */ }
    }
    if (!audioCtx) primeAudio('ambient');
    if (audioCtx && audioCtx.state === 'suspended' && audioCtx.resume) {
      const resumed = audioCtx.resume();
      if (resumed && typeof resumed.then === 'function') {
        resumed.then(() => playUrgentWebAudio()).catch(() => { releaseAudio(); });
        if (rest) rest.chimed = true;
        return true;
      }
    }
    const played = playUrgentWebAudio();
    if (played && rest) rest.chimed = true;
    return played;
  }

  function playRestChime() {
    return playUrgentAlert();
  }

  function playSetCheckBeep() {
    if (!soundOn()) return;
    setAmbientAudioSession();
    primeAudio();
    if (!audioCtx) return;
    const start = () => {
      if (!audioCtx || audioCtx.state !== 'running') return;
      tone(audioCtx.currentTime, 1240, 0.08);
      releaseAudioSoon();
    };
    if (audioCtx.state === 'suspended' && audioCtx.resume) {
      const resumed = audioCtx.resume();
      if (resumed && typeof resumed.then === 'function') {
        resumed.then(start).catch(() => {});
        return;
      }
    }
    start();
  }

  function restNoticeOptions() {
    const session = active();
    const cue = session ? model().restDoneCue(bundle, session, lang, focusId) : null;
    return {
      title: t('restDoneNoticeTitle'),
      options: {
        body: model().restDoneNoticeBody(cue, lang) || t('restDoneNoticeBody'),
        tag: 'family-os-rest-done',
        silent: false,
        renotify: true
      }
    };
  }

  function notifyRestDone() {
    try {
      if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
      const noticeSpec = restNoticeOptions();
      const showPageNotice = () => {
        const notice = new Notification(noticeSpec.title, noticeSpec.options);
        if (notice && typeof notice.close === 'function') {
          setTimeout(() => {
            try { notice.close(); } catch (error) { /* notification can already be gone */ }
          }, 8000);
        }
      };
      const worker = navigator.serviceWorker;
      if (worker && worker.controller && typeof worker.getRegistration === 'function') {
        worker.getRegistration().then((reg) => {
          if (reg && typeof reg.showNotification === 'function') {
            return reg.showNotification(noticeSpec.title, noticeSpec.options);
          }
          showPageNotice();
          return null;
        }).catch(() => { showPageNotice(); });
        return;
      }
      showPageNotice();
    } catch (error) { /* notifications stay optional */ }
  }

  function notificationState() {
    if (typeof Notification === 'undefined') return 'unsupported';
    return Notification.permission || 'default';
  }

  function enableRestNotifications() {
    try {
      if (typeof Notification === 'undefined' || typeof Notification.requestPermission !== 'function') {
        paint();
        return;
      }
      const result = Notification.requestPermission();
      if (result && typeof result.then === 'function') {
        result.then(() => paint()).catch(() => paint());
        return;
      }
      paint();
    } catch (error) {
      paint();
    }
  }

  function restFlashNode() {
    let node = $('workout-rest-flash');
    if (node) return node;
    node = document.createElement('button');
    node.id = 'workout-rest-flash';
    node.className = 'wo-rest-flash is-hidden';
    node.type = 'button';
    node.setAttribute('aria-live', 'assertive');
    document.body.append(node);
    node.addEventListener('click', () => dismissRestFlash());
    return node;
  }

  function showRestFlash() {
    const node = restFlashNode();
    node.textContent = t('restOverGo');
    node.classList.remove('is-hidden');
    document.body.classList.add('wo-rest-flash-on');
  }

  function hideRestFlash() {
    const node = $('workout-rest-flash');
    if (node) node.classList.add('is-hidden');
    document.body.classList.remove('wo-rest-flash-on');
  }

  function dismissRestFlash() {
    if (rest) rest.alertDismissed = true;
    hideRestFlash();
    persistRest();
  }

  function syncRestFlash() {
    if (rest && rest.fired && !rest.alertDismissed) showRestFlash();
    else hideRestFlash();
  }

  function playRestChimeNow() {
    if (rest) rest.chimed = true;
    if (!soundOn()) return;
    playUrgentAlert();
  }

  function beep() {
    try {
      if (navigator.vibrate) navigator.vibrate([240, 90, 240, 90, 480]);
    } catch (error) { /* vibration is optional */ }
    notifyRestDone();
    if (restAlertHidden()) {
      if (rest) rest.chimed = !soundOn();
      return;
    }
    playRestChimeNow();
  }

  function playMissedRestChime() {
    if (!rest || !rest.fired || rest.chimed || restAlertHidden()) return;
    const done = (rest.frozen != null && rest.frozen <= 0)
      || (rest.deadline != null && rest.deadline <= Date.now());
    if (!done) return;
    playRestChimeNow();
    if (rest && !soundOn()) rest.chimed = true;
    persistRest();
  }

  function clearRestAlarm() {
    if (!restAlarmTimer) return;
    clearTimeout(restAlarmTimer);
    restAlarmTimer = null;
    restAlarmDeadline = null;
  }

  function scheduleRestAlarm() {
    if (!rest || rest.frozen != null || rest.fired || rest.deadline == null) {
      clearRestAlarm();
      return;
    }
    if (restAlarmTimer && restAlarmDeadline === rest.deadline) return;
    clearRestAlarm();
    const wait = Math.max(0, rest.deadline - Date.now());
    restAlarmDeadline = rest.deadline;
    restAlarmTimer = setTimeout(() => {
      restAlarmTimer = null;
      restAlarmDeadline = null;
      paintRest();
    }, wait);
  }

  function markTypedField(id, field) {
    if (!id || !field) return;
    if (!typedSetFields[id]) typedSetFields[id] = {};
    typedSetFields[id][field] = true;
  }

  function currentOpenSet(sets) {
    return (sets || []).find((set) => !set.is_done && !set.is_warmup)
      || (sets || []).find((set) => !set.is_done)
      || null;
  }

  function nextTargetBar(set, target) {
    if (!set || !target) return null;
    const bar = el('div', 'wo-next-target');
    const copy = el('div', 'wo-next-target-copy');
    copy.append(el('span', 'wo-next-target-kicker', t('nextSetTarget')));
    copy.append(el('strong', '', target.label || ''));
    if (target.badge) copy.append(el('em', 'wo-next-target-badge', target.badge));
    bar.append(copy);
    const apply = actionButton('button secondary wo-next-target-apply', t('useTarget'), 'apply-target', { id: set.id });
    apply.setAttribute('aria-label', `${t('useTarget')}: ${target.label || ''}`);
    bar.append(apply);
    return bar;
  }

  async function syncWakeLock() {
    if (!navigator.wakeLock || typeof navigator.wakeLock.request !== 'function') return;
    const want = (Boolean(active()) || Boolean(rest)) && document.visibilityState === 'visible';
    try {
      if (want && !wakeLock) {
        wakeLock = await navigator.wakeLock.request('screen');
        wakeLock.addEventListener('release', () => { wakeLock = null; });
      } else if (!want && wakeLock) {
        await wakeLock.release();
        wakeLock = null;
      }
    } catch (error) { /* the screen may still sleep on this phone */ }
  }

  function holdRest() {
    if (!rest || rest.frozen != null) return;
    clearRestAlarm();
    rest = {
      frozen: Math.max(0, Math.ceil((rest.deadline - Date.now()) / 1000)),
      total: rest.total,
      label: rest.label,
      fired: rest.fired,
      chimed: rest.chimed,
      alertDismissed: rest.alertDismissed
    };
    persistRest();
  }

  function releaseRest() {
    if (!rest || rest.frozen == null) return;
    if (rest.frozen <= 0) {
      rest = null;
      persistRest();
      paintRest();
      return;
    }
    rest = {
      deadline: Date.now() + rest.frozen * 1000,
      total: rest.total,
      label: rest.label,
      fired: rest.fired,
      chimed: rest.chimed,
      alertDismissed: rest.alertDismissed
    };
    persistRest();
    scheduleRestAlarm();
  }

  function paintRing(remain) {
    const fill = $('workout-rest-ring');
    if (!fill) return;
    const total = Math.max(1, Number(rest?.total) || remain || 1);
    const ratio = Math.max(0, Math.min(1, remain / total));
    fill.style.width = `${Math.round(ratio * 1000) / 10}%`;
  }

  function syncRestChrome(done) {
    const skip = $('workout-rest-skip');
    const dismiss = $('workout-rest-dismiss');
    const minus = $('workout-rest-minus');
    const plus = $('workout-rest-plus');
    const mute = $('workout-rest-mute');
    if (skip) skip.textContent = done ? restEndButtonLabel() : t('skip');
    if (dismiss) {
      dismiss.textContent = t('dismiss');
      dismiss.classList.toggle('is-hidden', !done);
    }
    if (minus) minus.classList.toggle('is-hidden', Boolean(done));
    if (plus) plus.classList.toggle('is-hidden', Boolean(done));
    if (mute) {
      mute.textContent = soundOn() ? t('mute') : t('unmute');
      mute.setAttribute('aria-pressed', soundOn() ? 'true' : 'false');
    }
  }

  function paintRest() {
    const box = $('workout-rest');
    const resting = Boolean(rest);
    document.body.classList.toggle('wo-resting', resting);
    if (!box) return;
    if (!rest) {
      clearRestAlarm();
      box.classList.add('is-hidden');
      box.classList.remove('is-done');
      hideRestFlash();
      return;
    }
    if (!active()) {
      rest = null;
      persistRest();
      clearRestAlarm();
      box.classList.add('is-hidden');
      box.classList.remove('is-done');
      hideRestFlash();
      document.body.classList.remove('wo-resting');
      return;
    }
    box.classList.remove('is-hidden');
    const clock = $('workout-rest-clock');
    const label = $('workout-rest-label');
    if (rest.frozen != null) {
      if (clock) clock.textContent = model().formatRest(rest.frozen);
      if (label) label.textContent = t('rest');
      paintRing(rest.frozen);
      box.classList.toggle('is-done', rest.frozen <= 0);
      syncRestChrome(rest.frozen <= 0);
      syncRestFlash();
      return;
    }
    const remain = Math.ceil((rest.deadline - Date.now()) / 1000);
    if (remain <= 0) {
      clearRestAlarm();
      if (clock) clock.textContent = '0:00';
      if (label) label.textContent = t('restDoneAlert');
      paintRing(0);
      box.classList.add('is-done');
      syncRestChrome(true);
      if (!rest.fired) {
        rest.fired = true;
        rest.alertDismissed = false;
        persistRest();
        beep();
      }
      syncRestFlash();
    } else {
      if (clock) clock.textContent = model().formatRest(remain);
      if (label) label.textContent = restRunningLabel();
      paintRing(remain);
      box.classList.remove('is-done');
      syncRestChrome(false);
      hideRestFlash();
      scheduleRestAlarm();
    }
  }

  function shiftRest(delta) {
    if (!rest) return;
    if (soundOn()) primeAudio();
    if (rest.frozen != null) {
      rest.frozen = Math.max(0, rest.frozen + delta);
      rest.total = Math.max(Number(rest.total) || 0, rest.frozen);
      rest.fired = false;
      rest.chimed = false;
      rest.alertDismissed = false;
      persistRest();
      paintRest();
      return;
    }
    rest.deadline = Math.max(Date.now(), rest.deadline + delta * 1000);
    const remain = Math.max(0, Math.ceil((rest.deadline - Date.now()) / 1000));
    rest.total = Math.max(Number(rest.total) || 0, remain);
    rest.fired = false;
    rest.chimed = false;
    rest.alertDismissed = false;
    persistRest();
    paintRest();
  }

  function paintSetProgress(session) {
    const bar = $('workout-progress');
    if (!bar) return;
    if (!session) {
      bar.classList.add('is-hidden');
      bar.setAttribute('aria-valuenow', '0');
      return;
    }
    let total = 0;
    let done = 0;
    for (const entry of model().sessionExercisesFor(bundle, session.id)) {
      for (const set of model().setsFor(bundle, entry.id)) {
        total += 1;
        if (set.is_done) done += 1;
      }
    }
    const pct = total ? Math.round((done / total) * 100) : 0;
    bar.classList.toggle('is-hidden', !total);
    bar.setAttribute('aria-valuemin', '0');
    bar.setAttribute('aria-valuemax', String(total || 0));
    bar.setAttribute('aria-valuenow', String(done));
    bar.setAttribute('aria-valuetext', `${done} of ${total} sets`);
    const fill = $('workout-progress-fill');
    if (fill) fill.style.width = `${pct}%`;
  }

  function armRest(entry) {
    const seconds = restSecondsForEntry(entry);
    if (!seconds) return;
    const exercise = model().exerciseMap(bundle).get(entry.exercise_id);
    rest = {
      deadline: Date.now() + seconds * 1000,
      total: seconds,
      label: model().nameOf(exercise, lang),
      fired: false,
      chimed: false,
      alertDismissed: false
    };
    hideRestFlash();
    if (soundOn()) primeAudio();
    persistRest();
    paintRest();
    scheduleRestAlarm();
    ensureTicks();
  }

  function focusEntry(id) {
    if (!id) return;
    focusId = id;
    persist();
    paint();
    window.scrollTo(0, 0);
  }

  function sessionEntries(session) {
    return session ? model().sessionExercisesFor(bundle, session.id) : [];
  }

  function currentFocus(session) {
    const entries = sessionEntries(session);
    if (!entries.length) return null;
    const found = entries.find((row) => row.id === focusId);
    return found || entries[0];
  }

  function fillCopy(key, values) {
    return t(key).replace(/\{(\w+)\}/g, (_, name) => (values[name] == null ? '' : String(values[name])));
  }

  function noteFocusVisit(entry) {
    if (!entry || focusVisitId === entry.id) return;
    focusVisitId = entry.id;
    focusVisitWasComplete = model().entryIsComplete(bundle, entry.id);
  }

  function userIsEditing() {
    const node = document.activeElement;
    return Boolean(node && node.matches && node.matches('input, textarea, select'));
  }

  function clearAdvance() {
    if (advanceTimer) clearTimeout(advanceTimer);
    advanceTimer = null;
    advanceNotice = '';
    advanceNextId = null;
  }

  function finishAutoAdvance() {
    if (!advanceNextId) return;
    if (userIsEditing() || listOpen || exitOpen || restPrefOpen) {
      advanceTimer = setTimeout(finishAutoAdvance, 280);
      return;
    }
    const nextId = advanceNextId;
    clearAdvance();
    focusId = nextId;
    persist();
    paint();
    window.scrollTo(0, 0);
  }

  function scheduleAutoAdvance(session, entry) {
    if (!session || !entry) return;
    if (focusVisitWasComplete) return;
    if (!model().entryIsComplete(bundle, entry.id)) return;
    const next = model().nextUncompletedEntry(bundle, sessionEntries(session), entry.id);
    if (!next) return;
    const exercise = model().exerciseMap(bundle).get(entry.exercise_id);
    const nextExercise = model().exerciseMap(bundle).get(next.exercise_id);
    advanceNotice = fillCopy('advanceNotice', {
      name: exercise ? model().nameOf(exercise, lang) : t('name'),
      next: nextExercise ? model().nameOf(nextExercise, lang) : t('name')
    });
    advanceNextId = next.id;
    if (advanceTimer) clearTimeout(advanceTimer);
    advanceTimer = setTimeout(() => {
      advanceTimer = null;
      finishAutoAdvance();
    }, userIsEditing() ? 280 : 800);
  }

  function captureFocus() {
    const node = document.activeElement;
    if (node?.dataset?.field && node.dataset.id) {
      keepFocus = {
        field: node.dataset.field,
        id: node.dataset.id,
        start: node.selectionStart,
        end: node.selectionEnd
      };
      return;
    }
    if (!keepFocus) keepFocus = null;
  }

  function restoreFocus() {
    if (!keepFocus?.field || !keepFocus.id) {
      keepFocus = null;
      return false;
    }
    const next = document.querySelector(`[data-field="${CSS.escape(keepFocus.field)}"][data-id="${CSS.escape(keepFocus.id)}"]`);
    const saved = keepFocus;
    keepFocus = null;
    if (!next) return false;
    restoringFocus = true;
    next.focus({ preventScroll: true });
    restoringFocus = false;
    if (typeof saved.start === 'number' && typeof saved.end === 'number' && next.setSelectionRange) {
      try { next.setSelectionRange(saved.start, saved.end); } catch (error) { /* some inputs skip selection */ }
    }
    return document.activeElement === next;
  }

  function restRunningLabel() {
    const session = active();
    const entry = session ? currentFocus(session) : null;
    const cue = session ? model().restNextCue(bundle, session, entry?.id, lang) : null;
    return cue?.label || t('rest');
  }

  function restEndButtonLabel() {
    const session = active();
    const entry = session ? currentFocus(session) : null;
    const action = session ? model().restEndAction(bundle, session, entry?.id, lang) : null;
    return action?.label || t('nextSet');
  }

  function focusOpenSet(nextSet) {
    const target = nextSet
      ? (document.querySelector(`[data-field="reps"][data-id="${nextSet.id}"]`)
        || document.querySelector(`[data-field="seconds"][data-id="${nextSet.id}"]`)
        || document.querySelector(`[data-field="minutes"][data-id="${nextSet.id}"]`)
        || document.querySelector(`[data-act="set-done"][data-id="${nextSet.id}"]`))
      : document.querySelector('.wo-focus-nav');
    if (!target) return;
    try { target.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (error) { target.scrollIntoView(); }
    if (target.matches?.('input')) {
      try { target.focus({ preventScroll: true }); } catch (error) { target.focus(); }
    }
  }

  function goToNextOpenSet() {
    const session = active();
    if (!session) return;
    const entry = currentFocus(session);
    const action = model().restEndAction(bundle, session, entry?.id, lang);
    if (!action || action.kind === 'same') {
      const nextSet = entry ? model().setsFor(bundle, entry.id).find((row) => !row.is_done) : null;
      focusOpenSet(nextSet);
      return;
    }
    if (action.kind === 'finish') {
      requestFinishWorkout();
      return;
    }
    if (action.targetId) {
      clearAdvance();
      focusId = action.targetId;
      persist();
      paint();
      window.scrollTo(0, 0);
    }
  }

  let listOpenTimer = null;

  function clearListOpenTimer() {
    if (!listOpenTimer) return;
    clearTimeout(listOpenTimer);
    listOpenTimer = null;
  }

  function scrollNextSetIntoView(entryId) {
    const sets = entryId ? model().setsFor(bundle, entryId) : [];
    const next = currentOpenSet(sets);
    const card = next
      ? (document.querySelector(`[data-act="set-done"][data-id="${next.id}"]`)?.closest('.wo-focus-set')
        || document.querySelector(`[data-act="set-done"][data-id="${next.id}"]`))
      : null;
    if (!card) return;
    const stick = document.querySelector('.wo-focus-stick');
    const top = Math.round((stick?.getBoundingClientRect().bottom || 0) + 8);
    const restBox = document.getElementById('workout-rest');
    const restTop = restBox && !restBox.classList.contains('is-hidden')
      ? restBox.getBoundingClientRect().top
      : window.innerHeight;
    const box = card.getBoundingClientRect();
    let delta = box.top - top;
    if (box.bottom - delta > restTop - 8) delta = box.bottom - (restTop - 8);
    if (Math.abs(delta) < 2) return;
    try { window.scrollBy({ top: delta, behavior: 'smooth' }); } catch (error) { window.scrollBy(0, delta); }
  }

  function scheduleExerciseListOpen(entryId) {
    clearListOpenTimer();
    listOpenTimer = setTimeout(() => {
      listOpenTimer = null;
      const session = active();
      if (!session || focusId !== entryId) return;
      if (!model().entryIsComplete(bundle, entryId)) return;
      if (listOpen || exitOpen || restPrefOpen) return;
      listOpen = true;
      persist();
      paint();
    }, 350);
  }

  function requestFinishWorkout() {
    const session = active();
    if (!session) return;
    const progress = model().sessionExerciseProgress(bundle, session.id);
    if (progress.remaining > 0 && !staleSession(session)) {
      pendingFinish = progress;
      paint();
      return;
    }
    pendingFinish = null;
    finishWorkout();
  }

  function finishConfirm() {
    const box = el('div', 'wo-finish-confirm');
    box.append(el('p', '', fillCopy('finishAsk', { n: pendingFinish.remaining, total: pendingFinish.total })));
    const actions = el('div', 'wo-finish-actions');
    actions.append(actionButton('button secondary', t('cancel'), 'cancel-finish'));
    actions.append(actionButton('button primary', t('endWorkout'), 'confirm-finish'));
    box.append(actions);
    return box;
  }

  function plannedItem(session, entry) {
    const routine = (bundle.routines || []).find((row) => row.id === session?.routine_id);
    if (!routine || !entry) return null;
    return model().itemsFor(bundle, routine.id).find((item) => item.exercise_id === entry.exercise_id) || null;
  }

  function barName(exercise) {
    const slug = exercise?.slug || '';
    if (slug === 'smith-machine-squat') return t('smithBar');
    if (slug === 'leg-press-45') return t('sledWord');
    if (slug.startsWith('hammer-') || slug === 'booty-builder-hip-thrust') return t('machineWord');
    return t('barWord');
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
      grid += `<line x1="${left}" x2="${width - right}" y1="${yy.toFixed(1)}" y2="${yy.toFixed(1)}" stroke="var(--chart-grid)" stroke-width="1" />`;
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

  function cyclePills(view) {
    const row = el('div', 'wo-cycle-pills');
    row.setAttribute('role', 'tablist');
    row.setAttribute('aria-label', t('cycleDays'));
    for (const day of view.days) {
      const cell = actionButton(`wo-cycle-pill${day.completed ? ' is-done' : ''}${day.selected ? ' is-selected' : ''}${day.isNext ? ' is-next' : ''}`, '', 'select-cycle-day', { id: day.id });
      cell.setAttribute('role', 'tab');
      cell.setAttribute('aria-selected', day.selected ? 'true' : 'false');
      cell.setAttribute('aria-label', `${day.label}${day.completed ? `, ${t('doneDay')}` : ''}: ${day.name}`);
      cell.append(el('span', '', day.label));
      if (day.completed) cell.append(el('em', 'wo-cycle-check', '✓'));
      row.append(cell);
    }
    return row;
  }

  function cyclePhoto(exercise) {
    const box = el('div', 'wo-cycle-photo');
    if (!exercise) return box;
    const visual = model().exerciseImage(exercise);
    if (visual.kind === 'custom') {
      const img = exerciseImg(visual.fallback, visual.fallback, visual.alt, true);
      box.append(img);
      attachCustomPhoto(visual.path, img);
      return box;
    }
    const src = visual.kind === 'photo' ? visual.primary : visual.fallback;
    box.append(exerciseImg(src, visual.fallback, visual.alt || model().nameOf(exercise, lang), true));
    return box;
  }

  function cycleExerciseCard(row) {
    const card = el('article', 'wo-cycle-card');
    const open = actionButton('wo-cycle-open', '', 'inspect', { kind: 'plan', id: row.item.id });
    open.append(cyclePhoto(row.exercise));
    const shade = el('div', 'wo-cycle-shade');
    const copy = el('div', 'wo-cycle-copy');
    const name = row.exercise ? model().nameOf(row.exercise, lang) : '';
    copy.append(el('strong', '', name));
    if (row.exercise?.muscle_group) copy.append(el('span', 'wo-muscle', model().muscleLabel(row.exercise.muscle_group, lang)));
    if (row.line) copy.append(el('p', 'wo-cycle-line', row.line));
    shade.append(copy);
    open.append(shade);
    open.setAttribute('aria-label', name ? `${t('details')}: ${name}` : t('details'));
    card.append(open);
    if (row.exercise) {
      const swapBtn = actionButton('wo-cycle-swap', '⇄', 'open-plan-swap', { id: row.item.id });
      swapBtn.setAttribute('aria-label', `${t('swap')}: ${name}`);
      card.append(swapBtn);
    }
    return card;
  }

  function weekDots(interactive) {
    const row = el('div', 'wo-dots');
    row.setAttribute('aria-label', t('thisWeek'));
    if (interactive) row.setAttribute('role', 'tablist');
    const pick = interactive ? viewDay() : today();
    for (const dot of model().weekStrip(bundle, today(), pick, lang)) {
      const cell = interactive
        ? actionButton(`wo-dot${dot.hit ? ' is-hit' : ''}${dot.active ? ' is-active' : ''}${dot.isToday ? ' is-today' : ''}${dot.isSelected ? ' is-selected' : ''}${dot.isFuture ? ' is-future' : ''}`, '', 'select-day', { date: dot.day })
        : el('div', `wo-dot${dot.hit ? ' is-hit' : ''}${dot.active ? ' is-active' : ''}${dot.isToday ? ' is-today' : ''}${dot.isFuture ? ' is-future' : ''}`);
      if (interactive) {
        cell.dataset.date = dot.day;
        cell.setAttribute('aria-pressed', dot.isSelected ? 'true' : 'false');
        cell.setAttribute('aria-label', `${dot.day}${dot.tag ? ` ${dot.tag}` : ''}`);
      }
      const mark = new Date(`${dot.day}T18:00:00Z`);
      cell.append(
        el('span', '', new Intl.DateTimeFormat(lang === 'pt' ? 'pt-BR' : 'en-US', { weekday: 'narrow', timeZone: 'UTC' }).format(mark)),
        el('strong', '', String(Number(dot.day.slice(8))))
      );
      if (dot.hit) cell.append(el('em', 'wo-dot-check', '✓'));
      if (dot.tag) cell.append(el('small', 'wo-dot-tag', dot.tag));
      row.append(cell);
    }
    return row;
  }

  function beatsLastSession(set, last) {
    if (!set?.is_done || set.is_warmup) return false;
    const previous = last || [];
    if (!previous.length) return false;
    const weight = Number(set.weight_kg) || 0;
    const reps = Number(set.reps) || 0;
    const bestWeight = Math.max(...previous.map((row) => Number(row.weight_kg) || 0));
    const bestReps = Math.max(...previous.map((row) => Number(row.reps) || 0));
    if (weight > bestWeight + 0.05 && reps >= bestReps) return true;
    if (reps > bestReps && weight + 0.05 >= bestWeight) return true;
    return false;
  }

  function exerciseBlocks(session, live) {
    const entries = model().sessionExercisesFor(bundle, session.id);
    const prs = model().prSetIds(bundle);
    const wrap = el('div', 'wo-blocks');
    if (!entries.length) wrap.append(el('p', 'small muted', t('emptySession')));
    let groupKey = '';
    let groupBox = null;
    for (const entry of entries) {
      const key = model().supersetKey(entry) || '';
      const card = exerciseCard(session, entry, prs, live);
      if (live && key) {
        if (key !== groupKey) {
          groupBox = el('div', 'wo-superset-group');
          groupBox.append(el('p', 'wo-ss wo-ss-label', t('superset')));
          wrap.append(groupBox);
          groupKey = key;
        }
        groupBox.append(card);
      } else {
        groupKey = '';
        groupBox = null;
        wrap.append(card);
      }
    }
    return wrap;
  }

  function exerciseCard(session, entry, prs, live) {
    const exercise = model().exerciseMap(bundle).get(entry.exercise_id);
    const sets = model().setsFor(bundle, entry.id);
    const last = model().lastWorkingSets(bundle, entry.exercise_id, session.id);
    const routine = (bundle.routines || []).find((row) => row.id === session.routine_id);
    const planned = routine ? model().itemsFor(bundle, routine.id).find((item) => item.exercise_id === entry.exercise_id) : null;
    const suggestion = model().suggestNext({
      lastSets: last,
      repMin: planned?.rep_min ?? (entry.count_unit === 'seconds' ? 30 : 8),
      repMax: planned?.rep_max ?? (entry.count_unit === 'seconds' ? 45 : 12),
      equipment: exercise?.equipment || 'other',
      lang
    });
    const card = el('article', `card wo-card${live ? ' is-live' : ''}`);
    card.dataset.entry = entry.id;
    const group = model().supersetKey(entry)
      ? model().sessionExercisesFor(bundle, session.id).filter((row) => model().supersetKey(row) === model().supersetKey(entry))
      : [];
    if (group.length > 1) card.classList.add('is-superset');
    const place = group.findIndex((row) => row.id === entry.id) + 1;
    if (live && exercise) card.append(heroMedia(exercise, entry, planned, group, place));
    const bucket = live ? el('div', 'wo-body') : card;
    if (!live) {
      const head = el('div', 'wo-card-head');
      const open = actionButton('wo-card-open', '', 'inspect', { kind: 'session', id: entry.id });
      if (exercise) open.append(photoBlock(exercise, 'thumb'));
      const titles = el('div', 'wo-card-titles');
      const exerciseName = exercise ? model().nameOf(exercise, lang) : t('name');
      titles.append(el('p', 'eyebrow', exercise ? model().muscleLabel(exercise.muscle_group, lang) : ''));
      titles.append(el('h3', '', exerciseName));
      open.append(titles, el('span', 'wo-chevron'));
      open.setAttribute('aria-label', `${t('details')}: ${exerciseName}`);
      head.append(open);
      card.append(head);
    } else {
      bucket.append(el('h3', 'wo-fallback-title', exercise ? model().nameOf(exercise, lang) : t('name')));
      const tools = el('div', 'wo-card-tools');
      const ordered = model().sessionExercisesFor(bundle, session.id);
      const index = ordered.findIndex((row) => row.id === entry.id);
      const next = ordered[index + 1];
      if (model().supersetKey(entry)) tools.append(actionButton('button secondary wo-swap', t('ungroup'), 'unlink-session', { id: entry.id }));
      else if (next) tools.append(actionButton('button secondary wo-swap', t('supersetNext'), 'link-session', { id: entry.id }));
      if (exercise?.is_custom) tools.append(actionButton('button secondary wo-swap', t('editExercise'), 'edit-exercise', { id: exercise.id }));
      if (tools.childElementCount) bucket.append(tools);
    }
    const cue = model().textOf(entry, lang, 'cue_en', 'cue_pt') || (exercise ? model().textOf(exercise, lang, 'cue_en', 'cue_pt') : '');
    if (cue) bucket.append(el('p', 'small muted', cue));
    if (exercise?.setup_note) bucket.append(el('p', 'small muted', `${t('setup')}: ${exercise.setup_note}`));
    if (!live && group.length > 1) bucket.append(el('p', 'wo-ss', `${t('superset')} ${place}/${group.length}`));
    bucket.append(el('p', 'wo-last', model().previousLine(last, lang, entry.count_unit, exercise)));
    if (live) bucket.append(el('p', 'wo-coach', model().suggestionLine(suggestion, lang, entry.count_unit, exercise)));
    sets.forEach((set, index) => bucket.append(setRow(set, entry, exercise, index, prs.has(set.id) || beatsLastSession(set, last))));
    const type = model().trackingTypeOf(exercise);
    bucket.append(actionButton('button secondary wo-add', model().isCardioType(type) ? t('addInterval') : t('addSet'), 'add-set', { id: entry.id }));
    const note = el('textarea', 'wo-note');
    note.rows = 2;
    note.placeholder = t('notes');
    note.value = entry.notes || '';
    note.dataset.field = 'entry-note';
    note.dataset.id = entry.id;
    bucket.append(note);
    if (live) card.append(bucket);
    return card;
  }

  function heroMedia(exercise, entry, planned, group, place) {
    const media = photoBlock(exercise, 'hero');
    const shade = el('div', 'wo-hero-shade');
    const badges = el('div', 'wo-hero-badges');
    if (exercise?.muscle_group) badges.append(el('span', 'wo-muscle', model().muscleLabel(exercise.muscle_group, lang)));
    if (group.length > 1) badges.append(el('span', 'wo-ss', `${t('superset')} ${place}/${group.length}`));
    const open = actionButton('wo-hero-open', '', 'inspect', { kind: 'session', id: entry.id });
    const exerciseName = model().nameOf(exercise, lang);
    open.setAttribute('aria-label', `${t('details')}: ${exerciseName}`);
    const titleRow = el('div', 'wo-hero-open-row');
    const copy = el('div', 'wo-hero-copy');
    copy.append(el('h3', '', exerciseName));
    copy.append(el('p', 'wo-target', planned ? model().formatPrescription(planned, lang, exercise) : setTargetFallback(entry, exercise)));
    titleRow.append(copy, el('span', 'wo-chevron'));
    open.append(badges, titleRow);
    const row = el('div', 'wo-hero-row');
    row.append(open, actionButton('button wo-swap wo-swap-hero', t('swap'), 'open-swap', { id: entry.id }));
    shade.append(row);
    const photo = media.classList?.contains('wo-photo') ? media : media.querySelector('.wo-main, .wo-photo');
    if (photo) photo.append(shade);
    else media.append(shade);
    return media;
  }

  function setTargetFallback(entry, exercise) {
    const type = model().trackingTypeOf(exercise);
    if (model().isCardioType(type) || entry.count_unit === 'minutes') return lang === 'pt' ? 'Tempo em minutos' : 'Time in minutes';
    const unit = entry.count_unit === 'seconds' || type === 'timed_hold' ? (lang === 'pt' ? 's' : 'sec') : (lang === 'pt' ? 'reps' : 'reps');
    return lang === 'pt' ? `Séries de ${unit}` : `Sets of ${unit}`;
  }

  function attachCustomPhoto(path, img) {
    if (!path) return;
    const cached = photoUrls.get(path);
    if (cached && cached.expires > Date.now() + 30000) {
      img.dataset.fallback = '';
      img.src = cached.url;
      return;
    }
    const bucket = client?.storage?.from?.('workout-photos');
    if (!bucket?.createSignedUrl) return;
    bucket.createSignedUrl(path, 3600).then((result) => {
      const url = result?.data?.signedUrl;
      if (!url) return;
      photoUrls.set(path, { url, expires: Date.now() + 3600 * 1000 });
      img.dataset.fallback = '';
      img.src = url;
    }).catch(() => {});
  }

  function photoBlock(exercise, mode) {
    const visual = model().exerciseImage(exercise);
    const lazy = mode !== 'hero' && mode !== 'card';
    if (visual.kind === 'custom') {
      const box = el(mode === 'hero' ? 'div' : 'span', mode === 'hero' ? 'wo-photo' : 'wo-thumb');
      const img = exerciseImg(visual.fallback, visual.fallback, visual.alt, lazy, mode === 'hero');
      box.append(img);
      attachCustomPhoto(visual.path, img);
      return mode === 'hero' ? withFormVideo(box, exercise) : box;
    }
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
        box.append(exerciseImg(visual.primary, visual.fallback, visual.alt, false, true));
        return withFormVideo(box, exercise);
      }
      return withFormVideo(stepPlayer(visual, visual.steps), exercise);
    }
    const wrap = el('div', 'wo-photo-wrap');
    const main = el('div', 'wo-photo wo-main');
    main.append(exerciseImg(visual.primary, visual.fallback, visual.alt, false, true));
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
    return withFormVideo(wrap, exercise);
  }

  function playGlyph() {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', 'M9 7.1v9.8l8.2-4.9L9 7.1z');
    path.setAttribute('fill', 'currentColor');
    svg.append(path);
    return svg;
  }

  function withFormVideo(block, exercise) {
    const video = model().formVideo(exercise?.slug);
    if (!video || !block) return block;
    const photo = block.classList.contains('wo-photo') ? block : block.querySelector('.wo-photo');
    if (!photo || photo.querySelector('.wo-play-hit')) return block;
    block.dataset.formVideo = video.youtubeId;
    block.dataset.formTitle = video.title;
    if (video.clipped) {
      block.dataset.formStart = String(video.startSec);
      block.dataset.formEnd = String(video.endSec);
    } else {
      delete block.dataset.formStart;
      delete block.dataset.formEnd;
    }
    block.classList.add('wo-has-video');
    const seconds = Number(video.durationSec) || 0;
    const clock = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
    const hit = actionButton('wo-play-hit', '', 'play-video');
    hit.setAttribute('aria-label', `${t('playVideo')}: ${model().nameOf(exercise, lang)} (${clock})`);
    const mark = el('span', 'wo-play-mark');
    mark.setAttribute('aria-hidden', 'true');
    mark.append(playGlyph());
    photo.append(hit, mark);
    return block;
  }

  function videoHost(node) {
    if (!node) return null;
    if (node.dataset?.formVideo) return node;
    return node.closest?.('[data-form-video]') || null;
  }

  function closeFormVideos() {
    document.querySelectorAll('.wo-video-player').forEach((player) => {
      const frame = player.querySelector('iframe');
      if (frame) {
        frame.src = 'about:blank';
        frame.remove();
      }
      const photo = player.previousElementSibling;
      if (photo?.dataset?.videoHidden === '1') {
        delete photo.dataset.videoHidden;
        photo.classList.remove('is-hidden');
      }
      player.remove();
    });
  }

  function openFormVideo(host) {
    if (!host) return;
    const id = host.dataset.formVideo || '';
    if (!/^[-A-Za-z0-9_]{11}$/.test(id)) return;
    closeFormVideos();
    const photo = host.classList.contains('wo-photo') ? host : (host.querySelector('.wo-main') || host.querySelector('.wo-photo'));
    if (!photo) return;
    const steps = host.querySelector('[data-form-steps]');
    if (steps && !steps.classList.contains('is-hidden')) {
      steps.classList.add('is-hidden');
      const form = host.querySelector('[data-act="form-steps"]');
      if (form) form.setAttribute('aria-pressed', 'false');
    }
    photo.classList.add('is-hidden');
    photo.dataset.videoHidden = '1';
    const player = el('div', 'wo-video-player');
    const frame = document.createElement('iframe');
    frame.className = 'wo-video-frame';
    const startSec = host.dataset.formStart;
    const endSec = host.dataset.formEnd;
    const clip = (startSec !== undefined && endSec !== undefined && startSec !== '' && endSec !== '')
      ? `&start=${startSec}&end=${endSec}`
      : '';
    frame.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&modestbranding=1&playsinline=1${clip}`;
    frame.setAttribute('playsinline', '');
    frame.title = host.dataset.formTitle || t('playVideo');
    frame.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
    frame.setAttribute('allowfullscreen', '');
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    const close = backButton(t('backToPhoto'), 'close-video');
    close.classList.add('wo-video-close');
    close.setAttribute('aria-label', `${t('backToPhoto')}. ${t('closeVideo')}`);
    player.append(close, frame);
    photo.insertAdjacentElement('afterend', player);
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

  function assetUrl(src) {
    if (!src || /^(https?:|blob:|data:)/.test(src)) return src;
    const root = document.documentElement.dataset.assetRoot || '';
    return `${root}${src}`;
  }

  function exerciseImg(src, fallback, alt, lazy, syncDecode) {
    const img = document.createElement('img');
    img.alt = alt || '';
    img.decoding = syncDecode ? 'sync' : 'async';
    if (lazy) img.loading = 'lazy';
    img.src = assetUrl(src);
    fallback = assetUrl(fallback);
    img.addEventListener('error', () => {
      if (img.dataset.fallback === '1') return;
      img.dataset.fallback = '1';
      img.src = fallback;
    });
    return img;
  }

  function planLine(exercise, detail, item) {
    const line = el('li');
    if (item?.superset_key) line.classList.add('is-superset');
    const open = actionButton('wo-plan-open', '', 'inspect', { kind: item ? 'plan' : 'exercise', id: item ? item.id : (exercise?.id || '') });
    if (exercise) open.append(photoBlock(exercise, 'thumb'));
    else open.append(el('span', 'wo-thumb'));
    const copy = el('div', 'wo-plan-copy');
    const exerciseName = exercise ? model().nameOf(exercise, lang) : '';
    copy.append(el('strong', '', exerciseName));
    if (detail) copy.append(el('span', '', detail));
    if (item?.superset_key) copy.append(el('span', 'wo-ss', t('superset')));
    open.append(copy, el('span', 'wo-chevron'));
    open.setAttribute('aria-label', exerciseName ? `${t('details')}: ${exerciseName}` : t('details'));
    line.append(open);
    if (item) {
      const items = model().itemsFor(bundle, item.routine_id);
      const index = items.findIndex((row) => row.id === item.id);
      const next = items[index + 1];
      if (item.superset_key) line.append(actionButton('text-button', t('ungroup'), 'unlink-plan', { id: item.id }));
      else if (next) line.append(actionButton('text-button', t('supersetNext'), 'link-plan', { id: item.id }));
    }
    return line;
  }

  function paintPlates() {
    if (!plateSetId) return null;
    const set = (bundle.sets || []).find((row) => row.id === plateSetId);
    const entry = set ? (bundle.sessionExercises || []).find((row) => row.id === set.session_exercise_id) : null;
    const exercise = entry ? model().exerciseMap(bundle).get(entry.exercise_id) : null;
    if (!set || !exercise) return null;
    const sheet = el('section', 'wo-plate-sheet');
    sheet.append(navBar(t('backToWorkout'), 'close-plates', t('plates')));
    sheet.append(el('p', 'muted', model().nameOf(exercise, lang)));
    const barKg = model().barKgFor(exercise);
    const math = model().platesForWeight(set.weight_kg, barKg, lang);
    const field = el('label', 'wo-plate-bar');
    field.append(el('span', '', barName(exercise)));
    const input = el('input');
    input.inputMode = 'decimal';
    input.value = model().formatNumber(math.bar);
    input.dataset.field = 'bar-weight';
    input.dataset.id = exercise.id;
    field.append(input, el('em', '', math.unit));
    sheet.append(field);
    if (set.weight_kg == null) sheet.append(el('p', '', t('noWeight')));
    else if (math.short) sheet.append(el('p', '', t('tooLight')));
    else {
      sheet.append(el('p', 'wo-plate-side', `${t('perSide')}: ${model().formatNumber(math.perSide)} ${math.unit}`));
      const list = el('ul', 'wo-plate-list');
      if (!math.plates.length) list.append(el('li', '', '0'));
      for (const plate of math.plates) list.append(el('li', '', `${plate.count} × ${model().formatNumber(plate.plate)}`));
      sheet.append(list);
      if (math.remainder) sheet.append(el('p', 'small muted', `${model().formatNumber(math.remainder)} ${math.unit} ${t('leftOver')}`));
    }
    return sheet;
  }

  function setCheckIcon(done) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    svg.classList.add('wo-set-check-icon');
    if (!done) {
      const ring = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      ring.setAttribute('cx', '12');
      ring.setAttribute('cy', '12');
      ring.setAttribute('r', '9');
      ring.setAttribute('fill', 'none');
      ring.setAttribute('stroke', 'currentColor');
      ring.setAttribute('stroke-width', '1.7');
      svg.append(ring);
    }
    const mark = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    mark.setAttribute('d', 'M7.2 12.3l3.1 3.1 6.6-6.8');
    mark.setAttribute('fill', 'none');
    mark.setAttribute('stroke', 'currentColor');
    mark.setAttribute('stroke-width', done ? '2.7' : '2');
    mark.setAttribute('stroke-linecap', 'round');
    mark.setAttribute('stroke-linejoin', 'round');
    if (!done) mark.setAttribute('opacity', '0.82');
    svg.append(mark);
    return svg;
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

  function backButton(label, act, data, ariaLabel) {
    const node = actionButton('wo-back', '', act || 'nav-back', data);
    const icon = el('span', 'wo-back-icon');
    icon.setAttribute('aria-hidden', 'true');
    node.append(icon, el('span', 'wo-back-label', label || t('back')));
    node.setAttribute('aria-label', ariaLabel || label || t('back'));
    return node;
  }

  function navBar(label, act, title, data) {
    const bar = el('div', 'wo-nav');
    bar.append(backButton(label, act, data));
    if (title) bar.append(el('strong', 'wo-nav-title', title));
    return bar;
  }

  function loggerVisible() {
    return Boolean(active() && viewName === 'train' && loggerOpen && !picker && !swap);
  }

  function readNav() {
    return {
      v: viewName,
      h: historyId || '',
      hr: historyReturn || 'history',
      p: picker?.mode || '',
      s: swap ? `${swap.entryId || ''}:${swap.nextId || ''}` : '',
      i: inspect ? `${inspect.kind || ''}:${inspect.id || ''}:${inspect.swapId || ''}` : '',
      l: listOpen ? 1 : 0,
      x: exitOpen ? 1 : 0,
      rp: restPrefOpen ? 1 : 0,
      pl: plateSetId || '',
      e: editor || '',
      r: recap ? 1 : 0,
      lg: loggerOpen ? 1 : 0,
      c: composer ? 1 : 0
    };
  }

  function navKey(state) {
    const row = state || readNav();
    return [row.v, row.h, row.hr, row.p, row.s, row.i, row.l, row.x, row.rp, row.pl, row.e, row.r, row.lg, row.c].join('|');
  }

  function navDepth(state) {
    const row = state || readNav();
    let depth = 0;
    if (row.v && row.v !== 'train') depth += 1;
    if (row.h) depth += 1;
    if (row.lg && active() && row.v === 'train') depth += 1;
    if (row.l) depth += 1;
    if (row.x) depth += 1;
    if (row.rp) depth += 1;
    if (row.i) depth += 1;
    if (row.i && String(row.i).split(':')[2]) depth += 1;
    if (row.s) depth += 1;
    if (row.s && String(row.s).split(':')[1]) depth += 1;
    if (row.p) depth += 1;
    if (row.e) depth += 1;
    if (row.pl) depth += 1;
    if (row.r) depth += 1;
    if (row.c) depth += 1;
    return depth;
  }

  function applyNav(state) {
    if (!state) return;
    viewName = state.v || 'train';
    historyId = state.h || null;
    historyReturn = state.hr || 'history';
    picker = state.p ? { mode: state.p } : null;
    if (state.s) {
      const [entryId, nextId] = String(state.s).split(':');
      swap = { entryId, nextId: nextId || null };
    } else swap = null;
    if (state.i) {
      const [kind, id, swapId] = String(state.i).split(':');
      inspect = { kind, id, swapId: swapId || null };
    } else inspect = null;
    listOpen = Boolean(state.l);
    exitOpen = Boolean(state.x);
    restPrefOpen = Boolean(state.rp);
    plateSetId = state.pl || null;
    editor = state.e || null;
    if (!state.r) recap = null;
    loggerOpen = state.lg !== 0;
    if (!state.c) composer = null;
    pendingDelete = null;
  }

  function applyTopBack() {
    if (document.querySelector('.wo-video-player')) {
      closeFormVideos();
      return true;
    }
    if (plateSetId) {
      plateSetId = null;
      return true;
    }
    if (inspect?.swapId) {
      inspect = { ...inspect, swapId: null };
      return true;
    }
    if (picker) {
      picker = null;
      editor = null;
      if (inspect) swap = null;
      return true;
    }
    if (inspect) {
      inspect = null;
      return true;
    }
    if (swap?.nextId) {
      swap = { entryId: swap.entryId, nextId: null };
      return true;
    }
    if (swap) {
      swap = null;
      return true;
    }
    if (listOpen) {
      listOpen = false;
      return true;
    }
    if (restPrefOpen) {
      restPrefOpen = false;
      return true;
    }
    if (exitOpen) {
      exitOpen = false;
      pendingDelete = null;
      return true;
    }
    if (extraLog) {
      extraLog = null;
      return true;
    }
    if (startConflict) {
      startConflict = null;
      return true;
    }
    if (recap) {
      recap = null;
      return true;
    }
    if (composer) {
      composer = null;
      return true;
    }
    if (historyId) {
      historyId = null;
      if (historyReturn === 'train') viewName = 'train';
      historyReturn = 'history';
      return true;
    }
    if (loggerVisible()) {
      loggerOpen = false;
      viewName = 'train';
      persist();
      return true;
    }
    if (viewName !== 'train') {
      viewName = 'train';
      return true;
    }
    return false;
  }

  function syncNavHistory() {
    if (poppingNav) return;
    if (rewindingNav) {
      pendingNavSync = true;
      return;
    }
    const snap = readNav();
    const key = navKey(snap);
    const depth = navDepth(snap);
    const current = history.state;
    if (!navReady || !current?.wo) {
      if (depth > 0) {
        const root = {
          v: 'train', h: '', hr: 'history', p: '', s: '', i: '',
          l: 0, x: 0, pl: '', e: '', r: 0, lg: 0, c: 0
        };
        history.replaceState({ wo: root, woKey: navKey(root), woDepth: 0, woIndex: 0 }, '');
        history.pushState({ wo: snap, woKey: key, woDepth: depth, woIndex: 1 }, '');
      } else {
        history.replaceState({ wo: snap, woKey: key, woDepth: depth, woIndex: 0 }, '');
      }
      navReady = true;
      return;
    }
    if (current.woKey === key) return;
    if (depth < (current.woDepth || 0)) {
      if ((current.woIndex || 0) < 1) {
        history.replaceState({ wo: snap, woKey: key, woDepth: depth, woIndex: 0 }, '');
        return;
      }
      rewindingNav = true;
      const finish = () => {
        window.removeEventListener('popstate', finish);
        const next = readNav();
        history.replaceState({
          wo: next,
          woKey: navKey(next),
          woDepth: navDepth(next),
          woIndex: Math.max(0, (current.woIndex || 1) - 1)
        }, '');
        rewindingNav = false;
        if (pendingNavSync) {
          pendingNavSync = false;
          syncNavHistory();
          return;
        }
        if (navDepth(next) < (current.woDepth || 0) - 1 && (history.state?.woIndex || 0) > 0) syncNavHistory();
      };
      window.addEventListener('popstate', finish);
      history.back();
      setTimeout(() => {
        if (!rewindingNav) return;
        window.removeEventListener('popstate', finish);
        rewindingNav = false;
        const next = readNav();
        history.replaceState({ wo: next, woKey: navKey(next), woDepth: navDepth(next), woIndex: Math.max(0, (current.woIndex || 1) - 1) }, '');
        if (pendingNavSync) {
          pendingNavSync = false;
          syncNavHistory();
        }
      }, 120);
      return;
    }
    const nextIndex = (current.woIndex || 0) + 1;
    history.pushState({ wo: snap, woKey: key, woDepth: depth, woIndex: nextIndex }, '');
  }

  function stepNavBack() {
    if ((history.state?.woIndex || 0) > 0) {
      history.back();
      return;
    }
    if (applyTopBack()) paint();
  }

  function onNavPop(event) {
    if (rewindingNav) return;
    poppingNav = true;
    if (event.state?.wo) applyNav(event.state.wo);
    else applyTopBack();
    paint();
    poppingNav = false;
  }

  function fieldInput(field, id, value, label, mode) {
    const input = el('input');
    input.inputMode = mode || 'decimal';
    input.enterKeyHint = 'done';
    input.autocomplete = 'off';
    input.value = value == null ? '' : String(value);
    input.dataset.field = field;
    input.dataset.id = id;
    input.setAttribute('aria-label', label);
    return input;
  }

  function cardioFields(set, entry, exercise) {
    const type = model().trackingTypeOf(exercise);
    const wrap = el('div', 'wo-cardio');
    const state = cardioTimers[set.id] || { elapsed: model().durationSecondsOf(set, type, entry.count_unit) || 0, running: false, startedAt: null, held: false, used: false };
    cardioTimers[set.id] = state;
    const clock = el('strong', 'wo-cardio-clock', model().formatClock(timerSeconds(state)));
    clock.dataset.cardioClock = set.id;
    wrap.append(clock);
    const actions = el('div', 'wo-cardio-actions');
    actions.append(actionButton('button secondary', state.running ? t('pauseTimer') : t('startTimer'), state.running ? 'cardio-pause' : 'cardio-start', { id: set.id }));
    actions.append(actionButton('button primary', t('finishTimer'), 'cardio-finish', { id: set.id }));
    actions.append(actionButton('button secondary', t('resetTimer'), 'cardio-reset', { id: set.id }));
    wrap.append(actions);
    const grid = el('div', 'wo-cardio-grid');
    grid.append(spin(t('durationMin'), fieldInput('minutes', set.id, minutesField(set, exercise, entry.count_unit), t('durationMin')), 'minutes-step', set.id));
    if (type === 'cardio_incline') {
      grid.append(spin(`${t('speed')} (${lang === 'en' ? 'mph' : 'km/h'})`, fieldInput('speed', set.id, speedField(set.speed_kph), t('speed')), 'speed-step', set.id));
      grid.append(spin(`${t('incline')} (%)`, fieldInput('incline', set.id, set.incline_pct == null ? '' : String(set.incline_pct), t('incline')), 'incline-step', set.id));
    } else {
      grid.append(spin(t('level'), fieldInput('level', set.id, set.level == null ? '' : String(set.level), t('level')), 'level-step', set.id));
      grid.append(spin(`${t('incline')} (%)`, fieldInput('incline', set.id, set.incline_pct == null ? '' : String(set.incline_pct), t('incline')), 'incline-step', set.id));
    }
    wrap.append(grid);
    return wrap;
  }

  function holdFields(set, entry, exercise) {
    const wrap = el('div', 'wo-hold');
    const seeded = set.is_done ? (model().durationSecondsOf(set, 'timed_hold', entry.count_unit) || 0) : 0;
    const state = holdTimers[set.id] || { elapsed: seeded, running: false, startedAt: null, held: false, used: false };
    holdTimers[set.id] = state;
    const clock = el('strong', 'wo-hold-clock', model().formatClock(timerSeconds(state)));
    clock.dataset.holdClock = set.id;
    wrap.append(clock);
    const actions = el('div', 'wo-hold-actions');
    actions.append(actionButton('button secondary', state.running ? t('pauseTimer') : t('startTimer'), state.running ? 'hold-pause' : 'hold-start', { id: set.id }));
    actions.append(actionButton('button primary', t('finishTimer'), 'hold-finish', { id: set.id }));
    actions.append(actionButton('button secondary', t('resetTimer'), 'hold-reset', { id: set.id }));
    wrap.append(actions);
    wrap.append(spin(t('durationSec'), fieldInput('seconds', set.id, secondsField(set, exercise, entry.count_unit), t('durationSec'), 'numeric'), 'seconds-step', set.id));
    wrap.append(spin(t('optionalWeight'), fieldInput('weight', set.id, weightField(set.weight_kg), t('optionalWeight')), 'weight-step', set.id));
    return wrap;
  }

  function setRow(set, entry, exercise, index, isPr) {
    const row = el('div', `wo-set${set.is_done ? ' is-done' : ''}${set.is_warmup ? ' is-warm' : ''}`);
    const done = actionButton('wo-done', String(index + 1), 'set-done', { id: set.id });
    done.setAttribute('aria-pressed', set.is_done ? 'true' : 'false');
    done.setAttribute('aria-label', set.is_done ? t('markUndone') : t('markDone'));
    const type = model().trackingTypeOf(exercise);
    const unit = lang === 'en' ? 'lb' : 'kg';
    if (model().isCardioType(type)) {
      const grid = el('div', 'wo-set-grid wo-set-cardio');
      grid.append(done, cardioFields(set, entry, exercise));
      row.append(grid);
    } else if (type === 'timed_hold') {
      const grid = el('div', 'wo-set-grid wo-set-hold');
      grid.append(done, holdFields(set, entry, exercise));
      row.append(grid);
    } else {
      const weightLabel = type === 'assisted_reps' ? t('assist') : (type === 'bodyweight_reps' ? t('optionalWeight') : unit);
      const weight = fieldInput('weight', set.id, weightField(set.weight_kg), weightLabel);
      if (type === 'bodyweight_reps') weight.placeholder = t('bw');
      const reps = fieldInput('reps', set.id, set.reps == null ? '' : String(set.reps), t('reps'), 'numeric');
      const grid = el('div', 'wo-set-grid');
      grid.append(
        done,
        spin(weightLabel, weight, 'weight-step', set.id, exercise?.equipment || 'other'),
        spin(t('reps'), reps, 'reps-step', set.id)
      );
      row.append(grid);
    }
    const meta = el('div', 'wo-set-meta');
    const warm = actionButton(`wo-chip${set.is_warmup ? ' is-on' : ''}`, t('warmup'), 'set-warm', { id: set.id });
    warm.setAttribute('aria-pressed', set.is_warmup ? 'true' : 'false');
    const rpe = el('input', 'wo-rpe');
    rpe.inputMode = 'decimal';
    rpe.placeholder = t('rpe');
    rpe.autocomplete = 'off';
    rpe.value = set.rpe == null ? '' : String(set.rpe);
    rpe.dataset.field = 'rpe';
    rpe.dataset.id = set.id;
    rpe.setAttribute('aria-label', t('rpe'));
    if (isPr) done.classList.add('is-pr');
    if (pendingDelete?.kind === 'set' && pendingDelete.id === set.id) meta.append(confirmRow(set.id, 'set'));
    else meta.append(warm, rpe, actionButton('text-button wo-remove', t('deleteSet'), 'ask-delete', { id: set.id, kind: 'set' }));
    if (model().isPlateLoaded(exercise)) meta.append(actionButton('button secondary wo-plates-open', t('plates'), 'open-plates', { id: set.id }));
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

  function timerBlock(session) {
    const box = el('div', `wo-timer${session?.paused_at ? ' is-paused' : ''}`);
    box.append(el('span', '', session?.paused_at ? t('paused') : t('elapsed')));
    const clock = el('strong', '', session
      ? model().formatDuration(sessionClockSeconds(session))
      : '00:00');
    clock.id = 'workout-elapsed-live';
    box.append(clock);
    return box;
  }

  function recapCard() {
    const card = el('section', 'card wo-recap');
    card.append(navBar(t('backToToday'), 'close-recap'));
    if (!recap.saved) {
      card.append(el('h2', '', t('notSavedTitle')));
      card.append(el('p', 'wo-recap-time', model().formatDuration(recap.duration)));
      card.append(el('p', 'muted', t('notSavedBody')));
    } else {
      card.append(el('p', 'eyebrow', t('savedKicker')));
      card.append(el('h2', '', recap.title || t('emptyTitle')));
      card.append(el('p', 'wo-recap-time', model().formatDuration(recap.duration)));
      const setWord = recap.sets === 1 ? t('setDone') : t('setsDone');
      card.append(el('p', 'muted', `${recap.sets} ${setWord} · ${model().formatVolume(recap.volumeKg, lang)}`));
      if (recap.nextName) card.append(el('p', '', `${t('nextUp')}: ${recap.nextName}`));
    }
    card.append(actionButton('button primary wo-go', t('done'), 'close-recap'));
    return card;
  }

  function muscleBadgeNode(muscle) {
    const spec = model().muscleBadge(muscle);
    const node = el('span', `wo-mini-badge is-${spec.region} is-${spec.view}`);
    node.setAttribute('aria-hidden', 'true');
    const body = spec.view === 'back'
      ? '<circle cx="20" cy="8.2" r="3.1" fill="#94a3b8"/><path d="M20 12.2v9.2M20 14.4h-7.2l-2.2 6.4M20 14.4h7.2l2.2 6.4M20 21.4l-4.2 10.2M20 21.4l4.2 10.2" fill="none" stroke="#cbd5e1" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>'
      : '<circle cx="20" cy="8.2" r="3.1" fill="#94a3b8"/><path d="M20 12.2v9.2M20 14.4h-7.2l-2.2 6.4M20 14.4h7.2l2.2 6.4M20 21.4l-4.2 10.2M20 21.4l4.2 10.2" fill="none" stroke="#cbd5e1" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>';
    const glow = {
      chest: '<ellipse cx="20" cy="16.2" rx="5.4" ry="2.8" fill="#7dd3fc"/>',
      back: '<path d="M14.2 14.2h11.6v7.2H14.2z" fill="#7dd3fc"/>',
      shoulders: '<circle cx="12.4" cy="14.6" r="2.3" fill="#7dd3fc"/><circle cx="27.6" cy="14.6" r="2.3" fill="#7dd3fc"/>',
      biceps: '<ellipse cx="11.6" cy="18.4" rx="1.8" ry="3.1" fill="#7dd3fc"/><ellipse cx="28.4" cy="18.4" rx="1.8" ry="3.1" fill="#7dd3fc"/>',
      triceps: '<ellipse cx="11.6" cy="18.4" rx="1.8" ry="3.1" fill="#7dd3fc"/><ellipse cx="28.4" cy="18.4" rx="1.8" ry="3.1" fill="#7dd3fc"/>',
      quads: '<ellipse cx="16.4" cy="26.2" rx="2.2" ry="4.4" fill="#7dd3fc"/><ellipse cx="23.6" cy="26.2" rx="2.2" ry="4.4" fill="#7dd3fc"/>',
      hamstrings: '<ellipse cx="16.4" cy="25.4" rx="2.3" ry="4.6" fill="#7dd3fc"/><ellipse cx="23.6" cy="25.4" rx="2.3" ry="4.6" fill="#7dd3fc"/>',
      calves: '<ellipse cx="16.6" cy="31.4" rx="1.7" ry="3.2" fill="#7dd3fc"/><ellipse cx="23.4" cy="31.4" rx="1.7" ry="3.2" fill="#7dd3fc"/>',
      core: '<rect x="16.6" y="17.4" width="6.8" height="5.4" rx="1.4" fill="#7dd3fc"/>',
      cardio: '<circle cx="20" cy="18.6" r="3.2" fill="#7dd3fc"/>',
      other: '<circle cx="20" cy="18.6" r="2.6" fill="#7dd3fc"/>'
    };
    node.innerHTML = `<svg viewBox="0 0 40 40" focusable="false"><circle cx="20" cy="20" r="19" fill="#1b2430"/>${body}${glow[spec.region] || glow.other}</svg>`;
    return node;
  }

  function listTarget(session, entry) {
    const exercise = entry ? model().exerciseMap(bundle).get(entry.exercise_id) : null;
    return model().formatFocusTarget(plannedItem(session, entry), entry, lang, exercise);
  }

  function exerciseListRow(session, entry, current, upNextId) {
    const exercise = model().exerciseMap(bundle).get(entry.exercise_id);
    const done = model().entryIsComplete(bundle, entry.id);
    const sets = model().setsFor(bundle, entry.id);
    const doneSets = sets.filter((row) => row.is_done).length;
    const button = actionButton(`wo-list-row${current ? ' is-current' : ''}${done ? ' is-done' : ''}${entry.id === upNextId ? ' is-up-next' : ''}`, '', 'focus-jump', { id: entry.id });
    button.append(exercise ? photoBlock(exercise, 'card') : el('span', 'wo-thumb'));
    const copy = el('div', 'wo-list-copy');
    const title = el('div', 'wo-list-title');
    title.append(el('strong', '', exercise ? model().nameOf(exercise, lang) : t('name')));
    title.append(el('span', 'wo-list-progress', `${doneSets}/${sets.length}`));
    copy.append(title);
    copy.append(el('span', '', listTarget(session, entry)));
    const badges = el('div', 'wo-list-badges');
    if (current) badges.append(el('span', 'wo-list-badge is-current', t('currentBadge')));
    if (!current && done) badges.append(el('span', 'wo-list-badge is-done', t('completedExercises')));
    if (!current && entry.id === upNextId) badges.append(el('span', 'wo-list-badge is-up-next', t('upNext')));
    if (badges.childElementCount) copy.append(badges);
    const mark = done ? el('span', `wo-list-check${current ? ' is-current' : ''}`, '✓') : muscleBadgeNode(exercise?.muscle_group);
    if (done) mark.setAttribute('aria-hidden', 'true');
    button.append(copy, mark);
    return button;
  }

  function listUpNextId(session, entries, current) {
    const next = model().nextUncompletedEntry(bundle, entries, current?.id);
    if (next && next.id !== current?.id) return next.id;
    return null;
  }

  function paintExerciseList(session) {
    const back = el('div', 'wo-sheet-back wo-list-back');
    back.dataset.act = 'close-list';
    const sheet = el('section', 'wo-sheet wo-list-sheet');
    sheet.setAttribute('role', 'dialog');
    sheet.setAttribute('aria-modal', 'true');
    sheet.setAttribute('aria-labelledby', 'wo-list-title');
    const head = el('div', 'wo-list-head');
    const title = el('h2', '', t('exerciseList'));
    title.id = 'wo-list-title';
    head.append(backButton(t('backToWorkout'), 'close-list'), title);
    sheet.append(head);
    const entries = sessionEntries(session);
    const current = currentFocus(session);
    const upNextId = listUpNextId(session, entries, current);
    for (const group of model().sessionExerciseGroups(entries)) {
      sheet.append(listGroupCard(session, group, current?.id, upNextId));
    }
    const tools = el('div', 'wo-list-tools');
    tools.append(actionButton('button secondary wo-go', t('addExercise'), 'open-picker', { mode: 'add' }));
    if (model().finisherForDate(bundle, today())) tools.append(actionButton('button secondary wo-go', t('addFinisher'), 'add-finisher'));
    tools.append(actionButton('button secondary wo-go', restPrefLabel(), 'open-rest-pref'));
    tools.append(actionButton('button secondary wo-go', session.paused_at ? t('resume') : t('pause'), 'focus-pause'));
    const workoutDone = model().sessionExerciseProgress(bundle, session.id).remaining === 0;
    tools.append(actionButton(`${workoutDone ? 'button primary wo-list-finish' : 'button secondary'} wo-go`, t('finishWorkout'), 'end-workout'));
    if (pendingFinish) tools.append(finishConfirm());
    sheet.append(tools);
    back.append(sheet);
    return back;
  }

  function listGroupCard(session, group, currentId, upNextId) {
    const done = group.entries.every((entry) => model().entryIsComplete(bundle, entry.id));
    const card = el('div', `wo-list-card${group.entries.length > 1 ? ' is-superset' : ''}${done ? ' is-done' : ''}`);
    if (group.entries.length > 1) {
      const jump = group.entries.find((entry) => !model().entryIsComplete(bundle, entry.id)) || group.entries[0];
      const header = actionButton('wo-list-ss-head', '', 'focus-jump', { id: jump.id });
      header.append(el('span', 'wo-ss', t('superset')));
      card.append(header);
    }
    group.entries.forEach((entry, index) => {
      if (index) {
        const split = el('div', 'wo-list-split');
        split.append(el('span', 'wo-list-dash'));
        card.append(split);
      }
      card.append(exerciseListRow(session, entry, entry.id === currentId, upNextId));
    });
    return card;
  }

  function paintRestNotifyRow() {
    const wrap = el('div', 'wo-rest-notify');
    wrap.id = 'workout-rest-notify';
    const state = notificationState();
    if (state === 'granted') {
      wrap.append(el('p', 'small muted', t('restNotifyOn')));
      return wrap;
    }
    if (state === 'denied') {
      wrap.append(el('p', 'small muted', t('restNotifyBlocked')));
      return wrap;
    }
    if (state === 'unsupported') {
      wrap.append(el('p', 'small muted', t('restNotifyUnsupported')));
      return wrap;
    }
    wrap.append(el('p', 'small muted', t('restNotifyHint')));
    wrap.append(actionButton('button secondary', t('restNotifyEnable'), 'enable-rest-notify'));
    return wrap;
  }

  function paintRestPrefSheet() {
    const back = el('div', 'wo-sheet-back');
    back.dataset.act = 'close-rest-pref';
    const sheet = el('section', 'wo-sheet wo-rest-pref-sheet');
    sheet.setAttribute('role', 'dialog');
    sheet.setAttribute('aria-modal', 'true');
    sheet.setAttribute('aria-labelledby', 'wo-rest-pref-title');
    sheet.append(el('div', 'wo-sheet-grab'));
    const title = el('h2', '', t('restTime'));
    title.id = 'wo-rest-pref-title';
    sheet.append(navBar(t('close'), 'close-rest-pref', ''));
    sheet.append(title);
    const seconds = userRestSeconds();
    const clock = el('strong', 'wo-rest-pref-clock', model().formatRest(seconds));
    clock.id = 'workout-rest-pref-clock';
    sheet.append(clock);
    sheet.append(el('p', 'small muted', t('restPrefHint')));
    sheet.append(paintRestNotifyRow());
    const modes = el('div', 'wo-rest-pref-modes');
    modes.setAttribute('role', 'group');
    modes.setAttribute('aria-label', t('restTime'));
    const userMode = actionButton(`wo-chip${restMode() === 'user' ? ' is-on' : ''}`, `${t('myRestDefault')} (${model().formatRest(seconds)})`, 'rest-mode', { mode: 'user' });
    userMode.setAttribute('aria-pressed', restMode() === 'user' ? 'true' : 'false');
    const exerciseMode = actionButton(`wo-chip${restMode() === 'exercise' ? ' is-on' : ''}`, t('exerciseRestDefault'), 'rest-mode', { mode: 'exercise' });
    exerciseMode.setAttribute('aria-pressed', restMode() === 'exercise' ? 'true' : 'false');
    modes.append(userMode, exerciseMode);
    sheet.append(modes);
    const presets = el('div', 'wo-rest-pref-presets');
    for (const preset of model().REST_PRESETS) {
      const chip = actionButton(`wo-chip${seconds === preset && restMode() === 'user' ? ' is-on' : ''}`, model().formatRest(preset), 'rest-preset', { seconds: String(preset) });
      chip.setAttribute('aria-pressed', seconds === preset && restMode() === 'user' ? 'true' : 'false');
      presets.append(chip);
    }
    sheet.append(presets);
    const stepper = el('div', 'wo-rest-pref-stepper');
    const minus = actionButton('button secondary', '-15s', 'rest-pref-step', { dir: '-15' });
    minus.setAttribute('aria-label', t('restShorter'));
    const plus = actionButton('button secondary', '+15s', 'rest-pref-step', { dir: '15' });
    plus.setAttribute('aria-label', t('restLonger'));
    const custom = el('label', 'wo-rest-pref-custom');
    custom.append(el('span', '', t('restSeconds')));
    const input = el('input');
    input.type = 'number';
    input.inputMode = 'numeric';
    input.min = String(model().REST_MIN_SECONDS);
    input.max = String(model().REST_MAX_SECONDS);
    input.step = '15';
    input.value = String(seconds);
    input.dataset.field = 'rest-pref-seconds';
    input.setAttribute('aria-label', t('restSeconds'));
    custom.append(input);
    stepper.append(minus, custom, plus);
    sheet.append(stepper);
    sheet.append(actionButton('button primary wo-go', t('done'), 'close-rest-pref'));
    back.append(sheet);
    return back;
  }

  function openRestPref() {
    restPrefOpen = true;
    listOpen = false;
    exitOpen = false;
    inspect = null;
    paint();
  }

  function closeRestPref() {
    restPrefOpen = false;
    paint();
  }

  function applyRestPrefSeconds(value) {
    saveRestSeconds(value);
    saveRestMode('user');
    paint();
  }

  function paintExitSheet(session) {
    const back = el('div', 'wo-sheet-back');
    back.dataset.act = 'close-exit';
    const sheet = el('section', 'wo-sheet wo-exit-sheet');
    sheet.setAttribute('role', 'dialog');
    sheet.setAttribute('aria-modal', 'true');
    sheet.append(navBar(t('backToWorkout'), 'close-exit', session.title || t('emptyTitle')));
    sheet.append(actionButton('button secondary wo-go', restPrefLabel(), 'open-rest-pref'));
    sheet.append(actionButton('button secondary wo-go', session.paused_at ? t('resume') : t('pause'), 'focus-pause'));
    sheet.append(actionButton('button secondary wo-go', t('backToToday'), 'focus-leave'));
    sheet.append(actionButton('button secondary wo-go', staleSession(session) ? t('finishStale') : t('finishWorkout'), 'end-workout'));
    if (pendingFinish) sheet.append(finishConfirm());
    const logged = model().loggedSets(bundle, session.id).length;
    sheet.append(actionButton('button secondary wo-go', logged ? t('discard') : t('cancelWorkout'), 'focus-cancel'));
    if (pendingDelete?.kind === 'session' && pendingDelete.id === session.id) sheet.append(confirmRow(session.id, 'session'));
    back.append(sheet);
    return back;
  }

  function focusField(kicker, input, unit, prior) {
    const wrap = el('label', 'wo-focus-field');
    wrap.append(el('span', 'wo-focus-kicker', kicker));
    const line = el('div', 'wo-focus-value');
    line.append(input, el('em', '', unit));
    wrap.append(line);
    if (prior) wrap.append(el('small', '', `(${prior})`));
    return wrap;
  }

  function focusSetRow(set, entry, exercise, index, last, isPr, isNext) {
    const row = el('div', `wo-focus-set${set.is_done ? ' is-done' : ''}${set.is_warmup ? ' is-warm' : ''}${isNext ? ' is-next' : ''}`);
    const prior = model().priorSetAt(last, index);
    const type = model().trackingTypeOf(exercise);
    const unit = lang === 'en' ? 'lb' : 'kg';
    const done = actionButton('wo-focus-check', '', 'set-done', { id: set.id });
    done.setAttribute('aria-pressed', set.is_done ? 'true' : 'false');
    done.setAttribute('aria-label', set.is_done ? t('markUndone') : t('markDone'));
    done.append(setCheckIcon(set.is_done));
    if (isPr) done.classList.add('is-pr');
    if (model().isCardioType(type)) {
      row.append(cardioFields(set, entry, exercise));
      const doneRow = el('div', 'wo-cardio-done');
      doneRow.append(done);
      row.append(doneRow);
    } else if (type === 'timed_hold') {
      row.append(holdFields(set, entry, exercise));
      const doneRow = el('div', 'wo-cardio-done');
      doneRow.append(done);
      row.append(doneRow);
    } else {
      const weightLabel = type === 'assisted_reps' ? t('assist') : (type === 'bodyweight_reps' ? t('bw') : unit);
      const main = el('div', 'wo-focus-set-main');
      const weight = fieldInput('weight', set.id, weightField(set.weight_kg), type === 'assisted_reps' ? t('assist') : (type === 'bodyweight_reps' ? t('optionalWeight') : unit));
      if (type === 'bodyweight_reps') weight.placeholder = t('bw');
      const reps = fieldInput('reps', set.id, set.reps == null ? '' : String(set.reps), t('reps'), 'numeric');
      const checkWrap = el('div', 'wo-focus-check-wrap');
      checkWrap.append(el('span', 'wo-focus-kicker', '\u00a0'), done);
      main.append(
        focusField(set.is_warmup ? t('warmup') : (type === 'bodyweight_reps' ? t('optionalWeight') : t('suggested')), weight, weightLabel, prior && prior.weight_kg != null && prior.weight_kg > 0 ? weightField(prior.weight_kg) : ''),
        focusField(t('reps'), reps, t('reps'), prior && prior.reps != null ? String(prior.reps) : ''),
        checkWrap
      );
      row.append(main);
      const steps = el('div', 'wo-focus-steps');
      steps.append(
        actionButton('wo-step', '-', 'weight-step', { id: set.id, dir: '-1' }),
        actionButton('wo-step', '+', 'weight-step', { id: set.id, dir: '1' }),
        actionButton('wo-step', '-', 'reps-step', { id: set.id, dir: '-1' }),
        actionButton('wo-step', '+', 'reps-step', { id: set.id, dir: '1' })
      );
      row.append(steps);
    }
    const meta = el('div', 'wo-set-meta');
    const warm = actionButton(`wo-chip${set.is_warmup ? ' is-on' : ''}`, t('warmup'), 'set-warm', { id: set.id });
    warm.setAttribute('aria-pressed', set.is_warmup ? 'true' : 'false');
    const rpe = el('input', 'wo-rpe');
    rpe.inputMode = 'decimal';
    rpe.placeholder = t('rpe');
    rpe.autocomplete = 'off';
    rpe.value = set.rpe == null ? '' : String(set.rpe);
    rpe.dataset.field = 'rpe';
    rpe.dataset.id = set.id;
    rpe.setAttribute('aria-label', t('rpe'));
    if (pendingDelete?.kind === 'set' && pendingDelete.id === set.id) meta.append(confirmRow(set.id, 'set'));
    else meta.append(warm, rpe, actionButton('text-button wo-remove', t('deleteSet'), 'ask-delete', { id: set.id, kind: 'set' }));
    if (model().isPlateLoaded(exercise)) meta.append(actionButton('button secondary wo-plates-open', t('plates'), 'open-plates', { id: set.id }));
    if (isPr) meta.append(el('span', 'wo-pr', t('prBadge')));
    row.append(meta);
    return row;
  }

  function paintFocusHero(session, entry, exercise, group, place) {
    const media = photoBlock(exercise, 'hero');
    media.classList.add('wo-focus-hero');
    media.dataset.entryId = entry.id;
    const photo = media.classList?.contains('wo-photo') ? media : media.querySelector('.wo-main, .wo-photo');
    const shade = el('div', 'wo-focus-shade');
    const ident = el('div', 'wo-focus-ident');
    ident.append(muscleBadgeNode(exercise?.muscle_group));
    ident.append(el('strong', '', exercise ? model().nameOf(exercise, lang) : t('name')));
    if (group.length > 1) ident.append(el('span', 'wo-ss', `${t('superset')} ${place}/${group.length}`));
    const edit = actionButton('wo-focus-edit', t('editExercise'), 'inspect', { kind: 'session', id: entry.id });
    shade.append(ident, edit);
    if (photo) photo.append(shade);
    else media.append(shade);
    return media;
  }

  function paintWarmup(entry, exercise) {
    if (!model().isWarmupExercise(exercise) || warmupHidden[entry.id]) return null;
    const card = el('section', 'wo-warmup');
    const copy = el('div', 'wo-warmup-copy');
    const head = el('div', 'wo-warmup-head');
    head.append(el('h2', '', t('exerciseWarmup')));
    const hide = actionButton('text-button', t('hideWarmup'), 'warmup-hide', { id: entry.id });
    head.append(hide);
    copy.append(head);
    const list = el('ul');
    for (const step of model().warmupSteps(exercise, lang)) list.append(el('li', '', step));
    copy.append(list);
    card.append(copy, actionButton('wo-warmup-done', t('didIt'), 'warmup-done', { id: entry.id }));
    return card;
  }

  function focusThumb(session, entry, index, currentId) {
    const exercise = model().exerciseMap(bundle).get(entry.exercise_id);
    const done = model().entryIsComplete(bundle, entry.id);
    const button = actionButton(`wo-focus-thumb${entry.id === currentId ? ' is-current' : ''}${done ? ' is-done' : ''}`, '', 'focus-jump', { id: entry.id });
    button.setAttribute('aria-label', `${index + 1}. ${exercise ? model().nameOf(exercise, lang) : t('name')}`);
    if (exercise) button.append(photoBlock(exercise, 'card'));
    else button.append(el('span', 'wo-focus-thumb-fallback', String(index + 1)));
    button.append(el('span', 'wo-focus-thumb-num', String(index + 1)));
    if (done) {
      const check = el('span', 'wo-focus-thumb-check', '✓');
      check.setAttribute('aria-hidden', 'true');
      button.append(check);
    }
    return button;
  }

  function paintFocusStrip(session, entries, currentId) {
    const strip = el('div', 'wo-focus-strip');
    strip.setAttribute('role', 'navigation');
    strip.setAttribute('aria-label', t('exerciseList'));
    const indexById = new Map(entries.map((entry, index) => [entry.id, index]));
    for (const group of model().sessionExerciseGroups(entries)) {
      if (group.entries.length > 1) {
        const wrap = el('div', 'wo-focus-ss');
        wrap.append(el('span', 'wo-focus-ss-tag', 'SS'));
        for (const entry of group.entries) wrap.append(focusThumb(session, entry, indexById.get(entry.id), currentId));
        strip.append(wrap);
      } else {
        const entry = group.entries[0];
        strip.append(focusThumb(session, entry, indexById.get(entry.id), currentId));
      }
    }
    return strip;
  }

  function paintFocusContext(session, entry) {
    const cue = model().focusContext(bundle, session, entry?.id, lang);
    const bar = el('div', 'wo-focus-context');
    bar.hidden = true;
    if (!cue) return bar;
    const name = el('strong', 'wo-focus-context-name', cue.name);
    const meta = el('span', 'wo-focus-context-meta', cue.supersetLine ? `${cue.setLine} · ${cue.supersetLine}` : cue.setLine);
    const next = el('span', 'wo-focus-context-next', cue.last ? cue.upNext : fillCopy('upNextNamed', { name: cue.upNext }));
    bar.append(name, meta, next);
    return bar;
  }

  function paintStickyNext(session, entry) {
    const action = model().stickyNextAction(bundle, session, entry?.id, lang);
    document.body.classList.toggle('wo-next-ready', Boolean(action));
    if (!action) return null;
    const bar = el('div', 'wo-sticky-next');
    const label = action.kind === 'finish' ? action.label : `${action.label} →`;
    const button = action.kind === 'finish'
      ? actionButton('button primary wo-sticky-next-btn', label, 'end-workout')
      : actionButton('button primary wo-sticky-next-btn', label, 'sticky-next', { id: action.targetId });
    bar.append(button);
    return bar;
  }

  let focusChromeObserver = null;

  function syncFocusChrome() {
    const stick = document.querySelector('.wo-focus-stick');
    const hero = document.querySelector('.wo-focus-hero');
    const context = document.querySelector('.wo-focus-context');
    const current = document.querySelector('.wo-focus-thumb.is-current');
    if (current) {
      try { current.scrollIntoView({ inline: 'center', block: 'nearest' }); } catch (error) { /* older phones skip this */ }
    }
    if (focusChromeObserver) {
      focusChromeObserver.disconnect();
      focusChromeObserver = null;
    }
    if (!stick || !hero || !context) {
      document.body.classList.remove('wo-next-ready');
      return;
    }
    const showContext = (visible) => {
      context.hidden = visible;
      stick.classList.toggle('is-context', !visible);
    };
    if (typeof IntersectionObserver === 'function') {
      focusChromeObserver = new IntersectionObserver((entries) => {
        const hit = entries[0];
        showContext(Boolean(hit?.isIntersecting));
      }, { root: null, threshold: 0.15, rootMargin: `-${Math.round(stick.getBoundingClientRect().height || 0)}px 0px 0px 0px` });
      focusChromeObserver.observe(hero);
    } else {
      showContext(hero.getBoundingClientRect().bottom > (stick.getBoundingClientRect().bottom || 0));
    }
  }

  function paintFocus(session) {
    const root = el('div', 'wo-focus');
    const plates = paintPlates();
    if (plates) root.append(plates);
    const entries = sessionEntries(session);
    const entry = currentFocus(session);
    if (entry) {
      focusId = entry.id;
      noteFocusVisit(entry);
    }
    const stick = el('div', 'wo-focus-stick');
    const top = el('div', 'wo-focus-top');
    top.append(backButton(t('back'), 'focus-leave', null, t('backToToday')));
    const tools = el('div', 'wo-focus-top-tools');
    const count = entries.length ? `${t('exerciseOf')} ${Math.max(1, entries.findIndex((row) => row.id === entry?.id) + 1)}/${entries.length}` : `${t('exerciseOf')} 0/0`;
    tools.append(actionButton('wo-focus-pill', count, 'open-list'));
    const restPill = actionButton('wo-focus-pill', model().formatRest(userRestSeconds()), 'open-rest-pref');
    restPill.setAttribute('aria-label', t('restTime'));
    tools.append(restPill);
    tools.append(actionButton('wo-focus-pill', t('sessionTools'), 'open-exit'));
    top.append(tools);
    stick.append(top);
    if (entry) stick.append(paintFocusStrip(session, entries, entry.id), paintFocusContext(session, entry));
    root.append(stick);
    const stats = model().sessionLiveStats(bundle, session, new Date());
    const bar = el('div', `wo-focus-stats${session.paused_at ? ' is-paused' : ''}`);
    const time = actionButton('wo-focus-stat', '', 'focus-pause');
    time.append(el('span', '', session.paused_at ? t('paused') : t('time')));
    const clock = el('strong', '', model().formatSessionClock(stats.duration));
    clock.id = 'workout-focus-time';
    time.append(clock);
    const volume = el('div', 'wo-focus-stat');
    volume.append(el('span', '', t('volumeLabel')));
    const volumeValue = el('strong', '', model().formatVolume(stats.volumeKg, lang));
    volumeValue.id = 'workout-focus-volume';
    volume.append(volumeValue);
    const reps = el('div', 'wo-focus-stat');
    reps.append(el('span', '', t('reps')));
    const repsValue = el('strong', '', String(stats.reps));
    repsValue.id = 'workout-focus-reps';
    reps.append(repsValue);
    bar.append(time, volume, reps);
    root.append(bar);
    if (!entry) {
      document.body.classList.remove('wo-next-ready');
      root.append(el('p', 'small muted', t('emptySession')));
      root.append(actionButton('button primary wo-go', t('addExercise'), 'open-picker', { mode: 'add' }));
      root.append(extraWorkButton());
      if (listOpen) root.append(paintExerciseList(session));
      if (exitOpen) root.append(paintExitSheet(session));
      if (restPrefOpen) root.append(paintRestPrefSheet());
      return root;
    }
    const exercise = model().exerciseMap(bundle).get(entry.exercise_id);
    const group = model().supersetKey(entry)
      ? entries.filter((row) => model().supersetKey(row) === model().supersetKey(entry))
      : [];
    const place = group.findIndex((row) => row.id === entry.id) + 1;
    if (exercise) root.append(paintFocusHero(session, entry, exercise, group, place));
    if (group.length > 1) {
      const partners = el('div', 'wo-ss-switch');
      group.forEach((row, index) => {
        const other = model().exerciseMap(bundle).get(row.exercise_id);
        const chip = actionButton(`wo-ss-chip${row.id === entry.id ? ' is-on' : ''}`, `${index + 1}. ${other ? model().nameOf(other, lang) : t('name')}`, 'focus-jump', { id: row.id });
        partners.append(chip);
      });
      root.append(partners);
    }
    const warmup = paintWarmup(entry, exercise);
    if (warmup) root.append(warmup);
    const planned = plannedItem(session, entry);
    const sets = model().setsFor(bundle, entry.id);
    const doneCount = sets.filter((row) => row.is_done).length;
    const target = model().formatFocusTarget(planned, entry, lang, exercise);
    root.append(el('p', 'wo-focus-next', `${t('nextTarget')}: ${target}${doneCount ? ` · ${doneCount}/${sets.length}` : ''}`));
    const last = model().lastWorkingSets(bundle, entry.exercise_id, session.id);
    const prs = model().prSetIds(bundle);
    const nextTarget = model().nextSetTargetForEntry(bundle, session, entry, lang);
    const openSet = currentOpenSet(sets);
    const targetSlot = el('div', 'wo-next-target-slot');
    if (openSet && nextTarget) {
      const bar = nextTargetBar(openSet, nextTarget);
      if (bar) targetSlot.append(bar);
    }
    root.append(targetSlot);
    sets.forEach((set, index) => root.append(focusSetRow(
      set,
      entry,
      exercise,
      index,
      last,
      prs.has(set.id) || beatsLastSession(set, last),
      Boolean(openSet && set.id === openSet.id)
    )));
    root.append(actionButton('button secondary wo-go', model().isCardioType(model().trackingTypeOf(exercise)) ? t('addInterval') : t('addSet'), 'add-set', { id: entry.id }));
    const currentDone = model().entryIsComplete(bundle, entry.id);
    const upNext = model().nextUncompletedEntry(bundle, entries, entry.id);
    const progress = model().sessionExerciseProgress(bundle, session.id);
    if (advanceNotice) root.append(el('p', 'wo-advance-toast', advanceNotice));
    if (currentDone) {
      const banner = el('div', 'wo-exercise-complete');
      banner.append(el('strong', '', t('exerciseComplete')));
      root.append(banner);
    }
    const nav = el('div', 'wo-focus-nav');
    const prev = model().neighborEntry(entries, entry.id, -1);
    const prevBtn = actionButton('button secondary', t('previousExercise'), 'focus-prev');
    prevBtn.disabled = !prev;
    nav.append(prevBtn);
    if (progress.remaining === 0) nav.append(actionButton('button primary', t('finishWorkout'), 'end-workout'));
    else if (upNext) {
      const nextExercise = model().exerciseMap(bundle).get(upNext.exercise_id);
      const nextName = nextExercise ? model().nameOf(nextExercise, lang) : t('name');
      nav.append(actionButton('button primary', currentDone || !model().neighborEntry(entries, entry.id, 1) ? `${t('nextNamed')}: ${nextName}` : t('nextExercise'), 'focus-next', { id: upNext.id }));
    } else nav.append(actionButton('button primary', t('nextExercise'), 'focus-next'));
    root.append(nav);
    if (pendingFinish && !listOpen && !exitOpen) root.append(finishConfirm());
    root.append(extraWorkButton());
    const toolsToggle = actionButton('text-button wo-tools-toggle', t('sessionTools'), 'toggle-tools');
    root.append(toolsToggle);
    if (toolsOpen) {
      const tools = el('div', 'wo-focus-tools');
      const day = today();
      const check = (bundle.absChecks || []).find((row) => row.checked_on === day);
      tools.append(actionButton(`wo-abs-button${check?.done ? ' is-on' : ''}`, check?.done ? t('absOn') : t('absOff'), 'abs'));
      tools.append(actionButton('button secondary wo-go', t('addExercise'), 'open-picker', { mode: 'add' }));
      if (model().finisherForDate(bundle, today())) tools.append(actionButton('button secondary wo-go', t('addFinisher'), 'add-finisher'));
      tools.append(checkRow(t('cardio'), session.did_cardio, 'cardio', session.id));
      const note = el('textarea', 'wo-note');
      note.rows = 2;
      note.placeholder = t('notes');
      note.value = session.notes || '';
      note.dataset.field = 'session-note';
      note.dataset.id = session.id;
      tools.append(note);
      const entryNote = el('textarea', 'wo-note');
      entryNote.rows = 2;
      entryNote.placeholder = t('notes');
      entryNote.value = entry.notes || '';
      entryNote.dataset.field = 'entry-note';
      entryNote.dataset.id = entry.id;
      tools.append(entryNote);
      if (exercise?.is_custom) tools.append(actionButton('button secondary wo-go', t('editExercise'), 'edit-exercise', { id: exercise.id }));
      const index = entries.findIndex((row) => row.id === entry.id);
      const next = entries[index + 1];
      if (model().supersetKey(entry)) tools.append(actionButton('button secondary wo-go', t('ungroup'), 'unlink-session', { id: entry.id }));
      else if (next) tools.append(actionButton('button secondary wo-go', t('supersetNext'), 'link-session', { id: entry.id }));
      root.append(tools);
    }
    const stickyNext = entry ? paintStickyNext(session, entry) : null;
    if (stickyNext) root.append(stickyNext);
    if (listOpen) root.append(paintExerciseList(session));
    if (exitOpen) root.append(paintExitSheet(session));
    if (restPrefOpen) root.append(paintRestPrefSheet());
    return root;
  }

  function paintTrain() {
    const root = el('div', 'wo-stack wo-cycle');
    const session = active();
    if (!session || !loggerOpen) {
      if (recap) root.append(recapCard());
      const view = model().planCycleView(bundle, selectedRoutineId, today(), lang);
      if (view.days.length) root.append(cyclePills(view));
      const head = el('header', 'wo-cycle-head');
      if (view.programName) head.append(el('p', 'wo-cycle-program', view.programName));
      head.append(el('h2', 'wo-cycle-title', view.workoutName || t('noPlan')));
      root.append(head);
      if (view.selected) {
        const stats = el('div', 'wo-cycle-stats');
        stats.append(cycleStat(String(view.stats.exerciseCount), t('exercises')));
        stats.append(cycleStat(String(view.stats.minutes), t('minutesShort')));
        stats.append(cycleStat(String(view.stats.setCount), t('plannedSets')));
        root.append(stats);
      }
      if (view.completedToday) {
        const banner = actionButton('wo-cycle-done', t('completedToday'), 'open-history', { id: view.completedToday.id });
        banner.setAttribute('aria-label', `${t('completedToday')}: ${view.completedToday.title || view.workoutName}`);
        root.append(banner);
      }
      root.append(extraWorkButton());
      const extras = extraTodayCard();
      if (extras) root.append(extras);
      const totals = todayTotalsCard();
      if (totals) root.append(totals);
      const list = el('div', 'wo-cycle-list');
      if (!view.selected) list.append(el('p', 'small muted', t('noPlan')));
      for (const row of view.items) list.append(cycleExerciseCard(row));
      root.append(list);
      root.append(absCard(null));
      root.append(actionButton('button secondary wo-cycle-free', t('startEmpty'), 'start-empty'));
      if (view.canStart) {
        const start = actionButton('button primary wo-cycle-start', t('startWorkout'), 'start', { id: view.selected.id });
        root.append(start);
      }
      return root;
    }
    return paintFocus(session);
  }

  function extraWorkButton() {
    const button = actionButton('button secondary wo-cycle-extra', t('logExtra'), 'open-extra');
    button.setAttribute('aria-label', t('extraWork'));
    return button;
  }

  function extraTodayCard() {
    const extras = model().extraSessionsOnDate(bundle, today());
    if (!extras.length) return null;
    const card = el('section', 'card wo-extra-today');
    card.append(el('p', 'eyebrow', t('extraToday')));
    for (const session of extras) {
      const summary = model().sessionSummary(bundle, session, clockNow());
      const lines = model().sessionCardLines(bundle, session, lang);
      const row = el('article', 'wo-extra-row');
      const open = actionButton('wo-extra-open', '', 'open-history', { id: session.id });
      open.append(el('strong', '', session.title || t('emptyTitle')));
      const detail = lines.map((line) => line.sets).filter(Boolean).join(' · ');
      open.append(el('span', '', detail || `${summary.setCount} ${t('doneSets')}`));
      row.append(open);
      row.append(actionButton('text-button wo-danger', t('deleteExtra'), 'ask-delete', { id: session.id, kind: 'session' }));
      if (pendingDelete?.id === session.id) row.append(confirmRow(session.id, 'session'));
      card.append(row);
    }
    return card;
  }

  function todayTotalsCard() {
    const totals = model().todayTotals(bundle, today());
    if (!totals.sessionCount) return null;
    const card = el('section', 'card wo-today-totals');
    card.append(el('p', 'eyebrow', t('todayTotals')));
    const grid = el('div', 'wo-today-totals-grid');
    grid.append(cycleStat(String(totals.setCount), t('setsLabel')));
    grid.append(cycleStat(String(totals.reps), t('repsTotal')));
    grid.append(cycleStat(model().formatVolume(totals.volumeKg, lang), t('volumeLabel')));
    grid.append(cycleStat(model().formatNumber(totals.cardioMinutes), t('cardioMin')));
    card.append(grid);
    return card;
  }

  function blankExtraLog() {
    return {
      step: 'pick',
      exerciseId: null,
      query: '',
      muscle: '',
      browseAll: true,
      sets: [],
      note: '',
      error: ''
    };
  }

  function extraExercise() {
    return extraLog?.exerciseId ? model().exerciseMap(bundle).get(extraLog.exerciseId) : null;
  }

  function seedExtraSets(exercise) {
    const last = model().lastWorkingSets(bundle, exercise.id)[0] || null;
    const type = model().trackingTypeOf(exercise);
    const count = model().defaultSetCount(type, model().defaultTargets(type).target_sets);
    return Array.from({ length: count }, () => model().extraDraftFromLast(exercise, last, lang));
  }

  function pickExtraExercise(exerciseId) {
    const exercise = model().exerciseMap(bundle).get(exerciseId);
    if (!exercise || !extraLog) return;
    extraLog = {
      ...extraLog,
      step: 'log',
      exerciseId,
      sets: seedExtraSets(exercise),
      error: ''
    };
    paint();
  }

  function captureExtraDraft() {
    if (!extraLog) return;
    const note = document.querySelector('[data-field="extra-note"]');
    if (note) extraLog.note = note.value;
    extraLog.sets = extraLog.sets.map((draft, index) => {
      const next = { ...draft };
      for (const field of ['weight', 'reps', 'seconds', 'minutes', 'speed', 'incline', 'level']) {
        const input = document.querySelector(`[data-field="extra-${field}"][data-index="${index}"]`);
        if (input) next[field] = input.value;
      }
      return next;
    });
  }

  function extraField(field, index, value, label, mode) {
    const input = fieldInput(`extra-${field}`, String(index), value, label, mode);
    input.dataset.index = String(index);
    return input;
  }

  function extraLabeled(label, input) {
    const wrap = el('label', 'wo-extra-field');
    wrap.append(el('span', '', label), input);
    return wrap;
  }

  function paintExtraPick() {
    const wrap = el('div', 'wo-extra-pick');
    const search = el('input');
    search.id = 'workout-extra-search';
    search.placeholder = t('search');
    search.value = extraLog.query || '';
    search.dataset.field = 'extra-search';
    search.autocomplete = 'off';
    search.enterKeyHint = 'search';
    wrap.append(search);
    const quick = el('div', 'wo-chips wo-extra-quick');
    for (const exercise of model().extraQuickExercises(bundle.exercises)) {
      quick.append(actionButton('wo-chip', model().nameOf(exercise, lang), 'extra-pick', { id: exercise.id }));
    }
    wrap.append(quick);
    const recentIds = model().recentExtraExerciseIds(bundle, 5);
    if (recentIds.length) {
      wrap.append(el('p', 'small muted', t('extraRecent')));
      const recent = el('div', 'wo-chips');
      for (const id of recentIds) {
        const exercise = model().exerciseMap(bundle).get(id);
        if (exercise) recent.append(actionButton('wo-chip', model().nameOf(exercise, lang), 'extra-pick', { id }));
      }
      wrap.append(recent);
    }
    const chips = el('div', 'wo-chips');
    chips.append(chip(t('all'), '', extraLog.muscle === ''));
    for (const muscle of model().MUSCLE_ORDER) chips.append(chip(model().muscleLabel(muscle, lang), muscle, extraLog.muscle === muscle));
    wrap.append(chips);
    wrap.append(el('p', 'small muted', t('extraBrowse')));
    const list = el('div', 'wo-picker');
    list.id = 'workout-extra-list';
    for (const node of extraRows()) list.append(node);
    wrap.append(list);
    wrap.append(customForm());
    return wrap;
  }

  function paintExtraSet(exercise, draft, index) {
    const type = model().trackingTypeOf(exercise);
    const row = el('div', 'wo-extra-set');
    row.append(el('span', 'wo-extra-set-index', String(index + 1)));
    const grid = el('div', 'wo-extra-set-grid');
    if (model().isCardioType(type)) {
      grid.append(extraLabeled(t('durationMin'), extraField('minutes', index, draft.minutes, t('durationMin'))));
      if (type === 'cardio_incline') {
        grid.append(extraLabeled(`${t('speed')} (${lang === 'en' ? 'mph' : 'km/h'})`, extraField('speed', index, draft.speed, t('speed'))));
        grid.append(extraLabeled(`${t('incline')} (%)`, extraField('incline', index, draft.incline, t('incline'))));
      } else {
        grid.append(extraLabeled(t('level'), extraField('level', index, draft.level, t('level'))));
      }
    } else if (type === 'timed_hold') {
      grid.append(extraLabeled(t('durationSec'), extraField('seconds', index, draft.seconds, t('durationSec'), 'numeric')));
      grid.append(extraLabeled(t('optionalWeight'), extraField('weight', index, draft.weight, t('optionalWeight'))));
    } else {
      const unit = lang === 'en' ? 'lb' : 'kg';
      const weightLabel = type === 'assisted_reps' ? t('assist') : (type === 'bodyweight_reps' ? t('optionalWeight') : unit);
      const weight = extraField('weight', index, draft.weight, weightLabel);
      if (type === 'bodyweight_reps') weight.placeholder = t('bw');
      grid.append(extraLabeled(weightLabel, weight));
      grid.append(extraLabeled(t('reps'), extraField('reps', index, draft.reps, t('reps'), 'numeric')));
    }
    row.append(grid);
    if (extraLog.sets.length > 1) row.append(actionButton('text-button wo-remove', t('deleteSet'), 'extra-remove-set', { index: String(index) }));
    return row;
  }

  function paintExtraLog() {
    const exercise = extraExercise();
    const wrap = el('div', 'wo-extra-log');
    if (!exercise) return wrap;
    wrap.append(el('h3', '', model().nameOf(exercise, lang)));
    wrap.append(el('p', 'small muted', t('extraHint')));
    extraLog.sets.forEach((draft, index) => wrap.append(paintExtraSet(exercise, draft, index)));
    const type = model().trackingTypeOf(exercise);
    if (!model().isCardioType(type)) {
      wrap.append(actionButton('button secondary wo-go', t('extraAddSet'), 'extra-add-set'));
    }
    const note = el('input', 'wo-extra-note');
    note.dataset.field = 'extra-note';
    note.placeholder = t('extraNote');
    note.value = extraLog.note || '';
    note.maxLength = 160;
    note.autocomplete = 'off';
    wrap.append(note);
    if (extraLog.error) wrap.append(el('p', 'small wo-extra-error', extraLog.error));
    wrap.append(actionButton('button primary wo-go', t('saveExtra'), 'save-extra'));
    wrap.append(actionButton('button secondary wo-go', t('back'), 'extra-back'));
    return wrap;
  }

  function paintExtraSheet() {
    const back = el('div', 'wo-sheet-back');
    const sheet = el('section', 'wo-sheet wo-extra-sheet');
    sheet.setAttribute('role', 'dialog');
    sheet.setAttribute('aria-modal', 'true');
    sheet.append(el('div', 'wo-sheet-grab'));
    const head = el('div', 'wo-sheet-head');
    head.append(backButton(t('close'), 'close-extra', null, t('close')));
    head.append(el('h2', '', t('extraWork')));
    sheet.append(head);
    if (active()) sheet.append(el('p', 'small muted', t('extraActive')));
    sheet.append(extraLog.step === 'log' ? paintExtraLog() : paintExtraPick());
    back.append(sheet);
    return back;
  }

  function saveExtraWork() {
    if (!extraLog) return;
    captureExtraDraft();
    const exercise = extraExercise();
    const built = model().buildExtraWorkSession({
      exercise,
      sets: extraLog.sets,
      note: extraLog.note,
      lang,
      now: clockNow(),
      idFactory: newId,
      performedOn: today()
    });
    if (built.errors.length) {
      extraLog.error = t('extraNeedSet');
      paint();
      return;
    }
    extraLog = null;
    mutate(model().sessionToOps(built, clockNow().toISOString()));
  }

  function cycleStat(value, label) {
    const node = el('div', 'wo-cycle-stat');
    node.append(el('strong', '', value), el('span', '', label));
    return node;
  }

  function doneCard(card) {
    const session = card.session;
    const summary = card.summary;
    const button = actionButton('card wo-done-card', '', 'open-history', { id: session.id });
    button.append(el('p', 'eyebrow', t('doneDay')));
    button.append(el('h2', '', session.title || t('emptyTitle')));
    button.append(el('p', 'wo-done-time', model().formatDuration(summary.duration)));
    const list = el('ul', 'wo-done-list');
    for (const line of card.lines) {
      const item = el('li');
      if (line.exercise) item.append(photoBlock(line.exercise, 'card'));
      const copy = el('div', 'wo-done-copy');
      copy.append(el('strong', '', line.name));
      if (line.sets) copy.append(el('span', '', line.sets));
      const detail = line.note || (line.cardio ? card.note : '');
      if (detail) copy.append(el('em', '', detail));
      item.append(copy);
      list.append(item);
    }
    if (list.childElementCount) button.append(list);
    if (!card.lines.some((line) => line.cardio) && card.note) button.append(el('p', 'small muted', card.note));
    const totals = el('p', 'wo-done-totals');
    totals.append(el('span', '', `${t('setsLabel')} ${summary.setCount}`));
    totals.append(el('span', '', `${t('volumeLabel')} ${model().formatVolume(summary.volumeKg, lang)}`));
    button.append(totals);
    return button;
  }

  function upNextRow(routine) {
    const wrap = el('section', 'card wo-upnext');
    const open = actionButton('wo-upnext-open', '', 'preview-next');
    open.append(el('span', '', t('upNext')));
    open.append(el('strong', '', model().nameOf(routine, lang)));
    wrap.append(open);
    wrap.append(actionButton('button primary', t('start'), 'start', { id: routine.id }));
    if (previewNext) wrap.append(previewList(routine));
    return wrap;
  }

  function previewList(routine) {
    const list = el('ol', 'wo-plan-list');
    for (const item of model().itemsFor(bundle, routine.id)) {
      const exercise = model().exerciseMap(bundle).get(item.exercise_id);
      list.append(planLine(exercise, model().formatPrescription(item, lang, exercise), item));
    }
    return list;
  }

  function openRoutineCard(routine) {
    const card = el('article', 'card wo-day is-next');
    card.append(el('h2', '', model().nameOf(routine, lang)));
    card.append(previewList(routine));
    card.append(actionButton('button primary wo-go wo-start', t('start'), 'start', { id: routine.id }));
    return card;
  }

  function futurePreview(routine) {
    const card = el('article', 'card wo-day');
    card.append(el('p', 'eyebrow', t('upNext')));
    card.append(el('h2', '', model().nameOf(routine, lang)));
    card.append(previewList(routine));
    return card;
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
      const list = el('ul', 'wo-plan-list');
      for (const item of model().itemsFor(bundle, finisher.id)) {
        const exercise = model().exerciseMap(bundle).get(item.exercise_id);
        list.append(planLine(exercise, model().formatPrescription(item, lang, exercise), item));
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
    if (featured) card.append(el('p', 'eyebrow', t('upNext')));
    card.append(el('h2', '', model().nameOf(routine, lang)));
    const items = model().itemsFor(bundle, routine.id);
    const seen = new Set();
    const pills = el('div', 'wo-muscle-row');
    for (const item of items) {
      const muscle = model().exerciseMap(bundle).get(item.exercise_id)?.muscle_group;
      if (!muscle || seen.has(muscle)) continue;
      seen.add(muscle);
      pills.append(el('span', 'wo-muscle', model().muscleLabel(muscle, lang)));
    }
    if (pills.childElementCount) card.append(pills);
    const notes = model().textOf(routine, lang, 'notes_en', 'notes_pt');
    if (notes) card.append(el('p', 'muted wo-copy', notes));
    if (featured) card.append(actionButton('button primary wo-go wo-start wo-start-sticky', t('start'), 'start', { id: routine.id }));
    const list = el('ol', 'wo-plan-list');
    for (const item of items) {
      const exercise = model().exerciseMap(bundle).get(item.exercise_id);
      const detail = model().formatPrescription(item, lang, exercise);
      const cue = model().textOf(item, lang, 'cue_en', 'cue_pt');
      list.append(planLine(exercise, cue ? `${detail}. ${cue}` : detail, item));
    }
    card.append(list);
    if (featured) card.append(el('p', 'small muted wo-tap-hint', t('tapExercise')));
    card.append(actionButton('button primary wo-go wo-start', t('start'), 'start', { id: routine.id }));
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
    const session = kind === 'session' ? (bundle.sessions || []).find((item) => item.id === id) : null;
    const live = session?.status === 'active';
    const extra = Boolean(session && model().isExtraSession(session));
    const ask = kind === 'set' ? t('removeAsk') : (live ? t('discardAsk') : (extra ? t('deleteExtraAsk') : t('confirmDelete')));
    row.append(el('span', '', ask));
    row.append(actionButton('button primary', kind === 'set' ? t('deleteSet') : (live ? t('discardYes') : t('confirmDelete')), 'confirm-delete', { id, kind }));
    row.append(actionButton('button secondary', live ? t('keep') : t('cancel'), 'cancel-delete'));
    return row;
  }

  function paintPlan() {
    const root = el('div', 'wo-stack');
    if (composer) root.append(navBar(t('backToPlan'), 'close-composer', t('newRoutine')));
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
      (bundle.sessions || []).filter((row) => model().isRecordedSession(row)).map((row) => row.performed_on),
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
    root.append(weekDots(false));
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
        root.append(navBar(historyReturn === 'train' ? t('backToToday') : t('backToHistory'), 'history-back', session.title || t('emptyTitle')));
        root.append(el('p', 'small muted', `${model().friendlyDay(session.performed_on, lang)} · ${model().formatDuration(sessionClockSeconds(session))}`));
        root.append(exerciseBlocks(session, session.status === 'active'));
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
      ? model().formatPerformance([best.bestPoint.bestSet], lang, 'reps', exercise)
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
      list.append(planLine(name, `${model().friendlyDay(record.day, lang)} · ${model().formatPerformance([record.set], lang, 'reps', exercise)}`));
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

  function paintSwap() {
    const root = el('div', 'wo-stack');
    root.append(navBar(t('backToWorkout'), 'close-swap', t('swapTitle')));
    const entry = (bundle.sessionExercises || []).find((row) => row.id === swap.entryId);
    const current = entry ? model().exerciseMap(bundle).get(entry.exercise_id) : null;
    if (current) root.append(el('p', 'muted', model().nameOf(current, lang)));
    if (!entry || !current) return root;
    const logged = model().setsFor(bundle, entry.id).some((row) => row.is_done);
    if (logged) root.append(el('p', 'small muted', t('swapHint')));
    if (swap.nextId) {
      const next = model().exerciseMap(bundle).get(swap.nextId);
      if (!next) return root;
      const choice = el('section', 'card wo-choice');
      choice.append(photoBlock(next, 'thumb'));
      choice.append(el('h3', '', model().nameOf(next, lang)));
      choice.append(el('p', 'small muted', `${model().muscleLabel(next.muscle_group, lang)} · ${model().equipmentLabel(next.equipment, lang)}`));
      choice.append(actionButton('button primary wo-go', t('justToday'), 'swap-apply', { plan: '0' }));
      const routine = (bundle.routines || []).find((row) => row.id === active()?.routine_id);
      const onPlan = routine && model().itemsFor(bundle, routine.id).some((item) => item.exercise_id === current.id);
      if (onPlan) choice.append(actionButton('button secondary wo-go', t('todayAndPlan'), 'swap-apply', { plan: '1' }));
      root.append(choice);
      return root;
    }
    const alternates = model().swapAlternates(bundle.exercises, current);
    if (!alternates.length) root.append(el('p', 'small muted', t('noAlternates')));
    for (const exercise of alternates) {
      const row = el('div', 'wo-pick-row');
      const button = actionButton('wo-pick', '', 'swap-pick', { id: exercise.id });
      button.append(photoBlock(exercise, 'thumb'));
      const copy = el('div', 'wo-pick-copy');
      copy.append(el('strong', '', model().nameOf(exercise, lang)));
      copy.append(el('span', '', `${model().muscleLabel(exercise.muscle_group, lang)} · ${model().equipmentLabel(exercise.equipment, lang)}`));
      button.append(copy);
      row.append(button);
      root.append(row);
    }
    root.append(actionButton('button secondary wo-go', t('seeAll'), 'open-picker', { mode: 'swap' }));
    return root;
  }

  function paintPicker() {
    const root = el('div', 'wo-stack');
    const heading = picker.mode === 'library' ? t('library') : (picker.mode === 'swap' ? t('swapTitle') : t('addExercise'));
    const backLabel = picker.mode === 'library' || picker.mode === 'select' ? t('back') : (active() ? t('backToWorkout') : t('backToPlan'));
    root.append(navBar(backLabel, 'close-picker', heading));
    const search = el('input');
    search.id = 'workout-search';
    search.placeholder = t('search');
    search.value = pickerQuery;
    search.dataset.field = 'search';
    search.autocomplete = 'off';
    search.enterKeyHint = 'search';
    root.append(search);
    const chips = el('div', 'wo-chips');
    chips.append(chip(t('all'), '', pickerMuscle === ''));
    for (const muscle of model().MUSCLE_ORDER) chips.append(chip(model().muscleLabel(muscle, lang), muscle, pickerMuscle === muscle));
    root.append(chips);
    const list = el('div', 'wo-picker');
    list.id = 'workout-picker-list';
    for (const node of pickerRows()) list.append(node);
    root.append(list);
    if (picker.mode !== 'select' && picker.mode !== 'swap') root.append(customForm());
    return root;
  }

  function chip(label, muscle, on) {
    const node = actionButton(`wo-chip${on ? ' is-on' : ''}`, label, 'muscle', { muscle });
    node.setAttribute('aria-pressed', on ? 'true' : 'false');
    return node;
  }

  function pickerRows() {
    const rows = model().filterExercises(bundle.exercises, {
      query: pickerQuery,
      muscle: pickerMuscle,
      lang,
      includeArchived: false
    });
    if (!rows.length) return [el('p', 'small muted', t('noMatch'))];
    return rows.map((exercise) => {
      const row = el('div', 'wo-pick-row');
      const button = actionButton('wo-pick', '', 'pick', { id: exercise.id });
      button.append(photoBlock(exercise, 'thumb'));
      const copy = el('div', 'wo-pick-copy');
      copy.append(el('strong', '', model().nameOf(exercise, lang)));
      copy.append(el('span', '', `${model().muscleLabel(exercise.muscle_group, lang)} · ${model().equipmentLabel(exercise.equipment, lang)}`));
      button.append(copy);
      row.append(button);
      if (exercise.is_custom && picker.mode === 'library') {
        row.append(actionButton('text-button', t('archive'), 'archive', { id: exercise.id }));
      }
      return row;
    });
  }

  function extraRows() {
    const rows = model().filterExercises(bundle.exercises, {
      query: extraLog.query,
      muscle: extraLog.muscle,
      lang,
      includeArchived: false
    });
    if (!rows.length) return [el('p', 'small muted', t('noMatch'))];
    return rows.map((exercise) => {
      const button = actionButton('wo-pick', '', 'extra-pick', { id: exercise.id });
      button.append(photoBlock(exercise, 'thumb'));
      const copy = el('div', 'wo-pick-copy');
      copy.append(el('strong', '', model().nameOf(exercise, lang)));
      copy.append(el('span', '', `${model().muscleLabel(exercise.muscle_group, lang)} · ${model().equipmentLabel(exercise.equipment, lang)}`));
      button.append(copy);
      return button;
    });
  }

  function photoPicker(source, label) {
    const input = el('input', 'is-hidden');
    input.type = 'file';
    input.accept = 'image/*';
    if (source === 'camera') input.capture = 'environment';
    input.dataset.photo = source;
    const button = actionButton('button secondary wo-go', label, 'pick-photo', { source });
    const wrap = el('div', 'wo-photo-field');
    wrap.append(button, input);
    return wrap;
  }

  function customForm() {
    const existing = editor ? model().exerciseMap(bundle).get(editor) : null;
    const form = el('form', 'card wo-custom');
    form.dataset.act = 'custom';
    const name = el('input');
    name.name = 'name';
    name.required = true;
    name.maxLength = 80;
    name.autocomplete = 'off';
    name.placeholder = t('name');
    name.value = existing ? model().nameOf(existing, lang) : '';
    const other = el('input');
    other.name = 'other';
    other.maxLength = 80;
    other.autocomplete = 'off';
    other.placeholder = t('otherName');
    other.value = existing ? (lang === 'en' ? (existing.name_pt || '') : (existing.name_en || '')) : '';
    const muscle = el('select');
    muscle.name = 'muscle';
    for (const key of model().MUSCLE_ORDER) {
      const option = el('option', '', model().muscleLabel(key, lang));
      option.value = key;
      if (existing?.muscle_group === key) option.selected = true;
      muscle.append(option);
    }
    const equipment = el('select');
    equipment.name = 'equipment';
    for (const key of model().EQUIPMENT) {
      const option = el('option', '', model().equipmentLabel(key, lang));
      option.value = key;
      if (existing?.equipment === key) option.selected = true;
      equipment.append(option);
    }
    const cue = el('textarea', 'wo-note');
    cue.name = 'cue';
    cue.rows = 2;
    cue.maxLength = 500;
    cue.placeholder = t('cue');
    cue.value = existing ? (model().textOf(existing, lang, 'cue_en', 'cue_pt') || '') : '';
    const cueOther = el('input');
    cueOther.name = 'cueOther';
    cueOther.maxLength = 500;
    cueOther.placeholder = t('otherCue');
    cueOther.value = existing ? (lang === 'en' ? (existing.cue_pt || '') : (existing.cue_en || '')) : '';
    const setup = el('input');
    setup.name = 'setup';
    setup.maxLength = 200;
    setup.placeholder = t('setupHint');
    setup.value = existing?.setup_note || '';
    form.append(el('h3', '', existing ? t('editExercise') : t('custom')), name, other, muscle, equipment, cue, cueOther, el('p', 'small muted', t('setup')), setup);
    if (existing?.photo_path) {
      const preview = el('div', 'wo-photo');
      const img = exerciseImg('assets/exercises/fallback/other.svg', 'assets/exercises/fallback/other.svg', existing.name_en || '', false);
      preview.append(img);
      attachCustomPhoto(existing.photo_path, img);
      form.append(preview);
    }
    const preview = el('img', 'wo-photo-preview is-hidden');
    preview.alt = '';
    form.append(photoPicker('camera', t('takePhoto')), photoPicker('library', t('choosePhoto')), preview);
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
    if ($('workout-lead')) {
      $('workout-lead').textContent = t('lead');
      $('workout-lead').classList.toggle('is-hidden', !t('lead'));
    }
    if ($('workout-refresh')) $('workout-refresh').textContent = t('refresh');
    if ($('workout-rest-pref')) {
      $('workout-rest-pref').textContent = restPrefLabel();
      $('workout-rest-pref').setAttribute('aria-label', t('restTime'));
    }
    if ($('workout-finish')) $('workout-finish').textContent = t('end');
    if ($('workout-leave')) $('workout-leave').textContent = t('leave');
    if ($('workout-open')) $('workout-open').textContent = t('backToWorkout');
    if ($('workout-rest-minus')) $('workout-rest-minus').textContent = '-15s';
    if ($('workout-rest-plus')) $('workout-rest-plus').textContent = '+15s';
    if ($('workout-rest-dismiss')) $('workout-rest-dismiss').textContent = t('dismiss');
    syncRestChrome(Boolean(rest && ((rest.frozen != null && rest.frozen <= 0) || (rest.deadline != null && rest.deadline <= Date.now()))));
    for (const [id, value] of [['workout-lang-pt', 'pt'], ['workout-lang-en', 'en']]) {
      const button = $(id);
      if (!button) continue;
      const on = lang === value;
      button.setAttribute('aria-pressed', on ? 'true' : 'false');
      button.classList.toggle('selected', on);
    }
    const session = active();
    const stale = staleSession(session);
    const onLogger = Boolean(session && viewName === 'train' && loggerOpen);
    const focused = Boolean(onLogger && !picker && !swap);
    document.querySelector('[data-tab-panel="workouts"]')?.classList.toggle('is-logging', Boolean(onLogger && !picker));
    document.querySelector('[data-tab-panel="workouts"]')?.classList.toggle('is-focus', focused);
    document.querySelector('[data-tab-panel="workouts"]')?.classList.toggle('is-cycle', Boolean(viewName === 'train' && !onLogger && !picker && !swap));
    document.body.classList.toggle('wo-focus-session', focused);
    document.documentElement.classList.toggle('wo-focus-session', focused);
    const bar = $('workout-livebar');
    if (bar) {
      const paused = Boolean(session?.paused_at);
      const logged = session ? model().loggedSets(bundle, session.id).length : 0;
      bar.classList.toggle('is-hidden', !session || focused);
      bar.classList.toggle('is-paused', paused);
      bar.classList.toggle('is-stale', Boolean(stale));
      bar.classList.toggle('is-banner', Boolean(session) && !onLogger);
      if ($('workout-live-kicker')) {
        if (stale) {
          const prior = Boolean(session?.performed_on && session.performed_on < today());
          $('workout-live-kicker').textContent = prior && session.performed_on === model().addDays(today(), -1)
            ? t('stillOpenYesterday')
            : t('stillOpen');
        } else {
          $('workout-live-kicker').textContent = paused ? t('paused') : (onLogger ? t('inProgress') : t('inProgressBanner'));
        }
      }
      if ($('workout-live-title')) {
        $('workout-live-title').textContent = session
          ? (stale && !onLogger ? openSessionCopy(session) : (session.title || t('emptyTitle')))
          : '';
      }
      paintElapsed(session);
      if ($('workout-pause')) {
        $('workout-pause').textContent = paused ? t('resume') : t('pause');
        $('workout-pause').classList.toggle('is-hidden', !onLogger);
      }
      if ($('workout-finish')) {
        $('workout-finish').textContent = stale && !onLogger ? t('finishStale') : t('end');
        $('workout-finish').classList.toggle('is-hidden', !(onLogger || (stale && session && !focused)));
      }
      if ($('workout-live-tools')) $('workout-live-tools').classList.toggle('is-hidden', !onLogger);
      if ($('workout-open')) $('workout-open').classList.toggle('is-hidden', onLogger || !session);
      if ($('workout-cancel')) $('workout-cancel').textContent = logged ? t('discard') : t('cancelWorkout');
      const confirm = $('workout-live-confirm');
      if (confirm) {
        const show = onLogger && pendingDelete?.kind === 'session' && pendingDelete.id === session?.id;
        confirm.classList.toggle('is-hidden', !show);
        confirm.replaceChildren();
        if (show) confirm.append(confirmRow(session.id, 'session'));
      }
    }
    document.querySelectorAll('[data-workout-view]').forEach((button) => {
      const on = button.dataset.workoutView === viewName && !picker;
      button.setAttribute('aria-selected', on ? 'true' : 'false');
      button.textContent = t(button.dataset.workoutView);
    });
    paintSetProgress(session);
    paintRest();
    const sync = $('workout-sync');
    if (sync && !sync.textContent) sync.textContent = syncLabel;
  }

  function reuseFocusHero(root, view) {
    if (!root || !view || typeof view.querySelector !== 'function') return;
    const currentHero = root.querySelector('.wo-focus-hero');
    const nextHero = view.querySelector('.wo-focus-hero');
    if (!currentHero || !nextHero) return;
    if (currentHero.dataset.entryId && nextHero.dataset.entryId && currentHero.dataset.entryId !== nextHero.dataset.entryId) return;
    const currentImg = currentHero.querySelector('img');
    const nextImg = nextHero.querySelector('img');
    if (!currentImg || !nextImg) return;
    if ((currentImg.getAttribute('src') || '') !== (nextImg.getAttribute('src') || '')) return;
    nextImg.replaceWith(currentImg);
  }

  function paint() {
    closeFormVideos();
    if (!bundle) bundle = model().emptyBundle();
    const y = window.scrollY;
    captureFocus();
    if (extraLog) captureExtraDraft();
    paintChrome();
    const root = $('workout-view');
    if (!root) return;
    const view = picker ? paintPicker() : (swap ? paintSwap() : {
      plan: paintPlan,
      week: paintWeek,
      history: paintHistory,
      progress: paintProgress,
      train: paintTrain
    }[viewName]());
    reuseFocusHero(root, view);
    root.replaceChildren(view);
    if (inspect && !picker && !swap) root.append(paintInspect());
    if (startConflict && !picker && !swap) root.append(paintStartConflict());
    if (restPrefOpen && !picker && !swap && !root.querySelector('.wo-rest-pref-sheet')) root.append(paintRestPrefSheet());
    if (extraLog && !picker && !swap) root.append(paintExtraSheet());
    document.body.classList.toggle('wo-sheet-open', Boolean((inspect || listOpen || exitOpen || restPrefOpen || startConflict || extraLog) && !picker && !swap));
    paintElapsed(active());
    const kept = restoreFocus();
    if (!kept) window.scrollTo(0, y);
    const listSheet = document.querySelector('.wo-list-sheet');
    if (listSheet && document.querySelector('.wo-list-finish')) listSheet.scrollTop = listSheet.scrollHeight;
    syncFocusChrome();
    ensureTicks();
    syncWakeLock();
    syncNavHistory();
  }

  function showView(name) {
    viewName = name;
    picker = null;
    swap = null;
    inspect = null;
    editor = null;
    plateSetId = null;
    listOpen = false;
    exitOpen = false;
    restPrefOpen = false;
    if (name !== 'history') historyId = null;
    if (name === 'train') {
      previewNext = false;
      if (active() && !staleSession(active())) loggerOpen = true;
    }
    pendingDelete = null;
    persist();
    paint();
    window.scrollTo(0, 0);
  }

  function discardEmptyActives() {
    const at = nowIso();
    let changed = false;
    for (const session of [...model().activeSessions(bundle.sessions)]) {
      if (model().loggedSets(bundle, session.id).length) continue;
      outbox = model().queueSessionDelete(outbox, bundle, session.id, at);
      bundle = model().applyOp(bundle, { kind: 'delete', table: 'workout_sessions', rowId: session.id, at });
      changed = true;
    }
    if (!changed) return;
    clearLiveSessionState();
    persist();
    scheduleFlush();
  }

  function loggingBlocksStart(routineId) {
    discardEmptyActives();
    const current = active();
    if (!current) return false;
    if (model().startConflictsWithActive(current, routineId, today(), clockNow())) {
      startConflict = { routineId: routineId || null, empty: !routineId };
      viewName = 'train';
      loggerOpen = false;
      picker = null;
      swap = null;
      inspect = null;
      recap = null;
      paint();
      window.scrollTo(0, 0);
      return true;
    }
    viewName = 'train';
    loggerOpen = true;
    picker = null;
    swap = null;
    inspect = null;
    recap = null;
    paint();
    window.scrollTo(0, 0);
    return true;
  }

  function paintStartConflict() {
    const session = active();
    if (!session || !startConflict) return el('div');
    const targetName = startConflict.empty
      ? t('emptyTitle')
      : model().nameOf((bundle.routines || []).find((row) => row.id === startConflict.routineId), lang) || t('emptyTitle');
    const oldName = shortSessionName(session);
    const back = el('div', 'wo-sheet-back');
    back.dataset.act = 'close-conflict';
    const sheet = el('section', 'wo-sheet wo-conflict-sheet');
    sheet.setAttribute('role', 'dialog');
    sheet.setAttribute('aria-modal', 'true');
    sheet.setAttribute('aria-labelledby', 'wo-conflict-title');
    sheet.append(el('div', 'wo-sheet-grab'));
    const title = el('h2', '', openSessionCopy(session));
    title.id = 'wo-conflict-title';
    sheet.append(title);
    const started = formatStartedAt(session.started_at);
    if (started) sheet.append(el('p', 'muted', fillCopy('startedAt', { time: started })));
    const actions = el('div', 'wo-conflict-actions');
    actions.append(actionButton('button primary wo-go', fillCopy('finishAndStart', { old: oldName, next: targetName }), 'conflict-finish'));
    actions.append(actionButton('button secondary wo-go', fillCopy('resumeOld', { old: oldName }), 'conflict-resume'));
    actions.append(actionButton('button secondary wo-go', fillCopy('discardAndStart', { old: oldName, next: targetName }), 'conflict-discard'));
    actions.append(actionButton('button secondary wo-go', t('closeConflict'), 'close-conflict'));
    sheet.append(actions);
    if (pendingDelete?.kind === 'session' && pendingDelete.id === session.id) sheet.append(confirmRow(session.id, 'session'));
    back.append(sheet);
    return back;
  }

  function startRequestedWorkout() {
    const pending = startConflict;
    startConflict = null;
    pendingDelete = null;
    if (!pending) return;
    if (pending.empty) startEmpty();
    else startRoutine(pending.routineId);
  }

  function finishOldAndStart() {
    const pending = startConflict;
    startConflict = null;
    finishWorkout({ skipRecap: true });
    startConflict = pending;
    startRequestedWorkout();
  }

  function discardOldAndStart() {
    const session = active();
    if (!session) {
      startRequestedWorkout();
      return;
    }
    if (model().loggedSets(bundle, session.id).length) {
      pendingDelete = { id: session.id, kind: 'session' };
      paint();
      return;
    }
    clearLiveSessionState();
    loggerOpen = false;
    removeRow('session', session.id);
    startRequestedWorkout();
  }

  function startRoutine(routineId) {
    const routine = (bundle.routines || []).find((row) => row.id === routineId);
    if (!routine) return;
    if (loggingBlocksStart(routineId)) return;
    recap = null;
    startConflict = null;
    const built = model().buildSessionFromRoutine({
      routine,
      bundle,
      lang,
      now: clockNow(),
      idFactory: newId,
      performedOn: today()
    });
    viewName = 'train';
    loggerOpen = true;
    picker = null;
    swap = null;
    inspect = null;
    mutate(model().sessionToOps(built, clockNow().toISOString()));
    focusId = built.sessionExercises[0]?.id || null;
    persist();
    window.scrollTo(0, 0);
  }

  function startEmpty() {
    if (loggingBlocksStart(null)) return;
    recap = null;
    startConflict = null;
    const now = clockNow().toISOString();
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
      paused_at: null,
      paused_seconds: 0,
      updated_at: now
    };
    viewName = 'train';
    loggerOpen = true;
    picker = null;
    swap = null;
    inspect = null;
    mutate([upsertOp('workout_sessions', session)]);
    focusId = null;
  }

  function addExercise(exerciseId) {
    const session = active();
    const exercise = model().exerciseMap(bundle).get(exerciseId);
    if (!session || !exercise) return;
    const entries = model().sessionExercisesFor(bundle, session.id);
    const type = model().trackingTypeOf(exercise);
    const defaults = model().defaultTargets(type);
    const last = model().lastWorkingSets(bundle, exerciseId, session.id);
    const suggestion = model().suggestNext({
      lastSets: last,
      repMin: defaults.rep_min,
      repMax: defaults.rep_max,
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
      rest_seconds: model().isCardioType(type) ? 0 : (exercise.equipment === 'barbell' ? 150 : defaults.rest_seconds),
      count_unit: defaults.count_unit,
      cue_en: '',
      cue_pt: ''
    };
    const ops = [{ kind: 'upsert', table: 'workout_session_exercises', rowId: entry.id, row: entry, at }];
    const previous = last[last.length - 1] || null;
    const count = model().defaultSetCount(type, defaults.target_sets);
    for (let index = 0; index < count; index += 1) {
      const starter = model().starterSet(exercise, suggestion, previous);
      const set = {
        id: newId(),
        session_exercise_id: entry.id,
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
      ops.push({ kind: 'upsert', table: 'workout_sets', rowId: set.id, row: set, at });
    }
    picker = null;
    focusId = entry.id;
    listOpen = false;
    mutate(ops);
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
      const type = model().trackingTypeOf(exercise);
      const defaults = model().defaultTargets(type);
      const last = model().lastWorkingSets(bundle, item.exercise_id, session.id);
      const suggestion = model().suggestNext({
        lastSets: last,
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
          rest_seconds: model().isCardioType(type) ? 0 : (item.rest_seconds || 45),
          count_unit: model().countUnitForTracking(type) === 'reps' ? (item.count_unit || 'reps') : model().countUnitForTracking(type),
          cue_en: item.cue_en || '',
          cue_pt: item.cue_pt || ''
        }
      });
      order += 1;
      const previous = last[last.length - 1] || null;
      for (let index = 0; index < model().defaultSetCount(type, item.target_sets); index += 1) {
        const starter = model().starterSet(exercise, suggestion, previous);
        const set = {
          id: newId(),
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
        ops.push({ kind: 'upsert', table: 'workout_sets', rowId: set.id, row: set, at });
      }
    }
    if (ops.length) {
      const firstNew = ops.find((op) => op.table === 'workout_session_exercises');
      if (firstNew && !focusId) focusId = firstNew.rowId;
      listOpen = false;
      mutate(ops);
    }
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
    const type = model().trackingTypeOf(exercise);
    if (act === 'minutes-step') {
      const current = model().durationMinutesOf(set, type, entry?.count_unit) || 0;
      const next = Math.max(0, Math.round((current + dir) * 10) / 10);
      mutate([upsertOp('workout_sets', { ...set, duration_seconds: Math.round(next * 60), reps: Math.round(next) })], { paintNow: false });
      adoptTypedDuration(id);
      paint();
      return;
    }
    if (act === 'seconds-step') {
      const current = model().durationSecondsOf(set, type, entry?.count_unit) || 0;
      const next = Math.max(0, current + dir * 5);
      mutate([upsertOp('workout_sets', { ...set, duration_seconds: next, reps: next })], { paintNow: false });
      adoptTypedDuration(id);
      paint();
      return;
    }
    if (act === 'speed-step') {
      const shown = set.speed_kph == null ? 0 : model().displaySpeed(set.speed_kph, lang);
      const next = Math.max(0, Math.round((shown + dir * 0.1) * 10) / 10);
      mutate([upsertOp('workout_sets', { ...set, speed_kph: model().speedToKph(next, lang) })]);
      return;
    }
    if (act === 'incline-step') {
      const next = Math.max(0, Math.round(((num(set.incline_pct) || 0) + dir * 0.5) * 10) / 10);
      mutate([upsertOp('workout_sets', { ...set, incline_pct: next })]);
      return;
    }
    if (act === 'level-step') {
      const next = Math.max(0, Math.round(((num(set.level) || 0) + dir) * 10) / 10);
      mutate([upsertOp('workout_sets', { ...set, level: next })]);
      return;
    }
    const size = type === 'timed_hold' || entry?.count_unit === 'seconds' ? 5 : 1;
    const fallback = type === 'timed_hold' || entry?.count_unit === 'seconds' ? 30 : 8;
    const reps = set.reps == null ? (dir < 0 ? 0 : fallback) : Math.max(0, set.reps + dir * size);
    mutate([upsertOp('workout_sets', { ...set, reps })]);
  }

  function num(value) {
    return model().num(value);
  }

  function toggleDone(id) {
    commitVisibleSetFields(id);
    const set = (bundle.sets || []).find((row) => row.id === id);
    if (!set) return;
    const entry = (bundle.sessionExercises || []).find((row) => row.id === set.session_exercise_id);
    const session = entry ? (bundle.sessions || []).find((row) => row.id === entry.session_id) : null;
    const done = !set.is_done;
    const wasComplete = entry ? model().entryIsComplete(bundle, entry.id) : false;
    if (soundOn()) primeAudio();
    dismissRestFlash();
    if (done) playSetCheckBeep();
    if (done && session?.status === 'active') {
      const move = model().restAfterSet(model().sessionExercisesFor(bundle, session.id), entry.id);
      if (move.rest) armRest(entry);
    }
    if (done && navigator.vibrate) navigator.vibrate(12);
    const exercise = entry ? model().exerciseMap(bundle).get(entry.exercise_id) : null;
    const type = model().trackingTypeOf(exercise);
    let nextSet = { ...set, is_done: done, completed_at: done ? nowIso() : null };
    if (done && model().isCardioType(type)) {
      const timer = cardioTimers[set.id];
      const timed = timerSeconds(timer);
      if (timerWasUsed(timer) && timed > 0) {
        nextSet.duration_seconds = timed;
        nextSet.reps = Math.max(1, Math.round(timed / 60));
      }
      if (timer) {
        const elapsed = timerWasUsed(timer) ? timed : (model().durationSecondsOf(nextSet, type, entry?.count_unit) || 0);
        cardioTimers[set.id] = { ...timer, running: false, elapsed, startedAt: null, held: false, used: timerWasUsed(timer) };
      }
    }
    if (done && type === 'timed_hold') {
      const timer = holdTimers[set.id];
      const timed = timerSeconds(timer);
      if (timerWasUsed(timer) && timed > 0) {
        nextSet.duration_seconds = timed;
        nextSet.reps = timed;
      }
      if (timer) {
        const elapsed = timerWasUsed(timer) ? timed : (model().durationSecondsOf(nextSet, type, entry?.count_unit) || 0);
        holdTimers[set.id] = { ...timer, running: false, elapsed, startedAt: null, held: false, used: timerWasUsed(timer) };
      }
    }
    const ops = [upsertOp('workout_sets', nextSet)];
    if (done && model().isCardioType(type) && session && !session.did_cardio) {
      ops.push(upsertOp('workout_sessions', { ...session, did_cardio: true, updated_at: nowIso() }));
    }
    mutate(ops);
    const nowComplete = entry ? model().entryIsComplete(bundle, entry.id) : false;
    if (done && entry && !nowComplete) scrollNextSetIntoView(entry.id);
    if (done && entry && !wasComplete && nowComplete) scheduleExerciseListOpen(entry.id);
    if (!done) clearListOpenTimer();
    if (!done && rest && entry) {
      const stillOpen = model().setsFor(bundle, entry.id).some((row) => !row.is_done);
      if (stillOpen && rest.label) {
        rest = null;
        persistRest();
        paintRest();
      }
    }
    if (done && model().prSetIds(bundle).has(id)) {
      prFlash = t('newPr');
      setSync(syncLabel);
      setTimeout(() => {
        prFlash = '';
        setSync(syncLabel);
      }, 3200);
    }
  }

  async function compressPhoto(file) {
    const bitmap = await createImageBitmap(file);
    const edge = Math.max(bitmap.width, bitmap.height) || 1;
    const scale = Math.min(1, 1024 / edge);
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close?.();
    let quality = 0.72;
    let blob = null;
    for (let attempt = 0; attempt < 3; attempt += 1) {
      blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', quality));
      if (!blob) blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
      if (!blob || blob.size <= 180 * 1024) break;
      quality -= 0.12;
    }
    return blob;
  }

  async function storePhoto(exerciseId, file) {
    const blob = await compressPhoto(file);
    if (!blob) return null;
    const ext = blob.type === 'image/jpeg' ? 'jpg' : 'webp';
    const path = `${exerciseId}.${ext}`;
    const bucket = client?.storage?.from?.('workout-photos');
    if (!bucket?.upload) return null;
    const { error } = await bucket.upload(path, blob, { upsert: true, contentType: blob.type || 'image/webp' });
    if (error) {
      setSync(t('syncFail'));
      return null;
    }
    photoUrls.delete(path);
    return path;
  }

  async function saveCustom(form) {
    const existing = editor ? model().exerciseMap(bundle).get(editor) : null;
    const draft = model().customExerciseDraft({
      name: form.name.value,
      nameOther: form.other.value,
      muscle: form.muscle.value,
      equipment: form.equipment.value,
      cue: form.cue.value,
      cueOther: form.cueOther.value,
      setup: form.setup.value,
      photoPath: existing?.photo_path || null,
      lang
    });
    if (draft.errors.length) {
      setSync(t('checkSet'));
      return;
    }
    const id = existing?.id || newId();
    let photoPath = existing?.photo_path || null;
    if (pendingPhoto) {
      const stored = await storePhoto(id, pendingPhoto);
      pendingPhoto = null;
      if (stored) photoPath = stored;
    }
    const row = { ...draft.row, id, photo_path: photoPath, is_custom: true, slug: existing?.slug || null };
    editor = null;
    mutate([upsertOp('workout_exercises', row)]);
    if (!existing && extraLog) {
      pickExtraExercise(row.id);
      return;
    }
    if (!existing && picker?.mode === 'add') addExercise(row.id);
    else if (!existing && picker?.mode === 'routine' && composer) {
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
        target_sets: model().defaultTargets(model().trackingTypeOf(model().exerciseMap(bundle).get(exerciseId))).target_sets,
        rep_min: model().defaultTargets(model().trackingTypeOf(model().exerciseMap(bundle).get(exerciseId))).rep_min,
        rep_max: model().defaultTargets(model().trackingTypeOf(model().exerciseMap(bundle).get(exerciseId))).rep_max,
        rest_seconds: model().defaultTargets(model().trackingTypeOf(model().exerciseMap(bundle).get(exerciseId))).rest_seconds,
        count_unit: model().defaultTargets(model().trackingTypeOf(model().exerciseMap(bundle).get(exerciseId))).count_unit,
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
    const deletedSession = kind === 'session' ? (bundle.sessions || []).find((row) => row.id === id) : null;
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
    if (kind === 'session' && deletedSession?.status === 'active') {
      clearLiveSessionState();
      loggerOpen = false;
    }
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

  function finishWorkout(options) {
    const session = active();
    if (!session) return;
    const skipRecap = Boolean(options?.skipRecap);
    clearLiveSessionState();
    loggerOpen = false;
    const summary = model().sessionSummary(bundle, session, clockNow());
    const title = session.title || t('emptyTitle');
    const ops = model().finishSessionOps(bundle, session, clockNow());
    viewName = 'train';
    recap = null;
    if (ops.length === 1 && ops[0].kind === 'delete') {
      if (!skipRecap) recap = { saved: false, title, duration: summary.duration, sets: 0, volumeKg: 0, nextName: '' };
      removeRow('session', session.id);
      window.scrollTo(0, 0);
      return;
    }
    mutate(ops);
    try {
      if (navigator.vibrate) navigator.vibrate([180, 60, 180, 60, 180, 60, 360]);
    } catch (error) { /* vibration is optional */ }
    playUrgentAlert();
    const next = model().nextPlanRoutine(bundle);
    selectedRoutineId = null;
    if (!skipRecap) {
      recap = {
        saved: true,
        title,
        duration: summary.duration,
        sets: summary.setCount,
        volumeKg: summary.volumeKg,
        nextName: next ? model().nameOf(next, lang) : ''
      };
    }
    paint();
    window.scrollTo(0, 0);
  }

  function togglePause() {
    const session = active();
    if (!session) return;
    const now = clockNow();
    const next = session.paused_at ? model().resumeSession(session, now) : model().pauseSession(session, now);
    if (session.paused_at) {
      releaseRest();
      resumeLiveTimers();
    } else {
      holdRest();
      pauseLiveTimers();
    }
    mutate([upsertOp('workout_sessions', next)]);
  }

  function pauseLiveTimers() {
    for (const bag of [holdTimers, cardioTimers]) {
      for (const [id, state] of Object.entries(bag)) {
        if (!state?.running) continue;
        bag[id] = { elapsed: timerSeconds(state), running: false, startedAt: null, held: true };
      }
    }
    persist();
  }

  function resumeLiveTimers() {
    for (const bag of [holdTimers, cardioTimers]) {
      for (const [id, state] of Object.entries(bag)) {
        if (!state?.held) continue;
        bag[id] = { elapsed: Math.max(0, Number(state.elapsed) || 0), running: true, startedAt: Date.now() };
      }
    }
    persist();
    ensureTicks();
  }

  function onClick(event) {
    const livePhoto = event.target.closest('.wo-card.is-live .wo-photo, .wo-card.is-live .wo-photo-wrap, .wo-focus-hero .wo-photo, .wo-focus-hero .wo-photo-wrap');
    if (livePhoto && !event.target.closest('button, a, input, textarea, select, .wo-sheet, .wo-video-player')) {
      const host = videoHost(livePhoto);
      if (host) {
        openFormVideo(host);
        return;
      }
      const card = livePhoto.closest('[data-entry]');
      const session = active();
      const entry = currentFocus(session);
      if (card?.dataset.entry || entry) {
        inspect = { kind: 'session', id: card?.dataset.entry || entry.id, swapId: null };
        paint();
        return;
      }
    }
    const button = event.target.closest('[data-act]');
    if (!button || !button.closest('#workout-view, #workout-livebar')) return;
    const act = button.dataset.act;
    const id = button.dataset.id;
    if (act.endsWith('-step') && id) {
      const field = act.replace('-step', '');
      keepFocus = { field, id };
      markTypedField(id, field);
    }
    if (act === 'nav-back') {
      stepNavBack();
      return;
    }
    if (act === 'close-inspect') {
      if (button.classList.contains('wo-sheet-back') && event.target.closest('.wo-sheet')) return;
      if (inspect?.swapId) inspect = { ...inspect, swapId: null };
      else inspect = null;
      paint();
      return;
    }
    if (act === 'enable-rest-notify') {
      enableRestNotifications();
      return;
    }
    if (act === 'open-rest-pref') {
      openRestPref();
      return;
    }
    if (act === 'close-rest-pref') {
      if (button.classList.contains('wo-sheet-back') && event.target.closest('.wo-sheet')) return;
      closeRestPref();
      return;
    }
    if (act === 'rest-preset') {
      applyRestPrefSeconds(button.dataset.seconds);
      return;
    }
    if (act === 'rest-pref-step') {
      applyRestPrefSeconds(userRestSeconds() + (Number(button.dataset.dir) || 0));
      return;
    }
    if (act === 'rest-mode') {
      saveRestMode(button.dataset.mode);
      paint();
      return;
    }
    if (act === 'open-list') {
      listOpen = true;
      exitOpen = false;
      restPrefOpen = false;
      paint();
      return;
    }
    if (act === 'close-list') {
      if (button.classList.contains('wo-sheet-back') && event.target.closest('.wo-sheet')) return;
      listOpen = false;
      paint();
      return;
    }
    if (act === 'open-exit') {
      exitOpen = true;
      listOpen = false;
      restPrefOpen = false;
      paint();
      return;
    }
    if (act === 'close-exit') {
      if (button.classList.contains('wo-sheet-back') && event.target.closest('.wo-sheet')) return;
      exitOpen = false;
      pendingDelete = null;
      paint();
      return;
    }
    if (act === 'close-conflict') {
      if (button.classList.contains('wo-sheet-back') && event.target.closest('.wo-sheet')) return;
      startConflict = null;
      pendingDelete = null;
      paint();
      return;
    }
    if (act === 'conflict-resume') {
      startConflict = null;
      pendingDelete = null;
      loggerOpen = true;
      viewName = 'train';
      persist();
      paint();
      window.scrollTo(0, 0);
      return;
    }
    if (act === 'conflict-finish') {
      finishOldAndStart();
      return;
    }
    if (act === 'conflict-discard') {
      discardOldAndStart();
      return;
    }
    if (act === 'focus-jump' || act === 'focus-up-next' || act === 'sticky-next') {
      clearAdvance();
      focusId = id;
      listOpen = false;
      persist();
      paint();
      window.scrollTo(0, 0);
      return;
    }
    if (act === 'focus-prev' || act === 'focus-next') {
      const session = active();
      const entry = currentFocus(session);
      const neighbor = act === 'focus-next'
        ? (model().entryIsComplete(bundle, entry?.id) || !model().neighborEntry(sessionEntries(session), entry?.id, 1)
          ? model().nextUncompletedEntry(bundle, sessionEntries(session), entry?.id)
          : model().neighborEntry(sessionEntries(session), entry?.id, 1))
        : model().neighborEntry(sessionEntries(session), entry?.id, -1);
      if (neighbor) {
        clearAdvance();
        focusId = neighbor.id;
        persist();
        paint();
        window.scrollTo(0, 0);
      }
      return;
    }
    if (act === 'focus-pause') {
      togglePause();
      return;
    }
    if (act === 'focus-leave') {
      exitOpen = false;
      listOpen = false;
      loggerOpen = false;
      viewName = 'train';
      persist();
      paint();
      window.scrollTo(0, 0);
      return;
    }
    if (act === 'focus-cancel') {
      const session = active();
      if (!session) return;
      if (!model().loggedSets(bundle, session.id).length) {
        rest = null;
        exitOpen = false;
        removeRow('session', session.id);
        return;
      }
      pendingDelete = { id: session.id, kind: 'session' };
      paint();
      return;
    }
    if (act === 'warmup-done' || act === 'warmup-hide') {
      warmupHidden = { ...warmupHidden, [id]: true };
      persist();
      paint();
      return;
    }
    if (act === 'toggle-tools') {
      toolsOpen = !toolsOpen;
      paint();
      return;
    }
    if (act === 'play-video') {
      openFormVideo(videoHost(button));
      return;
    }
    if (act === 'close-video') {
      closeFormVideos();
      return;
    }
    if (act === 'form-steps') {
      closeFormVideos();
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
    else if (act === 'open-plates') {
      plateSetId = id;
      paint();
      document.querySelector('.wo-plate-sheet')?.scrollIntoView({ block: 'center' });
    } else if (act === 'close-plates') {
      plateSetId = null;
      paint();
    } else if (act === 'link-session') linkNeighbor('session', id);
    else if (act === 'unlink-session') unlinkGroup('session', id);
    else if (act === 'link-plan') linkNeighbor('plan', id);
    else if (act === 'unlink-plan') unlinkGroup('plan', id);
    else if (act === 'set-warm') {
      const set = bundle.sets.find((row) => row.id === id);
      if (set) mutate([upsertOp('workout_sets', { ...set, is_warmup: !set.is_warmup })]);
    } else if (act === 'set-drop') {
      pendingDelete = { id, kind: 'set' };
      paint();
    }
    else if (act === 'apply-target') {
      const set = (bundle.sets || []).find((row) => row.id === id);
      if (!set || set.is_done) return;
      const entry = (bundle.sessionExercises || []).find((row) => row.id === set.session_exercise_id);
      const session = active();
      if (!entry || !session) return;
      const target = model().nextSetTargetForEntry(bundle, session, entry, lang);
      const next = model().applyNextSetTarget(set, target, typedSetFields[id] || {});
      mutate([upsertOp('workout_sets', next)]);
    }
    else if (act === 'weight-step' || act === 'reps-step' || act === 'minutes-step' || act === 'seconds-step' || act === 'speed-step' || act === 'incline-step' || act === 'level-step') stepSet(id, act, Number(button.dataset.dir));
    else if (act === 'cardio-start' || act === 'hold-start') {
      const bag = act === 'cardio-start' ? cardioTimers : holdTimers;
      const set = (bundle.sets || []).find((row) => row.id === id);
      const entry = set ? (bundle.sessionExercises || []).find((row) => row.id === set.session_exercise_id) : null;
      const exercise = entry ? model().exerciseMap(bundle).get(entry.exercise_id) : null;
      const type = model().trackingTypeOf(exercise);
      const seeded = set && (model().isCardioType(type) || set.is_done)
        ? (model().durationSecondsOf(set, type, entry?.count_unit) || 0)
        : 0;
      const current = bag[id] || { elapsed: seeded, running: false, startedAt: null, held: false, used: false };
      bag[id] = { ...current, running: true, startedAt: Date.now(), held: false, used: true };
      persist();
      ensureTicks();
      paint();
    } else if (act === 'cardio-pause' || act === 'hold-pause') {
      const bag = act === 'cardio-pause' ? cardioTimers : holdTimers;
      const current = bag[id] || { elapsed: 0, running: false, startedAt: null, held: false, used: false };
      bag[id] = { elapsed: timerSeconds(current), running: false, startedAt: null, held: true, used: true };
      persist();
      paint();
    } else if (act === 'cardio-reset' || act === 'hold-reset') {
      const bag = act === 'cardio-reset' ? cardioTimers : holdTimers;
      bag[id] = { elapsed: 0, running: false, startedAt: null, held: false, used: false };
      persist();
      paint();
    } else if (act === 'cardio-finish' || act === 'hold-finish') {
      const bag = act === 'cardio-finish' ? cardioTimers : holdTimers;
      const current = bag[id] || { elapsed: 0, running: false, startedAt: null, held: false, used: false };
      const seconds = timerSeconds(current);
      bag[id] = { elapsed: seconds, running: false, startedAt: null, held: true, used: true };
      const set = (bundle.sets || []).find((row) => row.id === id);
      if (set) {
        const entry = (bundle.sessionExercises || []).find((row) => row.id === set.session_exercise_id);
        const exercise = entry ? model().exerciseMap(bundle).get(entry.exercise_id) : null;
        const type = model().trackingTypeOf(exercise);
        const next = {
          ...set,
          duration_seconds: seconds,
          reps: model().isCardioType(type) ? Math.max(0, Math.round(seconds / 60)) : seconds
        };
        mutate([upsertOp('workout_sets', next)], { paintNow: false });
        persist();
        if (!set.is_done) toggleDone(id);
        else paint();
      } else paint();
    }
    else if (act === 'cancel-finish') {
      pendingFinish = null;
      paint();
    } else if (act === 'confirm-finish') {
      pendingFinish = null;
      finishWorkout();
    } else if (act === 'add-set') {
      clearAdvance();
      const entry = bundle.sessionExercises.find((row) => row.id === id);
      const exercise = entry ? model().exerciseMap(bundle).get(entry.exercise_id) : null;
      const defaults = model().defaultTargets(model().trackingTypeOf(exercise));
      const suggestion = model().suggestNext({
        lastSets: entry ? model().lastWorkingSets(bundle, entry.exercise_id, entry.session_id) : [],
        repMin: defaults.rep_min,
        repMax: defaults.rep_max,
        equipment: exercise?.equipment,
        lang
      });
      const set = model().blankSet(id, model().setsFor(bundle, id), suggestion, newId, exercise);
      mutate([upsertOp('workout_sets', set)]);
    } else if (act === 'open-picker') {
      picker = { mode: button.dataset.mode || 'add' };
      pickerQuery = '';
      if (picker.mode === 'swap') {
        const entryId = inspect?.kind === 'session' ? inspect.id : swap?.entryId;
        if (entryId) swap = { entryId, nextId: null };
      } else {
        swap = null;
        editor = null;
      }
      paint();
    } else if (act === 'close-picker') {
      picker = null;
      editor = null;
      if (inspect) swap = null;
      paint();
    } else if (act === 'inspect') {
      inspect = { kind: button.dataset.kind || 'exercise', id, swapId: null };
      paint();
    } else if (act === 'inspect-back') {
      if (inspect) inspect = { ...inspect, swapId: null };
      paint();
    } else if (act === 'inspect-pick') {
      if (inspect) inspect = { ...inspect, swapId: id };
      paint();
    } else if (act === 'plan-swap-apply') {
      applyPlanSwap(inspect?.id, inspect?.swapId);
    } else if (act === 'end-workout') requestFinishWorkout();
    else if (act === 'close-recap') {
      recap = null;
      paint();
    } else if (act === 'open-swap') {
      inspect = null;
      swap = { entryId: id, nextId: null };
      picker = null;
      editor = null;
      paint();
      window.scrollTo(0, 0);
    } else if (act === 'close-swap') {
      if (swap?.nextId) swap = { entryId: swap.entryId, nextId: null };
      else swap = null;
      paint();
    } else if (act === 'swap-pick') {
      swap = { entryId: swap?.entryId, nextId: id };
      paint();
    } else if (act === 'swap-apply') {
      if (inspect?.kind === 'session' && inspect.swapId) swap = { entryId: inspect.id, nextId: inspect.swapId };
      applySwap(button.dataset.plan === '1');
    } else if (act === 'edit-exercise') {
      editor = id;
      pendingPhoto = null;
      picker = { mode: 'library' };
      swap = null;
      paint();
    } else if (act === 'pick-photo') {
      button.parentElement?.querySelector('input[type="file"]')?.click();
      return;
    } else if (act === 'muscle') {
      if (extraLog) extraLog.muscle = button.dataset.muscle || '';
      else pickerMuscle = button.dataset.muscle || '';
      paint();
    } else if (act === 'open-extra') {
      extraLog = blankExtraLog();
      picker = null;
      inspect = null;
      paint();
    } else if (act === 'close-extra') {
      extraLog = null;
      paint();
    } else if (act === 'extra-browse') {
      if (extraLog) extraLog.browseAll = !extraLog.browseAll;
      paint();
    } else if (act === 'extra-pick') {
      pickExtraExercise(id);
    } else if (act === 'extra-back') {
      if (extraLog) extraLog = { ...blankExtraLog(), query: extraLog.query, muscle: extraLog.muscle, browseAll: extraLog.browseAll };
      paint();
    } else if (act === 'extra-add-set') {
      captureExtraDraft();
      const exercise = extraExercise();
      if (extraLog && exercise) extraLog.sets.push(model().extraDraftFromLast(exercise, null, lang));
      paint();
    } else if (act === 'extra-remove-set') {
      captureExtraDraft();
      const index = Number(button.dataset.index);
      if (extraLog && extraLog.sets.length > 1 && Number.isInteger(index)) extraLog.sets.splice(index, 1);
      paint();
    } else if (act === 'save-extra') {
      saveExtraWork();
    } else if (act === 'pick') {
      if (picker?.mode === 'add') addExercise(id);
      else if (picker?.mode === 'routine' && composer && !composer.exerciseIds.includes(id)) {
        composer.exerciseIds.push(id);
        picker = null;
        paint();
      } else if (picker?.mode === 'swap' && (swap || inspect?.kind === 'session')) {
        const entryId = swap?.entryId || inspect.id;
        picker = null;
        if (inspect?.kind === 'session') {
          inspect = { ...inspect, swapId: id };
          swap = null;
        } else swap = { entryId, nextId: id };
        paint();
      } else if (picker?.mode === 'plan-swap' && inspect?.kind === 'plan') {
        inspect = { ...inspect, swapId: id };
        picker = null;
        paint();
      } else if (picker?.mode === 'select' || picker?.mode === 'library') {
        progressId = id;
        picker = null;
        editor = null;
        viewName = 'progress';
        paint();
      }
    } else if (act === 'archive') {
      const exercise = bundle.exercises.find((row) => row.id === id);
      if (exercise?.is_custom) mutate([upsertOp('workout_exercises', { ...exercise, is_archived: true })]);
    } else if (act === 'start') startRoutine(id);
    else if (act === 'start-empty') startEmpty();
    else if (act === 'select-day') {
      selectedDay = button.dataset.date || today();
      previewNext = false;
      recap = null;
      paint();
    } else if (act === 'select-cycle-day') {
      selectedRoutineId = button.dataset.id || null;
      recap = null;
      inspect = null;
      paint();
    } else if (act === 'open-plan-swap') {
      inspect = { kind: 'plan', id, swapId: null };
      paint();
    } else if (act === 'preview-next') {
      previewNext = !previewNext;
      paint();
    }
    else if (act === 'close-composer') {
      composer = null;
      paint();
    }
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
    } else if (act === 'ask-delete') {
      pendingDelete = { id, kind: button.dataset.kind };
      paint();
    } else if (act === 'cancel-delete') {
      pendingDelete = null;
      paint();
    } else if (act === 'confirm-delete') {
      const startAfter = Boolean(startConflict && button.dataset.kind === 'session');
      removeRow(button.dataset.kind, id);
      if (startAfter) startRequestedWorkout();
    }
    else if (act === 'open-history') {
      historyReturn = viewName === 'train' ? 'train' : 'history';
      historyId = id;
      viewName = 'history';
      paint();
    } else if (act === 'history-back') {
      historyId = null;
      if (historyReturn === 'train') viewName = 'train';
      historyReturn = 'history';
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
    if (event.target.dataset?.photo) {
      pendingPhoto = event.target.files?.[0] || null;
      const preview = event.target.closest('form')?.querySelector('.wo-photo-preview');
      if (preview && pendingPhoto) {
        preview.src = URL.createObjectURL(pendingPhoto);
        preview.classList.remove('is-hidden');
        preview.alt = t('photoReady');
      }
      return;
    }
    const field = event.target.dataset?.field;
    if (!field) return;
    if (field === 'search') {
      pickerQuery = event.target.value;
      const list = $('workout-picker-list');
      if (list) list.replaceChildren(...pickerRows());
      return;
    }
    if (field === 'extra-search' && extraLog) {
      extraLog.query = event.target.value;
      extraLog.browseAll = true;
      const list = $('workout-extra-list');
      if (list) list.replaceChildren(...extraRows());
      else paint();
      return;
    }
    if (field === 'extra-note' && extraLog) {
      extraLog.note = event.target.value;
      return;
    }
    if (extraLog && String(field).startsWith('extra-')) {
      const index = Number(event.target.dataset.index);
      const key = String(field).slice(6);
      if (extraLog.sets[index] && ['weight', 'reps', 'seconds', 'minutes', 'speed', 'incline', 'level'].includes(key)) {
        extraLog.sets[index][key] = event.target.value;
      }
      return;
    }
    if (field === 'routine-name' && composer) {
      composer.name = event.target.value;
      return;
    }
    if (field === 'bar-weight') commitBar(event.target.dataset.id, event.target.value);
    if (['weight', 'reps', 'rpe', 'seconds', 'minutes', 'speed', 'incline', 'level'].includes(field)) {
      markTypedField(event.target.dataset.id, field);
      commitSet(event.target.dataset.id, { [field]: event.target.value });
      if (field === 'minutes' || field === 'seconds') adoptTypedDuration(event.target.dataset.id);
    }
    if (field === 'session-note' || field === 'entry-note') {
      const table = field === 'session-note' ? 'workout_sessions' : 'workout_session_exercises';
      commitNote(table, event.target.dataset.id, event.target.value);
    }
    if (field === 'rest-pref-seconds' && event.type === 'change') {
      applyRestPrefSeconds(event.target.value);
    }
  }

  function onSubmit(event) {
    const form = event.target.closest?.('form.wo-custom') || (event.target.classList?.contains('wo-custom') ? event.target : null);
    if (!form) return;
    event.preventDefault();
    saveCustom(form).catch(() => setSync(t('syncFail')));
  }

  function commitBar(exerciseId, value) {
    const exercise = model().exerciseMap(bundle).get(exerciseId);
    if (!exercise) return;
    const kg = model().weightToKg(value, lang);
    if (kg == null || kg < 0 || kg > 200) return;
    if (model().barKgFor(exercise) === kg && exercise.bar_kg != null) return;
    mutate([upsertOp('workout_exercises', { ...exercise, bar_kg: kg })]);
  }

  function linkNeighbor(kind, id) {
    const rows = kind === 'plan'
      ? model().itemsFor(bundle, (bundle.routineItems || []).find((row) => row.id === id)?.routine_id)
      : model().sessionExercisesFor(bundle, (bundle.sessionExercises || []).find((row) => row.id === id)?.session_id);
    const index = rows.findIndex((row) => row.id === id);
    const next = rows[index + 1];
    if (!next) return;
    const linked = model().linkSuperset(rows, [id, next.id]);
    if (linked.error) return;
    const table = kind === 'plan' ? 'workout_routine_items' : 'workout_session_exercises';
    const changed = linked.rows.filter((row) => {
      const before = rows.find((item) => item.id === row.id);
      return before && before.superset_key !== row.superset_key;
    });
    if (changed.length) mutate(changed.map((row) => upsertOp(table, row)));
  }

  function unlinkGroup(kind, id) {
    const source = kind === 'plan' ? (bundle.routineItems || []) : (bundle.sessionExercises || []);
    const next = model().clearSuperset(source, id);
    const table = kind === 'plan' ? 'workout_routine_items' : 'workout_session_exercises';
    const changed = next.filter((row) => {
      const before = source.find((item) => item.id === row.id);
      return before && before.superset_key !== row.superset_key;
    });
    if (changed.length) mutate(changed.map((row) => upsertOp(table, row)));
  }

  function applySwap(makeDefault) {
    const entry = (bundle.sessionExercises || []).find((row) => row.id === swap?.entryId);
    const next = swap?.nextId ? model().exerciseMap(bundle).get(swap.nextId) : null;
    if (!entry || !next || next.id === entry.exercise_id) return;
    const ops = model().swapSessionOps({
      bundle,
      entry,
      nextExercise: next,
      makeDefault,
      now: new Date(),
      idFactory: newId,
      lang
    });
    const created = ops.find((op) => op.table === 'workout_session_exercises' && op.row?.exercise_id === next.id && op.rowId !== entry.id);
    if (inspect?.kind === 'session') inspect = { kind: 'session', id: created?.rowId || entry.id, swapId: null };
    focusId = created?.rowId || entry.id;
    swap = null;
    picker = null;
    mutate(ops);
  }

  function applyPlanSwap(itemId, exerciseId) {
    const item = (bundle.routineItems || []).find((row) => row.id === itemId);
    const next = exerciseId ? model().exerciseMap(bundle).get(exerciseId) : null;
    const ops = model().swapPlanItemOps({ item, nextExercise: next, now: new Date() });
    if (!ops.length) return;
    inspect = { kind: 'plan', id: itemId, swapId: null };
    mutate(ops);
  }

  function inspectContext() {
    if (!inspect) return null;
    if (inspect.kind === 'plan') {
      const item = (bundle.routineItems || []).find((row) => row.id === inspect.id);
      if (!item) return null;
      const exercise = model().exerciseMap(bundle).get(item.exercise_id);
      const cue = model().textOf(item, lang, 'cue_en', 'cue_pt') || (exercise ? model().textOf(exercise, lang, 'cue_en', 'cue_pt') : '');
      return {
        exercise,
        item,
        entry: null,
        session: null,
        prescription: model().formatPrescription(item, lang, exercise),
        rest: item.rest_seconds,
        cue,
        canSwap: Boolean(exercise)
      };
    }
    if (inspect.kind === 'session') {
      const entry = (bundle.sessionExercises || []).find((row) => row.id === inspect.id);
      if (!entry) return null;
      const session = (bundle.sessions || []).find((row) => row.id === entry.session_id);
      const exercise = model().exerciseMap(bundle).get(entry.exercise_id);
      const routine = session ? (bundle.routines || []).find((row) => row.id === session.routine_id) : null;
      const planned = routine ? model().itemsFor(bundle, routine.id).find((item) => item.exercise_id === entry.exercise_id) : null;
      const cue = model().textOf(entry, lang, 'cue_en', 'cue_pt')
        || (planned ? model().textOf(planned, lang, 'cue_en', 'cue_pt') : '')
        || (exercise ? model().textOf(exercise, lang, 'cue_en', 'cue_pt') : '');
      return {
        exercise,
        item: planned,
        entry,
        session,
        prescription: planned ? model().formatPrescription(planned, lang, exercise) : setTargetFallback(entry, exercise),
        rest: entry.rest_seconds,
        cue,
        canSwap: Boolean(exercise && session?.status === 'active')
      };
    }
    const exercise = model().exerciseMap(bundle).get(inspect.id);
    if (!exercise) return null;
    return {
      exercise,
      item: null,
      entry: null,
      session: null,
      prescription: '',
      rest: null,
      cue: model().textOf(exercise, lang, 'cue_en', 'cue_pt'),
      canSwap: false
    };
  }

  function paintInspect() {
    const back = el('div', 'wo-sheet-back');
    back.dataset.act = 'close-inspect';
    const sheet = el('section', 'wo-sheet');
    sheet.setAttribute('role', 'dialog');
    sheet.setAttribute('aria-modal', 'true');
    sheet.setAttribute('aria-labelledby', 'wo-inspect-title');
    sheet.append(el('div', 'wo-sheet-grab'));
    const head = el('div', 'wo-sheet-head');
    const ctx = inspectContext();
    const title = el('h2', '', ctx?.exercise ? model().nameOf(ctx.exercise, lang) : t('details'));
    title.id = 'wo-inspect-title';
    const inspectBack = inspect?.swapId ? t('backToExercise') : (inspect?.kind === 'plan' ? (viewName === 'train' ? t('backToToday') : t('backToPlan')) : (loggerVisible() ? t('backToWorkout') : t('back')));
    head.append(backButton(inspectBack, inspect?.swapId ? 'inspect-back' : 'close-inspect'), title);
    sheet.append(head);
    if (!ctx?.exercise) {
      sheet.append(el('p', 'muted', t('noPlan')));
      back.append(sheet);
      return back;
    }
    if (inspect.swapId && ctx.canSwap) {
      const next = model().exerciseMap(bundle).get(inspect.swapId);
      sheet.append(backButton(t('backToExercise'), 'inspect-back'));
      if (!next) {
        back.append(sheet);
        return back;
      }
      const choice = el('section', 'card wo-choice');
      choice.append(photoBlock(next, 'thumb'));
      choice.append(el('h3', '', model().nameOf(next, lang)));
      choice.append(el('p', 'small muted', `${model().muscleLabel(next.muscle_group, lang)} · ${model().equipmentLabel(next.equipment, lang)}`));
      if (inspect.kind === 'plan') choice.append(actionButton('button primary wo-go', t('swapPlan'), 'plan-swap-apply'));
      else {
        const logged = ctx.entry && model().setsFor(bundle, ctx.entry.id).some((row) => row.is_done);
        if (logged) choice.append(el('p', 'small muted', t('swapHint')));
        choice.append(actionButton('button primary wo-go', t('justToday'), 'swap-apply', { plan: '0' }));
        if (ctx.item) choice.append(actionButton('button secondary wo-go', t('todayAndPlan'), 'swap-apply', { plan: '1' }));
      }
      sheet.append(choice);
      back.append(sheet);
      return back;
    }
    sheet.append(photoBlock(ctx.exercise, 'hero'));
    const meta = el('div', 'wo-meta-row');
    if (ctx.exercise.muscle_group) meta.append(el('span', 'wo-muscle', model().muscleLabel(ctx.exercise.muscle_group, lang)));
    if (ctx.exercise.equipment) meta.append(el('span', '', model().equipmentLabel(ctx.exercise.equipment, lang)));
    if (meta.childElementCount) sheet.append(meta);
    if (ctx.prescription) {
      sheet.append(el('p', 'eyebrow', t('target')));
      sheet.append(el('p', 'wo-copy', ctx.prescription));
    } else if (ctx.rest != null) sheet.append(el('p', 'wo-copy', `${t('rest')} ${model().formatRest(ctx.rest)}`));
    if (ctx.cue) {
      sheet.append(el('p', 'eyebrow', t('cue')));
      sheet.append(el('p', 'wo-copy', ctx.cue));
    }
    if (ctx.exercise.setup_note) {
      sheet.append(el('p', 'eyebrow', t('setup')));
      sheet.append(el('p', 'wo-copy', ctx.exercise.setup_note));
    }
    if (ctx.canSwap) {
      sheet.append(el('h3', '', t('swapOptions')));
      const alternates = model().swapAlternates(bundle.exercises, ctx.exercise);
      if (!alternates.length) sheet.append(el('p', 'small muted', t('noAlternates')));
      for (const exercise of alternates) {
        const button = actionButton('wo-pick', '', 'inspect-pick', { id: exercise.id });
        button.append(photoBlock(exercise, 'thumb'));
        const copy = el('div', 'wo-pick-copy');
        copy.append(el('strong', '', model().nameOf(exercise, lang)));
        copy.append(el('span', '', `${model().muscleLabel(exercise.muscle_group, lang)} · ${model().equipmentLabel(exercise.equipment, lang)}`));
        button.append(copy, el('span', 'wo-chevron'));
        sheet.append(button);
      }
      const mode = inspect.kind === 'session' ? 'swap' : 'plan-swap';
      sheet.append(actionButton('button secondary wo-go', t('seeAll'), 'open-picker', { mode }));
    }
    back.append(sheet);
    return back;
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
    $('workout-livebar')?.addEventListener('click', onClick);
    $('workout-view')?.addEventListener('input', onInput);
    $('workout-view')?.addEventListener('change', onInput);
    $('workout-view')?.addEventListener('submit', onSubmit);
    $('workout-view')?.addEventListener('focusin', (event) => {
      if (!event.target.matches('input, textarea, select')) return;
      document.body.classList.add('wo-typing');
      const field = event.target.dataset?.field;
      if (!restoringFocus && field && ['weight', 'reps', 'rpe', 'seconds', 'minutes', 'speed', 'incline', 'level'].includes(field)) {
        dismissRestFlash();
        try { event.target.select(); } catch (error) { /* some mobile keyboards skip select */ }
      }
    });
    $('workout-view')?.addEventListener('focusout', () => {
      setTimeout(() => {
        const activeNode = document.activeElement;
        if (!activeNode || !activeNode.matches?.('input, textarea, select')) document.body.classList.remove('wo-typing');
        if (advanceNextId) finishAutoAdvance();
      }, 80);
    });
    $('workout-subnav')?.addEventListener('click', (event) => {
      const button = event.target.closest('[data-workout-view]');
      if (!button) return;
      showView(button.dataset.workoutView);
    });
    $('workout-lang-pt')?.addEventListener('click', () => chooseLang('pt'));
    $('workout-lang-en')?.addEventListener('click', () => chooseLang('en'));
    $('workout-refresh')?.addEventListener('click', () => load({ client }));
    $('workout-rest-pref')?.addEventListener('click', () => openRestPref());
    $('workout-finish')?.addEventListener('click', requestFinishWorkout);
    $('workout-pause')?.addEventListener('click', togglePause);
    $('workout-leave')?.addEventListener('click', () => {
      loggerOpen = false;
      viewName = 'train';
      persist();
      paint();
    });
    $('workout-open')?.addEventListener('click', () => {
      loggerOpen = true;
      showView('train');
    });
    $('workout-cancel')?.addEventListener('click', () => {
      const session = active();
      if (!session) return;
      if (!model().loggedSets(bundle, session.id).length) {
        rest = null;
        removeRow('session', session.id);
        return;
      }
      pendingDelete = { id: session.id, kind: 'session' };
      paint();
    });
    $('workout-rest-minus')?.addEventListener('click', () => shiftRest(-15));
    $('workout-rest-plus')?.addEventListener('click', () => shiftRest(15));
    $('workout-rest-skip')?.addEventListener('click', () => {
      const done = Boolean($('workout-rest')?.classList.contains('is-done'));
      rest = null;
      persistRest();
      paintRest();
      if (done) goToNextOpenSet();
    });
    $('workout-rest-dismiss')?.addEventListener('click', () => { rest = null; persistRest(); paintRest(); });
    $('workout-rest-flash')?.addEventListener('click', () => dismissRestFlash());
    document.addEventListener('pointerdown', () => {
      if (!soundOn()) return;
      primeAudio();
      playMissedRestChime();
    }, { passive: true });
    $('workout-rest-mute')?.addEventListener('click', () => {
      const nextOn = !soundOn();
      try { localStorage.setItem(SOUND_KEY, nextOn ? 'on' : 'off'); } catch (error) { /* storage off */ }
      if (nextOn) primeAudio();
      else releaseAudio();
      syncRestChrome(Boolean($('workout-rest')?.classList.contains('is-done')));
    });
    function resumeVisibleClocks() {
      if (document.visibilityState !== 'visible') return;
      paintElapsed(active());
      paintRest();
      playMissedRestChime();
      paintLiveClocks();
      ensureTicks();
    }
    document.addEventListener('visibilitychange', resumeVisibleClocks);
    window.addEventListener('pageshow', resumeVisibleClocks);
    window.addEventListener('online', () => flush());
    window.addEventListener('family-os-lang', (event) => {
      const next = event.detail === 'pt' ? 'pt' : 'en';
      if (next === lang) return;
      lang = next;
      paint();
    });
    document.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') return;
      if (applyTopBack()) {
        event.preventDefault();
        paint();
      }
    });
    window.addEventListener('popstate', onNavPop);
    document.addEventListener('visibilitychange', () => {
      syncWakeLock();
      if (!document.hidden) return;
      captureActiveField();
      persist();
      flush();
    });
    window.addEventListener('pagehide', () => {
      captureActiveField();
      persist();
      flush();
    });
  }

  async function readView(api, name, columns) {
    let { data, error } = await api.from(name).select(columns);
    if (error && name === 'workout_sessions' && /paused_at|paused_seconds|schema cache/i.test(`${error.message || ''} ${error.details || ''}`)) {
      const fallback = columns.split(',').filter((column) => !/paused_/.test(column)).join(',');
      ({ data, error } = await api.from(name).select(fallback));
    }
    if (error && name === 'workout_exercises' && /photo_path|cue_en|cue_pt|setup_note|bar_kg|tracking_type|schema cache/i.test(`${error.message || ''} ${error.details || ''}`)) {
      const fallback = columns.split(',').filter((column) => !/photo_path|cue_en|cue_pt|setup_note|bar_kg|tracking_type/.test(column)).join(',');
      ({ data, error } = await api.from(name).select(fallback));
    }
    if (error && name === 'workout_sets' && /duration_seconds|speed_kph|incline_pct|level|schema cache/i.test(`${error.message || ''} ${error.details || ''}`)) {
      const fallback = columns.split(',').filter((column) => !/duration_seconds|speed_kph|incline_pct|level/.test(column)).join(',');
      ({ data, error } = await api.from(name).select(fallback));
    }
    if (error && /superset_key|schema cache/i.test(`${error.message || ''} ${error.details || ''}`) && (name === 'workout_session_exercises' || name === 'workout_routine_items')) {
      const fallback = columns.split(',').filter((column) => !/superset_key/.test(column)).join(',');
      ({ data, error } = await api.from(name).select(fallback));
    }
    if (error) return { rows: [], state: model().viewState(error), error };
    return { rows: data || [], state: 'ok', error: null };
  }

  async function fetchAll(activeClient) {
    const api = activeClient.schema('family_api');
    const specs = {
      programs: ['workout_programs', 'id,slug,name_en,name_pt,summary_en,summary_pt,days_per_week,cardio_en,cardio_pt,is_active,created_at'],
      exercises: ['workout_exercises', 'id,slug,name_en,name_pt,muscle_group,secondary_muscle,equipment,is_custom,is_archived,created_at,photo_path,cue_en,cue_pt,setup_note,bar_kg,tracking_type'],
      routines: ['workout_routines', 'id,program_id,slug,kind,day_index,rotation_index,name_en,name_pt,notes_en,notes_pt,sort_order,is_archived,created_at'],
      routineItems: ['workout_routine_items', 'id,routine_id,exercise_id,sort_order,target_sets,rep_min,rep_max,rest_seconds,count_unit,cue_en,cue_pt,superset_key'],
      sessions: ['workout_sessions', 'id,routine_id,title,started_at,ended_at,notes,status,performed_on,did_cardio,created_at,updated_at,paused_at,paused_seconds'],
      sessionExercises: ['workout_session_exercises', 'id,session_id,exercise_id,sort_order,notes,rest_seconds,count_unit,cue_en,cue_pt,superset_key'],
      sets: ['workout_sets', 'id,session_exercise_id,set_index,weight_kg,reps,rpe,is_warmup,is_done,completed_at,duration_seconds,speed_kph,incline_pct,level'],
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
    navReady = false;
    selectedDay = null;
    selectedRoutineId = null;
    clockToday = null;
    clockAt = null;
    startConflict = null;
    previewNext = false;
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
    const pauses = pauseMap(bundle);
    bundle = model().mergeSessionPauses(model().applyOps(server, outbox), pauses);
    bundle.weighins = server.weighins;
    bundle.programs = server.programs;
    if (staleSession(active())) loggerOpen = false;
    persist();
    paint();
    await flush();
  }

  function clear() {
    token += 1;
    stopTimers();
    rest = null;
    restoreTimers(holdTimers, {});
    restoreTimers(cardioTimers, {});
    bundle = model() ? model().emptyBundle() : null;
    outbox = [];
    historyId = null;
    progressId = null;
    picker = null;
    extraLog = null;
    swap = null;
    inspect = null;
    recap = null;
    selectedDay = null;
    selectedRoutineId = null;
    previewNext = false;
    historyReturn = 'history';
    clockToday = null;
    clockAt = null;
    startConflict = null;
    editor = null;
    plateSetId = null;
    pendingPhoto = null;
    focusId = null;
    listOpen = false;
    exitOpen = false;
    restPrefOpen = false;
    toolsOpen = false;
    warmupHidden = {};
    loggerOpen = true;
    navReady = false;
    poppingNav = false;
    rewindingNav = false;
    pendingNavSync = false;
    typedSetFields = {};
    rest = null;
    if (wakeLock) {
      wakeLock.release().catch(() => {});
      wakeLock = null;
    }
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
    hideRestFlash();
    $('workout-progress')?.classList.add('is-hidden');
    document.body.classList.remove('wo-typing', 'wo-sheet-open', 'wo-focus-session', 'wo-resting');
    document.documentElement.classList.remove('wo-focus-session');
    document.querySelector('[data-tab-panel="workouts"]')?.classList.remove('is-logging', 'is-focus', 'is-cycle');
  }

  function preview(options) {
    if (options?.client) client = options.client;
    bundle = model().prepareBundle(options?.bundle || {});
    lang = options?.lang === 'pt' ? 'pt' : 'en';
    viewName = options?.view || 'train';
    historyId = options?.historyId || null;
    progressId = options?.progressId || null;
    rest = options?.rest || null;
    restoreTimers(holdTimers, options?.holdTimers);
    restoreTimers(cardioTimers, options?.cardioTimers);
    pendingFinish = null;
    startConflict = null;
    keepFocus = null;
    pendingDelete = null;
    clearAdvance();
    focusVisitId = null;
    focusVisitWasComplete = false;
    picker = null;
    extraLog = null;
    inspect = null;
    recap = null;
    clockToday = options?.today || null;
    clockAt = options?.now || (clockToday ? `${clockToday}T18:00:00.000Z` : null);
    selectedDay = options?.selectedDay || clockToday || null;
    selectedRoutineId = options?.selectedRoutineId || null;
    previewNext = false;
    historyReturn = 'history';
    typedSetFields = {};
    outbox = [];
    missing = false;
    focusId = options?.focusId || null;
    listOpen = Boolean(options?.listOpen);
    exitOpen = Boolean(options?.exitOpen);
    restPrefOpen = Boolean(options?.restPrefOpen);
    toolsOpen = Boolean(options?.toolsOpen);
    warmupHidden = options?.warmupHidden && typeof options.warmupHidden === 'object' ? options.warmupHidden : {};
    loggerOpen = options?.loggerOpen !== false;
    if (options?.loggerOpen !== true && staleSession(active())) loggerOpen = false;
    navReady = false;
    poppingNav = false;
    rewindingNav = false;
    pendingNavSync = false;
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

  window.FamilyOSWorkout = { load, clear, flush, preview, navState: readNav, stepBack: stepNavBack };
})();
