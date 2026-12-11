import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const book = createRequire(import.meta.url)('../book-model.js');

test('stage counts keep every normalized stage, including zeros', () => {
  const rows = [
    { stage: 'found' },
    { stage: 'Pending Approval' },
    { stage: 'pending-approval' },
    { stage: 'booked' },
    { stage: 'mystery' }
  ];
  const summary = book.stageCounts(rows);
  assert.equal(summary.counts.found, 1);
  assert.equal(summary.counts.pending_approval, 2);
  assert.equal(summary.counts.drafted, 0);
  assert.equal(summary.counts.sent, 0);
  assert.equal(summary.counts.replied, 0);
  assert.equal(summary.counts.booked, 1);
  assert.equal(summary.counts.skipped, 0);
  assert.equal(summary.other, 1);
  assert.deepEqual(summary.tiles.map((tile) => tile.id), [
    'found', 'drafted', 'pending_approval', 'sent', 'replied', 'booked', 'skipped', 'other'
  ]);
});

test('recent outreach is the 15 newest rows and ignores older ones', () => {
  const rows = Array.from({ length: 16 }, (_, index) => ({
    id: `EM-2026-11-15-${String(index).padStart(2, '0')}`,
    date_found: '2026-11-15',
    updated_at: new Date(Date.UTC(2026, 10, 15, 0, index)).toISOString(),
    place: 'Example place'
  }));
  const recent = book.recentOutreach(rows, 15);
  assert.equal(recent.length, 15);
  assert.equal(recent[0].id, 'EM-2026-11-15-15');
  assert.equal(recent.some((row) => row.id === 'EM-2026-11-15-00'), false);
});

test('booked appearances are podcast and interview rows that are not cancelled', () => {
  const events = [
    { id: 'p', category: 'Podcast', status: 'confirmed', starts_at: '2026-12-02T15:00:00Z', ends_at: '2026-12-02T16:00:00Z' },
    { id: 'i', category: 'interview', status: 'tentative', starts_at: '2026-12-01T15:00:00Z', ends_at: '2026-12-01T16:00:00Z' },
    { id: 'x', category: 'interview', status: 'cancelled', starts_at: '2026-12-03T15:00:00Z', ends_at: '2026-12-03T16:00:00Z' },
    { id: 'o', category: 'planning', status: 'confirmed', starts_at: '2026-12-01T12:00:00Z', ends_at: '2026-12-01T13:00:00Z' }
  ];
  assert.deepEqual(book.bookedAppearances(events).map((event) => event.id), ['i', 'p']);
});

test('date-only values do not shift across a time zone', () => {
  assert.equal(book.formatDateOnly('2026-11-15'), 'Nov 15, 2026');
  assert.equal(book.formatDateOnly(''), '');
  assert.equal(book.safeHttpUrl('https://example.com/demo-show'), 'https://example.com/demo-show');
  assert.equal(book.safeHttpUrl('javascript:alert(1)'), '');
});

test('books keep both titles published', () => {
  assert.deepEqual(book.BOOKS.map((entry) => entry.id), ['elite_mindset', 'signal_over_noise']);
  const elite = book.viewFor('elite_mindset');
  assert.equal(elite.heading, 'Elite Mindset Book.');
  assert.equal(elite.lead, 'KDP sales, ads, and editions, plus booked podcasts, interviews, and outreach.');
  assert.equal(elite.showNotes, true);
  assert.equal(elite.showAppearances, true);
  assert.equal(elite.prelaunch, false);
  assert.equal(elite.outreachHeading, 'Outreach');
  const signal = book.viewFor('Signal Over Noise');
  assert.equal(signal.id, 'signal_over_noise');
  assert.equal(signal.heading, 'Signal Over Noise.');
  assert.equal(signal.lead.includes('telling signal from noise'), true);
  assert.equal(signal.prelaunch, false);
  assert.equal(signal.showNotes, false);
  assert.equal(signal.showAppearances, true);
  assert.equal(signal.outreachHeading, 'Outreach');
  assert.equal(signal.launchOn, '2026-12-11');
  assert.equal(book.viewFor('missing').id, 'elite_mindset');
  assert.equal(book.launchCountdown('elite_mindset', new Date('2026-11-23T15:00:00Z'), 'America/Belem'), null);
  assert.equal(book.KDP_REPORTS_URL, 'https://kdpreports.amazon.com');
});

