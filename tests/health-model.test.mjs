import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const model = createRequire(import.meta.url)('../health-model.js');

/* Clearly fake demo values. Nothing here is a real weigh-in, measurement, or plan. */
const NOW = new Date(2026, 10, 22, 10, 30, 0);

function fakeBundle() {
  return {
    weighins: {
      state: 'ok',
      rows: [
        { id: 'w1', measured_on: '2026-10-01', time_of_day: 'morning', weight_kg: '100.0', created_at: '2026-10-01T08:00:00Z' },
        { id: 'w2', measured_on: '2026-10-01', time_of_day: 'evening', weight_kg: 101.2, created_at: '2026-10-01T20:00:00Z' },
        { id: 'w3', measured_on: '2026-11-20', time_of_day: 'morning', weight_kg: 95, created_at: '2026-11-20T08:00:00Z' }
      ]
    },
    assessments: {
      state: 'ok',
      rows: [
        {
          id: 'a-estimate',
          assessed_on: '2026-11-01',
          method: 'bioimpedance',
          is_reference: false,
          summary: { body_fat_pct: 26, weight_kg: 96 },
          measurements: {},
          results: [{ label_pt: 'Gordura demo', value: 26, unit: '%' }]
        },
        {
          id: 'a-ref',
          assessed_on: '2026-09-01',
          method: 'skinfold',
          assessor: 'Demo Author',
          is_reference: true,
          summary: { weight_kg: 100, body_fat_pct: 24, fat_mass_kg: 24, lean_mass_kg: 76, bmi: 27, waist_hip_ratio: 0.86, ideal_weight_kg: 90 },
          measurements: {
            circumferences_cm: { waist: 90, hip: 100 },
            skinfolds_mm: { biceps: 10, abdominal: 20 }
          },
          results: [
            { label_pt: 'Percentual demo', label_en: 'Demo body fat', value: 24, unit: '%', recommendation: 'Demo recommendation only.', status_pt: 'Adequado', status_en: 'Within range' },
            { label_pt: 'Sem detalhe', label_en: 'No detail', value: 1, unit: 'score' }
          ]
        },
        {
          id: 'a-scale',
          assessed_on: '2026-11-18',
          method: 'smart_scale',
          is_reference: false,
          summary: '{"weight_kg":96}',
          results: []
        }
      ]
    },
    plans: {
      state: 'ok',
      rows: [
        {
          id: 'p1',
          plan_date: '2026-11-01',
          title: 'Demo plan',
          goal: 'Sample goal',
          is_active: true,
          data: {
            author: 'Demo Author',
            objective_pt: 'Objetivo demo, sem correção.',
            objective_en: 'Demo objective.',
            target_pt: 'Chegar a 80 kg',
            target_en: 'Reach 80 kg',
            frequency_pt: 'Todos os dias',
            frequency_en: 'Every day',
            macros: { protein_pct: 30, fat_pct: 25, previous: { protein_pct: 20, fat_pct: 35 } },
            hydration: { liters_min: 2.5, liters_max: 3.5 },
            supplements: [{ name_pt: 'Vitamina demo', name_en: 'Demo vitamin', dose: '1 capsule', timing: 'Morning', note_pt: 'Nota demo.', note_en: 'Demo note.' }],
            next_assessment: '2026-12-06T09:00:00',
            tips: [{ pt: 'Beba agua.', en: 'Drink water.' }],
            meals: [
              { time: '12:30', name_pt: 'Almoco demo', name_en: 'Demo lunch', options: [{ label_pt: 'Principal', label_en: 'Main', items: [{ food_pt: 'Arroz demo', food_en: 'Demo rice', amount: '100 g' }], notes_pt: [], notes_en: [] }] },
              {
                time: '07:00',
                name_pt: 'Cafe demo',
                name_en: 'Demo breakfast',
                options: [
                  {
                    label_pt: 'Principal',
                    label_en: 'Main',
                    items: [{ food_pt: 'Iogutrte natural', food_en: 'Demo yogurt', amount: 'Copo médio: 200 ml', group_pt: 'Laticinio' }],
                    notes_pt: [],
                    notes_en: ['This English note must not replace an empty Portuguese list.']
                  },
                  {
                    label_pt: 'Substituiçao',
                    label_en: 'Swap',
                    items: [{ food_pt: 'Fruta demo', food_en: 'Demo fruit', amount: 'à vontade' }],
                    notes_pt: ['Nao adocicar.'],
                    notes_en: ['Do not sweeten.']
                  }
                ]
              }
            ]
          }
        }
      ]
    }
  };
}

