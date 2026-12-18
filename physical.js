/* Physical Progress tab. Loaded only when that tab is first opened.
 * Renders into #panel-physical and never touches the finance panel. */
(() => {
  'use strict';

  const model = window.FamilyOSHealthModel;
  const $ = (id) => document.getElementById(id);
  const LANG_KEY = 'family-os-plan-lang';

  let token = 0;
  let client = null;
  let cache = null;
  let lang = 'en';
  let optionPicks = new Map();
  let pendingDeleteId = null;
  let wired = false;
  let timeOfDay = 'morning';
  let selectedAssessDate = null;
  let showHomeScale = false;

  const MISSING = '-';
  const SERIES_COLOR = {
    weighin: 'var(--chart-1)',
    skinfold: 'var(--chart-2)',
    bioimpedance: 'var(--chart-3)',
    smart_scale: 'var(--chart-4)',
    clinic: 'var(--chart-2)'
  };
  const SITE_COLORS = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)', 'var(--chart-5)', 'var(--chart-6)', 'var(--chart-7)', 'var(--chart-8)', 'var(--chart-9)'];

  function text(value) {
    return String(value == null ? '' : value);
  }

  function el(tag, className, content) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (content !== undefined) node.textContent = text(content);
    return node;
  }

  function escapeXml(value) {
    return text(value).replace(/[<>&'"]/g, (character) => ({
      '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;'
    }[character]));
  }

  function kgText(value, digits = 1) {
    const number = model.num(value);
    if (number == null) return 'n/a';
    if (lang === 'en') return model.weightText(number, 'en');
    return `${new Intl.NumberFormat('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(number)} kg`;
  }

  function shown(value) {
    if (value == null || value === '') return '';
    return model.formatUnits(value, lang);
  }

  function eveningDelta() {
    return lang === 'en' ? '2.2 lb' : '1 kg';
  }

  function paintWeightUnit() {
    const label = document.querySelector('label[for="weight-kg"]');
    const input = $('weight-kg');
    const english = lang === 'en';
    if (label) label.textContent = english ? 'Weight (lb)' : 'Weight (kg)';
    if (input) input.placeholder = english ? 'lb' : 'kg';
  }

  function pctText(value) {
    const number = model.num(value);
    if (number == null) return 'n/a';
    return `${new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 }).format(number)}%`;
  }

  function plainNumber(value, digits) {
    const number = model.num(value);
    if (number == null) return 'n/a';
    return new Intl.NumberFormat('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(number);
  }

  function friendlyDate(value) {
    const day = text(value).slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return '';
    const parsed = new Date(`${day}T12:00:00`);
    if (Number.isNaN(parsed.getTime())) return '';
    return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(parsed);
  }

  function savedLang() {
    try {
      return localStorage.getItem(LANG_KEY) === 'pt' ? 'pt' : 'en';
    } catch (error) {
      return 'en';
    }
  }

  function setLangButtons() {
    for (const [id, value] of [['lang-pt', 'pt'], ['lang-en', 'en']]) {
      const button = $(id);
      if (!button) return;
      const selected = lang === value;
      button.classList.toggle('selected', selected);
      button.setAttribute('aria-pressed', selected ? 'true' : 'false');
    }
  }

  function setTimeButtons() {
    document.querySelectorAll('[data-weight-time]').forEach((button) => {
      const selected = button.dataset.weightTime === timeOfDay;
      button.classList.toggle('selected', selected);
      button.setAttribute('aria-pressed', selected ? 'true' : 'false');
    });
  }

  function setStatus(message, success) {
    const node = $('weight-status');
    if (!node) return;
    node.textContent = message || '';
    node.classList.toggle('success', Boolean(success));
  }

  function showHealthError(message) {
    const node = $('health-error');
    if (!node) return;
    if (!message) {
      node.classList.add('is-hidden');
      node.textContent = '';
      return;
    }
    node.textContent = message;
    node.classList.remove('is-hidden');
  }

  function setHealthStatus(message) {
    const node = $('health-status');
    if (node) node.textContent = message || '';
  }

  function emptyCopy(state, emptyMessage, missingMessage) {
    if (state === 'missing') return missingMessage;
    if (state === 'error') return 'This part could not be loaded. The rest of your dashboard is unaffected.';
    return emptyMessage;
  }

  function resetPlaceholders() {
    const dashes = ['health-current', 'health-lost', 'health-to-go', 'health-goal', 'health-fat', 'health-countdown'];
    for (const id of dashes) {
      const node = $(id);
      if (node) node.textContent = 'n/a';
    }
    const metas = {
      'health-weight-when': '',
      'health-current-meta': 'Your latest weigh-in',
      'health-progress-label': '',
      'health-goal-meta': 'From your reference assessment',
      'health-fat-meta': 'Reference assessment',
      'health-countdown-meta': 'From your active plan',
      'health-chart-caption': '',
      'plan-title': 'Meal plan'
    };
    for (const [id, value] of Object.entries(metas)) {
      const node = $(id);
      if (node) node.textContent = value;
    }
    const fill = $('health-progress-fill');
    if (fill) fill.style.width = '0%';
    const progress = $('health-progress');
    if (progress) progress.hidden = true;
    for (const id of ['health-chart', 'weighin-list', 'plan-body', 'composition-body', 'other-readings-body', 'assessments-body']) {
      const node = $(id);
      if (node) node.replaceChildren();
    }
    const method = $('composition-method');
    if (method) method.textContent = 'Reference';
    showHealthError('');
    setHealthStatus('');
    setStatus('');
    const weight = $('weight-kg');
    if (weight) weight.value = '';
    const date = $('weight-date');
    if (date) date.value = '';
    timeOfDay = 'morning';
    setTimeButtons();
    const form = $('weight-form');
    if (form) {
      form.querySelectorAll('input, button').forEach((control) => { control.disabled = false; });
    }
  }

  function clear() {
    token += 1;
    cache = null;
    optionPicks = new Map();
    pendingDeleteId = null;
    selectedAssessDate = null;
    showHomeScale = false;
    client = null;
    resetPlaceholders();
  }

  function currentModel() {
    if (!cache) {
      return model.buildViewModel({
        weighins: { rows: [], state: 'ok' },
        assessments: { rows: [], state: 'ok' },
        plans: { rows: [], state: 'ok' }
      }, lang, new Date());
    }
    return model.buildViewModel(cache, lang, new Date());
  }

  function paintHero(view) {
    const latest = view.weighins.latest;
    $('health-current').textContent = latest ? kgText(latest.weight_kg) : 'n/a';
    const when = latest ? [timeLabel(latest.time_of_day), friendlyDate(latest.measured_on)].filter(Boolean).join(' · ') : '';
    $('health-weight-when').textContent = when;
    $('health-current-meta').textContent = latest ? 'Latest weigh-in' : (view.weighins.state === 'ok' ? 'No weigh-ins yet' : 'Weight unavailable');
    const goal = view.weighins.goal;
    $('health-goal').textContent = goal.kg == null ? 'n/a' : kgText(goal.kg);
    $('health-goal-meta').textContent = goal.source === 'reference'
      ? 'Ideal weight from the reference assessment'
      : goal.source === 'plan'
        ? 'Read from the plan target'
        : 'No goal weight yet';
    const progress = view.weighins.progress;
    if (!latest || progress.lostKg == null) {
      $('health-lost').textContent = 'n/a';
    } else if (progress.direction === 'gained') {
      $('health-lost').textContent = kgText(Math.abs(progress.lostKg));
    } else if (progress.direction === 'same') {
      $('health-lost').textContent = kgText(0);
    } else {
      $('health-lost').textContent = kgText(progress.lostKg);
    }
    const lostLabel = $('health-lost-label');
    if (lostLabel) {
      lostLabel.textContent = progress.direction === 'gained' ? 'Gained since start' : 'Lost since start';
    }
    if (progress.toGoKg == null) $('health-to-go').textContent = 'n/a';
    else if (progress.toGoKg <= 0.049) $('health-to-go').textContent = 'Reached';
    else $('health-to-go').textContent = kgText(progress.toGoKg);
    const track = $('health-progress');
    const fill = $('health-progress-fill');
    if (progress.ratio == null) {
      track.hidden = true;
      $('health-progress-label').textContent = '';
    } else {
      track.hidden = false;
      fill.style.width = `${Math.round(progress.ratio * 100)}%`;
      const span = progress.first && goal.kg != null ? model.num(progress.first.weight_kg) - goal.kg : null;
      $('health-progress-label').textContent = progress.toGoKg != null && progress.toGoKg <= 0.049
        ? 'Goal reached.'
        : span != null && span > 0
          ? `${kgText(Math.max(0, progress.lostKg))} of ${kgText(span)} toward your goal.`
          : '';
    }
    const fat = view.reference?.stats.body_fat_pct;
    $('health-fat').textContent = pctText(fat);
    $('health-fat-meta').textContent = view.reference
      ? [view.reference.methodLabel, friendlyDate(view.reference.date)].filter(Boolean).join(' · ')
      : (view.assessmentsState === 'ok' ? 'No reference assessment yet' : 'Reference unavailable');
    $('health-countdown').textContent = view.countdown.label;
    $('health-countdown-meta').textContent = model.isCutPlan(view.plan) ? planCopy().weekly : view.countdown.detail;
  }

  function timeLabel(value) {
    if (value === 'evening') return 'Evening';
    if (value === 'other') return 'Other';
    return 'Morning';
  }

  function paintChart(view) {
    const host = $('health-chart');
    host.replaceChildren();
    const points = view.weighins.points;
    const goal = view.weighins.goal.kg;
    if (view.weighins.state !== 'ok') {
      host.append(emptyState('Weight chart', emptyCopy(view.weighins.state, '', 'Your weight chart will appear when weigh-ins are connected.')));
      $('health-chart-caption').textContent = '';
      return;
    }
    if (!points.length) {
      host.append(emptyState('No weigh-ins yet', `Save this morning’s weight and the trend starts here. Evening weigh-ins are marked separately because they usually read about ${eveningDelta()} heavier.`));
      $('health-chart-caption').textContent = '';
      return;
    }
    host.insertAdjacentHTML('beforeend', chartSvg(points, goal));
    host.append(chartLegend(points, goal));
    const first = points[0];
    const last = points[points.length - 1];
    const change = last.kg - first.kg;
    const direction = change < -0.049 ? 'down' : change > 0.049 ? 'up' : 'flat';
    let caption = direction === 'flat'
      ? `Weight is flat at ${kgText(last.kg)} from ${friendlyDate(first.day)} to ${friendlyDate(last.day)}.`
      : `Weight is ${direction} ${kgText(Math.abs(change))} from ${kgText(first.kg)} on ${friendlyDate(first.day)} to ${kgText(last.kg)} on ${friendlyDate(last.day)}.`;
    caption += ` Gold diamonds are evening weigh-ins, which usually read about ${eveningDelta()} heavier than morning.`;
    if (goal != null) caption += ` Dashed line is the ${kgText(goal)} goal.`;
    $('health-chart-caption').textContent = caption;
  }

  function emptyState(title, copy) {
    const box = el('div', 'empty-history');
    box.append(el('div', 'empty-icon', '○'), el('h3', '', title), el('p', '', copy));
    return box;
  }

  function chartSvg(points, goal) {
    const width = 700;
    const height = 250;
    const left = 68;
    const right = 18;
    const top = 22;
    const bottom = 40;
    const values = points.map((point) => point.kg);
    if (goal != null) values.push(goal);
    let min = Math.min(...values);
    let max = Math.max(...values);
    const padding = Math.max((max - min) * 0.12, 0.6);
    min -= padding;
    max += padding;
    const t0 = points[0].at;
    const t1 = points[points.length - 1].at;
    const x = (at) => (points.length === 1
      ? left + (width - left - right) / 2
      : left + ((at - t0) / Math.max(t1 - t0, 1)) * (width - left - right));
    const y = (value) => top + ((max - value) / (max - min || 1)) * (height - top - bottom);
    let grid = '';
    for (let step = 0; step <= 3; step += 1) {
      const value = min + ((max - min) * step / 3);
      const yy = y(value);
      grid += `<line x1="${left}" x2="${width - right}" y1="${yy.toFixed(1)}" y2="${yy.toFixed(1)}" stroke="var(--chart-grid)" stroke-width="1" /><text x="${left - 8}" y="${(yy + 4).toFixed(1)}" text-anchor="end">${escapeXml(plainNumber(model.scaleWeight(value, lang), 1))}</text>`;
    }
    const line = points.length > 1
      ? `<polyline class="chart-line" points="${points.map((point) => `${x(point.at).toFixed(1)},${y(point.kg).toFixed(1)}`).join(' ')}" />`
      : '';
    const area = points.length > 1
      ? `<polygon class="chart-area" points="${left},${height - bottom} ${points.map((point) => `${x(point.at).toFixed(1)},${y(point.kg).toFixed(1)}`).join(' ')} ${x(points[points.length - 1].at).toFixed(1)},${height - bottom}" />`
      : '';
    const markers = points.map((point) => {
      const cx = x(point.at);
      const cy = y(point.kg);
      const tip = `<title>${escapeXml(`${friendlyDate(point.day)}: ${model.weightText(point.kg, lang)}`)}</title>`;
      if (point.timeOfDay === 'evening') {
        const size = 6;
        return `<polygon class="chart-evening" points="${cx},${(cy - size).toFixed(1)} ${(cx + size).toFixed(1)},${cy} ${cx},${(cy + size).toFixed(1)} ${(cx - size).toFixed(1)},${cy}">${tip}</polygon>`;
      }
      if (point.timeOfDay === 'other') {
        return `<rect class="chart-other" x="${(cx - 4).toFixed(1)}" y="${(cy - 4).toFixed(1)}" width="8" height="8">${tip}</rect>`;
      }
      return `<circle class="chart-point" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="5">${tip}</circle>`;
    }).join('');
    let goalLine = '';
    if (goal != null) {
      const gy = y(goal);
      const labelY = gy < top + 16 ? gy + 14 : gy - 6;
      goalLine = `<line class="chart-goal" x1="${left}" x2="${width - right}" y1="${gy.toFixed(1)}" y2="${gy.toFixed(1)}" /><text class="chart-goal-label" x="${left + 6}" y="${labelY.toFixed(1)}">Goal ${escapeXml(model.weightText(goal, lang))}</text>`;
    }
    const first = points[0];
    const last = points[points.length - 1];
    const label = `Weight from ${first.day} to ${last.day}, ${model.weightText(first.kg, lang)} to ${model.weightText(last.kg, lang)}`;
    return `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeXml(label)}"><defs><linearGradient id="weight-gradient" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#10B981" stop-opacity=".27"/><stop offset="100%" stop-color="#10B981" stop-opacity="0"/></linearGradient></defs>${grid}${area}${goalLine}${line}${markers}<text x="${left}" y="${height - 8}">${escapeXml(friendlyDate(first.day))}</text><text x="${width - right}" y="${height - 8}" text-anchor="end">${escapeXml(friendlyDate(last.day))}</text></svg>`;
  }

  function chartLegend(points, goal) {
    const legend = el('div', 'chart-legend');
    legend.append(legendItem('legend-dot assets', 'Morning'));
    legend.append(legendItem('legend-diamond', 'Evening'));
    if (points.some((point) => point.timeOfDay === 'other')) legend.append(legendItem('legend-square', 'Other'));
    if (goal != null) legend.append(legendItem('legend-dash', 'Goal'));
    return legend;
  }

  function legendItem(className, label) {
    const item = el('span', 'chart-legend-item');
    const mark = el('i', className);
    mark.setAttribute('aria-hidden', 'true');
    item.append(mark, document.createTextNode(label));
    return item;
  }

  function paintWeighins(view) {
    const list = $('weighin-list');
    list.replaceChildren();
    const form = $('weight-form');
    const blocked = view.weighins.state === 'missing';
    form.querySelectorAll('input, button').forEach((control) => {
      if (control.id === 'weight-save' && control.dataset.busy === '1') return;
      control.disabled = blocked;
    });
    if (view.weighins.state !== 'ok') {
      list.append(el('p', 'small muted', emptyCopy(view.weighins.state, '', 'Logging opens when the weigh-in view is available.')));
      return;
    }
    const rows = view.weighins.rows.slice().reverse();
    if (!rows.length) {
      list.append(el('p', 'small muted', 'Nothing logged yet. Morning is selected so the next save is one number.'));
      return;
    }
    const heading = el('h3', 'weighin-heading', 'Recent weigh-ins');
    list.append(heading);
    for (const row of rows) {
      const item = el('div', `weighin-row ${row.time_of_day === 'evening' ? 'is-evening' : ''}`);
      const main = el('div', 'weighin-meta');
      main.append(el('strong', '', kgText(row.weight_kg)), el('span', '', `${timeLabel(row.time_of_day)} · ${friendlyDate(row.measured_on)}`));
      item.append(main);
      if (pendingDeleteId && pendingDeleteId === row.id) {
        const confirm = el('div', 'confirm-delete');
        confirm.append(el('span', '', 'Delete this weigh-in?'));
        const yes = el('button', 'button primary', 'Delete');
        yes.type = 'button';
        yes.dataset.confirmDelete = row.id;
        const no = el('button', 'button secondary', 'Cancel');
        no.type = 'button';
        no.dataset.cancelDelete = row.id;
        confirm.append(yes, no);
        item.append(confirm);
      } else {
        const button = el('button', 'text-button weighin-delete', 'Delete');
        button.type = 'button';
        button.dataset.deleteWeighin = row.id;
        button.setAttribute('aria-label', `Delete ${kgText(row.weight_kg)} ${timeLabel(row.time_of_day).toLowerCase()} weigh-in on ${friendlyDate(row.measured_on)}`);
        item.append(button);
      }
      list.append(item);
    }
  }

  function planCopy() {
    if (lang === 'en') {
      return {
        calories: 'Calories',
        protein: 'Protein',
        lastMeal: 'Last meal',
        minimum: 'minimum',
        today: 'Today',
        day: 'Day',
        starts: 'Starts',
        ended: 'Plan ended',
        checkin: 'Check-in',
        targetAvg: '7-day average target',
        actualAvg: 'Actual 7-day average',
        noWeighins: 'No morning weigh-ins',
        notSet: 'Not set',
        measureWaist: 'Measure waist',
        adjustments: 'Adjustments',
        christmas: 'Christmas plan',
        grocery: 'Grocery list',
        item: 'Item',
        week1: 'Week 1',
        week2: 'Week 2',
        utah: 'In Utah swap',
        habits: 'Daily habits',
        sample: 'Sample day',
        weekly: 'Weekly check-in',
        dinnerBy: 'Dinner by',
        kcal: 'kcal',
        to: 'to',
        planDays: '14-day plan'
      };
    }
    return {
      calories: 'Calorias',
      protein: 'Proteína',
      lastMeal: 'Última refeição',
      minimum: 'mínimo',
      today: 'Hoje',
      day: 'Dia',
      starts: 'Começa',
      ended: 'Plano encerrado',
      checkin: 'Check-in',
      targetAvg: 'Meta da média de 7 dias',
      actualAvg: 'Média real de 7 dias',
      noWeighins: 'Sem pesagens da manhã',
      notSet: 'Sem valor',
      measureWaist: 'Medir a cintura',
      adjustments: 'Ajustes',
      christmas: 'Plano de Natal',
      grocery: 'Lista de compras',
      item: 'Item',
      week1: 'Semana 1',
      week2: 'Semana 2',
      utah: 'Troca em Utah',
      habits: 'Hábitos diários',
      sample: 'Dia exemplo',
      weekly: 'Check-in semanal',
      dinnerBy: 'Jantar até',
      kcal: 'kcal',
      to: 'para',
      planDays: 'Plano de 14 dias'
    };
  }

  function amount(value) {
    const number = model.num(value);
    if (number == null) return '';
    return plainNumber(number, Number.isInteger(number) ? 0 : 1);
  }

  function clockLabel(value) {
    const match = String(value || '').match(/^(\d{1,2}):(\d{2})$/);
    if (!match) return value ? String(value) : '';
    const hours = Number(match[1]);
    const minutes = Number(match[2]);
    if (hours > 23 || minutes > 59) return String(value);
    if (lang !== 'en') return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
    const suffix = hours >= 12 ? 'pm' : 'am';
    const hour12 = hours % 12 || 12;
    if (minutes === 0) return `${hour12} ${suffix}`;
    return `${hour12}:${String(minutes).padStart(2, '0')} ${suffix}`;
  }

  function shortWhen(iso) {
    const day = text(iso).slice(0, 10);
    const parsed = new Date(`${day}T12:00:00`);
    if (Number.isNaN(parsed.getTime())) return day;
    return new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : 'pt-BR', {
      weekday: 'short', month: 'short', day: 'numeric'
    }).format(parsed);
  }

  function paintPlan(view) {
    const body = $('plan-body');
    body.replaceChildren();
    if (view.planState !== 'ok') {
      $('plan-title').textContent = 'Meal plan';
      body.append(emptyState('Plan unavailable', emptyCopy(view.planState, '', 'Today’s plan will show here when the plan view is connected.')));
      return;
    }
    if (!view.plan) {
      $('plan-title').textContent = 'Meal plan';
      body.append(emptyState('No plan yet', 'When an active plan is saved, today’s meals, hydration, and supplements show up here.'));
      return;
    }
    const plan = view.plan;
    $('plan-title').textContent = plan.title || 'Meal plan';
    if (plan.author) body.append(el('p', 'small muted plan-author', plan.author));
    const cut = model.isCutPlan(plan);
    if (cut) {
      body.append(targetTiles(plan));
      body.append(dayStrip(plan));
      const key = dayTypeKey(plan);
      if (key) body.append(key);
      const calendar = calendarGrid(plan);
      if (calendar) body.append(calendar);
      const checks = checkinBlock(plan, view.weighins ? view.weighins.rows : []);
      if (checks) body.append(checks);
      body.append(mealTimeline(plan.meals));
      for (const block of cutDetails(plan)) body.append(block);
    }
    if (plan.objective) body.append(paragraph('Objective', plan.objective));
    if (plan.target) body.append(paragraph('Target', plan.target));
    if (plan.frequency) body.append(paragraph('Frequency', plan.frequency));
    if (plan.hydration.min != null || plan.hydration.max != null) body.append(hydrationBlock(plan.hydration));
    if (hasMacros(plan.macros)) body.append(macroBlock(plan.macros));
    if (!cut) body.append(mealTimeline(plan.meals));
    if (plan.supplements.length) body.append(supplementBlock(plan.supplements));
    const tips = model.visibleTips(plan);
    if (tips.length) body.append(tipBlock(tips));
  }

  function targetTiles(plan) {
    const copy = planCopy();
    const targets = plan.targets || {};
    const wrap = el('div', 'plan-targets');
    const min = targets.kcal_min;
    const max = targets.kcal_max;
    let kcal = copy.notSet;
    if (min != null && max != null) kcal = `${amount(min)} to ${amount(max)}`;
    else if (min != null) kcal = amount(min);
    else if (max != null) kcal = amount(max);
    wrap.append(statTile(copy.calories, kcal, copy.kcal));
    const protein = targets.protein_g;
    const proteinMin = targets.protein_g_min;
    let proteinValue = copy.notSet;
    let proteinNote = '';
    if (protein != null) {
      proteinValue = `${amount(protein)} g`;
      if (proteinMin != null) proteinNote = `${amount(proteinMin)} g ${copy.minimum}`;
    } else if (proteinMin != null) {
      proteinValue = `${amount(proteinMin)} g`;
      proteinNote = copy.minimum;
    }
    wrap.append(statTile(copy.protein, proteinValue, proteinNote));
    const last = targets.last_meal_by;
    const dinner = targets.dinner_by;
    const dinnerNote = dinner && dinner !== last ? `${copy.dinnerBy} ${clockLabel(dinner)}` : '';
    wrap.append(statTile(copy.lastMeal, last ? clockLabel(last) : copy.notSet, dinnerNote));
    return wrap;
  }

  function dayStrip(plan) {
    const copy = planCopy();
    const strip = el('div', 'day-type-strip');
    const today = model.localISODate(new Date());
    const line = el('p', 'strip-line');
    if (plan.startsOn && today < plan.startsOn) {
      line.append(el('strong', '', `${copy.starts} ${shortWhen(plan.startsOn)}`));
    } else if (plan.endsOn && today > plan.endsOn) {
      line.append(el('strong', '', copy.ended));
    } else if (plan.todayType && plan.todayType.code) {
      const type = plan.todayType;
      line.append(el('strong', '', `${copy.today}: ${copy.day} ${type.code}`));
      const bits = [];
      if (type.meals) bits.push(shown(type.meals));
      if (type.kcal != null) bits.push(`${amount(type.kcal)} kcal`);
      if (type.proteinG != null) bits.push(`${amount(type.proteinG)} g`);
      if (bits.length) line.append(el('span', 'strip-detail', bits.join(' · ')));
    } else {
      line.append(el('strong', '', copy.today));
    }
    strip.append(line);
    return strip;
  }

  function dayTypeKey(plan) {
    if (!plan.dayTypes.length) return null;
    const row = el('div', 'day-type-key');
    for (const day of plan.dayTypes) {
      const current = plan.todayType && plan.todayType.code === day.code;
      const item = el('div', current ? 'day-type-key-item is-today' : 'day-type-key-item');
      item.append(el('strong', '', day.code || planCopy().day));
      const bits = [
        shown(day.meals),
        day.kcal != null ? `${amount(day.kcal)} kcal` : '',
        day.proteinG != null ? `${amount(day.proteinG)} g` : ''
      ].filter(Boolean);
      if (bits.length) item.append(el('span', '', bits.join(' · ')));
      row.append(item);
    }
    return row;
  }

  function calendarGrid(plan) {
    if (!plan.calendar.length) return null;
    const today = model.localISODate(new Date());
    const checkins = new Set(plan.checkins.map((item) => item.date));
    const grid = el('div', 'plan-cal');
    grid.setAttribute('role', 'list');
    grid.setAttribute('aria-label', planCopy().planDays);
    for (const day of plan.calendar) {
      const classes = ['plan-cal-day'];
      if (day.date === today) classes.push('is-today');
      if (checkins.has(day.date)) classes.push('is-checkin');
      const cell = el('div', classes.join(' '));
      cell.setAttribute('role', 'listitem');
      if (day.date === today) cell.setAttribute('aria-current', 'date');
      cell.append(el('span', 'plan-cal-date', calWhen(day.date)));
      cell.append(el('strong', '', day.dayType || ''));
      if (day.note) cell.append(el('span', 'plan-cal-note', shown(day.note)));
      grid.append(cell);
    }
    return grid;
  }

  function calWhen(iso) {
    const day = text(iso).slice(0, 10);
    const parsed = new Date(`${day}T12:00:00`);
    if (Number.isNaN(parsed.getTime())) return day;
    const dow = new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : 'pt-BR', { weekday: 'narrow' }).format(parsed);
    return `${dow} ${parsed.getDate()}`;
  }

  function checkinBlock(plan, rows) {
    if (!plan.checkins.length && !plan.adjustRules.length) return null;
    const copy = planCopy();
    const block = el('div', 'checkin-block');
    if (plan.checkins.length) block.append(el('p', 'eyebrow', copy.checkin));
    for (const check of plan.checkins) {
      const card = el('article', 'checkin-card');
      card.append(el('h3', '', friendlyDate(check.date) || check.date || copy.notSet));
      const stats = el('div', 'checkin-stats');
      stats.append(statTile(copy.targetAvg, check.avg7TargetKg == null ? copy.notSet : kgText(check.avg7TargetKg)));
      const actual = model.averageMorningKg(rows, check.date);
      stats.append(statTile(
        copy.actualAvg,
        actual == null ? copy.notSet : kgText(actual),
        actual == null ? copy.noWeighins : ''
      ));
      card.append(stats);
      if (check.measureWaist) card.append(el('p', 'checkin-waist', copy.measureWaist));
      block.append(card);
    }
    if (plan.adjustRules.length) {
      const rules = el('div', 'adjust-rules');
      rules.append(el('p', 'eyebrow', copy.adjustments));
      const list = el('ul', 'tip-list');
      for (const rule of plan.adjustRules) list.append(el('li', '', shown(rule)));
      rules.append(list);
      block.append(rules);
    }
    return block;
  }

  function planDetails(title) {
    const details = el('details', 'plan-details');
    details.append(el('summary', '', title));
    return details;
  }

  function cutDetails(plan) {
    const copy = planCopy();
    const blocks = [];
    if (plan.christmas.length) {
      const details = planDetails(copy.christmas);
      for (const entry of plan.christmas) {
        const note = el('div', 'plan-note');
        if (entry.label) note.append(el('strong', '', shown(entry.label)));
        if (entry.text) note.append(el('p', '', shown(entry.text)));
        details.append(note);
      }
      blocks.push(details);
    }
    if (plan.grocery.items.length) {
      const details = planDetails(copy.grocery);
      const wrap = el('div', 'table-wrap');
      const table = el('table', 'grocery-table');
      const head = el('thead');
      const headRow = el('tr');
      for (const label of [copy.item, shown(plan.grocery.weeks[0]) || copy.week1, shown(plan.grocery.weeks[1]) || copy.week2]) {
        const cell = el('th', '', label);
        cell.scope = 'col';
        headRow.append(cell);
      }
      head.append(headRow);
      const body = el('tbody');
      for (const item of plan.grocery.items) {
        const row = el('tr');
        row.append(el('td', '', shown(item.item)), el('td', '', shown(item.week1)), el('td', '', shown(item.week2)));
        body.append(row);
      }
      table.append(head, body);
      wrap.append(table);
      details.append(wrap);
      blocks.push(details);
    }
    if (plan.swaps.length) {
      const details = planDetails(copy.utah);
      const list = el('ul', 'swap-list');
      for (const swap of plan.swaps) {
        const row = el('li');
        if (swap.from) row.append(el('span', 'swap-from', shown(swap.from)));
        row.append(document.createTextNode(swap.from && swap.to ? ` ${copy.to} ` : ''));
        if (swap.to) row.append(el('span', 'swap-to', shown(swap.to)));
        list.append(row);
      }
      details.append(list);
      blocks.push(details);
    }
    if (plan.dailyHabits.length) {
      const details = planDetails(copy.habits);
      const list = el('ul', 'habit-list');
      for (const habit of plan.dailyHabits) {
        const item = el('li', 'habit-item');
        const box = document.createElement('input');
        box.type = 'checkbox';
        box.disabled = true;
        box.tabIndex = -1;
        box.setAttribute('aria-hidden', 'true');
        item.append(box, el('span', '', shown(habit)));
        list.append(item);
      }
      details.append(list);
      blocks.push(details);
    }
    if (plan.sampleDay.length) {
      const details = planDetails(copy.sample);
      for (const entry of plan.sampleDay) {
        const note = el('div', 'plan-note');
        if (entry.when) note.append(el('strong', '', shown(entry.when)));
        if (entry.what) note.append(el('p', '', shown(entry.what)));
        details.append(note);
      }
      blocks.push(details);
    }
    return blocks;
  }

  function paragraph(label, value) {
    const block = el('div', 'plan-copy');
    block.append(el('p', 'eyebrow', label), el('p', '', shown(value)));
    return block;
  }

  function hydrationBlock(hydration) {
    const block = el('div', 'hydration-callout');
    const range = model.hydrationText(hydration.min, hydration.max, lang);
    block.append(el('span', '', 'Hydration goal'), el('strong', '', range));
    return block;
  }

  function hasMacros(macros) {
    return ['protein', 'fat', 'previousProtein', 'previousFat'].some((key) => macros[key] != null);
  }

  function macroBlock(macros) {
    const block = el('div', 'macro-block');
    block.append(el('p', 'eyebrow', 'Macros'));
    block.append(macroPair('Protein', macros.protein, macros.previousProtein));
    block.append(macroPair('Fat', macros.fat, macros.previousFat));
    return block;
  }

  function macroPair(label, current, previous) {
    const wrap = el('div', 'macro-pair');
    wrap.append(el('h3', '', label));
    if (current != null) wrap.append(macroBar(current, false, 'Now'));
    if (previous != null) wrap.append(macroBar(previous, true, 'Previous'));
    if (current == null && previous == null) wrap.append(el('p', 'small muted', 'n/a'));
    return wrap;
  }

  function macroBar(value, previous, caption) {
    const row = el('div', 'macro-row');
    row.append(el('span', '', caption));
    const bar = el('div', `macro-bar ${previous ? 'prev' : ''}`);
    const fill = el('i');
    fill.style.width = `${Math.max(0, Math.min(100, value))}%`;
    bar.append(fill);
    bar.setAttribute('aria-hidden', 'true');
    row.append(bar, el('strong', '', pctText(value)));
    return row;
  }

  function mealTimeline(meals) {
    const list = el('ol', 'meal-timeline');
    if (!meals.length) {
      list.append(el('li', 'small muted', 'This plan has no meals yet.'));
      return list;
    }
    meals.forEach((meal, index) => {
      const item = el('li', `meal ${meal.phase ? 'is-current' : ''}`);
      item.append(el('div', 'meal-time', meal.time || 'n/a'));
      const main = el('div', 'meal-main');
      const heading = el('div', 'meal-heading');
      heading.append(el('h3', '', shown(meal.name) || 'Meal'));
      if (meal.phase === 'now') heading.append(el('span', 'pill accent', 'Now'));
      if (meal.phase === 'next') heading.append(el('span', 'pill accent', 'Next'));
      if (meal.phase) item.setAttribute('aria-current', 'true');
      main.append(heading);
      const selected = optionPicks.has(meal.key) ? optionPicks.get(meal.key) : 0;
      const safeIndex = meal.options[selected] ? selected : 0;
      if (meal.options.length > 1) main.append(optionChips(meal, safeIndex));
      main.append(optionFoods(meal.options[safeIndex], meal.options.length > 1));
      item.append(main);
      list.append(item);
    });
    return list;
  }

  function optionChips(meal, selected) {
    const row = el('div', 'chip-row');
    row.setAttribute('role', 'group');
    row.setAttribute('aria-label', 'Meal options');
    meal.options.forEach((option, index) => {
      const chip = el('button', 'chip', shown(option.label) || (index === 0 ? (lang === 'en' ? 'Main' : 'Principal') : `${lang === 'en' ? 'Swap' : 'Substituição'} ${index}`));
      chip.type = 'button';
      chip.setAttribute('aria-pressed', index === selected ? 'true' : 'false');
      chip.dataset.mealKey = meal.key;
      chip.dataset.optionIndex = String(index);
      row.append(chip);
    });
    return row;
  }

  function optionFoods(option, swapped) {
    const wrap = el('div', 'option-foods');
    if (!option) {
      wrap.append(el('p', 'small muted', 'No foods listed for this meal.'));
      return wrap;
    }
    if (!swapped && option.label) wrap.append(el('p', 'option-label', shown(option.label)));
    if (!option.items.length) wrap.append(el('p', 'small muted', 'No foods listed for this option.'));
    const foods = el('ul', 'food-list');
    for (const item of option.items) {
      const row = el('li');
      if (item.amount) row.append(el('span', 'food-amount', shown(item.amount)));
      row.append(el('span', 'food-name', shown(item.food) || 'n/a'));
      if (item.group) row.append(el('span', 'badge', item.group));
      foods.append(row);
    }
    if (option.items.length) wrap.append(foods);
    if (option.notes.length) {
      const notes = el('ul', 'meal-notes');
      for (const note of option.notes) notes.append(el('li', '', shown(note)));
      wrap.append(notes);
    }
    return wrap;
  }

  function supplementBlock(items) {
    const block = el('div', 'supplement-block');
    block.append(el('p', 'eyebrow', 'Supplements'));
    const list = el('ul', 'supplement-list');
    for (const item of items) {
      const row = el('li');
      const title = el('div', 'supplement-title');
      title.append(el('strong', '', shown(item.name) || 'Supplement'));
      if (item.timing) title.append(el('span', 'pill', item.timing));
      row.append(title);
      if (item.dose) row.append(el('p', 'supplement-dose', shown(item.dose)));
      if (item.note) row.append(el('p', 'small muted', shown(item.note)));
      list.append(row);
    }
    block.append(list);
    return block;
  }

  function tipBlock(tips) {
    const block = el('div', 'tip-block');
    block.append(el('p', 'eyebrow', 'Tips'));
    const list = el('ul', 'tip-list');
    for (const tip of tips) list.append(el('li', '', shown(tip)));
    block.append(list);
    return block;
  }

  function paintComposition(view) {
    const body = $('composition-body');
    body.replaceChildren();
    const method = $('composition-method');
    if (view.assessmentsState !== 'ok') {
      method.textContent = 'Reference';
      body.append(emptyState('Assessment unavailable', emptyCopy(view.assessmentsState, '', 'Body composition will show here when assessments are connected.')));
      paintOthers(view);
      return;
    }
    if (!view.reference) {
      method.textContent = 'Reference';
      body.append(emptyState('No reference assessment', 'The reference reading anchors body fat and the goal. Other readings stay in the section below and are labeled when they are estimates.'));
      paintOthers(view);
      return;
    }
    const reference = view.reference;
    method.textContent = reference.methodLabel;
    const meta = el('p', 'small muted composition-meta', [friendlyDate(reference.date), reference.assessor].filter(Boolean).join(' · '));
    body.append(meta);
    const grid = el('div', 'composition-grid');
    grid.append(statTile('Body fat', pctText(reference.stats.body_fat_pct)));
    grid.append(statTile('Fat mass', kgText(reference.stats.fat_mass_kg)));
    grid.append(statTile('Lean mass', kgText(reference.stats.lean_mass_kg)));
    const bmi = statTile('BMI', plainNumber(reference.stats.bmi, 1), 'BMI overstates body fat when lean mass is high.');
    grid.append(bmi);
    grid.append(statTile('Waist to hip', plainNumber(reference.stats.waist_hip_ratio, 2)));
    if (reference.stats.height_m != null) {
      const height = lang === 'en' ? model.heightText(reference.stats.height_m) : `${plainNumber(reference.stats.height_m, 2)} m`;
      grid.append(statTile('Height', height));
    }
    body.append(grid);
    if (reference.notes) body.append(el('p', 'small muted', shown(reference.notes)));
    if (reference.results.length) body.append(resultsTable(reference.results));
    if (reference.circumferences.length) body.append(circumferenceBlock(reference.circumferences));
    if (reference.skinfolds.length) body.append(skinfoldBlock(reference.skinfolds));
    paintOthers(view);
  }

  function statTile(label, value, note) {
    const tile = el('div', 'metric-tile');
    tile.append(el('span', '', label), el('strong', '', value));
    if (note) tile.append(el('small', '', note));
    return tile;
  }

  function resultsTable(results) {
    const wrap = el('div', 'table-wrap');
    const table = el('table');
    const head = el('thead');
    const headRow = el('tr');
    for (const label of ['Result', 'Value', 'Status', 'Recommendation']) {
      const cell = el('th', '', label);
      cell.scope = 'col';
      headRow.append(cell);
    }
    head.append(headRow);
    const body = el('tbody');
    for (const result of results) {
      const row = el('tr');
      row.append(el('td', '', shown(result.label) || MISSING));
      const value = result.value == null ? MISSING : model.formatQuantity(result.value, result.unit, lang, result.label);
      row.append(el('td', '', value || MISSING));
      const statusCell = el('td');
      if (result.status) {
        const pill = el('span', `pill status-pill ${result.statusTone}`, result.status);
        statusCell.append(pill);
      } else statusCell.textContent = MISSING;
      row.append(statusCell);
      row.append(el('td', '', result.recommendation ? shown(result.recommendation) : MISSING));
      body.append(row);
    }
    table.append(head, body);
    wrap.append(table);
    return wrap;
  }

  function circumferenceBlock(items) {
    const block = el('div', 'measure-block');
    block.append(el('p', 'eyebrow', 'Circumferences'));
    const grid = el('div', 'circ-grid');
    for (const item of items) {
      const tile = el('div', 'metric-tile');
      tile.append(el('span', '', item.label), el('strong', '', model.lengthText(item.value, lang)));
      grid.append(tile);
    }
    block.append(grid);
    return block;
  }

  function skinfoldBlock(items) {
    const block = el('div', 'measure-block');
    block.append(el('p', 'eyebrow', 'Skinfolds'));
    const max = Math.max(...items.map((item) => item.value), 1);
    const chart = el('div', 'skinfold-chart');
    for (const item of items) {
      const row = el('div', 'skinfold-row');
      row.append(el('span', '', item.label));
      const bar = el('div', 'macro-bar');
      const fill = el('i');
      fill.style.width = `${Math.max(4, (item.value / max) * 100)}%`;
      bar.append(fill);
      row.append(bar, el('strong', '', `${plainNumber(item.value, 0)} mm`));
      chart.append(row);
    }
    block.append(chart);
    return block;
  }

  function paintOthers(view) {
    const body = $('other-readings-body');
    body.replaceChildren();
    body.append(el('p', 'small muted other-intro', 'Bioimpedance and smart scale readings are estimates. The reference assessment is the card above.'));
    if (view.assessmentsState !== 'ok') {
      body.append(el('p', 'small muted', emptyCopy(view.assessmentsState, '', 'Other readings are not connected yet.')));
      return;
    }
    if (!view.others.length) {
      body.append(el('p', 'small muted', 'No other readings yet.'));
      return;
    }
    for (const reading of view.others) body.append(readingCard(reading));
  }

  function readingCard(reading) {
    const card = el('article', 'reading');
    const heading = el('div', 'reading-heading');
    heading.append(el('h3', '', reading.methodLabel));
    if (reading.isEstimate) heading.append(el('span', 'pill estimate-pill', 'Estimate'));
    card.append(heading);
    card.append(el('p', 'small muted', [friendlyDate(reading.date), reading.assessor].filter(Boolean).join(' · ')));
    const bits = [];
    if (reading.stats.weight_kg != null) bits.push(['Weight', kgText(reading.stats.weight_kg)]);
    if (reading.stats.body_fat_pct != null) bits.push(['Body fat', pctText(reading.stats.body_fat_pct)]);
    if (reading.stats.lean_mass_kg != null) bits.push(['Lean mass', kgText(reading.stats.lean_mass_kg)]);
    if (reading.stats.fat_mass_kg != null) bits.push(['Fat mass', kgText(reading.stats.fat_mass_kg)]);
    if (reading.stats.height_m != null) {
      const height = lang === 'en' ? model.heightText(reading.stats.height_m) : `${plainNumber(reading.stats.height_m, 2)} m`;
      bits.push(['Height', height]);
    }
    if (bits.length) {
      const grid = el('div', 'reading-stats');
      for (const [label, value] of bits) {
        const tile = el('div');
        tile.append(el('span', '', label), el('strong', '', value));
        grid.append(tile);
      }
      card.append(grid);
    }
    if (reading.results.length) card.append(resultsTable(reading.results));
    if (reading.notes) card.append(el('p', 'small muted', shown(reading.notes)));
    return card;
  }

  function paintAssessments(view) {
    const body = $('assessments-body');
    if (!body) return;
    body.replaceChildren();
    if (view.assessmentsState !== 'ok') {
      body.append(emptyState('Assessments unavailable', emptyCopy(view.assessmentsState, '', 'Nutritionist assessments will show here when that view is connected.')));
      return;
    }
    const progress = view.progress || { columns: [], groups: [], charts: {}, details: {} };
    if (selectedAssessDate && !progress.details[selectedAssessDate]) selectedAssessDate = null;
    if (!progress.columns.length) {
      body.append(emptyState('No nutritionist assessments yet', 'Skinfold and bioimpedance checks will line up here, one column per date.'));
    } else {
      body.append(el('p', 'small muted assess-intro', 'One column per nutritionist visit. When a date has more than one reading, the reference row is the column. Tap a date for every result, status, and note.'));
      body.append(el('p', 'small muted assess-note', 'Green is a useful change: body fat, fat mass, waist, hip, and skinfolds down, or lean mass, chest, and arm up. Body fat, fat mass, and lean mass stay neutral when the two dates use different methods. A dash means that visit did not record the measure.'));
      body.append(comparisonTable(progress));
      const hint = el('p', 'small muted assess-scroll-hint', 'Scroll sideways for every date.');
      hint.hidden = true;
      body.append(hint);
      if (selectedAssessDate && progress.details[selectedAssessDate]) {
        const column = progress.columns.find((item) => item.date === selectedAssessDate);
        body.append(detailPanel(progress.details[selectedAssessDate], column));
      }
    }
  body.append(chartStack(progress));
  requestAnimationFrame(() => markTableOverflow(body));
}