test('outreach rows with no book stay on Elite Mindset', () => {
  const rows = [
    { id: 'EM-1', book: null },
    { id: 'EM-2' },
    { id: 'EM-3', book: '  ' },
    { id: 'EM-4', book: 'Elite Mindset' },
    { id: 'SON-1', book: 'signal_over_noise' },
    { id: 'SON-2', book: 'SON' },
    { id: 'X-1', book: 'other_title' }
  ];
  assert.deepEqual(book.rowsForBook(rows, 'elite_mindset').map((row) => row.id), ['EM-1', 'EM-2', 'EM-3', 'EM-4']);
  assert.deepEqual(book.rowsForBook(rows, 'signal_over_noise').map((row) => row.id), ['SON-1', 'SON-2']);
  assert.deepEqual(book.rowsForBook(rows, 'elite_mindset').map((row) => row.id).includes('SON-1'), false);
});

test('a missing book column is not treated as missing outreach storage', () => {
  const column = {
    code: 'PGRST204',
    message: "Could not find the 'book' column of 'book_outreach' in the schema cache"
  };
  const relation = {
    code: 'PGRST205',
    message: "Could not find the table 'family_api.book_outreach' in the schema cache"
  };
  assert.equal(book.isMissingColumn(column, 'book'), true);
  assert.equal(book.isMissingRelation(column), false);
  assert.equal(book.isMissingColumn({ code: '42703', message: 'column "book" does not exist' }, 'book'), true);
  assert.equal(book.isMissingRelation({ code: '42703', message: 'column "book" does not exist' }), false);
  assert.equal(book.isMissingColumn(relation, 'book'), false);
  assert.equal(book.isMissingRelation(relation), true);
  assert.equal(book.isMissingColumn(null, 'book'), false);
});

test('Signal Over Noise countdown and milestones use the real launch date', () => {
  const now = new Date('2026-11-23T15:00:00Z');
  const countdown = book.launchCountdown('signal_over_noise', now, 'America/Belem');
  assert.equal(countdown.today, '2026-11-23');
  assert.equal(countdown.days, 18);
  assert.equal(countdown.number, '18');
  assert.equal(countdown.note, 'days to launch');
  assert.equal(countdown.launchLabel, 'Dec 11, 2026');
  assert.equal(countdown.spoken.includes('—'), false);
  const milestones = book.milestonePlan('signal_over_noise', now, 'America/Belem');
  assert.deepEqual(milestones.map((item) => item.id), ['manuscript', 'launch']);
  assert.equal(milestones[0].label, 'Manuscript final');
  assert.equal(milestones[0].dateLabel, 'Dec 5, 2026');
  assert.equal(milestones[0].month, 'DEC');
  assert.equal(milestones[0].day, '5');
  assert.equal(milestones[0].days, 12);
  assert.equal(milestones[0].status, 'In 12 days');
  assert.equal(milestones[1].status, 'In 18 days');
  assert.equal(milestones[1].on, '2026-12-11');
});

test('countdown follows the time zone and the launch day', () => {
  const edge = new Date('2026-12-11T06:30:00Z');
  const belem = book.launchCountdown('son', edge, 'America/Belem');
  const denver = book.launchCountdown('signal_over_noise', edge, 'America/Denver');
  assert.equal(belem.today, '2026-12-11');
  assert.equal(belem.days, 0);
  assert.equal(belem.number, 'Today');
  assert.equal(belem.note, 'Launch day');
  assert.equal(denver.today, '2026-12-10');
  assert.equal(denver.days, 1);
  assert.equal(denver.number, '1');
  assert.equal(denver.note, 'day to launch');
  const after = book.launchCountdown('signal_over_noise', new Date('2026-12-12T18:00:00Z'), 'America/Denver');
  assert.equal(after.days, -1);
  assert.equal(after.number, 'Launched');
  assert.equal(after.note, 'Dec 11, 2026');
  const done = book.milestonePlan('signal_over_noise', new Date('2026-12-06T18:00:00Z'), 'America/Denver');
  assert.equal(done[0].status, 'Done');
  assert.equal(done[0].tone, 'done');
  assert.equal(done[1].status, 'In 5 days');
});

