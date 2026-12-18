/* Pure helpers for the Physical Progress tab.
 * No network, no DOM, no personal data. Plan strings are returned unchanged. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.FamilyOSHealthModel = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  const TIME_RANK = { morning: 0, evening: 1, other: 2 };
  const METHOD_LABELS = { skinfold: 'Skinfold', bioimpedance: 'Bioimpedance', smart_scale: 'Smart scale' };
  const CIRCUMFERENCES = [
    ['chest', 'Chest'],
    ['abdomen', 'Abdomen'],
    ['waist', 'Waist'],
    ['hip', 'Hip'],
    ['right_thigh', 'Right thigh'],
    ['right_calf', 'Right calf'],
    ['neck', 'Neck'],
    ['right_arm_relaxed', 'Right arm']
  ];
  const SKINFOLDS = [
    ['biceps', 'Biceps'],
    ['triceps', 'Triceps'],
    ['midaxillary', 'Midaxillary'],
    ['chest', 'Chest'],
    ['abdominal', 'Abdominal'],
    ['suprailiac', 'Suprailiac'],
    ['subscapular', 'Subscapular'],
    ['thigh', 'Thigh'],
    ['medial_calf', 'Medial calf']
  ];

  function num(value) {
    if (value == null || value === '') return null;
    if (typeof value === 'number') return Number.isFinite(value) ? value : null;
    const parsed = Number(String(value).trim().replace(',', '.'));
    return Number.isFinite(parsed) ? parsed : null;
  }

  function asJson(value, fallback) {
    if (value == null) return fallback;
    if (typeof value === 'string') {
      try {
        const parsed = JSON.parse(value);
        return parsed == null ? fallback : parsed;
      } catch (error) {
        return fallback;
      }
    }
    return value;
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

  function pickLang(row, lang, ptKey, enKey) {
    if (!row || typeof row !== 'object') return '';
    const preferred = lang === 'en' ? row[enKey] : row[ptKey];
    if (preferred != null && String(preferred) !== '') return String(preferred);
    const alternate = lang === 'en' ? row[ptKey] : row[enKey];
    if (alternate != null && String(alternate) !== '') return String(alternate);
    return '';
  }

  function weightFromText(value) {
    const match = String(value || '').match(/(\d+(?:[.,]\d+)?)\s*kg\b/i);
    if (!match) return null;
    return num(match[1]);
  }

  function sortWeighins(rows) {
    return [...(rows || [])].sort((a, b) => {
      const day = String(a.measured_on || '').localeCompare(String(b.measured_on || ''));
      if (day) return day;
      const time = (TIME_RANK[a.time_of_day] ?? 9) - (TIME_RANK[b.time_of_day] ?? 9);
      if (time) return time;
      return String(a.created_at || '').localeCompare(String(b.created_at || ''));
    });
  }

  function pointTime(row) {
    const day = String(row.measured_on || '').slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return null;
    const hours = row.time_of_day === 'evening' ? 20 : row.time_of_day === 'other' ? 14 : 8;
    const at = new Date(`${day}T${String(hours).padStart(2, '0')}:00:00`);
    const time = at.getTime();
    return Number.isNaN(time) ? null : time;
  }

  function chartPoints(rows) {
    return sortWeighins(rows).map((row) => ({
      id: row.id,
      at: pointTime(row),
      day: String(row.measured_on || '').slice(0, 10),
      kg: num(row.weight_kg),
      timeOfDay: TIME_RANK[row.time_of_day] != null ? row.time_of_day : 'other'
    })).filter((point) => point.at != null && point.kg != null);
  }

  function goalWeight(reference, plan) {
    const ideal = num(reference?.summary?.ideal_weight_kg);
    if (ideal != null) return { kg: ideal, source: 'reference' };
    const data = plan?.data && typeof plan.data === 'object' ? plan.data : {};
    const fromPlan = weightFromText(data.target_pt)
      ?? weightFromText(data.target_en)
      ?? weightFromText(plan?.goal)
      ?? weightFromText(data.target);
    if (fromPlan != null) return { kg: fromPlan, source: 'plan' };
    return { kg: null, source: null };
  }

  function progressStats(rows, goalKg) {
    const ordered = sortWeighins(rows).filter((row) => num(row.weight_kg) != null);
    if (!ordered.length) {
      return { current: null, first: null, lostKg: null, toGoKg: null, ratio: null, direction: null };
    }
    const first = ordered[0];
    const current = ordered[ordered.length - 1];
    const firstKg = num(first.weight_kg);
    const currentKg = num(current.weight_kg);
    const lostKg = firstKg - currentKg;
    const toGoKg = goalKg == null ? null : currentKg - goalKg;
    let ratio = null;
    if (goalKg != null) {
      const span = firstKg - goalKg;
      if (span > 0) ratio = Math.max(0, Math.min(1, lostKg / span));
      else if (currentKg <= goalKg) ratio = 1;
      else ratio = 0;
    }
    const direction = lostKg > 0.049 ? 'lost' : lostKg < -0.049 ? 'gained' : 'same';
    return { current, first, lostKg, toGoKg, ratio, direction };
  }

  function isReferenceFlag(value) {
    return value === true || value === 'true' || value === 't';
  }

  function referenceAssessment(rows) {
    const matches = (rows || []).filter((row) => isReferenceFlag(row.is_reference));
    matches.sort((a, b) => String(b.assessed_on || '').localeCompare(String(a.assessed_on || '')));
    return matches[0] || null;
  }

  function otherAssessments(rows, reference) {
    return (rows || [])
      .filter((row) => row !== reference && (!reference || row.id !== reference.id))
      .sort((a, b) => String(b.assessed_on || '').localeCompare(String(a.assessed_on || '')));
  }

  function activePlan(rows) {
    const plans = [...(rows || [])].sort((a, b) => String(b.plan_date || '').localeCompare(String(a.plan_date || '')));
    return plans.find((plan) => plan.is_active === true || plan.is_active === 'true') || plans[0] || null;
  }

  function mealMinutes(time) {
    const match = String(time || '').match(/^(\d{1,2}):(\d{2})/);
    if (!match) return null;
    const hours = Number(match[1]);
    const minutes = Number(match[2]);
    if (hours > 23 || minutes > 59) return null;
    return hours * 60 + minutes;
  }

  function activeMeal(meals, nowMinutes) {
    const indexed = (meals || []).map((meal, index) => ({ index, minutes: mealMinutes(meal.time) }))
      .filter((item) => item.minutes != null)
      .sort((a, b) => a.minutes - b.minutes || a.index - b.index);
    if (!indexed.length) return { index: -1, phase: '' };
    const started = indexed.filter((item) => item.minutes <= nowMinutes);
    if (!started.length) return { index: indexed[0].index, phase: 'next' };
    return { index: started[started.length - 1].index, phase: 'now' };
  }

  function countdown(iso, now) {
    if (!iso) return { label: 'n/a', detail: 'No assessment scheduled' };
    const target = new Date(iso);
    if (Number.isNaN(target.getTime())) return { label: 'n/a', detail: 'Date not set' };
    const moment = now instanceof Date ? now : new Date();
    const ms = target.getTime() - moment.getTime();
    const detail = new Intl.DateTimeFormat('en-US', {
      weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit'
    }).format(target);
    if (ms <= 0) return { label: 'Due', detail };
    const days = Math.floor(ms / 86400000);
    const hours = Math.floor((ms % 86400000) / 3600000);
    if (days >= 2) return { label: `${days} days`, detail };
    if (days === 1) return { label: 'Tomorrow', detail };
    if (hours >= 1) return { label: `${hours} hour${hours === 1 ? '' : 's'}`, detail };
    const minutes = Math.max(1, Math.floor(ms / 60000));
    return { label: `${minutes} min`, detail };
  }

  function statusTone(status) {
    const value = String(status || '').toLowerCase();
    if (!value) return '';
    if (/adequ|ideal|normal|bom|ok|good|within|ótim|otim|saudav|excellent/.test(value)) return 'good';
    if (/alto|elev|high|aten|acima|excess|risco|low|baixo|watch/.test(value)) return 'watch';
    return '';
  }

  function fieldLabel(key) {
    const words = String(key || '').split('_').filter(Boolean);
    return words.map((part, index) => (index === 0 ? part.charAt(0).toUpperCase() + part.slice(1) : part)).join(' ');
  }

  function measurementList(source, fields) {
    const bag = source && typeof source === 'object' ? source : {};
    const known = new Set(fields.map(([key]) => key));
    const listed = fields.map(([key, label]) => {
      const value = num(bag[key]);
      return value == null ? null : { key, label, value };
    }).filter(Boolean);
    const extras = Object.keys(bag).filter((key) => !known.has(key)).sort().map((key) => {
      const value = num(bag[key]);
      return value == null ? null : { key, label: fieldLabel(key), value };
    }).filter(Boolean);
    return listed.concat(extras);
  }

  function assessmentView(row, lang) {
    if (!row) return null;
    const summary = asJson(row.summary, {}) || {};
    const measurements = asJson(row.measurements, {}) || {};
    const results = asJson(row.results, []) || [];
    const method = METHOD_LABELS[row.method] ? row.method : 'other';
    return {
      id: row.id,
      method,
      methodLabel: METHOD_LABELS[row.method] || String(row.method || 'Reading'),
      date: String(row.assessed_on || '').slice(0, 10),
      assessor: row.assessor ? String(row.assessor) : '',
      notes: row.notes ? String(row.notes) : '',
      isEstimate: method === 'bioimpedance' || method === 'smart_scale',
      stats: {
        weight_kg: num(summary.weight_kg),
        height_m: num(summary.height_m),
        body_fat_pct: num(summary.body_fat_pct),
        fat_mass_kg: num(summary.fat_mass_kg),
        lean_mass_kg: num(summary.lean_mass_kg),
        bmi: num(summary.bmi),
        waist_hip_ratio: num(summary.waist_hip_ratio)
      },
      circumferences: measurementList(measurements.circumferences_cm, CIRCUMFERENCES),
      skinfolds: measurementList(measurements.skinfolds_mm, SKINFOLDS),
      results: (Array.isArray(results) ? results : []).map((item) => {
        const status = pickLang(item, lang, 'status_pt', 'status_en');
        return {
          label: pickLang(item, lang, 'label_pt', 'label_en'),
          value: item && item.value != null && item.value !== '' ? item.value : null,
          unit: item && item.unit != null ? String(item.unit) : '',
          recommendation: item && item.recommendation != null ? String(item.recommendation) : '',
          status,
          statusTone: statusTone(status)
        };
      })
    };
  }

  const CLINIC_METHODS = { skinfold: true, bioimpedance: true };
  const METHOD_ORDER = ['skinfold', 'bioimpedance', 'smart_scale'];
  const GROUP_LABELS = {
    composition: 'Composition',
    circumference: 'Circumferences',
    skinfold: 'Skinfolds'
  };
  const FLAT_DELTA = { mass: 0.05, pct: 0.05, length: 0.15, mm: 0.4 };
  const METHOD_SENSITIVE = { body_fat_pct: true, fat_mass_kg: true, lean_mass_kg: true };
  const COMPARISON_SPECS = [
    { key: 'weight_kg', label: 'Weight', group: 'composition', kind: 'mass', direction: null },
    { key: 'body_fat_pct', label: 'Body fat', group: 'composition', kind: 'pct', direction: 'down' },
    { key: 'fat_mass_kg', label: 'Fat mass', group: 'composition', kind: 'mass', direction: 'down' },
    { key: 'lean_mass_kg', label: 'Lean mass', group: 'composition', kind: 'mass', direction: 'up' },
    { key: 'skinfold_sum_mm', label: 'Skinfold sum', group: 'composition', kind: 'mm', direction: 'down' },
    { key: 'waist', label: 'Waist', group: 'circumference', kind: 'length', direction: 'down', bag: 'circumferences_cm' },
    { key: 'hip', label: 'Hip', group: 'circumference', kind: 'length', direction: 'down', bag: 'circumferences_cm' },
    { key: 'chest', label: 'Chest', group: 'circumference', kind: 'length', direction: 'up', bag: 'circumferences_cm' },
    { key: 'abdomen', label: 'Abdomen', group: 'circumference', kind: 'length', direction: null, bag: 'circumferences_cm' },
    { key: 'right_thigh', label: 'Thigh', group: 'circumference', kind: 'length', direction: null, bag: 'circumferences_cm' },
    { key: 'right_arm_relaxed', label: 'Arm', group: 'circumference', kind: 'length', direction: 'up', bag: 'circumferences_cm' },
    { key: 'abdominal', label: 'Abdominal', group: 'skinfold', kind: 'mm', direction: 'down', bag: 'skinfolds_mm' },
    { key: 'suprailiac', label: 'Suprailiac', group: 'skinfold', kind: 'mm', direction: 'down', bag: 'skinfolds_mm' },
    { key: 'subscapular', label: 'Subscapular', group: 'skinfold', kind: 'mm', direction: 'down', bag: 'skinfolds_mm' },
    { key: 'thigh', label: 'Thigh', group: 'skinfold', kind: 'mm', direction: 'down', bag: 'skinfolds_mm' },
    { key: 'triceps', label: 'Triceps', group: 'skinfold', kind: 'mm', direction: 'down', bag: 'skinfolds_mm' },
    { key: 'chest', label: 'Chest', group: 'skinfold', kind: 'mm', direction: 'down', bag: 'skinfolds_mm' },
    { key: 'midaxillary', label: 'Midaxillary', group: 'skinfold', kind: 'mm', direction: 'down', bag: 'skinfolds_mm' },
    { key: 'biceps', label: 'Biceps', group: 'skinfold', kind: 'mm', direction: 'down', bag: 'skinfolds_mm' },
    { key: 'medial_calf', label: 'Medial calf', group: 'skinfold', kind: 'mm', direction: 'down', bag: 'skinfolds_mm' }
  ];

  function assessmentDay(row) {
    const day = String(row?.assessed_on || '').slice(0, 10);
    return /^\d{4}-\d{2}-\d{2}$/.test(day) ? day : '';
  }

  function rankClinicRows(rows) {
    const methodScore = (row) => (row.method === 'skinfold' ? 0 : row.method === 'bioimpedance' ? 1 : 2);
    return rows.slice().sort((a, b) => {
      const ref = Number(isReferenceFlag(b.is_reference)) - Number(isReferenceFlag(a.is_reference));
      if (ref) return ref;
      const method = methodScore(a) - methodScore(b);
      if (method) return method;
      return String(b.created_at || '').localeCompare(String(a.created_at || ''));
    });
  }

  function clinicColumns(rows) {
    const groups = new Map();
    for (const row of rows || []) {
      if (!CLINIC_METHODS[row.method]) continue;
      const day = assessmentDay(row);
      if (!day) continue;
      if (!groups.has(day)) groups.set(day, []);
      groups.get(day).push(row);
    }
    return [...groups.keys()].sort().map((day) => {
      const ranked = rankClinicRows(groups.get(day));
      return { date: day, primary: ranked[0], extras: ranked.slice(1) };
    });
  }

  function readMetric(row, spec) {
    if (!row || !spec) return null;
    const summary = asJson(row.summary, {}) || {};
    if (!spec.bag) {
      if (spec.key === 'skinfold_sum_mm') return num(summary.skinfold_sum_mm);
      return num(summary[spec.key]);
    }
    const measurements = asJson(row.measurements, {}) || {};
    const bag = measurements[spec.bag];
    if (!bag || typeof bag !== 'object') return null;
    return num(bag[spec.key]);
  }

  function progressSpecs(columns) {
    const specs = COMPARISON_SPECS.map((spec) => ({ ...spec }));
    const seen = new Set(specs.filter((spec) => spec.bag === 'skinfolds_mm').map((spec) => spec.key));
    const extras = [];
    for (const column of columns) {
      const folds = (asJson(column.primary.measurements, {}) || {}).skinfolds_mm;
      if (!folds || typeof folds !== 'object') continue;
      for (const key of Object.keys(folds).sort()) {
        if (seen.has(key) || num(folds[key]) == null) continue;
        seen.add(key);
        extras.push({
          key,
          label: fieldLabel(key),
          group: 'skinfold',
          kind: 'mm',
          direction: 'down',
          bag: 'skinfolds_mm'
        });
      }
    }
    return specs.concat(extras);
  }

  function formatMetric(kind, value, lang) {
    const number = num(value);
    if (number == null) return '';
    if (kind === 'mass') return weightText(number, lang);
    if (kind === 'length') return lengthText(number, lang);
    if (kind === 'pct') return `${fixedDigits(number, 1)}%`;
    if (kind === 'mm') {
      const digits = Math.abs(number - Math.round(number)) < 0.05 ? 0 : 1;
      return `${fixedDigits(number, digits)} mm`;
    }
    return String(number);
  }

  function displayNumber(kind, value, lang) {
    const number = num(value);
    if (number == null) return null;
    if (kind === 'mass') return scaleWeight(number, lang);
    if (kind === 'length') return lang === 'en' ? number * CM_TO_IN : number;
    return number;
  }

  function signedMetric(kind, delta, lang) {
    const body = formatMetric(kind, Math.abs(delta), lang);
    if (!body) return '';
    if (Math.abs(delta) < (FLAT_DELTA[kind] || 0)) return body;
    return `${delta > 0 ? '+' : '-'}${body}`;
  }

  function deltaTone(spec, current, prior, delta) {
    if (!spec.direction) return '';
    if (METHOD_SENSITIVE[spec.key] && current.method !== prior.method) return '';
    if (Math.abs(delta) < (FLAT_DELTA[spec.kind] || 0)) return 'flat';
    const favorable = spec.direction === 'down' ? delta < 0 : delta > 0;
    return favorable ? 'good' : 'watch';
  }

  function metricCells(columns, spec, lang) {
    const samples = columns.map((column) => ({
      value: readMetric(column.primary, spec),
      method: column.primary.method
    }));
    return samples.map((sample, index) => {
      if (sample.value == null) return { text: '-', deltas: [] };
      const earlier = [];
      for (let i = 0; i < index; i += 1) {
        if (samples[i].value != null) earlier.push({ ...samples[i], index: i });
      }
      const text = formatMetric(spec.kind, sample.value, lang);
      if (!earlier.length) return { text, deltas: [] };
      const previous = earlier[earlier.length - 1];
      const first = earlier[0];
      const make = (kind, prior) => {
        const delta = sample.value - prior.value;
        return {
          kind,
          label: kind === 'prev' ? 'vs previous' : 'vs first',
          text: signedMetric(spec.kind, delta, lang),
          tone: deltaTone(spec, sample, prior, delta)
        };
      };
      const deltas = [make(first.index === previous.index ? 'first' : 'prev', previous)];
      if (first.index !== previous.index) deltas.push(make('first', first));
      return { text, deltas };
    });
  }

  function comparisonGroups(columns, lang) {
    const groups = [];
    for (const spec of progressSpecs(columns)) {
      let group = groups.find((item) => item.id === spec.group);
      if (!group) {
        group = { id: spec.group, label: GROUP_LABELS[spec.group] || fieldLabel(spec.group), rows: [] };
        groups.push(group);
      }
      group.rows.push({
        key: `${spec.group}:${spec.key}`,
        label: spec.label,
        cells: metricCells(columns, spec, lang)
      });
    }
    return groups;
  }

  function dayNoon(day) {
    const at = new Date(`${day}T12:00:00`);
    const time = at.getTime();
    return Number.isNaN(time) ? null : time;
  }

  function chartSeries(id, label, role, kind, rows, valueOf, dash) {
    const points = [];
    for (const row of rows || []) {
      const assessed = assessmentDay(row);
      const measured = String(row?.measured_on || '').slice(0, 10);
      const day = assessed || (/^\d{4}-\d{2}-\d{2}$/.test(measured) ? measured : '');
      if (!day) continue;
      const at = assessed ? dayNoon(day) : pointTime(row);
      const value = valueOf(row);
      if (at == null || value == null) continue;
      points.push({
        at,
        day,
        value,
        date: assessed || '',
        assessmentId: row.id || '',
        timeOfDay: row.time_of_day || ''
      });
    }
    points.sort((a, b) => a.at - b.at || String(a.assessmentId).localeCompare(String(b.assessmentId)));
    return { id, label, role, kind, dash: Boolean(dash), points };
  }

  function summaryValue(row, key) {
    const summary = asJson(row.summary, {}) || {};
    if (key === 'lean') return num(summary.lean_mass_kg) ?? num(summary.lean_body_mass_kg);
    return num(summary[key]);
  }

  function rowsByMethod(rows, method) {
    return (rows || []).filter((row) => row.method === method && assessmentDay(row));
  }

  function assessmentCharts(rows, weighins, columns) {
    const weight = [
      chartSeries('weighin', 'Weigh-ins', 'weighin', 'mass', weighins, (row) => num(row.weight_kg), false)
    ];
    const bodyFat = [];
    const fat = [];
    const lean = [];
    for (const method of METHOD_ORDER) {
      const subset = rowsByMethod(rows, method);
      const name = METHOD_LABELS[method] || fieldLabel(method);
      const weightSeries = chartSeries(`${method}-weight`, name, method, 'mass', subset, (row) => summaryValue(row, 'weight_kg'), false);
      const fatPctSeries = chartSeries(`${method}-fatpct`, name, method, 'pct', subset, (row) => summaryValue(row, 'body_fat_pct'), false);
      const fatSeries = chartSeries(`${method}-fat`, name, method, 'mass', subset, (row) => summaryValue(row, 'fat_mass_kg'), false);
      const leanSeries = chartSeries(`${method}-lean`, name, method, 'mass', subset, (row) => summaryValue(row, 'lean'), false);
      if (weightSeries.points.length) weight.push(weightSeries);
      if (fatPctSeries.points.length) bodyFat.push(fatPctSeries);
      if (fatSeries.points.length) fat.push(fatSeries);
      if (leanSeries.points.length) lean.push(leanSeries);
    }
    const chosen = columns.map((column) => column.primary);
    const skinfoldRows = rowsByMethod(rows, 'skinfold');
    const sites = progressSpecs(columns).filter((spec) => spec.group === 'skinfold').map((spec) => (
      chartSeries(`site-${spec.key}`, spec.label, 'skinfold', 'mm', skinfoldRows, (row) => readMetric(row, spec), false)
    )).filter((series) => series.points.length);
    return {
      weight,
      bodyFat,
      fat,
      lean,
      girth: [
        chartSeries('waist', 'Waist', 'clinic', 'length', chosen, (row) => readMetric(row, { key: 'waist', bag: 'circumferences_cm' }), false),
        chartSeries('hip', 'Hip', 'clinic', 'length', chosen, (row) => readMetric(row, { key: 'hip', bag: 'circumferences_cm' }), false)
      ],
      skinfoldSum: [
        chartSeries('skinfold-sum', 'Skinfold sum', 'skinfold', 'mm', skinfoldRows, (row) => summaryValue(row, 'skinfold_sum_mm'), false)
      ],
      sites
    };
  }

  function columnMeta(column) {
    const row = column.primary;
    return {
      id: row.id,
      date: column.date,
      method: row.method,
      methodLabel: METHOD_LABELS[row.method] || String(row.method || 'Reading'),
      isReference: isReferenceFlag(row.is_reference),
      assessor: row.assessor ? String(row.assessor) : ''
    };
  }

  function assessmentProgress(rows, weighins, lang) {
    const language = lang === 'en' ? 'en' : 'pt';
    const prepared = (rows || []).map((row) => ({
      ...row,
      summary: asJson(row.summary, {}),
      measurements: asJson(row.measurements, {}),
      results: asJson(row.results, [])
    }));
    const columns = clinicColumns(prepared);
    const details = {};
    for (const column of columns) {
      details[column.date] = {
        primary: assessmentView(column.primary, language),
        extras: column.extras.map((row) => assessmentView(row, language))
      };
    }
    return {
      columns: columns.map(columnMeta),
      groups: comparisonGroups(columns, language),
      charts: assessmentCharts(prepared, weighins || [], columns),
      details
    };
  }

  function langPick(source, lang, ptKeys, enKeys) {
    const bag = source && typeof source === 'object' ? source : {};
    const order = lang === 'en' ? enKeys.concat(ptKeys) : ptKeys.concat(enKeys);
    for (const key of order) {
      const value = bag[key];
      if (value == null || value === '') continue;
      if (Array.isArray(value) && value.length === 0) continue;
      return value;
    }
    return undefined;
  }

  function asStrings(value) {
    if (Array.isArray(value)) {
      return value.filter((item) => item != null && String(item) !== '').map((item) => String(item));
    }
    if (typeof value === 'string' && value !== '') return [value];
    return [];
  }

  function asObjectList(value) {
    if (!Array.isArray(value)) return [];
    return value.filter((item) => item && typeof item === 'object');
  }

  function textBlocks(value) {
    if (typeof value === 'string' && value) return [{ label: '', text: value }];
    if (!Array.isArray(value)) return [];
    return value.map((item) => {
      if (typeof item === 'string') return { label: '', text: item };
      if (!item || typeof item !== 'object') return null;
      return {
        label: String(item.label ?? item.title ?? ''),
        text: String(item.text ?? item.body ?? '')
      };
    }).filter((item) => item && (item.label || item.text));
  }

  function timedBlocks(value) {
    return asObjectList(value).map((item) => ({
      when: String(item.when ?? item.time ?? ''),
      what: String(item.what ?? item.text ?? '')
    })).filter((item) => item.when || item.what);
  }

  function aliasTarget(bag, canonical, alts) {
    if (bag[canonical] != null && bag[canonical] !== '') return;
    for (const key of alts) {
      if (bag[key] != null && bag[key] !== '') {
        bag[canonical] = bag[key];
        return;
      }
    }
  }

  function targetsView(raw) {
    const source = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
    const targets = {};
    for (const [key, value] of Object.entries(source)) {
      if (value == null || value === '' || typeof value === 'object') continue;
      if (typeof value === 'number') {
        targets[key] = num(value);
        continue;
      }
      const numeric = num(value);
      if (typeof value === 'string' && numeric != null && /^[-+]?\d/.test(value.trim())) targets[key] = numeric;
      else targets[key] = value;
    }
    aliasTarget(targets, 'kcal_min', ['kcalMin']);
    aliasTarget(targets, 'kcal_max', ['kcalMax']);
    aliasTarget(targets, 'protein_g', ['proteinG']);
    aliasTarget(targets, 'protein_g_min', ['proteinGMin', 'protein_min_g']);
    aliasTarget(targets, 'last_meal_by', ['lastMealBy']);
    aliasTarget(targets, 'dinner_by', ['dinnerBy']);
    return targets;
  }

  function shiftISODate(iso, days) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
    if (!match) return '';
    const parsed = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    parsed.setDate(parsed.getDate() + days);
    return localISODate(parsed);
  }

  function averageMorningKg(rows, endDate) {
    const end = String(endDate || '').slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(end)) return null;
    const start = shiftISODate(end, -6);
    if (!start) return null;
    const values = [];
    for (const row of rows || []) {
      if (row?.time_of_day !== 'morning') continue;
      const day = String(row.measured_on || '').slice(0, 10);
      if (day < start || day > end) continue;
      const kg = num(row.weight_kg);
      if (kg == null) continue;
      values.push(kg);
    }
    if (!values.length) return null;
    const total = values.reduce((sum, value) => sum + value, 0);
    return Math.round((total / values.length) * 100) / 100;
  }

  function isCutPlan(plan) {
    if (!plan) return false;
    return plan.kind === 'cut_plan' || (plan.targets != null && plan.targets.kcal_min != null);
  }

  function tipRepeats(tip, plan) {
    const text = String(tip || '').toLowerCase();
    if (!text) return false;
    if ((plan.dayTypes || []).some((day) => day.meals && day.meals.length > 2 && text.includes(String(day.meals).toLowerCase()))) return true;
    if ((plan.adjustRules || []).some((rule) => rule.length >= 16 && text.includes(rule.toLowerCase().slice(0, 24)))) return true;
    if ((plan.christmas || []).some((entry) => {
      const body = String(entry.text || '');
      if (body.length >= 20 && text.includes(body.toLowerCase().slice(0, 24))) return true;
      const label = String(entry.label || '');
      return label.length >= 8 && text.includes(label.toLowerCase());
    })) return true;
    if ((plan.swaps || []).some((swap) => {
      const from = String(swap.from || '');
      const to = String(swap.to || '');
      return from.length >= 4 && to.length >= 4 && text.includes(from.toLowerCase()) && text.includes(to.toLowerCase());
    })) return true;
    if ((plan.checkins || []).some((check) => {
      if (check.avg7TargetKg == null) return false;
      const raw = String(check.avg7TargetKg);
      const fixed = Number(check.avg7TargetKg).toFixed(1);
      return text.includes(raw) || text.includes(fixed);
    })) return true;
    const groceryHits = ((plan.grocery && plan.grocery.items) || []).filter((item) => {
      const name = String(item.item || '');
      return name.length > 3 && text.includes(name.toLowerCase());
    }).length;
    if (groceryHits >= 3) return true;
    if ((plan.dailyHabits || []).some((habit) => habit && text === String(habit).toLowerCase())) return true;
    return false;
  }

  function visibleTips(plan) {
    const tips = plan && Array.isArray(plan.tips) ? plan.tips : [];
    if (!isCutPlan(plan)) return tips.slice();
    return tips.filter((tip) => !tipRepeats(tip, plan));
  }

  function planView(plan, lang, now) {
    if (!plan) return null;
    const data = asJson(plan.data, {}) || {};
    const meals = Array.isArray(data.meals) ? data.meals.slice() : [];
    meals.sort((a, b) => {
      const am = mealMinutes(a.time);
      const bm = mealMinutes(b.time);
      if (am == null && bm == null) return 0;
      if (am == null) return 1;
      if (bm == null) return -1;
      return am - bm;
    });
    const moment = now instanceof Date ? now : new Date();
    const marker = activeMeal(meals, moment.getHours() * 60 + moment.getMinutes());
    const macros = data.macros && typeof data.macros === 'object' ? data.macros : {};
    const previous = macros.previous && typeof macros.previous === 'object' ? macros.previous : {};
    const hydration = data.hydration && typeof data.hydration === 'object' ? data.hydration : {};
    const language = lang === 'en' ? 'en' : 'pt';
    const dayTypes = asObjectList(langPick(data, language, ['day_types', 'dayTypes'], ['day_types', 'dayTypes'])).map((item) => ({
      code: item.code == null ? '' : String(item.code),
      meals: String(langPick(item, language, ['meals_pt', 'mealsPt'], ['meals_en', 'mealsEn']) || item.meals || ''),
      kcal: num(item.kcal),
      proteinG: num(item.protein_g != null ? item.protein_g : item.proteinG)
    }));
    const calendar = asObjectList(data.calendar).map((item) => ({
      date: String(item.date || '').slice(0, 10),
      dayType: String(item.day_type != null ? item.day_type : (item.dayType != null ? item.dayType : '')),
      note: String(langPick(item, language, ['note_pt', 'notePt'], ['note_en', 'noteEn']) || item.note || '')
    }));
    const today = localISODate(moment);
    const todayCode = (calendar.find((item) => item.date === today) || {}).dayType || '';
    const todayType = dayTypes.find((item) => item.code && item.code === todayCode) || null;
    const grocerySource = data.grocery && typeof data.grocery === 'object' && !Array.isArray(data.grocery) ? data.grocery : {};
    const weekSource = langPick(grocerySource, language, ['weeks_pt', 'weeksPt'], ['weeks_en', 'weeksEn']);
    const weeks = asStrings(weekSource != null ? weekSource : grocerySource.weeks);
    const swapSource = data.swaps_us || data.swapsUs || data.swaps;
    return {
      title: plan.title ? String(plan.title) : '',
      author: data.author ? String(data.author) : '',
      objective: pickLang(data, lang, 'objective_pt', 'objective_en'),
      target: pickLang(data, lang, 'target_pt', 'target_en'),
      frequency: pickLang(data, lang, 'frequency_pt', 'frequency_en'),
      hydration: { min: num(hydration.liters_min), max: num(hydration.liters_max) },
      macros: {
        protein: num(macros.protein_pct),
        fat: num(macros.fat_pct),
        previousProtein: num(previous.protein_pct),
        previousFat: num(previous.fat_pct)
      },
      meals: meals.map((meal, index) => ({
        key: `${meal.time || ''}|${meal.name_pt || ''}|${meal.name_en || ''}|${index}`,
        time: meal.time ? String(meal.time) : '',
        name: pickLang(meal, lang, 'name_pt', 'name_en'),
        phase: index === marker.index ? marker.phase : '',
        options: (Array.isArray(meal.options) ? meal.options : []).map((option) => {
          const notes = lang === 'en' ? option?.notes_en : option?.notes_pt;
          return {
            label: pickLang(option, lang, 'label_pt', 'label_en'),
            items: (Array.isArray(option?.items) ? option.items : []).map((item) => ({
              amount: item?.amount == null ? '' : String(item.amount),
              food: pickLang(item, lang, 'food_pt', 'food_en'),
              group: item?.group_pt ? String(item.group_pt) : ''
            })),
            notes: Array.isArray(notes) ? notes.filter((note) => note != null && String(note) !== '').map(String) : []
          };
        })
      })),
      supplements: (Array.isArray(data.supplements) ? data.supplements : []).map((item) => ({
        name: pickLang(item, lang, 'name_pt', 'name_en'),
        dose: item?.dose == null ? '' : String(item.dose),
        timing: item?.timing == null ? '' : String(item.timing),
        note: pickLang(item, lang, 'note_pt', 'note_en')
      })),
      tips: (Array.isArray(data.tips) ? data.tips : []).map((tip) => pickLang(tip, lang, 'pt', 'en')).filter(Boolean),
      kind: data.kind == null ? '' : String(data.kind),
      startsOn: String(data.starts_on || data.startsOn || '').slice(0, 10),
      endsOn: String(data.ends_on || data.endsOn || '').slice(0, 10),
      targets: targetsView(data.targets),
      checkins: asObjectList(data.checkins).map((item) => ({
        date: String(item.date || '').slice(0, 10),
        avg7TargetKg: num(item.avg7_target_kg != null ? item.avg7_target_kg : (item.avg7TargetKg != null ? item.avg7TargetKg : item.avg_7_target_kg)),
        measureWaist: isReferenceFlag(item.measure_waist) || isReferenceFlag(item.measureWaist)
      })),
      adjustRules: asStrings(langPick(data, language, ['adjust_rules_pt', 'adjustRules_pt', 'adjustRulesPt'], ['adjust_rules_en', 'adjustRules_en', 'adjustRulesEn'])),
      dayTypes,
      calendar,
      todayType,
      christmas: textBlocks(langPick(data, language, ['christmas_pt', 'christmasPt'], ['christmas_en', 'christmasEn'])),
      sampleDay: timedBlocks(langPick(data, language, ['sample_day_pt', 'sampleDay_pt', 'sampleDayPt'], ['sample_day_en', 'sampleDay_en', 'sampleDayEn'])),
      dailyHabits: asStrings(langPick(data, language, ['daily_habits_pt', 'dailyHabits_pt', 'dailyHabitsPt'], ['daily_habits_en', 'dailyHabits_en', 'dailyHabitsEn'])),
      grocery: {
        weeks,
        items: asObjectList(grocerySource.items).map((item) => ({
          item: String(langPick(item, language, ['item_pt', 'itemPt'], ['item_en', 'itemEn']) || ''),
          week1: String(langPick(item, language, ['week1_pt', 'week1Pt'], ['week1_en', 'week1En']) || ''),
          week2: String(langPick(item, language, ['week2_pt', 'week2Pt'], ['week2_en', 'week2En']) || '')
        }))
      },
      swaps: asObjectList(swapSource).map((item) => ({
        from: String(langPick(item, language, ['from_pt', 'fromPt'], ['from_en', 'fromEn']) || ''),
        to: String(langPick(item, language, ['to_pt', 'toPt'], ['to_en', 'toEn']) || '')
      }))
    };
  }

  function prepareRows(bundle) {
    const weighins = sortWeighins(bundle.weighins?.rows).map((row) => ({ ...row, weight_kg: num(row.weight_kg) }));
    const assessments = (bundle.assessments?.rows || []).map((row) => ({
      ...row,
      summary: asJson(row.summary, {}),
      measurements: asJson(row.measurements, {}),
      results: asJson(row.results, [])
    }));
    const plans = (bundle.plans?.rows || []).map((row) => ({ ...row, data: asJson(row.data, {}) }));
    return { weighins, assessments, plans };
  }

  function buildViewModel(bundle, lang, now) {
    const language = lang === 'en' ? 'en' : 'pt';
    const moment = now instanceof Date ? now : new Date();
    const prepared = prepareRows(bundle || {});
    const referenceRow = referenceAssessment(prepared.assessments);
    const planRow = activePlan(prepared.plans);
    const goal = goalWeight(referenceRow, planRow);
    const progress = progressStats(prepared.weighins, goal.kg);
    return {
      lang: language,
      weighins: {
        state: bundle?.weighins?.state || 'ok',
        rows: prepared.weighins,
        latest: progress.current,
        first: progress.first,
        progress,
        goal,
        points: chartPoints(prepared.weighins)
      },
      assessmentsState: bundle?.assessments?.state || 'ok',
      reference: assessmentView(referenceRow, language),
      others: otherAssessments(prepared.assessments, referenceRow).map((row) => assessmentView(row, language)),
      planState: bundle?.plans?.state || 'ok',
      plan: planView(planRow, language, moment),
      countdown: countdown(planRow?.data?.next_assessment, moment),
      progress: assessmentProgress(prepared.assessments, prepared.weighins, language)
    };
  }

  const KG_TO_LB = 2.2046226218;
  const LB_TO_KG = 0.45359237;
  const CM_TO_IN = 1 / 2.54;
  const G_TO_OZ = 1 / 28.349523125;
  const ML_PER_FL_OZ = 29.5735295625;
  const ML_PER_CUP = 236.5882365;
  const ML_PER_QT = 946.352946;

  function fixedDigits(value, digits) {
    const factor = 10 ** digits;
    const rounded = Math.round((value + Number.EPSILON) * factor) / factor;
    return rounded.toFixed(digits);
  }

  function trimDigits(value, digits) {
    return fixedDigits(value, digits).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');
  }

  function scaleWeight(kg, lang) {
    const number = num(kg);
    if (number == null) return null;
    return lang === 'en' ? number * KG_TO_LB : number;
  }

  function weightText(kg, lang) {
    const number = scaleWeight(kg, lang);
    if (number == null) return '';
    return lang === 'en' ? `${fixedDigits(number, 1)} lb` : `${fixedDigits(number, 1)} kg`;
  }

  function lengthText(cm, lang) {
    const number = num(cm);
    if (number == null) return '';
    if (lang !== 'en') return `${fixedDigits(number, 1)} cm`;
    return `${fixedDigits(number * CM_TO_IN, 1)} in`;
  }

  function heightText(meters) {
    const raw = num(meters);
    if (raw == null) return '';
    const number = raw > 3 ? raw / 100 : raw;
    let total = number * 100 * CM_TO_IN;
    let feet = Math.floor(total / 12);
    let inches = Math.round(total - feet * 12);
    if (inches === 12) {
      feet += 1;
      inches = 0;
    }
    return `${feet} ft ${inches} in`;
  }

  function ounceText(grams) {
    const number = num(grams);
    if (number == null) return '';
    let ounces = Math.round(number * G_TO_OZ * 2) / 2;
    if (number > 0 && ounces === 0) ounces = 0.5;
    return `${trimDigits(ounces, 1)} oz`;
  }

  function fluidOunceText(ml) {
    const number = num(ml);
    if (number == null) return '';
    return `${trimDigits(number / ML_PER_FL_OZ, 1)} fl oz`;
  }

  function volumeFromLiters(liters, preference) {
    const ml = num(liters) * 1000;
    const cups = ml / ML_PER_CUP;
    const quarts = ml / ML_PER_QT;
    if (preference === 'cups' || quarts < 1) {
      if (cups < 1) return { value: trimDigits(ml / ML_PER_FL_OZ, 1), unit: 'fl oz' };
      return { value: trimDigits(cups, 1), unit: cups === 1 ? 'cup' : 'cups' };
    }
    return { value: trimDigits(quarts, 1), unit: 'qt' };
  }

  function joinMeasure(part) {
    return `${part.value} ${part.unit}`;
  }

  function hydrationText(min, max, lang) {
    const low = num(min);
    const high = num(max);
    if (lang !== 'en') {
      const one = (value) => fixedDigits(value, value % 1 ? 1 : 0).replace(/\.0$/, '');
      if (low != null && high != null) return `${one(low)}–${one(high)} L`;
      const only = low != null ? low : high;
      if (only == null) return '';
      return `${fixedDigits(only, 1)} L`;
    }
    const render = (liters) => volumeFromLiters(liters, 'cups');
    if (low != null && high != null) {
      const a = render(low);
      const b = render(high);
      if (a.unit === b.unit) return `${a.value} to ${b.value} ${a.unit}`;
      return `${joinMeasure(a)} to ${joinMeasure(b)}`;
    }
    const only = low != null ? low : high;
    if (only == null) return '';
    return joinMeasure(render(only));
  }

  function parseMeasure(value) {
    return num(String(value).replace(',', '.'));
  }

  function gramsAreProtein(source, start, end) {
    const after = source.slice(end, end + 32);
    if (/^\s*(?:of\s+|de\s+)?prote[ií]na?\b/i.test(after)) return true;
    const before = source.slice(Math.max(0, start - 80), start);
    return /prote[ií]na?/i.test(before);
  }

  function isHeightPhrase(source, start, end) {
    const around = `${source.slice(Math.max(0, start - 24), start)} ${source.slice(end, end + 24)}`;
    return /\b(height|tall|altura|estatura)\b/i.test(around);
  }

  function convertToken(number, unit, source, start, end, preference) {
    const kind = unit.toLowerCase();
    if (kind === 'mm') return null;
    if (kind === 'kg') return { value: fixedDigits(number * KG_TO_LB, 1), unit: 'lb' };
    if (kind === 'g') {
      if (gramsAreProtein(source, start, end)) return null;
      const label = ounceText(number);
      return { value: label.replace(/ oz$/, ''), unit: 'oz' };
    }
    if (kind === 'cm') {
      if (isHeightPhrase(source, start, end)) return { value: heightText(number / 100), unit: '' };
      return { value: fixedDigits(number * CM_TO_IN, 1), unit: 'in' };
    }
    if (kind === 'ml') return { value: trimDigits(number / ML_PER_FL_OZ, 1), unit: 'fl oz' };
    if (kind === 'l') return volumeFromLiters(number, preference || 'natural');
    if (kind === 'm') {
      const height = (number >= 1.4 && number <= 2.15) || isHeightPhrase(source, start, end);
      if (!height) return null;
      return { value: heightText(number), unit: '' };
    }
    return null;
  }

  function formatUnits(value, lang) {
    const source = value == null ? '' : String(value);
    if (lang !== 'en' || source === '') return source;
    const pattern = /(?<![\p{L}\d])(\d+(?:[.,]\d+)?)(?:\s*(?:-|–|—|\bto\b)\s*(\d+(?:[.,]\d+)?))?\s*(kg|cm|mm|ml|g|l|m)(?![\p{L}\d])/giu;
    return source.replace(pattern, (full, rawA, rawB, unit, offset) => {
      const start = offset;
      const end = offset + full.length;
      const first = parseMeasure(rawA);
      const kind = unit.toLowerCase();
      if (kind === 'mm') return full;
      if (rawB && kind === 'm') return full;
      const a = convertToken(first, unit, source, start, end, 'natural');
      if (!a) return full;
      if (!rawB) return a.unit ? joinMeasure(a) : a.value;
      const second = parseMeasure(rawB);
      const b = convertToken(second, unit, source, start, end, 'natural');
      if (!b) return a.unit ? joinMeasure(a) : a.value;
      if (!a.unit && !b.unit) return `${a.value} to ${b.value}`;
      if (a.unit === b.unit) return `${a.value} to ${b.value} ${a.unit}`;
      return `${joinMeasure(a)} to ${joinMeasure(b)}`;
    });
  }

  function formatQuantity(value, unit, lang, hint) {
    if (value == null || value === '') return '';
    const suffix = unit ? ` ${unit}` : '';
    if (lang !== 'en') return `${value}${suffix}`;
    const hintText = hint ? `${hint} ` : '';
    return formatUnits(`${hintText}${value}${suffix}`, 'en').replace(hint ? new RegExp(`^${String(hint).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} `) : /$^/, '');
  }

  function weighInPayload(input) {
    const unit = input?.unit === 'lb' ? 'lb' : 'kg';
    const entered = num(input?.weightKg);
    const timeOfDay = ['morning', 'evening', 'other'].includes(input?.timeOfDay) ? input.timeOfDay : 'morning';
    const measuredOn = String(input?.measuredOn || '');
    const errors = [];
    if (!/^\d{4}-\d{2}-\d{2}$/.test(measuredOn)) errors.push('date');
    let weight = null;
    if (entered == null) errors.push('weight');
    else {
      weight = unit === 'lb' ? Math.round(entered * LB_TO_KG * 100) / 100 : Math.round(entered * 100) / 100;
      if (weight < 30 || weight > 250) errors.push('range');
    }
    return {
      errors,
      payload: errors.length ? null : { measured_on: measuredOn, weight_kg: weight, time_of_day: timeOfDay }
    };
  }

  function localISODate(date) {
    const moment = date instanceof Date ? date : new Date();
    const month = String(moment.getMonth() + 1).padStart(2, '0');
    const day = String(moment.getDate()).padStart(2, '0');
    return `${moment.getFullYear()}-${month}-${day}`;
  }

  return {
    METHOD_LABELS,
    num,
    asJson,
    isMissingRelation,
    viewState,
    pickLang,
    weightFromText,
    sortWeighins,
    chartPoints,
    goalWeight,
    progressStats,
    referenceAssessment,
    otherAssessments,
    activePlan,
    mealMinutes,
    activeMeal,
    countdown,
    statusTone,
    assessmentProgress,
    formatMetric,
    displayNumber,
    buildViewModel,
    weighInPayload,
    localISODate,
    averageMorningKg,
    isCutPlan,
    visibleTips,
    scaleWeight,
    weightText,
    lengthText,
    heightText,
    hydrationText,
    formatUnits,
    formatQuantity
  };
});
