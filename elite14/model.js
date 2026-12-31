/* Local-only state for the Elite 14 challenge. No network, no Life OS data. */
(function (root, factory) {
  const content = (typeof module === 'object' && module.exports)
    ? require('./content.js')
    : root.Elite14Content;
  const api = factory(content);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Elite14Model = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (content) {
  'use strict';

  const STORAGE_KEY = 'elite14-v1';
  const CHECKPOINT_DAYS = [3, 7, 14];
  const DAY_MS = 24 * 60 * 60 * 1000;

  function emptyDay() {
    return {
      morning14: false,
      tradeMade: false,
      read: false,
      phoneOut: false,
      reflection: ''
    };
  }

  function emptyTrigger() {
    return { trigger: '', timeOfDay: '', feeling: '' };
  }

  function emptySunday() {
    return { wins: '', hard: '', next: '' };
  }

  function emptyState() {
    const days = {};
    for (let i = 1; i <= 14; i += 1) days[i] = emptyDay();
    return {
      version: 1,
      onboarded: false,
      firstName: '',
      why: '',
      triggers: [emptyTrigger(), emptyTrigger(), emptyTrigger()],
      dangerHours: '',
      favoriteTradeIds: [],
      customTrade: '',
      startDate: '',
      pinEnabled: false,
      pinSalt: '',
      pinHash: '',
      days,
      checkpointRewards: { 3: '', 7: '', 14: '' },
      checkpointsEarned: { 3: false, 7: false, 14: false },
      sunday: { week1: emptySunday(), week2: emptySunday() },
      day14Reflection: ['', '', '', ''],
      urgeLogs: [],
      stumbles: [],
      stumblePerson: '',
      stumbleMove: '',
      urgeTimer: null
    };
  }

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function isoDate(date) {
    const d = date instanceof Date ? date : new Date(date);
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  }

  function parseIsoDate(value) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || ''));
    if (!match) return null;
    const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    if (Number.isNaN(date.getTime())) return null;
    return date;
  }

  function startOfLocalDay(date) {
    const d = date instanceof Date ? date : new Date(date);
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  }

  function currentDayNumber(startDate, today) {
    const start = parseIsoDate(startDate);
    if (!start) return 1;
    const now = startOfLocalDay(today || new Date());
    const diff = Math.round((now.getTime() - start.getTime()) / DAY_MS);
    if (diff < 0) return 1;
    return Math.min(14, diff + 1);
  }

  function clampDay(n) {
    const day = Number(n);
    if (!Number.isFinite(day)) return 1;
    return Math.min(14, Math.max(1, Math.round(day)));
  }

  function normalize(raw) {
    const base = emptyState();
    if (!raw || typeof raw !== 'object') return base;
    const next = clone(base);
    next.onboarded = Boolean(raw.onboarded);
    next.firstName = String(raw.firstName || '').trim();
    next.why = String(raw.why || '').trim();
    next.dangerHours = String(raw.dangerHours || '').trim();
    next.customTrade = String(raw.customTrade || '').trim();
    next.startDate = parseIsoDate(raw.startDate) ? raw.startDate : '';
    next.pinEnabled = Boolean(raw.pinEnabled && raw.pinHash && raw.pinSalt);
    next.pinSalt = String(raw.pinSalt || '');
    next.pinHash = String(raw.pinHash || '');
    next.stumblePerson = String(raw.stumblePerson || '');
    next.stumbleMove = String(raw.stumbleMove || '');
    const triggers = Array.isArray(raw.triggers) ? raw.triggers : [];
    next.triggers = [0, 1, 2].map((i) => ({
      trigger: String(triggers[i]?.trigger || '').trim(),
      timeOfDay: String(triggers[i]?.timeOfDay || '').trim(),
      feeling: String(triggers[i]?.feeling || '').trim()
    }));
    const allowed = new Set(content.TRADES.map((row) => row.id));
    next.favoriteTradeIds = (Array.isArray(raw.favoriteTradeIds) ? raw.favoriteTradeIds : [])
      .map((id) => String(id))
      .filter((id, index, list) => allowed.has(id) && list.indexOf(id) === index);
    for (let i = 1; i <= 14; i += 1) {
      const src = raw.days?.[i] || raw.days?.[String(i)] || {};
      next.days[i] = {
        morning14: Boolean(src.morning14),
        tradeMade: Boolean(src.tradeMade),
        read: Boolean(src.read),
        phoneOut: Boolean(src.phoneOut),
        reflection: String(src.reflection || '')
      };
    }
    CHECKPOINT_DAYS.forEach((day) => {
      next.checkpointRewards[day] = String(raw.checkpointRewards?.[day] || raw.checkpointRewards?.[String(day)] || '');
      next.checkpointsEarned[day] = Boolean(raw.checkpointsEarned?.[day] || raw.checkpointsEarned?.[String(day)]);
    });
    ['week1', 'week2'].forEach((week) => {
      const src = raw.sunday?.[week] || {};
      next.sunday[week] = {
        wins: String(src.wins || ''),
        hard: String(src.hard || ''),
        next: String(src.next || '')
      };
    });
    const reflection = Array.isArray(raw.day14Reflection) ? raw.day14Reflection : [];
    next.day14Reflection = [0, 1, 2, 3].map((i) => String(reflection[i] || ''));
    next.urgeLogs = Array.isArray(raw.urgeLogs) ? raw.urgeLogs.slice(-80).map((row) => ({
      at: String(row.at || ''),
      madeTrade: Boolean(row.madeTrade),
      tradeId: String(row.tradeId || ''),
      tradeName: String(row.tradeName || '')
    })) : [];
    next.stumbles = Array.isArray(raw.stumbles) ? raw.stumbles.slice(-40).map((row) => ({
      at: String(row.at || ''),
      trigger: String(row.trigger || ''),
      toldSomeone: Boolean(row.toldSomeone),
      tradeMade: Boolean(row.tradeMade)
    })) : [];
    if (raw.urgeTimer && typeof raw.urgeTimer === 'object' && raw.urgeTimer.deadline) {
      next.urgeTimer = {
        startedAt: Number(raw.urgeTimer.startedAt) || 0,
        deadline: Number(raw.urgeTimer.deadline) || 0,
        durationMs: Number(raw.urgeTimer.durationMs) || 14 * 60 * 1000,
        chimed: Boolean(raw.urgeTimer.chimed),
        tradeId: String(raw.urgeTimer.tradeId || '')
      };
    }
    return next;
  }

  function load(storage) {
    try {
      const raw = storage.getItem(STORAGE_KEY);
      if (!raw) return emptyState();
      return normalize(JSON.parse(raw));
    } catch (error) {
      return emptyState();
    }
  }

  function save(storage, state) {
    const clean = normalize(state);
    storage.setItem(STORAGE_KEY, JSON.stringify(clean));
    return clean;
  }

  function reset(storage) {
    storage.removeItem(STORAGE_KEY);
    return emptyState();
  }

  function setDayField(state, day, field, value) {
    const next = normalize(state);
    const n = clampDay(day);
    if (!next.days[n]) next.days[n] = emptyDay();
    if (field === 'reflection') next.days[n].reflection = String(value || '');
    else if (['morning14', 'tradeMade', 'read', 'phoneOut'].includes(field)) next.days[n][field] = Boolean(value);
    return next;
  }

  function dayCompleteCount(dayState) {
    return ['morning14', 'tradeMade', 'read', 'phoneOut'].filter((key) => dayState?.[key]).length;
  }

  function earnCheckpoint(state, day) {
    const next = normalize(state);
    const n = Number(day);
    if (!CHECKPOINT_DAYS.includes(n)) return next;
    next.checkpointsEarned[n] = true;
    return next;
  }

  function setCheckpointReward(state, day, reward) {
    const next = normalize(state);
    const n = Number(day);
    if (!CHECKPOINT_DAYS.includes(n)) return next;
    next.checkpointRewards[n] = String(reward || '');
    return next;
  }

  function recordStumble(state, entry) {
    const next = normalize(state);
    next.stumbles.push({
      at: String(entry?.at || new Date().toISOString()),
      trigger: String(entry?.trigger || ''),
      toldSomeone: Boolean(entry?.toldSomeone),
      tradeMade: Boolean(entry?.tradeMade)
    });
    return next;
  }

  function recordUrge(state, entry) {
    const next = normalize(state);
    next.urgeLogs.push({
      at: String(entry?.at || new Date().toISOString()),
      madeTrade: Boolean(entry?.madeTrade),
      tradeId: String(entry?.tradeId || ''),
      tradeName: String(entry?.tradeName || '')
    });
    next.urgeTimer = null;
    return next;
  }

  function favoriteTrades(state) {
    const next = normalize(state);
    const picked = next.favoriteTradeIds
      .map((id) => content.tradeById(id))
      .filter(Boolean)
      .map((row) => {
        if (row.id === 'own' && next.customTrade) {
          return { id: 'own', name: next.customTrade, detail: row.detail };
        }
        return row;
      });
    return picked.length ? picked : content.TRADES.filter((row) => row.id !== 'own');
  }

  function onboardingReady(draft) {
    const firstName = String(draft?.firstName || '').trim();
    const why = String(draft?.why || '').trim();
    const startDate = parseIsoDate(draft?.startDate);
    const trades = Array.isArray(draft?.favoriteTradeIds) ? draft.favoriteTradeIds : [];
    const triggers = Array.isArray(draft?.triggers) ? draft.triggers : [];
    const filledTriggers = triggers.filter((row) => String(row?.trigger || '').trim()).length;
    return Boolean(firstName && why && startDate && trades.length && filledTriggers >= 1);
  }

  function completeOnboarding(state, draft) {
    const next = normalize({ ...state, ...draft, onboarded: true });
    next.onboarded = true;
    return next;
  }

  function randomSalt() {
    const bytes = new Uint8Array(16);
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) crypto.getRandomValues(bytes);
    else for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  }

  async function hashPin(pin, salt) {
    const text = `${salt}:${String(pin || '')}`;
    if (typeof crypto !== 'undefined' && crypto.subtle && typeof TextEncoder !== 'undefined') {
      const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
      return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
    }
    let hash = 2166136261;
    for (let i = 0; i < text.length; i += 1) {
      hash ^= text.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return (hash >>> 0).toString(16);
  }

  function validPin(pin) {
    return /^\d{4}$/.test(String(pin || ''));
  }

  function remainingMs(timer, now) {
    if (!timer || !timer.deadline) return 0;
    return Math.max(0, Number(timer.deadline) - (now || Date.now()));
  }

  function formatClock(ms) {
    const total = Math.max(0, Math.ceil(ms / 1000));
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  }

  function hasForbiddenDash(text) {
    return /[\u2013\u2014]/.test(String(text || ''));
  }

  function collectStrings(value, out) {
    if (typeof value === 'string') out.push(value);
    else if (Array.isArray(value)) value.forEach((item) => collectStrings(item, out));
    else if (value && typeof value === 'object') Object.values(value).forEach((item) => collectStrings(item, out));
    return out;
  }

  return {
    STORAGE_KEY,
    CHECKPOINT_DAYS,
    emptyState,
    emptyDay,
    isoDate,
    parseIsoDate,
    currentDayNumber,
    clampDay,
    normalize,
    load,
    save,
    reset,
    setDayField,
    dayCompleteCount,
    earnCheckpoint,
    setCheckpointReward,
    recordStumble,
    recordUrge,
    favoriteTrades,
    onboardingReady,
    completeOnboarding,
    randomSalt,
    hashPin,
    validPin,
    remainingMs,
    formatClock,
    hasForbiddenDash,
    collectStrings
  };
});