test('edition catalog lists the paperbacks, journal, and both books', () => {
  const elite = book.editionsFor('elite_mindset');
  assert.deepEqual(elite.map((row) => [row.editionId, row.format, row.asin]), [
    ['em-kindle', 'kindle', 'B0GYWWKXCB'],
    ['em-paperback', 'paperback', 'B0H2RWRQGP'],
    ['em-journal', 'journal', 'B0H2YDC8K1'],
    ['em-paperback-pt', 'paperback', 'B0HQFZZ677'],
    ['em-paperback-es', 'paperback', 'B0HQR3Q34W']
  ]);
  assert.equal(elite[0].listPrice, 6.99);
  assert.equal(elite[0].kuEnrolled, true);
  assert.equal(elite[0].releaseDate, '2026-04-29');
  assert.equal(elite[1].listPrice, 14.99);
  assert.equal(elite[2].listPrice, 14.99);
  assert.equal(elite[2].placeholder, false);
  assert.equal(elite[2].amazonUrl, 'https://www.amazon.com/dp/B0H2YDC8K1');
  assert.equal(elite[3].listPrice, 14.99);
  assert.equal(elite[4].listPrice, 14.99);
  assert.equal(elite[4].releaseDate, '2026-11-06');
  assert.equal(elite.some((row) => row.editionId === 'em-kindle-pt'), false);
  assert.equal(book.formatLabel('paperback'), 'Paperback');
  assert.equal(book.languageLabel('pt'), 'Portuguese');
  const signal = book.editionsFor('signal_over_noise');
  assert.equal(signal.length, 2);
  assert.equal(signal[0].asin, 'B0HTT6VKPW');
  assert.equal(signal[0].listPrice, 6.99);
  assert.equal(signal[0].kuEnrolled, true);
  assert.equal(signal[0].releaseDate, '2026-12-11');
  assert.equal(signal[1].asin, 'B0HV8Y528G');
  assert.equal(signal[1].listPrice, 14.99);
  assert.equal(signal[1].kuEnrolled, false);
  const fromTable = book.editionsFor('elite_mindset', [
    { edition_id: 'em-kindle', book: 'elite_mindset', format: 'kindle', language: 'en', asin: 'B0GYWWKXCB', list_price: 6.99, ku_enrolled: true },
    { edition_id: 'em-kindle-pt', book: 'elite_mindset', format: 'kindle', language: 'pt', asin: 'B0FAKEPT01', list_price: 6.99, ku_enrolled: true }
  ]);
  assert.deepEqual(fromTable.map((row) => row.editionId), ['em-kindle', 'em-kindle-pt']);
  assert.equal(fromTable[1].format, 'kindle');
});

test('a processed row hides the placed row for the same order date', () => {
  const kept = book.countSalesRows([
    { sale_date: '2026-12-01', edition_id: 'em-paperback', marketplace: 'Amazon.com', kind: 'placed', units: 3 },
    { sale_date: '2026-12-01', edition_id: 'em-paperback', marketplace: 'Amazon.com', kind: 'processed', units: 2 },
    { sale_date: '2026-12-01', edition_id: 'em-paperback', marketplace: 'Amazon.com', kind: 'preorder', units: 1 },
    { sale_date: '2026-12-02', edition_id: 'em-paperback', marketplace: 'Amazon.com', kind: 'placed', units: 4 },
    { sale_date: '2026-12-02', edition_id: 'em-paperback', marketplace: 'Amazon.com', kind: 'estimate', units: 8 }
  ]);
  assert.deepEqual(kept.map((row) => [row.kind, row.units, row.sale_date]), [
    ['processed', 2, '2026-12-01'],
    ['preorder', 1, '2026-12-01'],
    ['placed', 4, '2026-12-02']
  ]);
});