test('sorts morning before evening on the same day and keeps kilograms numeric', () => {
  const ordered = model.sortWeighins(fakeBundle().weighins.rows);
  assert.deepEqual(ordered.map((row) => row.id), ['w1', 'w2', 'w3']);
  const points = model.chartPoints(ordered);
  assert.equal(points[1].timeOfDay, 'evening');
  assert.equal(points[2].kg, 95);
  assert.ok(points[1].at > points[0].at);
});

test('uses the reference ideal weight and ignores the plan target when both exist', () => {
  const prepared = fakeBundle();
  const reference = model.referenceAssessment(prepared.assessments.rows.map((row) => ({ ...row, summary: typeof row.summary === 'string' ? JSON.parse(row.summary) : row.summary })));
  const plan = model.activePlan(prepared.plans.rows);
  assert.equal(reference.id, 'a-ref');
  assert.deepEqual(model.goalWeight(reference, plan), { kg: 90, source: 'reference' });
  assert.deepEqual(model.goalWeight(null, plan), { kg: 80, source: 'plan' });
  assert.equal(model.weightFromText('Week 12, no unit'), null);
  assert.equal(model.weightFromText('Meta 79,5 kg'), 79.5);
});

test('computes lost, remaining, and progress from the first weigh-in', () => {
  const stats = model.progressStats(fakeBundle().weighins.rows, 90);
  assert.equal(stats.lostKg, 5);
  assert.equal(stats.toGoKg, 5);
  assert.equal(stats.ratio, 0.5);
  assert.equal(stats.direction, 'lost');
  const gained = model.progressStats([
    { measured_on: '2026-01-01', time_of_day: 'morning', weight_kg: 90 },
    { measured_on: '2026-02-01', time_of_day: 'morning', weight_kg: 92 }
  ], 80);
  assert.equal(gained.direction, 'gained');
  assert.equal(gained.ratio, 0);
});

test('highlights the current meal by local time and keeps plan text verbatim', () => {
  const view = model.buildViewModel(fakeBundle(), 'pt', NOW);
  assert.equal(view.plan.meals.map((meal) => meal.time).join(','), '07:00,12:30');
  assert.equal(view.plan.meals[0].phase, 'now');
  assert.equal(view.plan.meals[1].phase, '');
  const breakfast = view.plan.meals[0];
  assert.equal(breakfast.options[0].items[0].food, 'Iogutrte natural');
  assert.equal(breakfast.options[0].items[0].amount, 'Copo médio: 200 ml');
  assert.deepEqual(breakfast.options[0].notes, []);
  assert.equal(breakfast.options[1].label, 'Substituiçao');
  assert.deepEqual(breakfast.options[1].notes, ['Nao adocicar.']);
  assert.equal(view.plan.objective, 'Objetivo demo, sem correção.');
  assert.equal(view.plan.tips[0], 'Beba agua.');
  const english = model.buildViewModel(fakeBundle(), 'en', NOW);
  assert.equal(english.plan.meals[0].options[0].items[0].food, 'Demo yogurt');
  assert.equal(english.plan.meals[0].options[1].notes[0], 'Do not sweeten.');
  assert.equal(english.reference.results[1].recommendation, '');
  assert.equal(english.reference.results[1].status, '');
  assert.equal(english.reference.results[0].status, 'Within range');
});

test('keeps estimates out of the reference card and tolerates missing views', () => {
  const early = new Date(2026, 10, 22, 6, 0, 0);
  const view = model.buildViewModel(fakeBundle(), 'pt', early);
  assert.equal(view.plan.meals[0].phase, 'next');
  assert.equal(view.reference.method, 'skinfold');
  assert.equal(view.reference.isEstimate, false);
  assert.deepEqual(view.others.map((item) => item.method), ['smart_scale', 'bioimpedance']);
  assert.equal(view.others.every((item) => item.isEstimate), true);
  assert.equal(view.reference.circumferences[0].label, 'Waist');
  assert.equal(view.countdown.label.endsWith('days'), true);
  const missing = model.buildViewModel({
    weighins: { rows: [], state: 'missing' },
    assessments: { rows: [], state: 'missing' },
    plans: { rows: [], state: 'missing' }
  }, 'pt', NOW);
  assert.equal(missing.reference, null);
  assert.equal(missing.plan, null);
  assert.equal(missing.weighins.rows.length, 0);
  assert.equal(model.isMissingRelation({ code: 'PGRST205', message: "Could not find the table 'family_api.health_weighins' in the schema cache" }), true);
  assert.equal(model.isMissingRelation({ code: '42P01', message: 'relation "family_api.health_plans" does not exist' }), true);
  assert.equal(model.isMissingRelation({ status: 404, message: 'Not Found' }), true);
  assert.equal(model.isMissingRelation({ message: 'permission denied' }), false);
});

