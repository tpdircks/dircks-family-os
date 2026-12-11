/* Pure helpers for the Books tab.
 * Elite Mindset and Signal Over Noise are both published.
 * Signal Over Noise launched on 2026-12-11. launchOn is that release date.
 * mode published hides the countdown. Add a milestone with { id, label, on: 'YYYY-MM-DD' }.
 * No network, no DOM, no personal data. Edition rows are the public catalog only. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.FamilyOSBookModel = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  const DEFAULT_BOOK_ID = 'elite_mindset';
  const NOTES_URL = 'https://cursor.com/canvas/store-9aec255a-e639-4083-8ff7-a819972f266b/6374ddf5-dfbb-4d55-afb9-e43d0c8e62e9';
  const KDP_REPORTS_URL = 'https://kdpreports.amazon.com';
  /* KDP daily reports for Amazon.com use the Pacific calendar date. */
  const KDP_ZONE = 'America/Los_Angeles';
  const BOOKS = [
    {
      id: 'elite_mindset',
      label: 'Elite Mindset',
      heading: 'Elite Mindset Book.',
      lead: 'KDP sales, ads, and editions, plus booked podcasts, interviews, and outreach.',
      mode: 'published',
      notesUrl: NOTES_URL,
      outreachHeading: 'Outreach'
    },
    {
      id: 'signal_over_noise',
      label: 'Signal Over Noise',
      heading: 'Signal Over Noise.',
      lead: 'KDP sales, ads, and editions, and where outreach stands. Signal Over Noise is about telling signal from noise in life. Signal raises the level you live at, and noise holds you below it.',
      mode: 'published',
      launchOn: '2026-12-11',
      milestones: [
        { id: 'manuscript', label: 'Manuscript final', on: '2026-12-05' },
        { id: 'launch', label: 'Launch', on: '2026-12-11' }
      ],
      outreachHeading: 'Outreach'
    }
  ];
  /* Fallback catalog when book_editions has not loaded. Prices are list prices.
   * A non-empty table replaces this list, so a later Kindle translation row is shown. */
  const EDITIONS = [
    { edition_id: 'em-kindle', book: 'elite_mindset', format: 'kindle', language: 'en', asin: 'B0GYWWKXCB', list_price: 6.99, release_date: '2026-04-29', ku_enrolled: true, amazon_url: 'https://www.amazon.com/dp/B0GYWWKXCB' },
    { edition_id: 'em-paperback', book: 'elite_mindset', format: 'paperback', language: 'en', asin: 'B0H2RWRQGP', list_price: 14.99, release_date: null, ku_enrolled: false, amazon_url: 'https://www.amazon.com/dp/B0H2RWRQGP' },
    { edition_id: 'em-paperback-pt', book: 'elite_mindset', format: 'paperback', language: 'pt', asin: 'B0HQFZZ677', list_price: 14.99, release_date: null, ku_enrolled: false, amazon_url: 'https://www.amazon.com/dp/B0HQFZZ677' },
    { edition_id: 'em-paperback-es', book: 'elite_mindset', format: 'paperback', language: 'es', asin: 'B0HQR3Q34W', list_price: 14.99, release_date: '2026-11-06', ku_enrolled: false, amazon_url: 'https://www.amazon.com/dp/B0HQR3Q34W' },
    { edition_id: 'em-journal', book: 'elite_mindset', format: 'journal', language: 'en', asin: 'B0H2YDC8K1', list_price: 14.99, release_date: null, ku_enrolled: false, amazon_url: 'https://www.amazon.com/dp/B0H2YDC8K1' },
    { edition_id: 'son-kindle', book: 'signal_over_noise', format: 'kindle', language: 'en', asin: 'B0HTT6VKPW', list_price: 6.99, release_date: '2026-12-11', ku_enrolled: true, amazon_url: 'https://www.amazon.com/dp/B0HTT6VKPW' },
    { edition_id: 'son-paperback', book: 'signal_over_noise', format: 'paperback', language: 'en', asin: 'B0HV8Y528G', list_price: 14.99, release_date: '2026-12-11', ku_enrolled: false, amazon_url: 'https://www.amazon.com/dp/B0HV8Y528G' }
  ];
  const BOOK_ALIASES = {
    elite_mindset: 'elite_mindset',
    em: 'elite_mindset',
    elite: 'elite_mindset',
    signal_over_noise: 'signal_over_noise',
    son: 'signal_over_noise'
  };
  const STAGES = [
    ['found', 'Found'],
    ['drafted', 'Drafted'],
    ['pending_approval', 'Pending approval'],
    ['sent', 'Sent'],
    ['replied', 'Replied'],
    ['booked', 'Booked'],
    ['skipped', 'Skipped']
  ];
  const STAGE_IDS = new Set(STAGES.map(([id]) => id));
  const BOOKED_CATEGORIES = new Set(['podcast', 'interview']);

  function normalizeStage(value) {
    return String(value || '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '');
  }

  function stageLabel(value) {
    const stage = normalizeStage(value);
    const match = STAGES.find(([id]) => id === stage);
    return match ? match[1] : (stage ? stage.replace(/_/g, ' ') : 'Unknown');
  }

  function stageCounts(rows) {
    const counts = Object.fromEntries(STAGES.map(([id]) => [id, 0]));
    let other = 0;
    for (const row of rows || []) {
      const stage = normalizeStage(row && row.stage);
      if (STAGE_IDS.has(stage)) counts[stage] += 1;
      else other += 1;
    }
    const tiles = STAGES.map(([id, label]) => ({ id, label, count: counts[id] }));
    if (other) tiles.push({ id: 'other', label: 'Other', count: other });
    return { counts, other, tiles };
  }

  function recentOutreach(rows, limit) {
    const cap = Number.isFinite(limit) ? limit : 15;
    return [...(rows || [])].sort((a, b) => {
      const updated = (Date.parse(b && b.updated_at) || 0) - (Date.parse(a && a.updated_at) || 0);
      if (updated) return updated;
      const found = String(b && b.date_found || '').localeCompare(String(a && a.date_found || ''));
      if (found) return found;
      return String(b && b.id || '').localeCompare(String(a && a.id || ''));
    }).slice(0, cap);
  }

  function bookedAppearances(events) {
    return (events || []).filter((event) => {
      const category = String(event && event.category || '').trim().toLowerCase();
      return BOOKED_CATEGORIES.has(category) && String(event.status || '') !== 'cancelled';
    }).sort((a, b) => new Date(a.starts_at) - new Date(b.starts_at) || String(a.id).localeCompare(String(b.id)));
  }

  function formatDateOnly(value) {
    const day = String(value || '').slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return '';
    const [year, month, date] = day.split('-').map(Number);
    return new Intl.DateTimeFormat('en-US', {
      month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC'
    }).format(new Date(Date.UTC(year, month - 1, date, 12)));
  }

  function safeHttpUrl(value) {
    const url = String(value || '').trim();
    if (!/^https?:\/\/\S+$/i.test(url)) return '';
    return url;
  }

  function isMissingRelation(error) {
    if (!error) return false;
    const code = String(error.code || '');
    const message = String(error.message || error.details || error.hint || '');
    const status = Number(error.status);
    if (code === '42703' || code === 'PGRST204') return false;
    if (/could not find the ['"]?[a-z0-9_]+['"]? column|column ['"]?[a-z0-9_]+['"]? (of .+ )?does not exist/i.test(message)) {
      return false;
    }
    return code === 'PGRST205' || code === '42P01' || code === 'PGRST116'
      || status === 404
      || /does not exist|schema cache|could not find the (table|relation)|not found/i.test(message);
  }

  function normalizeBook(value) {
    return String(value || '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '');
  }

  function canonicalBook(value) {
    return BOOK_ALIASES[normalizeBook(value)] || '';
  }

  function bookById(id) {
    const canonical = canonicalBook(id);
    return BOOKS.find((entry) => entry.id === canonical) || null;
  }

  function viewFor(id) {
    const entry = bookById(id) || BOOKS[0];
    const prelaunch = entry.mode === 'prelaunch';
    return {
      id: entry.id,
      label: entry.label,
      heading: entry.heading,
      lead: entry.lead,
      prelaunch,
      showNotes: Boolean(entry.notesUrl),
      showAppearances: !prelaunch,
      notesUrl: entry.notesUrl || '',
      outreachHeading: entry.outreachHeading || 'Outreach',
      launchOn: entry.launchOn || ''
    };
  }

  /* A blank book value stays on Elite Mindset, including before the column exists.
   * A value this tab does not know stays off both books. */
  function rowsForBook(rows, bookId) {
    const wanted = canonicalBook(bookId) || DEFAULT_BOOK_ID;
    return (rows || []).filter((row) => {
      const raw = row && row.book;
      const canonical = canonicalBook(raw);
      if (!canonical) return !String(raw == null ? '' : raw).trim() && wanted === DEFAULT_BOOK_ID;
      return canonical === wanted;
    });
  }

  function isMissingColumn(error, column) {
    if (!error || !column) return false;
    const code = String(error.code || '');
    const message = `${error.message || ''} ${error.details || ''} ${error.hint || ''}`;
    if (!new RegExp(`\\b${column}\\b`, 'i').test(message)) return false;
    if (code === '42703' || code === 'PGRST204') return true;
    return /does not exist|schema cache|could not find/i.test(message);
  }

  function dayKeyInZone(now, timeZone) {
    const instant = now instanceof Date ? now : new Date(now);
    if (Number.isNaN(instant.getTime())) return '';
    try {
      const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: timeZone || 'UTC',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
      }).formatToParts(instant);
      const bag = {};
      for (const part of parts) bag[part.type] = part.value;
      if (!bag.year || !bag.month || !bag.day) return '';
      return `${bag.year}-${bag.month}-${bag.day}`;
    } catch (error) {
      return '';
    }
  }

  function dayUtc(value) {
    const day = String(value || '').slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return null;
    const [year, month, date] = day.split('-').map(Number);
    if (month < 1 || month > 12 || date < 1 || date > 31) return null;
    return Date.UTC(year, month - 1, date);
  }

  function daysBetween(fromKey, toKey) {
    const from = dayUtc(fromKey);
    const to = dayUtc(toKey);
    if (from == null || to == null) return null;
    return Math.round((to - from) / 86400000);
  }

  function dayParts(value) {
    const day = String(value || '').slice(0, 10);
    const utc = dayUtc(day);
    if (utc == null) return { month: '', day: '', label: '' };
    const [, month, date] = day.split('-').map(Number);
    const monthName = new Intl.DateTimeFormat('en-US', {
      month: 'short', timeZone: 'UTC'
    }).format(new Date(utc + 12 * 60 * 60 * 1000));
    return { month: monthName.toUpperCase(), day: String(date), label: formatDateOnly(day) };
  }

  function countdownCopy(days, launchLabel) {
    if (days > 1) return { number: String(days), note: 'days to launch' };
    if (days === 1) return { number: '1', note: 'day to launch' };
    if (days === 0) return { number: 'Today', note: 'Launch day' };
    return { number: 'Launched', note: launchLabel };
  }

  function launchCountdown(bookId, now, timeZone) {
    const entry = bookById(bookId);
    if (!entry || !entry.launchOn) return null;
    const today = dayKeyInZone(now, timeZone);
    const days = daysBetween(today, entry.launchOn);
    if (!today || days == null) return null;
    const launchLabel = formatDateOnly(entry.launchOn);
    const copy = countdownCopy(days, launchLabel);
    const spoken = /^\d+$/.test(copy.number) ? `${copy.number} ${copy.note}` : `${copy.number}. ${copy.note}`;
    return {
      days,
      today,
      launchOn: entry.launchOn,
      launchLabel,
      number: copy.number,
      note: copy.note,
      spoken
    };
  }

  function milestoneStatus(days) {
    if (days == null) return { status: 'Date not set', tone: 'upcoming' };
    if (days > 1) return { status: `In ${days} days`, tone: 'upcoming' };
    if (days === 1) return { status: 'Tomorrow', tone: 'upcoming' };
    if (days === 0) return { status: 'Today', tone: 'today' };
    return { status: 'Done', tone: 'done' };
  }

  function asNumber(value) {
    if (value == null || value === '') return null;
    const number = Number(value);
    return Number.isFinite(number) ? number : null;
  }

  function asMoney(value) {
    const number = asNumber(value);
    return number == null ? 0 : number;
  }

  function addDays(dayKey, delta) {
    const utc = dayUtc(dayKey);
    if (utc == null || !Number.isFinite(delta)) return '';
    return new Date(utc + delta * 86400000).toISOString().slice(0, 10);
  }

  function laterStamp(current, next) {
    const nextTime = Date.parse(next);
    if (!Number.isFinite(nextTime)) return current || '';
    const currentTime = Date.parse(current);
    if (!Number.isFinite(currentTime) || nextTime >= currentTime) return String(next);
    return current;
  }

  function normalizeKind(value) {
    const kind = String(value || '').trim().toLowerCase();
    if (kind === 'placed' || kind === 'processed' || kind === 'preorder') return kind;
    return '';
  }

  function formatBucket(value) {
    const key = String(value || '').trim().toLowerCase();
    if (key === 'kindle' || key === 'paperback' || key === 'journal') return key;
    return 'other';
  }

  function formatLabel(value) {
    const key = String(value || '').trim().toLowerCase();
    if (key === 'kindle') return 'Kindle';
    if (key === 'paperback') return 'Paperback';
    if (key === 'journal') return 'Journal';
    if (!key) return 'Format not set';
    return key.replace(/_/g, ' ').replace(/\b[a-z]/g, (letter) => letter.toUpperCase());
  }

  function languageLabel(value) {
    const key = String(value || '').trim().toLowerCase();
    if (key === 'en') return 'English';
    if (key === 'pt') return 'Portuguese';
    if (key === 'es') return 'Spanish';
    return key ? key.toUpperCase() : '';
  }

  function shortDayLabel(value) {
    const parts = dayParts(value);
    if (!parts.month) return '';
    return `${parts.month.charAt(0)}${parts.month.slice(1).toLowerCase()} ${parts.day}`;
  }

  function formatCapturedAt(value, timeZone) {
    const instant = new Date(value);
    if (Number.isNaN(instant.getTime())) return '';
    try {
      return new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        timeZoneName: 'short',
        timeZone: timeZone || 'UTC'
      }).format(instant);
    } catch (error) {
      return '';
    }
  }

  function editionView(row) {
    const source = row || {};
    const asin = String(source.asin || '').trim().toUpperCase();
    const validAsin = /^B[0-9A-Z]{9}$/.test(asin) ? asin : '';
    const editionId = String(source.edition_id || source.editionId || '').trim().toLowerCase();
    const listRaw = source.list_price != null ? source.list_price : source.listPrice;
    const release = String(source.release_date || source.releaseDate || '').slice(0, 10);
    const url = safeHttpUrl(source.amazon_url || source.amazonUrl);
    return {
      editionId,
      book: canonicalBook(source.book),
      format: String(source.format || '').trim().toLowerCase(),
      language: String(source.language || '').trim().toLowerCase(),
      asin: validAsin,
      listPrice: asNumber(listRaw),
      releaseDate: dayUtc(release) ? release : '',
      kuEnrolled: source.ku_enrolled === true || source.kuEnrolled === true,
      amazonUrl: url || (validAsin ? `https://www.amazon.com/dp/${validAsin}` : ''),
      placeholder: !validAsin
    };
  }

  function compareEditions(a, b) {
    const languages = { en: 0, pt: 1, es: 2 };
    const formats = { kindle: 0, paperback: 1, journal: 2 };
    const language = (languages[a.language] ?? 9) - (languages[b.language] ?? 9);
    if (language) return language;
    const format = (formats[a.format] ?? 9) - (formats[b.format] ?? 9);
    if (format) return format;
    return String(a.editionId).localeCompare(String(b.editionId));
  }

  /* Empty rows use the public catalog. Any non-empty book_editions list replaces
   * it, including a later em-kindle-pt or em-kindle-es row. */
  function editionsFor(bookId, rows) {
    const wanted = canonicalBook(bookId) || DEFAULT_BOOK_ID;
    const hasRows = Array.isArray(rows) && rows.length > 0;
    return (hasRows ? rows : EDITIONS)
      .map(editionView)
      .filter((row) => row.book === wanted && row.editionId)
      .sort(compareEditions);
  }

  /* Same rule as family_api.book_sales_summary: a placed row is dropped when a
   * processed row exists for that sale date, edition, and marketplace. */
  function countSalesRows(rows) {
    const groups = new Map();
    for (const row of rows || []) {
      const kind = normalizeKind(row && row.kind);
      const saleDate = String(row && row.sale_date || '').slice(0, 10);
      const editionId = String(row && row.edition_id || '').trim();
      const marketplace = String(row && row.marketplace || '').trim();
      if (!kind || !editionId || !marketplace || !dayUtc(saleDate)) continue;
      const key = `${saleDate}\n${editionId}\n${marketplace}`;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(row);
    }
    const kept = [];
    for (const group of groups.values()) {
      const processed = group.some((row) => normalizeKind(row.kind) === 'processed');
      for (const row of group) {
        if (processed && normalizeKind(row.kind) === 'placed') continue;
        kept.push(row);
      }
    }
    return kept;
  }

  function rowsForEditions(rows, editionIds) {
    const ids = editionIds instanceof Set ? editionIds : new Set(editionIds);
    return countSalesRows(rows).filter((row) => ids.has(String(row.edition_id || '').trim()));
  }

  function salesChart(bookId, source, today) {
    const day = String(today || '').slice(0, 10);
    if (!dayUtc(day)) return { days: [], empty: true, formats: [] };
    const src = source || {};
    const editions = editionsFor(bookId, src.editions);
    const byId = new Map(editions.map((row) => [row.editionId, row]));
    const days = [];
    for (let offset = 29; offset >= 0; offset -= 1) {
      const date = addDays(day, -offset);
      days.push({ date, kindle: 0, paperback: 0, journal: 0, other: 0, units: 0, adSpend: 0 });
    }
    const index = new Map(days.map((row, position) => [row.date, position]));
    for (const row of rowsForEditions(src.sales, byId.keys())) {
      const slot = index.get(String(row.sale_date).slice(0, 10));
      if (slot == null) continue;
      const edition = byId.get(String(row.edition_id).trim());
      const bucket = formatBucket(edition && edition.format);
      const units = asMoney(row.units);
      days[slot][bucket] += units;
      days[slot].units += units;
    }
    const wanted = canonicalBook(bookId) || DEFAULT_BOOK_ID;
    for (const row of src.ads || []) {
      if (canonicalBook(row && row.book) !== wanted) continue;
      const slot = index.get(String(row.ad_date || '').slice(0, 10));
      if (slot == null) continue;
      days[slot].adSpend += asMoney(row.spend_usd);
    }
    const formats = ['kindle', 'paperback', 'journal', 'other'].filter((key) => days.some((row) => row[key]));
    const empty = days.every((row) => row.units === 0 && row.adSpend === 0);
    return { days, empty, formats };
  }

  function adsReport(bookId, rows) {
    const wanted = canonicalBook(bookId) || DEFAULT_BOOK_ID;
    const mine = (rows || []).filter((row) => canonicalBook(row && row.book) === wanted);
    const campaigns = new Map();
    let spend = 0;
    let orders = 0;
    let sales = 0;
    let impressions = 0;
    let clicks = 0;
    let first = '';
    let last = '';
    for (const row of mine) {
      const name = String(row.campaign_name || '').trim() || 'Untitled campaign';
      const date = String(row.ad_date || '').slice(0, 10);
      const spendUsd = asMoney(row.spend_usd);
      const adSales = asMoney(row.ad_sales_usd);
      const adOrders = asMoney(row.ad_orders);
      spend += spendUsd;
      sales += adSales;
      orders += adOrders;
      impressions += asMoney(row.impressions);
      clicks += asMoney(row.clicks);
      if (dayUtc(date)) {
        if (!first || date < first) first = date;
        if (!last || date > last) last = date;
      }
      if (!campaigns.has(name)) {
        campaigns.set(name, { name, spendUsd: 0, salesUsd: 0, orders: 0, firstDate: '', lastDate: '' });
      }
      const campaign = campaigns.get(name);
      campaign.spendUsd += spendUsd;
      campaign.salesUsd += adSales;
      campaign.orders += adOrders;
      if (dayUtc(date)) {
        if (!campaign.firstDate || date < campaign.firstDate) campaign.firstDate = date;
        if (!campaign.lastDate || date > campaign.lastDate) campaign.lastDate = date;
      }
    }
    const list = [...campaigns.values()].map((row) => ({
      name: row.name,
      spendUsd: row.spendUsd,
      salesUsd: row.salesUsd,
      orders: row.orders,
      firstDate: row.firstDate,
      lastDate: row.lastDate,
      acos: row.salesUsd > 0 ? row.spendUsd / row.salesUsd : null
    })).sort((a, b) => b.spendUsd - a.spendUsd || a.name.localeCompare(b.name));
    return {
      spendUsd: spend,
      salesUsd: sales,
      orders,
      impressions,
      clicks,
      acos: sales > 0 ? spend / sales : null,
      firstDate: first,
      lastDate: last,
      campaigns: list,
      empty: mine.length === 0
    };
  }

  function paymentUsd(row) {
    const usd = asNumber(row && row.amount_usd);
    if (usd != null) return usd;
    if (String(row && row.currency || '').trim().toUpperCase() === 'USD') return asMoney(row.amount);
    return 0;
  }

  function ratingOrNull(value) {
    const number = asNumber(value);
    if (number == null || number < 1 || number > 5) return null;
    return number;
  }

  function blankEditionStats() {
    return {
      lifetimeUnits: null,
      last7Units: null,
      kenpPages: null,
      royaltiesUsd: null,
      adSpendUsd: null,
      adOrders: null,
      acos: null
    };
  }

  /* Per-edition sales use the same placed/processed dedupe as the book summary.
   * Edition ad rows are separate from book_ads_daily and are not added to it.
   * A null field means there is no data for that cell. */
  function withEditionStats(editions, sales, editionAds, today, salesKnown) {
    const day = String(today || '').slice(0, 10);
    const last7Start = dayUtc(day) ? addDays(day, -6) : '';
    const stats = new Map(editions.map((edition) => [edition.editionId, blankEditionStats()]));
    if (salesKnown) {
      const buckets = new Map();
      for (const row of rowsForEditions(sales, stats.keys())) {
        const id = String(row.edition_id).trim();
        if (!buckets.has(id)) buckets.set(id, []);
        buckets.get(id).push(row);
      }
      for (const edition of editions) {
        const rows = buckets.get(edition.editionId);
        if (!rows || !rows.length) continue;
        let lifetime = 0;
        let last7 = 0;
        let kenp = 0;
        let royalties = 0;
        for (const row of rows) {
          const units = asMoney(row.units);
          const date = String(row.sale_date).slice(0, 10);
          lifetime += units;
          kenp += asMoney(row.kenp_pages);
          royalties += asMoney(row.royalty_usd);
          if (last7Start && date >= last7Start && date <= day) last7 += units;
        }
        const stat = stats.get(edition.editionId);
        stat.lifetimeUnits = lifetime;
        stat.last7Units = last7;
        stat.royaltiesUsd = royalties;
        if (edition.format === 'kindle') stat.kenpPages = kenp;
      }
    }
    if (Array.isArray(editionAds)) {
      const buckets = new Map();
      for (const row of editionAds) {
        const id = String(row && row.edition_id || '').trim();
        if (!stats.has(id)) continue;
        if (!buckets.has(id)) buckets.set(id, []);
        buckets.get(id).push(row);
      }
      for (const [id, rows] of buckets) {
        if (!rows.length) continue;
        let spend = 0;
        let orders = 0;
        let salesUsd = 0;
        for (const row of rows) {
          spend += asMoney(row.spend_usd);
          orders += asMoney(row.ad_orders);
          salesUsd += asMoney(row.ad_sales_usd);
        }
        const stat = stats.get(id);
        stat.adSpendUsd = spend;
        stat.adOrders = orders;
        stat.acos = salesUsd > 0 ? spend / salesUsd : null;
      }
    }
    return editions.map((edition) => ({ ...edition, stats: stats.get(edition.editionId) }));
  }

  function bookDashboard(bookId, source, today) {
    const src = source || {};
    const salesState = src.salesState || 'missing';
    const adsState = src.adsState || 'missing';
    const baselineState = src.baselineState || 'missing';
    const paymentState = src.paymentState || 'missing';
    const editionSource = src.editionState === 'ok' && Array.isArray(src.editions) && src.editions.length
      ? src.editions
      : undefined;
    const editions = editionsFor(bookId, editionSource);
    const ids = new Set(editions.map((row) => row.editionId));
    const wanted = canonicalBook(bookId) || DEFAULT_BOOK_ID;
    const day = String(today || '').slice(0, 10);
    const counted = salesState === 'ok' ? rowsForEditions(src.sales, ids) : [];
    let tracked = 0;
    let month = 0;
    let last7 = 0;
    let kenp = 0;
    let royalties = 0;
    let preliminary = false;
    let captured = '';
    const monthKey = day.slice(0, 7);
    const last7Start = dayUtc(day) ? addDays(day, -6) : '';
    for (const row of counted) {
      const date = String(row.sale_date).slice(0, 10);
      const units = asMoney(row.units);
      tracked += units;
      kenp += asMoney(row.kenp_pages);
      royalties += asMoney(row.royalty_usd);
      if (row.is_preliminary === true || String(row.is_preliminary).toLowerCase() === 'true') preliminary = true;
      captured = laterStamp(captured, row.captured_at);
      if (dayUtc(day) && date <= day && date.slice(0, 7) === monthKey) month += units;
      if (last7Start && date >= last7Start && date <= day) last7 += units;
    }
    let baseline = 0;
    let rating = null;
    let ratingCount = null;
    if (baselineState === 'ok') {
      const row = (src.baselines || []).find((item) => canonicalBook(item && item.book) === wanted);
      if (row) {
        baseline = Math.max(0, Math.round(asMoney(row.baseline_units)));
        rating = ratingOrNull(row.rating);
        const count = asNumber(row.rating_count);
        ratingCount = count == null ? null : Math.max(0, Math.round(count));
        captured = laterStamp(captured, row.updated_at);
      }
    }
    if (adsState === 'ok') {
      for (const row of src.ads || []) {
        if (canonicalBook(row && row.book) !== wanted) continue;
        captured = laterStamp(captured, row.captured_at);
      }
    }
    let payments = 0;
    if (paymentState === 'ok') {
      for (const row of src.payments || []) {
        if (canonicalBook(row && row.book) !== wanted) continue;
        payments += paymentUsd(row);
        captured = laterStamp(captured, row.captured_at);
      }
    }
    const salesKnown = salesState === 'ok';
    const adsKnown = adsState === 'ok';
    const editionAdsKnown = src.editionAdsState === 'ok';
    const ads = adsReport(bookId, adsKnown ? src.ads : []);
    const chart = salesChart(bookId, {
      editions: editionSource,
      sales: salesKnown ? src.sales : [],
      ads: adsKnown ? src.ads : []
    }, day);
    if (editionAdsKnown) {
      for (const row of src.editionAds || []) {
        if (!ids.has(String(row && row.edition_id || '').trim())) continue;
        captured = laterStamp(captured, row.captured_at);
      }
    }
    const editionsWithStats = withEditionStats(
      editions,
      salesKnown ? src.sales : [],
      editionAdsKnown ? (src.editionAds || []) : null,
      day,
      salesKnown
    );
    return {
      editions: editionsWithStats,
      salesState,
      adsState,
      baselineState,
      paymentState,
      trackedUnits: salesKnown ? tracked : null,
      baselineUnits: baselineState === 'ok' ? baseline : null,
      lifetimeUnits: salesKnown ? tracked + (baselineState === 'ok' ? baseline : 0) : null,
      monthUnits: salesKnown ? month : null,
      last7Units: salesKnown ? last7 : null,
      kenpPages: salesKnown ? kenp : null,
      royaltiesUsd: salesKnown ? royalties : null,
      paymentsUsd: paymentState === 'ok' ? payments : null,
      adSpendUsd: adsKnown ? ads.spendUsd : null,
      netUsd: salesKnown && adsKnown ? royalties - ads.spendUsd : null,
      rating,
      ratingCount,
      lastCapturedAt: captured,
      hasPreliminary: salesKnown && preliminary,
      chart,
      ads
    };
  }

  function milestonePlan(bookId, now, timeZone) {
    const entry = bookById(bookId);
    if (!entry) return [];
    const today = dayKeyInZone(now, timeZone);
    return [...(entry.milestones || [])]
      .sort((a, b) => String(a && a.on || '').localeCompare(String(b && b.on || ''))
        || String(a && a.label || '').localeCompare(String(b && b.label || '')))
      .map((item) => {
        const on = String(item && item.on || '');
        const parts = dayParts(on);
        const state = milestoneStatus(today ? daysBetween(today, on) : null);
        return {
          id: item && item.id || '',
          label: item && item.label || 'Milestone',
          on,
          dateLabel: parts.label,
          month: parts.month,
          day: parts.day,
          days: today ? daysBetween(today, on) : null,
          status: state.status,
          tone: state.tone
        };
      });
  }

  return {
    STAGES,
    BOOKED_CATEGORIES,
    BOOKS,
    DEFAULT_BOOK_ID,
    normalizeStage,
    stageLabel,
    stageCounts,
    recentOutreach,
    bookedAppearances,
    formatDateOnly,
    safeHttpUrl,
    isMissingRelation,
    normalizeBook,
    canonicalBook,
    bookById,
    viewFor,
    rowsForBook,
    isMissingColumn,
    dayKeyInZone,
    daysBetween,
    launchCountdown,
    milestonePlan,
    KDP_REPORTS_URL,
    KDP_ZONE,
    EDITIONS,
    formatLabel,
    languageLabel,
    shortDayLabel,
    formatCapturedAt,
    editionsFor,
    countSalesRows,
    salesChart,
    adsReport,
    bookDashboard
  };
});