test('KDP totals add the baseline to lifetime only and keep each book separate', () => {
  const today = '2026-12-11';
  const sales = [
    { sale_date: '2026-12-11', edition_id: 'em-kindle', marketplace: 'Amazon.com', kind: 'processed', units: 4, kenp_pages: 100, royalty_usd: 8, is_preliminary: false, captured_at: '2026-12-11T20:00:00Z' },
    { sale_date: '2026-12-11', edition_id: 'em-kindle', marketplace: 'Amazon.com', kind: 'placed', units: 9, kenp_pages: 50, royalty_usd: 20, is_preliminary: true, captured_at: '2026-12-11T18:00:00Z' },
    { sale_date: '2026-12-11', edition_id: 'em-kindle', marketplace: 'Amazon.com', kind: 'preorder', units: 1, kenp_pages: 0, royalty_usd: 0, is_preliminary: false, captured_at: '2026-12-11T19:00:00Z' },
    { sale_date: '2026-12-04', edition_id: 'em-paperback', marketplace: 'Amazon.com', kind: 'placed', units: 2, kenp_pages: 0, royalty_usd: 3, is_preliminary: true, captured_at: '2026-12-10T12:00:00Z' },
    { sale_date: '2026-11-30', edition_id: 'em-kindle', marketplace: 'Amazon.com', kind: 'processed', units: 5, kenp_pages: 10, royalty_usd: 1, is_preliminary: false, captured_at: '2026-12-01T00:00:00Z' },
    { sale_date: '2026-12-11', edition_id: 'son-kindle', marketplace: 'Amazon.com', kind: 'processed', units: 7, kenp_pages: 1, royalty_usd: 2, is_preliminary: false, captured_at: '2026-12-11T22:00:00Z' }
  ];
  const ads = [
    { ad_date: '2026-12-11', book: 'elite_mindset', campaign_name: 'Example ads', spend_usd: 2, ad_sales_usd: 8, ad_orders: 1, impressions: 10, clicks: 2, captured_at: '2026-12-11T21:00:00Z' },
    { ad_date: '2026-12-01', book: 'signal_over_noise', campaign_name: 'Other book', spend_usd: 99, ad_sales_usd: 1, ad_orders: 4, captured_at: '2026-12-11T21:00:00Z' }
  ];
  const source = {
    editionState: 'ok',
    editions: [],
    salesState: 'ok',
    sales,
    adsState: 'ok',
    ads,
    baselineState: 'ok',
    baselines: [{ book: 'elite_mindset', baseline_units: 10, rating: 4.6, rating_count: 12, updated_at: '2026-12-08T00:00:00Z' }],
    paymentState: 'ok',
    payments: [{ book: 'elite_mindset', amount: 9, currency: 'USD', amount_usd: 1.5, captured_at: '2026-12-09T00:00:00Z' }]
  };
  const dashboard = book.bookDashboard('elite_mindset', source, today);
  assert.equal(dashboard.trackedUnits, 12);
  assert.equal(dashboard.baselineUnits, 10);
  assert.equal(dashboard.lifetimeUnits, 22);
  assert.equal(dashboard.monthUnits, 7);
  assert.equal(dashboard.last7Units, 5);
  assert.equal(dashboard.kenpPages, 110);
  assert.equal(dashboard.royaltiesUsd, 12);
  assert.equal(dashboard.adSpendUsd, 2);
  assert.equal(dashboard.netUsd, 10);
  assert.equal(dashboard.paymentsUsd, 1.5);
  assert.equal(dashboard.rating, 4.6);
  assert.equal(dashboard.ratingCount, 12);
  assert.equal(dashboard.hasPreliminary, true);
  assert.equal(dashboard.lastCapturedAt, '2026-12-11T21:00:00Z');
  assert.equal(dashboard.ads.acos, 0.25);
  assert.equal(dashboard.ads.orders, 1);
  assert.equal(dashboard.ads.campaigns[0].name, 'Example ads');
  const chart = dashboard.chart;
  assert.equal(chart.empty, false);
  assert.equal(chart.days.length, 30);
  assert.equal(chart.days[0].date, '2026-11-12');
  assert.equal(chart.days[29].date, '2026-12-11');
  assert.equal(chart.days[29].kindle, 5);
  assert.equal(chart.days[29].adSpend, 2);
  assert.equal(chart.days.find((day) => day.date === '2026-12-04').paperback, 2);
  assert.equal(chart.days.find((day) => day.date === '2026-11-30').kindle, 5);
  assert.equal(chart.formats.includes('kindle'), true);
  assert.equal(chart.formats.includes('paperback'), true);
  const other = book.bookDashboard('signal_over_noise', source, today);
  assert.equal(other.lifetimeUnits, 7);
  assert.equal(other.adSpendUsd, 99);
  assert.equal(other.netUsd, 2 - 99);
  assert.equal(other.rating, null);
});