function cutBundle(data) {
  return {
    weighins: { state: 'ok', rows: [] },
    assessments: { state: 'ok', rows: [] },
    plans: {
      state: 'ok',
      rows: [{ id: 'cut-demo', plan_date: '2026-12-01', title: 'Demo cut', goal: 'Demo', is_active: true, data }]
    }
  };
}

test('maps a cut plan by language and leaves older plans empty where the new keys are missing', () => {
  const older = model.buildViewModel(fakeBundle(), 'pt', NOW).plan;
  assert.equal(older.kind, '');
  assert.equal(older.startsOn, '');
  assert.equal(older.endsOn, '');
  assert.deepEqual(older.targets, {});
  assert.deepEqual(older.checkins, []);
  assert.deepEqual(older.adjustRules, []);
  assert.deepEqual(older.dayTypes, []);
  assert.deepEqual(older.calendar, []);
  assert.equal(older.todayType, null);
  assert.deepEqual(older.christmas, []);
  assert.deepEqual(older.sampleDay, []);
  assert.deepEqual(older.dailyHabits, []);
  assert.deepEqual(older.grocery, { weeks: [], items: [] });
  assert.deepEqual(older.swaps, []);
  assert.equal(older.objective, 'Objetivo demo, sem correção.');
  assert.equal(older.tips[0], 'Beba agua.');
  assert.deepEqual(model.visibleTips(older), ['Beba agua.']);

  const onPlan = new Date(2026, 11, 15, 8, 0, 0);
  const data = {
    kind: 'cut_plan',
    author: 'Demo Coach',
    starts_on: '2026-12-14',
    ends_on: '2026-12-27',
    targets: { kcal_min: '1800', kcal_max: 2100, protein_g: 140, protein_g_min: '120,5', last_meal_by: '19:00', dinner_by: '18:30' },
    checkins: [
      { date: '2026-12-20', avg7_target_kg: 70.5, measure_waist: true },
      { date: '2026-12-27', avg7_target_kg: '69,8', measure_waist: false }
    ],
    adjust_rules_en: ['No change in 2 weeks: cut 100 kcal.'],
    adjust_rules_pt: ['Sem mudanca em 2 semanas: corte 100 kcal.'],
    day_types: [
      { code: 'A', meals_en: 'Q1 · Q2', meals_pt: 'Q1 · Q2 pt', kcal: 1800, protein_g: 140 },
      { code: 'B', meals_en: 'R1 · R2', meals_pt: '', kcal: 1900, protein_g: '150' }
    ],
    calendar: [
      { date: '2026-12-14', day_type: 'A', note_en: 'Demo start', note_pt: 'Inicio demo' },
      { date: '2026-12-15', day_type: 'B', note_en: '', note_pt: 'Nota so em pt' }
    ],
    christmas_en: [{ label: 'Demo eve', text: 'demo feast plate with one dessert and a walk' }],
    christmas_pt: [{ label: 'Vespera demo', text: 'prato demo de festa com uma sobremesa' }],
    sample_day_en: [{ when: 'Breakfast', what: 'Demo bowl' }],
    sample_day_pt: [{ when: 'Cafe', what: 'Tigela demo' }],
    daily_habits_en: ['Weigh the demo apple'],
    daily_habits_pt: ['Pesar a maca demo'],
    grocery: {
      weeks_en: ['Demo week 1', 'Demo week 2'],
      weeks_pt: ['Semana demo 1', 'Semana demo 2'],
      items: [{
        item_en: 'Demo oats', item_pt: 'Aveia demo',
        week1_en: '1 bag', week1_pt: '1 pacote',
        week2_en: '2 bags', week2_pt: '2 pacotes'
      }]
    },
    swaps_us: [{ from_en: 'Demo bean', from_pt: 'Feijao demo', to_en: 'Demo lentil', to_pt: 'Lentilha demo' }],
    tips: [
      { en: 'Weigh the demo food cooked.', pt: 'Pese a comida demo cozida.' },
      { en: 'Day letter: Q1 · Q2 at lunch.', pt: 'Letra do dia: Q1 · Q2 pt no almoco.' },
      { en: 'Holiday note: demo feast plate with one dessert tonight.', pt: 'Nota de feriado: prato demo de festa com uma sobremesa hoje.' },
      { en: 'City swap: Demo bean becomes Demo lentil.', pt: 'Troca: Feijao demo vira Lentilha demo.' },
      { en: 'Window target is near 70.5 kg.', pt: 'A meta da janela fica perto de 70.5 kg.' },
      { en: 'No change in 2 weeks: cut 100 kcal.', pt: 'Sem mudanca em 2 semanas: corte 100 kcal.' },
      { en: 'Buy Demo oats, Demo rice, and Demo beans.', pt: 'Compre Aveia demo, Arroz demo e Feijao demo.' }
    ]
  };
  data.grocery.items.push(
    { item_en: 'Demo rice', item_pt: 'Arroz demo', week1_en: '1', week1_pt: '1', week2_en: '1', week2_pt: '1' },
    { item_en: 'Demo beans', item_pt: 'Feijao lista', week1_en: '1', week1_pt: '1', week2_en: '1', week2_pt: '1' }
  );

  const english = model.buildViewModel(cutBundle(data), 'en', onPlan).plan;
  assert.equal(english.kind, 'cut_plan');
  assert.equal(english.startsOn, '2026-12-14');
  assert.equal(english.endsOn, '2026-12-27');
  assert.equal(english.targets.kcal_min, 1800);
  assert.equal(english.targets.kcal_max, 2100);
  assert.equal(english.targets.protein_g, 140);
  assert.equal(english.targets.protein_g_min, 120.5);
  assert.equal(english.targets.last_meal_by, '19:00');
  assert.equal(english.dayTypes[0].meals, 'Q1 · Q2');
  assert.equal(english.dayTypes[1].meals, 'R1 · R2');
  assert.equal(english.dayTypes[1].proteinG, 150);
  assert.equal(english.calendar[0].note, 'Demo start');
  assert.equal(english.calendar[1].note, 'Nota so em pt');
  assert.equal(english.todayType.code, 'B');
  assert.equal(english.todayType.kcal, 1900);
  assert.equal(english.checkins[0].avg7TargetKg, 70.5);
  assert.equal(english.checkins[0].measureWaist, true);
  assert.equal(english.checkins[1].avg7TargetKg, 69.8);
  assert.equal(english.checkins[1].measureWaist, false);
  assert.deepEqual(english.adjustRules, ['No change in 2 weeks: cut 100 kcal.']);
  assert.deepEqual(english.christmas, [{ label: 'Demo eve', text: 'demo feast plate with one dessert and a walk' }]);
  assert.deepEqual(english.sampleDay, [{ when: 'Breakfast', what: 'Demo bowl' }]);
  assert.deepEqual(english.dailyHabits, ['Weigh the demo apple']);
  assert.deepEqual(english.grocery.weeks, ['Demo week 1', 'Demo week 2']);
  assert.deepEqual(english.grocery.items[0], { item: 'Demo oats', week1: '1 bag', week2: '2 bags' });
  assert.deepEqual(english.swaps, [{ from: 'Demo bean', to: 'Demo lentil' }]);
  assert.deepEqual(model.visibleTips(english), ['Weigh the demo food cooked.']);

  const portuguese = model.buildViewModel(cutBundle(data), 'pt', onPlan).plan;
  assert.equal(portuguese.dayTypes[0].meals, 'Q1 · Q2 pt');
  assert.equal(portuguese.dayTypes[1].meals, 'R1 · R2');
  assert.equal(portuguese.calendar[0].note, 'Inicio demo');
  assert.deepEqual(portuguese.adjustRules, ['Sem mudanca em 2 semanas: corte 100 kcal.']);
  assert.equal(portuguese.christmas[0].label, 'Vespera demo');
  assert.equal(portuguese.sampleDay[0].what, 'Tigela demo');
  assert.deepEqual(portuguese.dailyHabits, ['Pesar a maca demo']);
  assert.deepEqual(portuguese.grocery.weeks, ['Semana demo 1', 'Semana demo 2']);
  assert.equal(portuguese.grocery.items[0].item, 'Aveia demo');
  assert.equal(portuguese.swaps[0].from, 'Feijao demo');
  assert.equal(portuguese.todayType.code, 'B');

  const before = model.buildViewModel(cutBundle(data), 'en', new Date(2026, 11, 1, 9, 0, 0)).plan;
  assert.equal(before.todayType, null);

  const camel = model.buildViewModel(cutBundle({
    kind: 'cut_plan',
    startsOn: '2026-12-01',
    endsOn: '2026-12-07',
    targets: { kcalMin: 1600, proteinGMin: 100, lastMealBy: '19:30' },
    dayTypes: [{ code: 'C', mealsEn: 'S1 only', kcal: 1600, proteinG: 100 }],
    calendar: [{ date: '2026-12-01', dayType: 'C', noteEn: 'Camel note' }],
    checkins: [{ date: '2026-12-07', avg7TargetKg: 71, measureWaist: 'true' }],
    adjustRules_en: ['Add a demo snack.'],
    christmasEn: ['A short demo line.'],
    sampleDayEn: [{ time: 'Lunch', text: 'Demo plate' }],
    dailyHabitsEn: ['Walk the demo loop'],
    grocery: { weeks: ['One', 'Two'], items: [{ itemEn: 'Demo tea', week1En: '1', week2En: '1' }] },
    swaps: [{ fromEn: 'Demo soda', toEn: 'Demo water' }]
  }), 'en', new Date(2026, 11, 1, 12, 0, 0)).plan;
  assert.equal(camel.startsOn, '2026-12-01');
  assert.equal(camel.targets.kcal_min, 1600);
  assert.equal(camel.targets.protein_g_min, 100);
  assert.equal(camel.targets.last_meal_by, '19:30');
  assert.equal(camel.todayType.meals, 'S1 only');
  assert.equal(camel.calendar[0].note, 'Camel note');
  assert.equal(camel.checkins[0].measureWaist, true);
  assert.deepEqual(camel.adjustRules, ['Add a demo snack.']);
  assert.deepEqual(camel.christmas, [{ label: '', text: 'A short demo line.' }]);
  assert.deepEqual(camel.sampleDay, [{ when: 'Lunch', what: 'Demo plate' }]);
  assert.deepEqual(camel.dailyHabits, ['Walk the demo loop']);
  assert.deepEqual(camel.grocery.weeks, ['One', 'Two']);
  assert.equal(camel.grocery.items[0].item, 'Demo tea');
  assert.deepEqual(camel.swaps, [{ from: 'Demo soda', to: 'Demo water' }]);
});

