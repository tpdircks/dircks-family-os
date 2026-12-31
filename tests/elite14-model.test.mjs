import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const content = require('../elite14/content.js');
const model = require('../elite14/model.js');
const root = fileURLToPath(new URL('..', import.meta.url));

function memoryStorage(seed) {
  const data = { ...(seed || {}) };
  return {
    getItem(key) { return Object.prototype.hasOwnProperty.call(data, key) ? data[key] : null; },
    setItem(key, value) { data[key] = String(value); },
    removeItem(key) { delete data[key]; }
  };
}

test('packet lists all 14 daily missions with PDF titles and readings', () => {
  assert.equal(content.DAYS.length, 14);
  assert.deepEqual(content.DAYS.map((row) => row.title), [
    'Name the Gap',
    'Know Your Brain',
    'Map Your Cycle & Triggers',
    'Spot the Trigger Web',
    'Make Your First Trade',
    'Lock In the Rules',
    'Measure Becoming, Not Days',
    'Own Your Morning',
    'Train Your Body',
    'Break the Silence',
    'Get It Out of Your Head',
    'Plan for the Fall',
    'Cast Your Votes',
    'Live Your Miracle'
  ]);
  assert.equal(content.DAYS[0].read, 'Introduction: The Gap (pp. 1-6)');
  assert.equal(content.DAYS[2].checkpoint, 1);
  assert.equal(content.DAYS[6].checkpoint, 2);
  assert.equal(content.DAYS[13].checkpoint, 3);
  assert.equal(content.DAYS[13].read, 'Ch 19: You Are the Miracle (pp. 183-190) | Optional: Ch 18 & 20');
  assert.match(content.DAYS[0].action, /Who I Want to Be at 25/);
  assert.match(content.DAYS[11].action, /Wallet Urge Card/);
  assert.equal(content.CHECKPOINTS_COPY.items.length, 3);
  assert.equal(content.STUMBLE.steps.length, 4);
  assert.equal(content.SUNDAY.questions.length, 3);
  assert.equal(content.DAY14_REFLECTION.questions.length, 4);
  assert.match(content.TROY_NOTE.paragraphs[0], /^Isaiah, I am proud of you/);
  assert.equal(content.COVER.site, 'eltmindset.com');
  assert.equal(content.TRADES.length, 8);
});

test('current day follows the start date and stays inside 1 to 14', () => {
  assert.equal(model.currentDayNumber('2026-12-31', new Date(2026, 11, 31)), 1);
  assert.equal(model.currentDayNumber('2026-12-31', new Date(2027, 0, 2)), 3);
  assert.equal(model.currentDayNumber('2026-12-31', new Date(2027, 0, 20)), 14);
  assert.equal(model.currentDayNumber('2027-01-05', new Date(2027, 0, 1)), 1);
});

test('a stumble never clears earned checkpoints or day checks', () => {
  let state = model.emptyState();
  state.onboarded = true;
  state.startDate = '2026-12-31';
  state = model.setDayField(state, 3, 'morning14', true);
  state = model.earnCheckpoint(state, 3);
  state = model.setCheckpointReward(state, 3, 'Pizza with Dad');
  state = model.recordStumble(state, { trigger: 'late night phone', toldSomeone: true, tradeMade: true });
  assert.equal(state.checkpointsEarned[3], true);
  assert.equal(state.checkpointRewards[3], 'Pizza with Dad');
  assert.equal(state.days[3].morning14, true);
  assert.equal(state.stumbles.length, 1);
});

test('local storage round trip keeps onboarding and tracker fields', () => {
  const storage = memoryStorage();
  let state = model.emptyState();
  state = model.completeOnboarding(state, {
    firstName: 'Isaiah',
    why: 'A young man who keeps his word.',
    startDate: '2026-12-31',
    favoriteTradeIds: ['walk', 'pushups'],
    triggers: [
      { trigger: 'phone in bed', timeOfDay: '10 PM', feeling: 'tired' },
      { trigger: '', timeOfDay: '', feeling: '' },
      { trigger: '', timeOfDay: '', feeling: '' }
    ],
    dangerHours: 'late night'
  });
  state = model.setDayField(state, 1, 'read', true);
  state = model.setDayField(state, 1, 'reflection', 'Told the truth.');
  model.save(storage, state);
  const loaded = model.load(storage);
  assert.equal(loaded.firstName, 'Isaiah');
  assert.equal(loaded.days[1].read, true);
  assert.equal(loaded.days[1].reflection, 'Told the truth.');
  model.reset(storage);
  assert.equal(model.load(storage).onboarded, false);
});

test('PIN hash accepts only the same 4 digits', async () => {
  assert.equal(model.validPin('1234'), true);
  assert.equal(model.validPin('12'), false);
  const salt = 'abc123';
  const hash = await model.hashPin('2468', salt);
  assert.equal(await model.hashPin('2468', salt), hash);
  assert.notEqual(await model.hashPin('2469', salt), hash);
});

test('packet and app copy avoid em dashes and en dashes', () => {
  const strings = model.collectStrings(content, []);
  strings.forEach((text) => {
    assert.equal(model.hasForbiddenDash(text), false, text);
  });
  const files = [
    'elite14/index.html',
    'elite14/app.js',
    'elite14/content.js',
    'elite14/model.js',
    'elite14/styles.css',
    'elite14/manifest.webmanifest'
  ];
  files.forEach((file) => {
    const text = readFileSync(join(root, file), 'utf8');
    assert.equal(model.hasForbiddenDash(text), false, file);
  });
});

test('elite14 folder stays self contained and does not mention supabase', () => {
  const names = readdirSync(join(root, 'elite14'));
  assert.ok(names.includes('index.html'));
  assert.ok(names.includes('sw.js'));
  assert.ok(names.includes('manifest.webmanifest'));
  const blob = ['index.html', 'app.js', 'sw.js', 'model.js', 'content.js']
    .map((file) => readFileSync(join(root, 'elite14', file), 'utf8'))
    .join('\n');
  assert.equal(/supabase/i.test(blob), false);
  assert.equal(/cdn\.jsdelivr|fonts\.googleapis|fonts\.gstatic/i.test(blob), false);
  const sw = readFileSync(join(root, 'elite14/sw.js'), 'utf8');
  assert.match(sw, /elite14-app-\$\{VERSION\}/);
  assert.match(sw, /20261231e/);
});