test('empty KDP storage stays empty without inventing totals', () => {
  const empty = book.bookDashboard('signal_over_noise', {
    editionState: 'ok',
    editions: [],
    salesState: 'ok',
    sales: [],
    adsState: 'ok',
    ads: [],
    baselineState: 'ok',
    baselines: [],
    paymentState: 'ok',
    payments: []
  }, '2026-12-11');
  assert.equal(empty.lifetimeUnits, 0);
  assert.equal(empty.monthUnits, 0);
  assert.equal(empty.last7Units, 0);
  assert.equal(empty.kenpPages, 0);
  assert.equal(empty.royaltiesUsd, 0);
  assert.equal(empty.adSpendUsd, 0);
  assert.equal(empty.netUsd, 0);
  assert.equal(empty.rating, null);
  assert.equal(empty.chart.empty, true);
  assert.equal(empty.chart.days.length, 30);
  assert.equal(empty.ads.empty, true);
  assert.equal(empty.ads.acos, null);
  assert.equal(empty.editions.length, 2);
  const missing = book.bookDashboard('elite_mindset', {
    editionState: 'missing',
    salesState: 'missing',
    adsState: 'missing',
    baselineState: 'missing',
    paymentState: 'missing'
  }, '2026-12-11');
  assert.equal(missing.lifetimeUnits, null);
  assert.equal(missing.netUsd, null);
  assert.equal(missing.adSpendUsd, null);
  assert.equal(missing.editions.length, 5);
  assert.equal(book.adsReport('elite_mindset', [
    { book: 'elite_mindset', ad_date: '2026-12-01', campaign_name: 'A', spend_usd: 5, ad_sales_usd: 0, ad_orders: 0 },
    { book: 'elite_mindset', ad_date: '2026-12-03', campaign_name: 'B', spend_usd: 1, ad_sales_usd: 4, ad_orders: 2 }
  ]).acos, 1.5);
  const stamped = book.formatCapturedAt('2026-12-11T20:00:00Z', 'America/Denver');
  assert.equal(stamped.includes('2026'), true);
  assert.equal(stamped.includes('Dec'), true);
  assert.equal(empty.editions[0].stats.lifetimeUnits, null);
  assert.equal(empty.editions[0].stats.kenpPages, null);
  assert.equal(empty.editions[0].stats.adSpendUsd, null);
  assert.equal(empty.editions[1].stats.kenpPages, null);
});