test('averages only morning weigh-ins in the seven days ending on the check-in', () => {
  const rows = [
    { measured_on: '2026-12-14', time_of_day: 'morning', weight_kg: 80 },
    { measured_on: '2026-12-14', time_of_day: 'evening', weight_kg: 81.4 },
    { measured_on: '2026-12-20', time_of_day: 'morning', weight_kg: '78,0' },
    { measured_on: '2026-12-13', time_of_day: 'morning', weight_kg: 90 },
    { measured_on: '2026-12-18', time_of_day: 'other', weight_kg: 77 }
  ];
  assert.equal(model.averageMorningKg(rows, '2026-12-20'), 79);
  assert.equal(model.averageMorningKg(rows, '2026-12-13'), 90);
  assert.equal(model.averageMorningKg([], '2026-12-20'), null);
  assert.equal(model.averageMorningKg(rows, 'nope'), null);
});

test('builds an insert payload with only the columns the app is allowed to send', () => {
  const good = model.weighInPayload({ measuredOn: '2026-11-22', weightKg: '95,5', timeOfDay: 'evening' });
  assert.deepEqual(good.errors, []);
  assert.deepEqual(Object.keys(good.payload).sort(), ['measured_on', 'time_of_day', 'weight_kg']);
  assert.equal(good.payload.weight_kg, 95.5);
  assert.equal(good.payload.time_of_day, 'evening');
  assert.ok(model.weighInPayload({ measuredOn: '2026-11-22', weightKg: '10', timeOfDay: 'morning' }).errors.includes('range'));
  assert.ok(model.weighInPayload({ measuredOn: '', weightKg: '90', timeOfDay: 'nope' }).errors.includes('date'));
  assert.equal(model.weighInPayload({ measuredOn: '2026-11-22', weightKg: '90', timeOfDay: 'nope' }).payload.time_of_day, 'morning');
  const pounds = model.weighInPayload({ measuredOn: '2026-11-22', weightKg: '180', unit: 'lb', timeOfDay: 'morning' });
  assert.deepEqual(pounds.errors, []);
  assert.equal(pounds.payload.weight_kg, 81.65);
  const poundsComma = model.weighInPayload({ measuredOn: '2026-11-22', weightKg: '180,5', unit: 'lb', timeOfDay: 'morning' });
  assert.equal(poundsComma.payload.weight_kg, 81.87);
  assert.ok(model.weighInPayload({ measuredOn: '2026-11-22', weightKg: '10', unit: 'lb' }).errors.includes('range'));
  assert.ok(model.weighInPayload({ measuredOn: '2026-11-22', weightKg: '600', unit: 'lb' }).errors.includes('range'));
});