function markTableOverflow(body) {
  const scroller = body.querySelector('.assess-scroll');
  const hint = body.querySelector('.assess-scroll-hint');
  if (!scroller || !hint || !body.isConnected) return;
  hint.hidden = scroller.scrollWidth <= scroller.clientWidth + 8;
}

  function comparisonTable(progress) {
    const wrap = el('div', 'table-wrap assess-scroll');
    const table = el('table', 'assess-table');
    table.setAttribute('aria-label', 'Nutritionist assessments over time');
    const head = el('thead');
    const headRow = el('tr');
    const corner = el('th', 'assess-corner', 'Measure');
    corner.scope = 'col';
    headRow.append(corner);
    for (const column of progress.columns) {
      const cell = el('th', selectedAssessDate === column.date ? 'is-selected' : '');
      cell.scope = 'col';
      const button = el('button', `assess-date${selectedAssessDate === column.date ? ' is-selected' : ''}`, friendlyDate(column.date));
      button.type = 'button';
      button.dataset.assessDate = column.date;
      button.setAttribute('aria-pressed', selectedAssessDate === column.date ? 'true' : 'false');
      cell.append(button);
      cell.append(el('span', 'assess-method', column.methodLabel));
      cell.append(el('span', 'assess-role', column.isReference ? 'Reference' : 'Check'));
      headRow.append(cell);
    }
    head.append(headRow);
    const body = el('tbody');
    const span = progress.columns.length + 1;
    for (const group of progress.groups) {
      const groupRow = el('tr', 'assess-group');
      const groupCell = el('th', '', group.label);
      groupCell.scope = 'rowgroup';
      groupCell.colSpan = span;
      groupRow.append(groupCell);
      body.append(groupRow);
      for (const row of group.rows) {
        const tr = el('tr');
        const label = el('th', 'assess-metric', row.label);
        label.scope = 'row';
        tr.append(label);
        row.cells.forEach((cell, index) => {
          const td = el('td', progress.columns[index] && progress.columns[index].date === selectedAssessDate ? 'assess-cell is-selected' : 'assess-cell');
          td.append(el('span', 'assess-value', cell.text || MISSING));
          for (const delta of cell.deltas || []) {
            if (!delta.text) continue;
            td.append(el('span', `assess-delta${delta.tone ? ` ${delta.tone}` : ''}`, `${delta.text} ${delta.label}`));
          }
          tr.append(td);
        });
        body.append(tr);
      }
    }
    table.append(head, body);
    wrap.append(table);
    return wrap;
  }

  function detailPanel(detail, column) {
    const panel = el('div', 'assess-detail');
    panel.id = 'assess-detail';
    const head = el('div', 'assess-detail-head');
    const titles = el('div');
    titles.append(el('p', 'eyebrow', 'ASSESSMENT'));
    titles.append(el('h3', '', column ? friendlyDate(column.date) : ''));
    const bits = [
      column ? column.methodLabel : '',
      column && column.isReference ? 'Reference' : 'Check',
      column ? column.assessor : ''
    ].filter(Boolean);
    titles.append(el('p', 'small muted', bits.join(' · ')));
    const close = el('button', 'button secondary', 'Close');
    close.type = 'button';
    close.dataset.assessClose = '1';
    head.append(titles, close);
    panel.append(head);
    panel.append(detailBody(detail.primary));
    for (const extra of detail.extras || []) {
      const title = extra.isEstimate ? `${extra.methodLabel} (estimate)` : extra.methodLabel;
      panel.append(el('h3', 'assess-extra-title', `Also on this date: ${title}`));
      if (extra.assessor) panel.append(el('p', 'small muted', extra.assessor));
      panel.append(detailBody(extra));
    }
    return panel;
  }

  function detailBody(reading) {
    const wrap = el('div', 'assess-reading');
    if (!reading) {
      wrap.append(el('p', 'small muted', 'This assessment could not be shown.'));
      return wrap;
    }
    if (reading.notes) wrap.append(el('p', 'assess-notes', shown(reading.notes)));
    const stats = summaryTiles(reading);
    if (stats) wrap.append(stats);
    if (reading.results.length) wrap.append(resultsTable(reading.results));
    else wrap.append(el('p', 'small muted assess-empty-results', 'This assessment has no result rows.'));
    if (reading.circumferences.length) wrap.append(circumferenceBlock(reading.circumferences));
    if (reading.skinfolds.length) wrap.append(skinfoldBlock(reading.skinfolds));
    return wrap;
  }

  function summaryTiles(reading) {
    const stats = reading.stats || {};
    const tiles = [];
    if (stats.weight_kg != null) tiles.push(['Weight', kgText(stats.weight_kg)]);
    if (stats.body_fat_pct != null) tiles.push(['Body fat', pctText(stats.body_fat_pct)]);
    if (stats.fat_mass_kg != null) tiles.push(['Fat mass', kgText(stats.fat_mass_kg)]);
    if (stats.lean_mass_kg != null) tiles.push(['Lean mass', kgText(stats.lean_mass_kg)]);
    if (stats.waist_hip_ratio != null) tiles.push(['Waist to hip', plainNumber(stats.waist_hip_ratio, 2)]);
    if (!tiles.length) return null;
    const grid = el('div', 'composition-grid');
    for (const [label, value] of tiles) grid.append(statTile(label, value));
    return grid;
  }

  function chartStack(progress) {
    const charts = progress.charts || {};
    const stack = el('div', 'assess-charts');
    const head = el('div', 'assess-charts-head');
    head.append(el('h3', '', 'Trends'));
    head.append(homeScaleToggle());
    stack.append(head);
    stack.append(el('p', 'small muted', 'Skinfold, bioimpedance, and the home scale are different methods, so each one keeps its own line. The weight chart also includes weigh-ins. Waist, hip, and skinfolds follow the nutritionist visits. Tap an assessment point to open that date.'));
    stack.append(chartBlock('Weight', charts.weight, 'mass', 'Weight from weigh-ins and assessments'));
    stack.append(chartBlock('Body fat', charts.bodyFat, 'pct', 'Body fat by method'));
    stack.append(chartBlock('Fat mass', charts.fat, 'mass', 'Fat mass by method'));
    stack.append(chartBlock('Lean mass', charts.lean, 'mass', 'Lean mass by method'));
    stack.append(chartBlock('Waist and hip', charts.girth, 'length', 'Waist and hip circumference'));
    stack.append(chartBlock('Skinfold sum', charts.skinfoldSum, 'mm', 'Skinfold sum'));
    const sites = el('div', 'assess-sites');
    sites.append(el('h3', '', 'Skinfold sites'));
    const grid = el('div', 'assess-site-grid');
    const siteSeries = charts.sites || [];
    if (!siteSeries.length) grid.append(el('p', 'small muted', 'No skinfold sites yet.'));
    siteSeries.forEach((series, index) => {
      grid.append(chartBlock(series.label, [series], 'mm', `${series.label} skinfold`, index));
    });
    sites.append(grid);
    stack.append(sites);
    return stack;
  }

  function homeScaleToggle() {
    const group = el('div', 'segmented');
    group.setAttribute('role', 'group');
    group.setAttribute('aria-label', 'Home scale on charts');
    const off = el('button', showHomeScale ? '' : 'selected', 'Nutritionist');
    off.type = 'button';
    off.dataset.homeScale = '0';
    off.setAttribute('aria-pressed', showHomeScale ? 'false' : 'true');
    const on = el('button', showHomeScale ? 'selected' : '', 'Include home scale');
    on.type = 'button';
    on.dataset.homeScale = '1';
    on.setAttribute('aria-pressed', showHomeScale ? 'true' : 'false');
    group.append(off, on);
    return group;
  }

  function chartSeriesColor(series, index) {
    if (series.id === 'hip') return 'var(--chart-3)';
    if (series.id === 'waist') return SERIES_COLOR.clinic;
    if (String(series.id || '').startsWith('site-')) return SITE_COLORS[index % SITE_COLORS.length];
    return SERIES_COLOR[series.role] || SERIES_COLOR.skinfold;
  }

  function chartBlock(title, series, kind, label, colorIndex) {
    const block = el('section', 'assess-chart');
    block.append(el('h3', '', title));
    const host = el('div', 'history-chart trend-chart');
    const visible = (series || []).filter((item) => item.points && item.points.length && (showHomeScale || item.role !== 'smart_scale'));
    const hidden = (series || []).some((item) => item.role === 'smart_scale' && item.points && item.points.length);
    if (!visible.length) {
      host.append(el('p', 'small muted', !showHomeScale && hidden ? 'Home scale estimates stay off this chart until you include them.' : 'Nothing to plot yet.'));
      block.append(host);
      return block;
    }
    const colored = visible.map((item, index) => ({
      ...item,
      color: chartSeriesColor(item, colorIndex == null ? index : colorIndex),
      points: item.points.map((point) => ({
        ...point,
        y: model.displayNumber(kind, point.value, lang)
      })).filter((point) => point.y != null)
    })).filter((item) => item.points.length);
    if (!colored.length) {
      host.append(el('p', 'small muted', 'Nothing to plot yet.'));
      block.append(host);
      return block;
    }
    host.insertAdjacentHTML('beforeend', trendSvg(colored, kind, label));
    if (colored.length > 1) host.append(trendLegend(colored));
    block.append(host);
    return block;
  }

  function tickLabel(kind, displayValue) {
    const digits = kind === 'mm' ? 0 : 1;
    return new Intl.NumberFormat('en-US', {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits
    }).format(displayValue);
  }

  function trendSvg(series, kind, label) {
    const width = 700;
    const height = 210;
    const left = 52;
    const right = 16;
    const top = 16;
    const bottom = 32;
    const points = series.flatMap((item) => item.points);
    let min = Math.min(...points.map((point) => point.y));
    let max = Math.max(...points.map((point) => point.y));
    if (min === max) {
      min -= 1;
      max += 1;
    }
    const pad = Math.max((max - min) * 0.14, 0.4);
    min -= pad;
    max += pad;
    const t0 = Math.min(...points.map((point) => point.at));
    const t1 = Math.max(...points.map((point) => point.at));
    const x = (at) => (t0 === t1
      ? left + (width - left - right) / 2
      : left + ((at - t0) / (t1 - t0)) * (width - left - right));
    const y = (value) => top + ((max - value) / (max - min || 1)) * (height - top - bottom);
    let grid = '';
    for (let step = 0; step <= 3; step += 1) {
      const value = min + ((max - min) * step / 3);
      const yy = y(value);
      grid += `<line x1="${left}" x2="${width - right}" y1="${yy.toFixed(1)}" y2="${yy.toFixed(1)}" stroke="var(--chart-grid)" stroke-width="1" /><text x="${left - 8}" y="${(yy + 4).toFixed(1)}" text-anchor="end">${escapeXml(tickLabel(kind, value))}</text>`;
    }
    const first = points.reduce((best, point) => (point.at < best.at ? point : best));
    const last = points.reduce((best, point) => (point.at > best.at ? point : best));
    const dayMarks = [];
    const seenDays = new Set();
    for (const point of points) {
      if (seenDays.has(point.day)) continue;
      seenDays.add(point.day);
      dayMarks.push(point);
    }
    const sparse = dayMarks.length <= 4;
    let marks = '';
    for (const item of series) {
      const color = item.color;
      if (item.points.length > 1) {
        const coords = item.points.map((point) => `${x(point.at).toFixed(1)},${y(point.y).toFixed(1)}`).join(' ');
        const dash = item.dash ? ' stroke-dasharray="7 5"' : '';
        marks += `<polyline fill="none" stroke="${color}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"${dash} points="${coords}" />`;
      }
      for (const point of item.points) {
        const cx = x(point.at);
        const cy = y(point.y);
        const tip = `${friendlyDate(point.day)}: ${model.formatMetric(kind, point.value, lang)} (${item.label})`;
        const dateAttr = point.date && item.role !== 'weighin' && item.role !== 'smart_scale' ? ` data-assess-date="${escapeXml(point.date)}"` : '';
        if (point.timeOfDay === 'evening') {
          const size = 6;
          marks += `<polygon class="trend-evening" fill="var(--gold-bright)" stroke="var(--gold)" points="${cx},${(cy - size).toFixed(1)} ${(cx + size).toFixed(1)},${cy} ${cx},${(cy + size).toFixed(1)} ${(cx - size).toFixed(1)},${cy}"${dateAttr}><title>${escapeXml(tip)}</title></polygon>`;
        } else {
          marks += `<circle class="trend-point" fill="var(--card)" stroke="${color}" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="5"${dateAttr}><title>${escapeXml(tip)}</title></circle>`;
        }
        if (dateAttr) {
          marks += `<circle fill="transparent" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="14"${dateAttr}><title>${escapeXml(tip)}</title></circle>`;
        }
      }
    }
    let axis = '';
    const axisPoints = sparse ? dayMarks : [first, last];
    for (const point of axisPoints) {
      const cx = x(point.at);
      const anchor = cx < left + 54 ? 'start' : cx > width - right - 54 ? 'end' : 'middle';
      const tx = anchor === 'start' ? left : anchor === 'end' ? width - right : cx;
      axis += `<text x="${tx.toFixed(1)}" y="${height - 6}" text-anchor="${anchor}">${escapeXml(friendlyDate(point.day))}</text>`;
    }
    const aria = `${label}. ${series.map((item) => item.label).join(', ')}.`;
    return `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeXml(aria)}">${grid}${marks}${axis}</svg>`;
  }

  function trendLegend(series) {
    const legend = el('div', 'chart-legend');
    for (const item of series) {
      const entry = el('span', 'chart-legend-item');
      const mark = el('i', item.dash ? 'legend-dash' : 'legend-dot');
      mark.setAttribute('aria-hidden', 'true');
      if (item.dash) mark.style.borderTopColor = item.color;
      else mark.style.background = item.color;
      entry.append(mark, document.createTextNode(item.label));
      legend.append(entry);
    }
    return legend;
  }

  function onAssessClick(event) {
    const scale = event.target.closest('[data-home-scale]');
    if (scale) {
      showHomeScale = scale.dataset.homeScale === '1';
      paintAssessments(currentModel());
      return;
    }
    if (event.target.closest('[data-assess-close]')) {
      selectedAssessDate = null;
      paintAssessments(currentModel());
      return;
    }
    const dateNode = event.target.closest('[data-assess-date]');
    if (!dateNode) return;
    const date = dateNode.dataset.assessDate;
    if (!date) return;
    selectedAssessDate = selectedAssessDate === date ? null : date;
    paintAssessments(currentModel());
    const panel = $('assess-detail');
    if (panel && selectedAssessDate) panel.scrollIntoView({ block: 'nearest' });
  }

  function paint() {
    const view = currentModel();
    const today = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }).format(new Date());
    $('health-today').textContent = today.toUpperCase();
    setLangButtons();
    paintWeightUnit();
    paintHero(view);
    paintChart(view);
    paintWeighins(view);
    paintPlan(view);
    paintComposition(view);
    paintAssessments(view);
    const date = $('weight-date');
    if (date) {
      date.max = model.localISODate(new Date());
      if (!date.value) date.value = date.max;
    }
  }

  async function readView(api, name, columns) {
    const { data, error } = await api.from(name).select(columns);
    if (error) return { rows: [], state: model.viewState(error), error };
    return { rows: data || [], state: 'ok', error: null };
  }

  async function fetchAll(activeClient) {
    const api = activeClient.schema('family_api');
    const [weighins, assessments, plans] = await Promise.all([
      readView(api, 'health_weighins', 'id,measured_on,time_of_day,weight_kg,source,note,created_at'),
      readView(api, 'health_assessments', 'id,assessed_on,method,assessor,is_reference,summary,measurements,results,notes,created_at'),
      readView(api, 'health_plans', 'id,plan_date,title,goal,is_active,data,created_at')
    ]);
    return { weighins, assessments, plans };
  }

  async function load(context) {
    const current = ++token;
    client = context?.client || client;
    if (!client) {
      showHealthError('Physical progress is not connected yet. Finances are unaffected.');
      return;
    }
    if (!model) throw new Error('Physical progress helpers did not load.');
    wire();
    lang = savedLang();
    setHealthStatus('Loading your progress…');
    showHealthError('');
    let bundle;
    try {
      bundle = await fetchAll(client);
    } catch (error) {
      if (current !== token) return;
      console.error('Physical progress request failed.', error);
      setHealthStatus('');
      showHealthError('Your physical progress could not be loaded. Finances are unaffected.');
      return;
    }
    if (current !== token) return;
    cache = bundle;
    setHealthStatus('');
    const failures = [bundle.weighins, bundle.assessments, bundle.plans].filter((item) => item.state === 'error');
    const missing = [bundle.weighins, bundle.assessments, bundle.plans].filter((item) => item.state === 'missing');
    if (failures.length && failures.length === 3) {
      showHealthError('Your physical progress could not be loaded. Finances are unaffected.');
    } else if (missing.length === 3) {
      showHealthError('Health views are not available yet. You can keep using Finances.');
    } else if (failures.length) {
      showHealthError('Part of physical progress could not be loaded. Everything that loaded is shown below.');
    } else {
      showHealthError('');
    }
    try {
      paint();
    } catch (error) {
      console.error('Physical progress could not be drawn.', error);
      showHealthError('Your physical progress could not be shown. Finances are unaffected.');
    }
  }

  async function onSave(event) {
    event.preventDefault();
    if (!client || !cache) return setStatus('Still loading. Try again in a moment.');
    const english = lang === 'en';
    const prepared = model.weighInPayload({
      measuredOn: $('weight-date').value,
      weightKg: $('weight-kg').value.trim(),
      timeOfDay,
      unit: english ? 'lb' : 'kg'
    });
    if (prepared.errors.includes('weight')) return setStatus(english ? 'Enter a weight in pounds.' : 'Enter a weight in kilograms.');
    if (prepared.errors.includes('range')) return setStatus(english ? 'Enter a weight between 66.2 and 551.1 lb.' : 'Enter a weight between 30 and 250 kg.');
    if (prepared.errors.includes('date')) return setStatus('Choose the day you weighed in.');
    if (prepared.payload.measured_on > model.localISODate(new Date())) return setStatus('Choose today or an earlier day.');
    const button = $('weight-save');
    button.disabled = true;
    button.dataset.busy = '1';
    setStatus('Saving…', true);
    const api = client.schema('family_api');
    const { error } = await api.from('health_weighins').insert(prepared.payload).select('id');
    button.disabled = false;
    button.dataset.busy = '';
    if (error) {
      console.error('Weigh-in save failed.', error);
      setStatus(model.isMissingRelation(error)
        ? 'Weigh-ins are not available yet.'
        : 'That weigh-in could not be saved. Please try again.');
      return;
    }
    $('weight-kg').value = '';
    timeOfDay = 'morning';
    setTimeButtons();
    setStatus('Saved.', true);
    await load({ client });
    $('weight-kg').focus();
  }

  async function onListClick(event) {
    const remove = event.target.closest('[data-delete-weighin]');
    const confirm = event.target.closest('[data-confirm-delete]');
    const cancel = event.target.closest('[data-cancel-delete]');
    if (remove) {
      pendingDeleteId = remove.dataset.deleteWeighin;
      paintWeighins(currentModel());
      return;
    }
    if (cancel) {
      pendingDeleteId = null;
      paintWeighins(currentModel());
      return;
    }
    if (!confirm || !client) return;
    const id = confirm.dataset.confirmDelete;
    confirm.disabled = true;
    const api = client.schema('family_api');
    const { error } = await api.from('health_weighins').delete().eq('id', id);
    if (error) {
      console.error('Weigh-in delete failed.', error);
      setStatus('That weigh-in could not be deleted. Please try again.');
      confirm.disabled = false;
      return;
    }
    pendingDeleteId = null;
    setStatus('Weigh-in deleted.', true);
    await load({ client });
  }

  function onOptionClick(event) {
    const chip = event.target.closest('[data-meal-key]');
    if (!chip) return;
    optionPicks.set(chip.dataset.mealKey, Number(chip.dataset.optionIndex));
    paintPlan(currentModel());
  }

  function onRefresh() {
    const button = $('health-refresh');
    button.disabled = true;
    load({ client }).finally(() => { button.disabled = false; });
  }

  function wire() {
    if (wired) return;
    wired = true;
    $('weight-form').addEventListener('submit', onSave);
    $('weighin-list').addEventListener('click', onListClick);
    $('plan-body').addEventListener('click', onOptionClick);
    const assessments = $('assessments-body');
    if (assessments) assessments.addEventListener('click', onAssessClick);
    $('health-refresh').addEventListener('click', onRefresh);
    $('lang-pt').addEventListener('click', () => chooseLang('pt'));
    $('lang-en').addEventListener('click', () => chooseLang('en'));
    document.querySelectorAll('[data-weight-time]').forEach((button) => {
      button.addEventListener('click', () => {
        timeOfDay = button.dataset.weightTime;
        setTimeButtons();
      });
    });
    setTimeButtons();
  }

  function chooseLang(next) {
    lang = next === 'en' ? 'en' : 'pt';
    try { localStorage.setItem(LANG_KEY, lang); } catch (error) { /* storage off */ }
    window.dispatchEvent(new CustomEvent('family-os-lang', { detail: lang }));
    setLangButtons();
    paintWeightUnit();
    if (cache) {
      const view = currentModel();
      paintHero(view);
      paintChart(view);
      paintWeighins(view);
      paintPlan(view);
      paintComposition(view);
      paintAssessments(view);
    }
  }

  window.addEventListener('family-os-lang', (event) => {
    const next = event.detail === 'en' ? 'en' : 'pt';
    if (next === lang) return;
    lang = next;
    setLangButtons();
    paintWeightUnit();
    if (!cache) return;
    const view = currentModel();
    paintHero(view);
    paintChart(view);
    paintWeighins(view);
    paintPlan(view);
    paintComposition(view);
    paintAssessments(view);
  });

  window.FamilyOSPhysical = { load, clear };
})();