test('each edition keeps its own sales and ads, apart from campaign totals', () => {
  const today = '2026-12-11';
  const editions = [
    { edition_id: 'em-kindle', book: 'elite_mindset', format: 'kindle', language: 'en', asin: 'B0GYWWKXCB', list_price: 6.99, ku_enrolled: true },
    { edition_id: 'em-paperback', book: 'elite_mindset', format: 'paperback', language: 'en', asin: 'B0H2RWRQGP', list_price: 14.99, ku_enrolled: false },
    { edition_id: 'em-kindle-pt', book: 'elite_mindset', format: 'kindle', language: 'pt', asin: 'B0FAKEPT01', list_price: 6.99, ku_enrolled: true }
  ];
  const sales = [
    { sale_date: '2026-12-11', edition_id: 'em-kindle', marketplace: 'Amazon.com', kind: 'processed', units: 4, kenp_pages: 100, royalty_usd: 8 },
    { sale_date: '2026-12-11', edition_id: 'em-kindle', marketplace: 'Amazon.com', kind: 'placed', units: 9, kenp_pages: 50, royalty_usd: 20 },
    { sale_date: '2026-12-01', edition_id: 'em-kindle', marketplace: 'Amazon.com', kind: 'processed', units: 2, kenp_pages: 10, royalty_usd: 1 },
    { sale_date: '2026-12-11', edition_id: 'em-paperback', marketplace: 'Amazon.com', kind: 'placed', units: 3, kenp_pages: 80, royalty_usd: 5 },
    { sale_date: '2026-12-11', edition_id: 'son-kindle', marketplace: 'Amazon.com', kind: 'processed', units: 6, kenp_pages: 1, royalty_usd: 2 }
  ];
  const editionAds = [
    { ad_date: '2026-12-11', book: 'elite_mindset', campaign_name: 'Sample', edition_id: 'em-kindle', spend_usd: 2, ad_sales_usd: 8, ad_orders: 1 },
    { ad_date: '2026-12-10', book: 'elite_mindset', campaign_name: 'Sample', edition_id: 'em-kindle', spend_usd: 1, ad_sales_usd: 0, ad_orders: 0 }
  ];
  const dashboard = book.bookDashboard('elite_mindset', {
    editionState: 'ok',
    editions,
    salesState: 'ok',
    sales,
    adsState: 'ok',
    ads: [{ ad_date: '2026-12-11', book: 'elite_mindset', campaign_name: 'Sample', spend_usd: 9, ad_sales_usd: 10, ad_orders: 3 }],
    editionAdsState: 'ok',
    editionAds,
    baselineState: 'ok',
    baselines: [],
    paymentState: 'ok',
    payments: []
  }, today);
  assert.equal(dashboard.adSpendUsd, 9);
  assert.equal(dashboard.netUsd, 5);
  assert.equal(dashboard.trackedUnits, 9);
  const kindle = dashboard.editions.find((row) => row.editionId === 'em-kindle');
  assert.equal(kindle.stats.lifetimeUnits, 6);
  assert.equal(kindle.stats.last7Units, 4);
  assert.equal(kindle.stats.kenpPages, 110);
  assert.equal(kindle.stats.royaltiesUsd, 9);
  assert.equal(kindle.stats.adSpendUsd, 3);
  assert.equal(kindle.stats.adOrders, 1);
  assert.equal(kindle.stats.acos, 0.375);
  const paperback = dashboard.editions.find((row) => row.editionId === 'em-paperback');
  assert.equal(paperback.stats.lifetimeUnits, 3);
  assert.equal(paperback.stats.last7Units, 3);
  assert.equal(paperback.stats.kenpPages, null);
  assert.equal(paperback.stats.royaltiesUsd, 5);
  assert.equal(paperback.stats.adSpendUsd, null);
  assert.equal(paperback.stats.adOrders, null);
  assert.equal(paperback.stats.acos, null);
  const portuguese = dashboard.editions.find((row) => row.editionId === 'em-kindle-pt');
  assert.equal(portuguese.format, 'kindle');
  assert.equal(portuguese.stats.lifetimeUnits, null);
  assert.equal(portuguese.stats.kenpPages, null);
  assert.equal(portuguese.stats.adSpendUsd, null);
  const withoutEditionAds = book.bookDashboard('elite_mindset', {
    editionState: 'ok',
    editions,
    salesState: 'ok',
    sales,
    adsState: 'ok',
    ads: [{ ad_date: '2026-12-11', book: 'elite_mindset', campaign_name: 'Sample', spend_usd: 9, ad_sales_usd: 10, ad_orders: 3 }],
    editionAdsState: 'missing',
    baselineState: 'ok',
    baselines: [],
    paymentState: 'ok',
    payments: []
  }, today);
  assert.equal(withoutEditionAds.adSpendUsd, 9);
  assert.equal(withoutEditionAds.editions[0].stats.adSpendUsd, null);
  assert.equal(withoutEditionAds.editions[0].stats.lifetimeUnits, 6);
});