test('converts metric units to US units in English text and leaves Portuguese unchanged', () => {
  assert.equal(model.weightText(102, 'en'), '224.9 lb');
  assert.equal(model.weightText(102, 'pt'), '102.0 kg');
  assert.equal(model.lengthText(90, 'en'), '35.4 in');
  assert.equal(model.lengthText(90, 'pt'), '90.0 cm');
  assert.equal(model.heightText(1.75), '5 ft 9 in');
  assert.equal(model.heightText(175), '5 ft 9 in');
  assert.equal(model.hydrationText(2.5, 3.5, 'en'), '10.6 to 14.8 cups');
  assert.equal(model.hydrationText(2.5, 3.5, 'pt'), '2.5–3.5 L');
  const english = model.formatUnits;
  assert.equal(english('Goal 105.3 kg', 'en'), 'Goal 232.1 lb');
  assert.equal(english('Goal 105,3 kg', 'en'), 'Goal 232.1 lb');
  assert.equal(english('100 to 120 g', 'en'), '3.5 to 4 oz');
  assert.equal(english('100-120 g', 'en'), '3.5 to 4 oz');
  assert.equal(english('100 g to 120 g of rice', 'en'), '3.5 oz to 4 oz of rice');
  assert.equal(english('200 ml', 'en'), '6.8 fl oz');
  assert.equal(english('1.5 L', 'en'), '1.6 qt');
  assert.equal(english('90 cm', 'en'), '35.4 in');
  assert.equal(english('height 175 cm', 'en'), 'height 5 ft 9 in');
  assert.equal(english('1.75 m', 'en'), '5 ft 9 in');
  assert.equal(english('12 mm', 'en'), '12 mm');
  assert.equal(english('120 g protein', 'en'), '120 g protein');
  assert.equal(english('40 g of protein', 'en'), '40 g of protein');
  assert.equal(english('40 g de proteina', 'en'), '40 g de proteina');
  assert.equal(english('40 g de proteína', 'en'), '40 g de proteína');
  assert.equal(english('Protein protects muscle: 210 g a day. About 35 to 40 g each meal.', 'en'), 'Protein protects muscle: 210 g a day. About 35 to 40 g each meal.');
  assert.equal(english('2,000 kcal and 100 g of rice', 'en'), '2,000 kcal and 3.5 oz of rice');
  assert.equal(english('Chegar a 80 kg e beber 200 ml', 'pt'), 'Chegar a 80 kg e beber 200 ml');
  assert.equal(model.formatQuantity(24, 'kg', 'en', 'Fat mass'), '52.9 lb');
  assert.equal(model.formatQuantity(140, 'g', 'en', 'Protein'), '140 g');
  assert.equal(model.formatQuantity(10, 'mm', 'en', 'Biceps'), '10 mm');
});

/* Invented clinic visits. Dates and numbers are not a real assessment. */
function progressBundle() {
  return {
    weighins: {
      state: 'ok',
      rows: [
        { id: 'w-a', measured_on: '2024-01-10', time_of_day: 'morning', weight_kg: 100 },
        { id: 'w-b', measured_on: '2024-03-20', time_of_day: 'evening', weight_kg: 94 }
      ]
    },
    assessments: {
      state: 'ok',
      rows: [
        {
          id: 'bia-a',
          assessed_on: '2024-01-10',
          method: 'bioimpedance',
          assessor: 'Demo Clinician',
          is_reference: false,
          summary: { weight_kg: 100, body_fat_pct: 30, fat_mass_kg: 30, lean_mass_kg: 70 },
          measurements: { circumferences_cm: { waist: 100, hip: 110, chest: 100, abdomen: 95, right_thigh: 60, right_arm_relaxed: 30, left_calf: 38 } },
          results: [],
          notes: 'Demo baseline note. Waist 100 cm.'
        },
        {
          id: 'bia-b',
          assessed_on: '2024-02-14',
          method: 'bioimpedance',
          assessor: 'Demo Clinician',
          is_reference: false,
          summary: { weight_kg: 97, body_fat_pct: 28, fat_mass_kg: 27, lean_mass_kg: 70 },
          measurements: {},
          results: [{ label_en: 'Demo water', label_pt: 'Agua demo', value: 55, unit: '%', status_en: 'Within range', status_pt: 'Adequado', recommendation: 'Demo only.' }],
          notes: 'Demo same-day estimate.'
        },
        {
          id: 'sf-b',
          assessed_on: '2024-02-14',
          method: 'skinfold',
          assessor: 'Demo Clinician',
          is_reference: true,
          summary: { weight_kg: 96, body_fat_pct: 24, fat_mass_kg: 23, lean_mass_kg: 73, skinfold_sum_mm: 80 },
          measurements: {
            circumferences_cm: { waist: 94, hip: 106, chest: 102, abdomen: 90, right_thigh: 58, right_arm_relaxed: 33 },
            skinfolds_mm: { abdominal: 20, suprailiac: 12, subscapular: 14, thigh: 18, triceps: 10, chest: 8, midaxillary: 9, biceps: 6, medial_calf: 8 }
          },
          results: [{ label_en: 'Demo body fat', label_pt: 'Gordura demo', value: 24, unit: '%', status_en: 'Watch', status_pt: 'Atencao', recommendation: 'Demo plan, 80 kg.' }],
          notes: 'Demo skinfold note.'
        },
        {
          id: 'scale-b',
          assessed_on: '2024-02-01',
          method: 'smart_scale',
          is_reference: false,
          summary: { weight_kg: 97, body_fat_pct: 27, fat_mass_kg: 25, lean_body_mass_kg: 72 },
          measurements: {},
          results: []
        },
        {
          id: 'sf-c',
          assessed_on: '2024-03-20',
          method: 'skinfold',
          assessor: 'Demo Clinician',
          is_reference: true,
          summary: { weight_kg: 93, body_fat_pct: 22, fat_mass_kg: 20, lean_mass_kg: 74, skinfold_sum_mm: 70 },
          measurements: {
            circumferences_cm: { waist: 90, chest: 103, abdomen: 88, right_thigh: 57, right_arm_relaxed: 34 },
            skinfolds_mm: { abdominal: 16, suprailiac: 10, subscapular: 12, thigh: 16, triceps: 9, chest: 7, midaxillary: 8, biceps: 5, medial_calf: 7, forearm: 8 }
          },
          results: [{ label_en: 'Demo body fat', label_pt: 'Gordura demo', value: 22, unit: '%', status_en: 'Within range', status_pt: 'Adequado', recommendation: 'Keep the demo plan.' }],
          notes: 'Demo follow-up.'
        },
        {
          id: 'bia-d',
          assessed_on: '2024-04-01',
          method: 'bioimpedance',
          assessor: 'Demo Clinician',
          is_reference: false,
          summary: { weight_kg: 92 },
          measurements: { circumferences_cm: { waist: 89 } },
          results: [],
          notes: 'Demo later visit.'
        }
      ]
    },
    plans: { state: 'ok', rows: [] }
  };
}

function progressCell(progress, rowKey, index) {
  for (const group of progress.groups) {
    const row = group.rows.find((item) => item.key === rowKey);
    if (row) return row.cells[index];
  }
  return null;
}

test('lines up nutritionist visits by date and keeps later checks automatically', () => {
  const bundle = progressBundle();
  const view = model.buildViewModel(bundle, 'en', NOW);
  const progress = view.progress;
  assert.deepEqual(progress.columns.map((column) => column.date), ['2024-01-10', '2024-02-14', '2024-03-20', '2024-04-01']);
  assert.deepEqual(progress.columns.map((column) => column.id), ['bia-a', 'sf-b', 'sf-c', 'bia-d']);
  assert.deepEqual(progress.columns.map((column) => column.method), ['bioimpedance', 'skinfold', 'skinfold', 'bioimpedance']);
  assert.deepEqual(progress.columns.map((column) => column.isReference), [false, true, true, false]);
  assert.equal(view.reference.id, 'sf-c');
  assert.equal(progress.details['2024-02-14'].extras.map((item) => item.method).join(','), 'bioimpedance');
  assert.equal(progress.details['2024-02-14'].primary.results[0].status, 'Watch');
  assert.equal(progress.details['2024-01-10'].primary.circumferences.some((item) => item.label === 'Left calf'), true);

  const weight = progressCell(progress, 'composition:weight_kg', 0);
  assert.equal(weight.text, model.weightText(100, 'en'));
  assert.equal(weight.text.includes('lb'), true);
  assert.deepEqual(weight.deltas, []);
  const weightMid = progressCell(progress, 'composition:weight_kg', 2);
  assert.equal(weightMid.deltas.map((item) => item.kind).join(','), 'prev,first');
  assert.equal(weightMid.deltas.every((item) => item.tone === ''), true);
  assert.equal(weightMid.deltas[0].text, `-${model.weightText(3, 'en')}`);

  const fatCross = progressCell(progress, 'composition:body_fat_pct', 1);
  assert.equal(fatCross.deltas.length, 1);
  assert.equal(fatCross.deltas[0].kind, 'first');
  assert.equal(fatCross.deltas[0].tone, '');
  assert.equal(fatCross.deltas[0].text, '-6.0%');
  const fatSame = progressCell(progress, 'composition:body_fat_pct', 2);
  assert.equal(fatSame.deltas[0].tone, 'good');
  assert.equal(fatSame.deltas[0].text, '-2.0%');
  assert.equal(fatSame.deltas[1].kind, 'first');
  assert.equal(fatSame.deltas[1].tone, '');

  assert.equal(progressCell(progress, 'composition:lean_mass_kg', 1).deltas[0].tone, '');
  assert.equal(progressCell(progress, 'composition:lean_mass_kg', 2).deltas[0].tone, 'good');
  assert.equal(progressCell(progress, 'circumference:waist', 1).deltas[0].tone, 'good');
  assert.equal(progressCell(progress, 'circumference:chest', 1).deltas[0].tone, 'good');
  assert.equal(progressCell(progress, 'circumference:right_arm_relaxed', 1).deltas[0].tone, 'good');
  assert.equal(progressCell(progress, 'circumference:abdomen', 1).deltas[0].tone, '');
  assert.equal(progressCell(progress, 'circumference:hip', 2).text, '-');
  assert.equal(progressCell(progress, 'skinfold:abdominal', 0).text, '-');
  assert.deepEqual(progressCell(progress, 'skinfold:abdominal', 1).deltas, []);
  const fold = progressCell(progress, 'skinfold:abdominal', 2);
  assert.equal(fold.text, '16 mm');
  assert.equal(fold.deltas[0].text, '-4 mm');
  assert.equal(fold.deltas[0].tone, 'good');
  assert.equal(progressCell(progress, 'skinfold:forearm', 2).text, '8 mm');

  const portuguese = model.assessmentProgress(bundle.assessments.rows, bundle.weighins.rows, 'pt');
  assert.equal(progressCell(portuguese, 'composition:weight_kg', 0).text.endsWith('kg'), true);
  assert.equal(progressCell(portuguese, 'circumference:waist', 0).text.endsWith('cm'), true);
  assert.equal(progressCell(portuguese, 'skinfold:abdominal', 1).text, '20 mm');

  const bodyFat = progress.charts.bodyFat;
  assert.deepEqual(bodyFat.map((series) => series.role), ['skinfold', 'bioimpedance', 'smart_scale']);
  assert.deepEqual(bodyFat.find((series) => series.role === 'bioimpedance').points.map((point) => point.value), [30, 28]);
  assert.deepEqual(bodyFat.find((series) => series.role === 'skinfold').points.map((point) => point.day), ['2024-02-14', '2024-03-20']);
  assert.equal(progress.charts.weight[0].role, 'weighin');
  assert.equal(progress.charts.weight[0].points.length, 2);
  assert.equal(progress.charts.weight[0].points[1].timeOfDay, 'evening');
  assert.equal(progress.charts.lean.some((series) => series.role === 'smart_scale' && series.points[0].value === 72), true);
  assert.deepEqual(progress.charts.girth[0].points.map((point) => point.value), [100, 94, 90, 89]);
  assert.equal(progress.charts.skinfoldSum[0].points.length, 2);
  assert.equal(progress.charts.sites.some((series) => series.id === 'site-forearm'), true);
  assert.equal(model.assessmentProgress([], [], 'en').columns.length, 0);
});
